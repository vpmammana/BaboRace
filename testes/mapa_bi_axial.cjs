const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE,base=process.env.BABORACE_TEST_URL;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use the disposable administration test project.');
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function php(code){return execFileSync('docker',[...compose,'exec','-T','web','php'],{input:`<?php require '/var/www/baborace/php/labirintos.php';$db=baborace_db();${code}`,encoding:'utf8'});}
function sql(statement){return JSON.parse(php(`$r=$db->query(base64_decode('${Buffer.from(statement).toString('base64')}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`));}
function migrate(){execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);}
const oldState=()=>['labirintos','paredes_labirinto','perfis_labirinto','carrinhos_labirinto','modelos_objetos_labirinto','labirinto_objetos','eventos_labirinto'].map(t=>sql(`SELECT * FROM ${t} WHERE ${t==='labirintos'?'id':'labirinto_id'}<=3 ORDER BY 1,2`));
async function main(){
    const before=oldState(),models=sql('SELECT * FROM moveis ORDER BY id_chave_movel'),versions=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');
    const savedStarts=sql('SELECT * FROM largadas_labirinto ORDER BY labirinto_id,ordem');
    assert.equal(versions.length,20);sql('DROP TABLE largadas_labirinto');sql("DELETE FROM schema_migrations WHERE versao='018_largadas_labirinto.sql'");migrate();
    for(const s of savedStarts)sql(`INSERT INTO largadas_labirinto (labirinto_id,ordem,x,y) VALUES (${s.labirinto_id},${s.ordem},${s.x},${s.y})`);
    assert.deepEqual(oldState(),before);assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),versions);
    sql("DELETE FROM schema_migrations WHERE versao='018_largadas_labirinto.sql'");migrate();
    assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),versions);
    console.log('PASS: fresh DDL 018, upgrade from 017 and repeat migration preserve all published mazes and global models.');
    const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox']}),errors=[];
    try{
        const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
        await page.goto(base+'/html/admin_labirintos.php');assert.match(page.url(),/admin_login/);
        await page.getByLabel('E-mail',{exact:true}).fill('admin@example.test');await page.getByRole('button',{name:'Enviar link de acesso',exact:true}).click();await page.getByRole('status').waitFor();
        let mail;for(let i=0;i<20;i++){mail=(await(await fetch('http://127.0.0.1:18107/messages')).json()).at(-1);if(mail)break;await page.waitForTimeout(100);}
        await page.goto(mail.body.match(/href="(http[^"\s]+#t=[a-f0-9]{64})"/)[1]);await page.getByRole('button',{name:'Entrar na administração',exact:true}).click();await page.waitForURL(/admin\.php/);
        await page.goto(base+'/html/admin_labirintos.php');await page.locator('#novo_labirinto>summary').click();
        const source=JSON.parse(fs.readFileSync('html/mapa_bi_axial.json')),form=page.locator('#novo_labirinto form'),csrf=await form.locator('[name=csrf]').inputValue();
        const post=fields=>context.request.post(base+'/html/admin_labirintos.php',{maxRedirects:0,form:{csrf,...fields}});
        for(const file of ['mapa_bi_axial.json','mapa_aristeu_percentual.json','mapa_gigante_percentual.json','mapa_oficina_percentual.json'])assert.equal(await form.locator(`option[value="${file}"]`).count(),1);
        for(const arquivo of ['../php/mapa_bi_axial.json','mapa_ausente.json'])assert.equal((await post({acao:'novo',nome:'Inválido',arquivo})).status(),422);
        assert.equal((await post({acao:'novo',nome:'Sem CSRF',arquivo:'mapa_bi_axial.json',csrf:'invalido'})).status(),403);
        await form.locator('[name=nome]').fill('Biaxial com largadas');await form.locator('[name=arquivo]').selectOption('mapa_bi_axial.json');
        await Promise.all([page.waitForNavigation(),form.getByRole('button').click()]);
        const id=Number(new URL(page.url()).searchParams.get('labirinto'));assert.ok(id>3);
        const starts=maze=>sql(`SELECT x,y FROM largadas_labirinto WHERE labirinto_id=${maze} ORDER BY ordem`).map(r=>({x:Number(r.x),y:Number(r.y)}));
        assert.deepEqual(starts(id),source.largadas);
        const preview=JSON.parse(await page.locator('#dados_previa').textContent()).pacote;
        const points=arr=>arr.map(c=>({x:Number(c.x),y:Number(c.y)}));
        assert.deepEqual(points(preview.carrinhos),source.largadas.slice(0,models.length));
        assert.equal(preview.objetos.length,1);assert.equal(preview.objetos[0].aparencia,'chegada');
        assert.deepEqual(points(preview.objetos),[{x:57,y:94}]);assert.equal(Number(preview.objetos[0].profile.largura),12);
        assert.equal(sql(`SELECT tipo_codigo FROM eventos_labirinto WHERE labirinto_id=${id}`)[0].tipo_codigo,'concluir');
        assert.equal(await page.locator('.miniatura_parede').count(),18);await page.screenshot({path:'runtime/largadas-admin-desktop.png',fullPage:true});
        // Metadata validation must roll back walls, slots and finish together.
        const invalid=[{largadas:[]},{largadas:Array(129).fill({x:10,y:90})},{largadas:[{x:101,y:90}]},{largadas:[{x:10,y:'nan'}]},{largadas:['bad']},{chegada:null},{chegada:{x:57,y:94,largura:20}},{chegada:{x:57,y:94,angulo:20}}];
        const encoded=Buffer.from(JSON.stringify(invalid)).toString('base64');
        assert.equal(php(`foreach(json_decode(base64_decode('${encoded}'),true) as $metadata){$db->begin_transaction();try{lab_query($db,"INSERT INTO labirintos (nome,arquivo,sha256) VALUES ('Inválido','mapa_bi_axial.json',REPEAT('0',64))");$id=$db->insert_id;$map=array_merge(['pontos'=>[['left_percentual'=>0,'top_percentual'=>0,'right_percentual'=>1,'bottom_percentual'=>1]]],$metadata);lab_geometria($db,$id,$map);lab_largadas_chegada($db,$id,$map);throw new RuntimeException('Accepted invalid metadata');}catch(InvalidArgumentException $e){}finally{$db->rollback();}}echo 'ok';`),'ok');
        assert.equal(sql("SELECT COUNT(*) n FROM labirintos WHERE nome='Inválido'")[0].n,'0');
        // Slot count limits the available car models; published coordinates use the same helper.
        const limited=JSON.parse(php(`$db->begin_transaction();try{$db->query('DELETE FROM largadas_labirinto WHERE labirinto_id=${id} AND ordem>=2');lab_snapshot($db,${id});echo json_encode(lab_previa($db,${id},true)['carrinhos']);}finally{$db->rollback();}`));
        assert.deepEqual(points(limited),source.largadas.slice(0,2));assert.equal(starts(id).length,8);
        console.log('PASS: JSON imports eight local starts plus a finish/event; previews and snapshots agree, invalid metadata rolls back atomically, slot capacity is respected.');
        const clone=await post({acao:'clonar',labirinto_id:String(id),nome:'Cópia de teste'});assert.equal(clone.status(),303);
        const cloneId=Number(new URL(clone.headers().location,base).searchParams.get('labirinto'));assert.deepEqual(starts(cloneId),source.largadas);
        const event=sql(`SELECT e.origem_objeto_id,lo.labirinto_id FROM eventos_labirinto e JOIN labirinto_objetos lo ON lo.id=e.origem_objeto_id WHERE e.labirinto_id=${cloneId}`);assert.equal(Number(event[0].labirinto_id),cloneId);
        sql(`DELETE FROM labirintos WHERE id=${cloneId}`);assert.equal(starts(cloneId).length,0);
        const legacy=await post({acao:'novo',nome:'Mapa anterior',arquivo:'mapa_oficina_percentual.json'});assert.equal(legacy.status(),303);
        const legacyId=Number(new URL(legacy.headers().location,base).searchParams.get('labirinto'));assert.deepEqual(starts(legacyId),[]);
        const legacyCars=JSON.parse(php(`echo json_encode(lab_carrinhos_rascunho($db,${legacyId}));`));
        assert.deepEqual(points(legacyCars),models.map(c=>({x:Number(c.x_inicial),y:Number(c.y_inicial)})));
        await page.setViewportSize({width:390,height:844});await page.goto(base+`/html/admin_labirintos.php?labirinto=${id}#posicionamento`);
        await page.waitForSelector('#mapa_previa svg');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        await page.screenshot({path:'runtime/largadas-admin-mobile.png'});
        await page.setViewportSize({width:1440,height:1000});await page.goto(base+`/html/admin_labirintos.php?labirinto=${id}`);
        await Promise.all([page.waitForNavigation(),page.locator('form:has(input[name=acao][value=publicar])').getByRole('button').click()]);
        assert.equal(sql(`SELECT publicado FROM labirintos WHERE id=${id}`)[0].publicado,'1');
        const game=await context.newPage();game.on('pageerror',e=>errors.push(e.message));await game.goto(base+'/html/laboratorio.html');await game.waitForFunction(()=>window.baborace?.rpc.aberto);
        const pkg=await game.evaluate(id=>window.baborace.rpc.pedir('biblioteca','labirinto',{labirinto_id:id}),id);
        assert.deepEqual(pkg.mapa.pontos,source.pontos);assert.deepEqual(points(pkg.carrinhos),points(preview.carrinhos));
        assert.equal(pkg.objetos[0].aparencia,'chegada');assert.equal(pkg.eventos[0].tipo_codigo,'concluir');
        // Even subsequent changes to draft slots cannot rewrite a published snapshot.
        sql(`UPDATE largadas_labirinto SET x=x+1 WHERE labirinto_id=${id}`);
        const frozen=JSON.parse(php(`echo json_encode(lab_previa($db,${id},true));`));assert.deepEqual(points(frozen.carrinhos),points(pkg.carrinhos));
        sql(`UPDATE largadas_labirinto SET x=x-1 WHERE labirinto_id=${id}`);
        await game.locator(`[data-labirinto="${id}"]`).click();await game.locator('#treinar').click();await game.locator('#dialogo_acoes').getByRole('button',{name:'FuscaValdo',exact:true}).click();
        await game.waitForFunction(()=>window.baborace.modo==='treino'&&!!window.baborace.visual.world);
        const actual=await game.evaluate(()=>[...window.baborace.visual.world.actors.values()].filter(a=>a.kind==='carrinho').map(a=>({x:a.body.getPosition().x,y:a.body.getPosition().y})));
        assert.deepEqual(actual,points(pkg.carrinhos.filter(c=>c.nome==='FuscaValdo')));await game.screenshot({path:'runtime/largadas-fusca-treino.png'});
        // The shared server consumes the same frozen starts (without changing the engine).
        const shared=await game.evaluate(async id=>{
            const rpc=window.baborace.rpc,r=await rpc.pedir('sala','criar',{labirinto_id:id});
            const join=await rpc.pedir('sala','entrar',{instancia:r.id,carrinho_id:window.baborace.carro,sessao:crypto.randomUUID()});
            await rpc.pedir('sala','sair');return join.estado.objetos;
        },id);
        assert.deepEqual(points(shared.filter(c=>c.id>0)),points(pkg.carrinhos));
        assert.deepEqual(oldState(),before);assert.deepEqual(sql('SELECT * FROM moveis ORDER BY id_chave_movel'),models);assert.deepEqual(errors,[]);
        console.log('PASS: clone/cascade, legacy import, mobile preview, physical publication validation, frozen runtime package, browser training with Fusca and shared-room creation; older mazes and global starts unchanged.');
    }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
