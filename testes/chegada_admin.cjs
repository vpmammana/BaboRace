const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function php(code){return execFileSync('docker',[...compose,'exec','-T','web','php'],{input:`<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();${code}`,encoding:'utf8'});}
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(php(`$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`));}
function migrar(){execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);}
const contar=id=>Number(sql(`SELECT COUNT(*) n FROM labirinto_objetos WHERE labirinto_id=${id}`)[0].n);
const acao=(page,nome)=>page.locator(`form:has(input[name=acao][value="${nome}"])`);
async function login(page){
    await page.goto(base+'/html/admin_labirintos.php');assert.ok(page.url().includes('admin_login.php'));
    await page.getByLabel('E-mail',{exact:true}).fill('admin@example.test');await page.getByRole('button',{name:'Enviar link de acesso',exact:true}).click();
    await page.getByRole('status').waitFor();
    const messages=await(await fetch('http://127.0.0.1:18107/messages')).json();
    await page.goto(messages.at(-1).body.match(/href="(http[^"\s]+#t=[a-f0-9]{64})"/)[1]);
    await page.getByRole('button',{name:'Entrar na administração',exact:true}).click();await page.waitForURL(/admin\.php/);
}
async function header(page){
    assert.equal(await page.locator('.cabecalho_admin .botao_voltar').getAttribute('href'),'./laboratorio.html');
    await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
    assert.equal(await page.locator('.cabecalho_admin').evaluate(e=>getComputedStyle(e).position),'fixed');
    assert.equal((await page.locator('.cabecalho_admin').boundingBox()).y,0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.evaluate(()=>scrollTo(0,0));
    const r=await page.locator('.cabecalho_admin').boundingBox(),main=await page.locator('main').boundingBox();assert.ok(main.y>=r.height);
}
async function main(){
    const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox']}),errors=[];
    try{
        const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
        const catalog=await context.newPage();catalog.on('pageerror',e=>errors.push(e.message));await catalog.goto(base+'/html/laboratorio.html');await catalog.waitForFunction(()=>window.baborace?.rpc.aberto);
        const pacote=id=>catalog.evaluate(id=>window.baborace.rpc.pedir('biblioteca','labirinto',{labirinto_id:id}),id);
        const frozen=await pacote(3),before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,11);
        assert.equal(frozen.objetos.find(o=>o.nome==='Chegada').profile.forma,'circulo');
        const arrival=Number(sql("SELECT id FROM objetos WHERE aparencia='chegada'")[0].id);
        sql(`UPDATE objetos SET perfil_fisico_id=(SELECT id FROM perfis_fisicos WHERE nome='Oficina: objetivo'),aparencia='padrao' WHERE id=${arrival}`);
        sql("DELETE FROM perfis_fisicos WHERE nome='Chegada: faixa quadriculada'");
        sql('ALTER TABLE objetos DROP COLUMN aparencia');sql('ALTER TABLE modelos_objetos_labirinto DROP COLUMN aparencia');
        sql('ALTER TABLE labirinto_objetos DROP CONSTRAINT ck_colocacao_dimensoes,DROP COLUMN largura,DROP COLUMN altura');
        sql("DELETE FROM schema_migrations WHERE versao='009_chegada_previa.sql'");migrar();
        assert.deepEqual(await pacote(3),frozen);assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
        const models=sql('SELECT * FROM objetos ORDER BY id');sql("DELETE FROM schema_migrations WHERE versao='009_chegada_previa.sql'");migrar();
        assert.deepEqual(sql('SELECT * FROM objetos ORDER BY id'),models);assert.deepEqual(await pacote(3),frozen);
        console.log('PASS: migration 009 installs from scratch, upgrades 008 and repeats without duplicates or changes to published geometry.');
        await login(page);
        for(const path of ['admin.php','admin_fisica.php','admin_editor.php','admin_labirintos.php?labirinto=3']){await page.goto(base+'/html/'+path);await header(page);}
        await page.waitForSelector('#mapa_previa > svg');assert.equal(await page.locator('#mapa_previa .desenho_chegada').count(),0);
        await page.locator('#copiar_labirinto>summary').click();
        const clone=acao(page,'clonar');await clone.locator('[name=nome]').fill('Oficina com chegadas '+Date.now());await clone.getByRole('button').click();await page.getByRole('status').waitFor();
        const id=Number(new URL(page.url()).searchParams.get('labirinto')),initial=contar(id),csrf=await page.locator('[name=csrf]').first().inputValue();
        await page.waitForSelector('#mapa_previa .desenho_chegada');
        const form=page.locator('#form_posicao');await form.locator('[name=objeto_id]').selectOption(String(arrival));
        for(const proporcao of ['1:1','2:1','3:1','4:1','1:2','1:3','1:4']){
            await form.locator('[name=proporcao]').selectOption(proporcao);
            assert.equal(await page.locator('[data-objeto=proposta] .desenho_chegada').count(),1);
            assert.ok(Number(await form.locator('[name=altura]').inputValue())<=15);
        }
        await form.locator('[name=proporcao]').selectOption('livre');await form.locator('[name=altura]').fill('4');
        assert.equal(await form.locator('[name=altura]').evaluate(e=>e.readOnly),false);
        await form.locator('[name=proporcao]').selectOption('3:1');await form.locator('[name=largura]').fill('0.6');
        assert.equal(await form.locator('[name=altura]').inputValue(),'0.2');
        await form.locator('[name=proporcao]').selectOption('4:1');await form.locator('[name=largura]').fill('12');
        assert.equal(await form.locator('[name=altura]').inputValue(),'3');assert.equal(await form.locator('[name=altura]').evaluate(e=>e.readOnly),true);
        await form.locator('[name=x]').fill('80');await form.locator('[name=y]').fill('20');await form.locator('[name=angulo]').fill('0.5');
        assert.equal(await page.locator('[data-objeto=proposta] .desenho_chegada').getAttribute('viewBox'),'0 0 12 3');
        assert.ok((await page.locator('[data-objeto=proposta]').getAttribute('transform')).startsWith('translate(80 80) rotate(-28.647'));
        assert.equal(contar(id),initial,'Preview must not write to the database.');
        await page.locator('#posicionamento').scrollIntoViewIfNeeded();await page.screenshot({path:'runtime/chegada-admin-desktop.png'});
        await form.getByRole('button').click();await page.getByRole('status').waitFor();
        const placed=Number(new URL(page.url()).searchParams.get('colocado'));assert.ok(placed);assert.equal(new URL(page.url()).hash,'#posicionamento');
        await page.waitForSelector(`#mapa_previa [data-objeto="-${placed}"] .desenho_chegada`);assert.equal(await page.locator('[data-objeto=proposta]').count(),0);
        assert.equal(contar(id),initial+1);
        assert.deepEqual(sql(`SELECT largura,altura,x,y,angulo FROM labirinto_objetos WHERE id=${placed}`)[0],{largura:'12',altura:'3',x:'80',y:'20',angulo:'0.5'});
        await form.locator('[name=objeto_id]').selectOption(String(arrival));await form.locator('[name=largura]').fill('2');await form.locator('[name=proporcao]').selectOption('1:4');
        assert.equal(await form.locator('[name=altura]').inputValue(),'8');
        await form.locator('[name=x]').fill('90');await form.locator('[name=y]').fill('20');await form.getByRole('button').click();await page.getByRole('status').waitFor();
        const second=Number(new URL(page.url()).searchParams.get('colocado'));
        assert.deepEqual(sql(`SELECT largura,altura FROM labirinto_objetos WHERE id IN (${placed},${second}) ORDER BY id`),[{largura:'12',altura:'3'},{largura:'2',altura:'8'}]);
        const invalid=await context.request.post(base+'/html/admin_labirintos.php',{form:{csrf,acao:'posicionar',labirinto_id:String(id),objeto_id:String(arrival),x:'80',y:'20',largura:'15',proporcao:'1:4'}});
        assert.equal(invalid.status(),422);assert.equal(contar(id),initial+2);
        const forbidden=await context.request.post(base+'/html/admin_labirintos.php',{form:{csrf:'invalid',acao:'posicionar',labirinto_id:String(id),objeto_id:String(arrival),x:'80',y:'20'}});assert.equal(forbidden.status(),403);
        console.log('PASS: model selection, numeric position/rotation, horizontal/vertical ratios and immediate preview; saving keeps independent placement dimensions and rejects invalid writes/CSRF.');
        const mobile=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});await mobile.addCookies(await context.cookies());const touch=await mobile.newPage();touch.on('pageerror',e=>errors.push(e.message));
        await touch.goto(base+`/html/admin_labirintos.php?labirinto=${id}#posicionamento`);await header(touch);
        await touch.locator('#form_posicao [name=objeto_id]').selectOption(String(arrival));
        await touch.locator('#mapa_previa').scrollIntoViewIfNeeded();
        const point=await touch.locator('#mapa_previa > svg').evaluate(svg=>{const p=svg.createSVGPoint();p.x=20;p.y=70;const q=p.matrixTransform(svg.getScreenCTM());return {x:q.x,y:q.y};});
        await touch.touchscreen.tap(point.x,point.y);
        assert.ok(Math.abs(Number(await touch.locator('[name=x]').inputValue())-20)<.7);assert.ok(Math.abs(Number(await touch.locator('[name=y]').inputValue())-30)<.7);
        assert.equal(await touch.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        await touch.screenshot({path:'runtime/chegada-admin-mobile.png'});
        await touch.getByRole('link',{name:'Voltar à escolha de labirintos'}).click();await touch.waitForURL('**/laboratorio.html');await touch.waitForSelector('[data-labirinto="1"]');await mobile.close();
        console.log('PASS: fixed admin header at 1440/320 px; touch positioning uses the map coordinates despite scaling/letterboxing; return opens the game lobby.');
        await page.goto(base+`/html/admin_labirintos.php?labirinto=${id}`);await acao(page,'publicar').getByRole('button').click();await page.getByRole('status').waitFor();
        const published=await pacote(id),p=published.objetos.find(o=>o.id===-placed);assert.equal(p.aparencia,'chegada');assert.equal(Number(p.profile.largura),12);assert.equal(Number(p.profile.altura),3);
        assert.equal(await page.locator('#form_posicao').count(),0);assert.deepEqual(await pacote(3),frozen);
        const immutable=await context.request.post(base+'/html/admin_labirintos.php',{form:{csrf,acao:'posicionar',labirinto_id:String(id),objeto_id:String(arrival),x:'80',y:'20'}});assert.equal(immutable.status(),422);
        await catalog.reload();await catalog.waitForSelector(`[data-labirinto="${id}"]`);
        const miniatura=catalog.locator('#labirintos>.cartao').filter({has:catalog.locator(`[data-labirinto="${id}"]`)});
        await miniatura.locator('.desenho_chegada').first().waitFor();
        const faixa=await miniatura.locator(`[data-objeto="-${second}"] .desenho_chegada`).boundingBox(),quadro=await miniatura.locator('.miniatura_labirinto>svg').boundingBox();
        assert.ok(faixa.width<quadro.width*.1&&faixa.height<quadro.height*.2,'Nested SVG must retain its physical size inside a lobby card.');
        await catalog.evaluate(async id=>{
            const b=window.baborace,pkg=await b.rpc.pedir('biblioteca','labirinto',{labirinto_id:id});
            b.visual.carregar(pkg,pkg.carrinhos[0].id);document.getElementById('lobby').hidden=true;document.getElementById('tela_jogo').hidden=false;b.visual.local();
        },id);
        assert.equal(await catalog.locator(`[data-corpo="-${placed}"] .desenho_chegada`).getAttribute('viewBox'),'0 0 12 3');
        const authoritative=await catalog.evaluate(async({id,placed})=>{
            const b=window.baborace,room=await b.rpc.pedir('sala','criar',{labirinto_id:id});
            const join=await b.rpc.pedir('sala','entrar',{instancia:room.id,carrinho_id:b.visual.carId,sessao:crypto.randomUUID()});
            window.chegadaJoin=join;return join;
        },{id,placed});
        const descriptors=authoritative.objetos;
        assert.ok(descriptors,'Shared room must return its physical descriptors.');
        const shape=descriptors.find(o=>o.id===-placed);assert.equal(shape.aparencia,'chegada');assert.equal(shape.perfil.largura,12);assert.equal(shape.perfil.altura,3);
        await catalog.evaluate(()=>{const b=window.baborace;b.visual.carregar(b.visual.pkg,b.visual.carId,window.chegadaJoin.objetos);b.visual.compartilhada(window.chegadaJoin);});
        assert.equal(await catalog.locator(`[data-corpo="-${placed}"] .desenho_chegada`).getAttribute('viewBox'),'0 0 12 3');
        await catalog.screenshot({path:'runtime/chegada-jogo.png'});
        await context.setOffline(true);await catalog.reload();await catalog.waitForFunction(()=>window.baborace?.rpc);
        const offline=await catalog.evaluate(async()=>typeof(await import('./chegada.js')).desenhoChegada);assert.equal(offline,'function');await context.setOffline(false);
        await page.goto(base+`/html/admin_labirintos.php?labirinto=${id}`);await page.locator('#copiar_labirinto>summary').click();await acao(page,'clonar').locator('[name=nome]').fill('Cópia preserva proporções '+Date.now());await acao(page,'clonar').getByRole('button').click();await page.getByRole('status').waitFor();
        const cloneId=Number(new URL(page.url()).searchParams.get('labirinto'));
        assert.deepEqual(sql(`SELECT largura,altura FROM labirinto_objetos WHERE labirinto_id=${cloneId} AND largura IS NOT NULL ORDER BY id`),[{largura:'12',altura:'3'},{largura:'2',altura:'8'}]);
        assert.deepEqual(errors,[]);
        console.log('PASS: publication, clone, original snapshot preservation, training/shared descriptors and renderer, and offline availability of the checkerboard.');
    }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
