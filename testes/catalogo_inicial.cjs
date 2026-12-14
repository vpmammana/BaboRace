const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash,randomUUID}=require('node:crypto'),fs=require('node:fs'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE,base=process.env.BABORACE_TEST_URL;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use the disposable administration environment.');
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function php(code){return execFileSync('docker',[...compose,'exec','-T','web','php'],{input:`<?php require '/var/www/baborace/php/labirintos.php';$db=baborace_db();${code}`,encoding:'utf8'});}
function sql(statement){return JSON.parse(php(`$r=$db->query(base64_decode('${Buffer.from(statement).toString('base64')}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`));}
function migrate(){execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);}
const names=['Labirinto gigante (Em elaboração)','Labirinto Aristeu (Em elaboração)','Oficina: caixas, chave e porta (Em elaboração)','Labirinto simples (pronto para jogar)','Biaxial Isonômico (pronto para jogar)'];
const oldNames=['Labirinto gigante','Labirinto Aristeu','Oficina: caixas, chave e porta','Labirinto gigante — cópia','Biaxial isonômico'];
const tables=['labirintos','paredes_labirinto','largadas_labirinto','perfis_labirinto','carrinhos_labirinto','modelos_objetos_labirinto','labirinto_objetos','eventos_labirinto','programas','versoes_programa','variaveis_programa','comandos_programa','argumentos_comando','rascunhos_atuais','moveis'];
const snapshot=()=>Object.fromEntries(tables.map(t=>[t,sql(`SELECT * FROM ${t} ORDER BY 1,2`).map(r=>t==='labirintos'?{...r,nome:'<display name>'}:r)]));
const rpc=(page,area,acao,data={})=>page.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
async function main(){
    const migrations=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(migrations.length,19);
    const catalog=sql('SELECT id,nome,arquivo,sha256,publicado FROM labirintos WHERE publicado=1 ORDER BY id');
    const ids=names.map(n=>{const found=catalog.filter(l=>l.nome===n);assert.equal(found.length,1,n);return Number(found[0].id);});
    const [,,,simple,bi]=ids;
    for(const id of [simple,bi]){
        const row=catalog.find(l=>Number(l.id)===id),file=fs.readFileSync('html/'+row.arquivo),map=JSON.parse(file);
        assert.equal(row.sha256,createHash('sha256').update(file).digest('hex'));
        const preview=JSON.parse(php(`lab_valida_fisica($db,${id});echo json_encode(lab_previa($db,${id},true));`));
        const walls=ps=>ps.map(p=>['left_percentual','top_percentual','right_percentual','bottom_percentual'].map(k=>Number(p[k])));
        assert.deepEqual(walls(preview.mapa.pontos),walls(map.pontos));
        assert.equal(preview.carrinhos.length,6);assert.equal(preview.objetos.length,1);assert.equal(preview.objetos[0].aparencia,'chegada');
        const finish=preview.objetos[0];
        assert.deepEqual([finish.x,finish.y,Number(finish.profile.largura),Number(finish.profile.altura)],id===simple?[7.7,9.8,3.75,7.5]:[57,94,12,2]);
        if(id===bi){
            assert.deepEqual(preview.carrinhos.map(c=>({x:c.x,y:c.y})),map.largadas.slice(0,6));
            assert.equal(sql(`SELECT COUNT(*) n FROM largadas_labirinto WHERE labirinto_id=${id}`)[0].n,'8');
            assert.equal(sql(`SELECT tipo_codigo FROM eventos_labirinto WHERE labirinto_id=${id}`)[0].tipo_codigo,'concluir');
        }
    }
    console.log('PASS: a fresh install has five named public maps, both ready-to-play snapshots, six real cars, checkered finishes, eight Biaxial slots and its finish event; actual server physics validates both maps.');
    const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox']}),errors=[];
    try{
        const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
        await page.goto(base+'/html/laboratorio.html');await page.waitForFunction(()=>window.baborace?.rpc.aberto);
        // Preserve a real saved and published program across the catalog upgrade.
        let draft=await rpc(page,'biblioteca','criar',{labirinto_id:simple,operacao:randomUUID()});
        draft=await rpc(page,'biblioteca','salvar',{...draft,operacao:randomUUID(),titulo:'Programa preservado',variaveis:[{chave:'n',nome:'contador'}],blocos:[{id:1,tipo:'definir',destino:'n',valor:7}]});
        const published=await rpc(page,'biblioteca','publicar',{...draft,operacao:randomUUID(),titulo:'Exemplo preservado',comentario:'Não muda ao renomear o mapa.'});
        const userDraft=Number(php(`lab_query($db,"INSERT INTO labirintos (nome,arquivo,sha256) SELECT 'Biaxial',arquivo,sha256 FROM labirintos WHERE id=${bi}");echo $db->insert_id;`));
        const before=snapshot();
        for(let i=0;i<ids.length;i++)sql(`UPDATE labirintos SET nome='${oldNames[i]}' WHERE id=${ids[i]}`);
        sql("DELETE FROM schema_migrations WHERE versao='019_catalogo_inicial.sql'");migrate();
        assert.deepEqual(snapshot(),before,'Upgrade changed more than display names.');
        for(let i=0;i<ids.length;i++)assert.equal(sql(`SELECT nome FROM labirintos WHERE id=${ids[i]}`)[0].nome,names[i]);
        assert.equal(sql(`SELECT nome FROM labirintos WHERE id=${userDraft}`)[0].nome,'Biaxial');
        assert.deepEqual(await rpc(page,'biblioteca','ler',{id:published.id}),published);
        sql("DELETE FROM schema_migrations WHERE versao='019_catalogo_inicial.sql'");migrate();
        assert.deepEqual(snapshot(),before);assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),migrations);
        console.log('PASS: upgrade adopts existing map IDs and only changes labels; geometry, snapshots, drafts, public programs and the separate Biaxial draft survive; replay creates no duplicates.');
        await page.reload();await page.waitForFunction(()=>window.baborace?.rpc.aberto);
        for(let i=0;i<ids.length;i++){
            const card=page.locator('#labirintos>.cartao').filter({has:page.locator(`[data-labirinto="${ids[i]}"]`)});
            assert.equal(await card.locator('h2').textContent(),names[i]);
            await page.locator(`[data-labirinto="${ids[i]}"]`).click();await page.waitForFunction(id=>window.baborace.pacote?.id===id,ids[i]);
            assert.equal(await page.locator('#nome_labirinto').textContent(),names[i]);
        }
        await page.screenshot({path:'runtime/catalogo-desktop.png',fullPage:true});
        for(const width of [320,390]){
            await page.setViewportSize({width,height:844});await page.reload();await page.waitForFunction(()=>window.baborace?.rpc.aberto);
            await page.locator(`[data-labirinto="${bi}"]`).click();await page.waitForFunction(id=>window.baborace.pacote?.id===id,bi);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
            await page.screenshot({path:`runtime/catalogo-mobile-${width}.png`,fullPage:true});
        }
        // Open the two preinstalled maps directly; no manual admin setup required.
        for(const id of [simple,bi]){
            await page.goto(base+'/html/laboratorio.html');await page.waitForFunction(()=>window.baborace?.rpc.aberto);
            await page.locator(`[data-labirinto="${id}"]`).click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();
            await page.waitForFunction(()=>window.baborace.modo==='treino'&&!!window.baborace.visual.world);
            assert.equal(await page.evaluate(()=>[...window.baborace.visual.world.actors.values()].filter(a=>a.aparencia==='chegada').length),1);
            const group=await rpc(page,'sala','criar',{labirinto_id:id});
            const join=await rpc(page,'sala','entrar',{instancia:group.id,carrinho_id:1,sessao:randomUUID()});
            assert.equal(join.objetos.filter(a=>a.kind==='carrinho').length,6);await rpc(page,'sala','sair');
        }
        assert.deepEqual(errors,[]);console.log('PASS: lobby/card titles agree, names fit desktop/320/390 px, training and shared rooms work for both preinstalled ready-to-play maps.');
    }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
