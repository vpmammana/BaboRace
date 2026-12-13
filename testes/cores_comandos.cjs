const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{input:`<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`,encoding:'utf8'}));}
const migrate=()=>execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
const config=async()=>await(await fetch(base+'/html/configuracoes_editor.php')).json();
const ready=page=>page.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.visual.world);
const flag=(page,value)=>page.waitForFunction(value=>document.getElementById('programa').dataset.corDaInstanciaDoComando===String(value),value);
const settled=page=>page.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
function luminance(color){return color.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
async function colors(page,colored){
  const result=await page.locator('#programa .bloco').evaluateAll(blocks=>blocks.map(b=>{
    const style=getComputedStyle(b.querySelector(':scope>.corpo_bloco')),name=getComputedStyle(b.querySelector(':scope>.nome_bloco'));
    return {tipo:b.dataset.tipo,bg:style.backgroundColor,fg:style.color,name:name.backgroundColor,
      fields:[...b.querySelectorAll(':scope>.corpo_bloco>.linha_bloco input,:scope>.corpo_bloco>.linha_bloco select,:scope>.corpo_bloco>.linha_bloco button')].map(e=>{const s=getComputedStyle(e);return {bg:s.backgroundColor,fg:s.color};})};
  }));
  assert.ok(result.length>=14);
  for(const b of result){assert.equal(b.bg,colored?b.name:'rgb(28, 58, 98)',b.tipo);assert.ok(contrast(b.fg,b.bg)>=4.5,b.tipo+' label contrast');for(const c of b.fields)assert.ok(contrast(c.fg,c.bg)>=4.5,b.tipo+' field contrast');}
  return result;
}
async function main(){
  assert.equal((await config()).cor_da_instancia_do_comando,true);
  const previous=sql("SELECT versao,checksum FROM schema_migrations WHERE versao<>'006_cores_comandos.sql' ORDER BY versao");
  const programs=sql('SELECT * FROM versoes_programa ORDER BY id'),camera=sql('SELECT * FROM configuracoes_camera');
  sql('DROP TABLE configuracoes_editor');sql("DELETE FROM schema_migrations WHERE versao='006_cores_comandos.sql'");migrate();
  assert.deepEqual(sql("SELECT versao,checksum FROM schema_migrations WHERE versao<>'006_cores_comandos.sql' ORDER BY versao"),previous);
  assert.deepEqual(sql('SELECT * FROM versoes_programa ORDER BY id'),programs);assert.deepEqual(sql('SELECT * FROM configuracoes_camera'),camera);
  assert.deepEqual(await config(),{cor_da_instancia_do_comando:true,revisao:1});
  console.log('PASS: fresh schema and upgrade from 005 enable full block colors by default, preserving prior migrations, programs and camera settings.');

  const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const adminContext=await browser.newContext(),admin=await adminContext.newPage();
    const gameContext=await browser.newContext({viewport:{width:1440,height:900}}),game=await gameContext.newPage(),errors=[];
    for(const page of [admin,game])page.on('pageerror',e=>errors.push(e.message));
    assert.equal((await adminContext.request.get(base+'/html/admin_editor.php',{maxRedirects:0})).status(),303);
    assert.equal((await adminContext.request.post(base+'/html/admin_editor.php',{form:{cor_da_instancia_do_comando:'0',revisao:'1'}})).status(),403);
    assert.equal((await adminContext.request.post(base+'/html/configuracoes_editor.php',{form:{cor_da_instancia_do_comando:'0'}})).status(),405);
    sql('DELETE FROM admin_limites');await fetch('http://127.0.0.1:18107/messages',{method:'DELETE'});
    await admin.goto(base+'/html/admin_login.php');await admin.getByLabel('E-mail',{exact:true}).fill('admin@example.test');
    await admin.getByRole('button',{name:'Enviar link de acesso',exact:true}).click();await admin.getByRole('status').waitFor();
    const mails=await(await fetch('http://127.0.0.1:18107/messages')).json(),link=mails.at(-1).body.match(/href="(http[^"\s]+#t=[a-f0-9]{64})"/)[1];
    await admin.goto(link);await admin.getByRole('button',{name:'Entrar na administração',exact:true}).click();await admin.waitForURL('**/admin.php');
    await admin.getByRole('link',{name:'Aparência da Programação',exact:true}).click();
    assert.equal(await admin.locator('#cor_da_instancia_do_comando').isChecked(),true);
    const token=await admin.locator('[name=csrf]').inputValue();
    assert.equal((await adminContext.request.post(base+'/html/admin_editor.php',{form:{csrf:'invalid',revisao:'1'}})).status(),403);
    for(const value of ['banana','2','-1'])assert.equal((await adminContext.request.post(base+'/html/admin_editor.php',{form:{csrf:token,revisao:'1',cor_da_instancia_do_comando:value}})).status(),422);

    await game.goto(base+'/html/laboratorio.html?labirinto=3&treino=1&carrinho=1');await ready(game);await flag(game,true);
    await game.locator('#mostrar_variaveis').click();await game.locator('#criar_variavel').click();await game.getByLabel('Nome da variável',{exact:true}).fill('contador');
    await game.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();await game.locator('#fechar_variaveis').click();
    const types=await game.locator('#comandos button').evaluateAll(bs=>bs.map(b=>b.dataset.tipo));
    for(const tipo of types)await game.locator(`#comandos [data-tipo="${tipo}"]`).click();
    await game.locator('#programa [data-tipo="repeticao"] > .corpo_bloco > .sequencia_programa > .ponto_insercao > .inserir').first().click();
    await game.locator('#comandos [data-tipo="Fx"]').click();
    await game.locator('#programa [data-tipo="loop"] > .corpo_bloco > .sequencia_programa > .ponto_insercao > .inserir').first().click();
    await game.locator('#comandos [data-tipo="va_para_x"]').click();await game.locator('#comandos [data-tipo="definir"]').click();
    await settled(game);await colors(game,true);
    await game.evaluate(()=>{document.getElementById('painel_programa').scrollTop=0;});await game.screenshot({path:'runtime/cores-comandos-desktop.png'});
    await game.locator('#valor_1').focus();
    const saved=await game.evaluate(()=>{window.campoAntes=document.activeElement;window.paginaAntes=crypto.randomUUID();return {pagina:window.paginaAntes,blocos:window.baborace.repo.doc.blocos,cursor:window.baborace.editor.cursor,zoom:window.baborace.visual.zoom};});
    await admin.locator('#cor_da_instancia_do_comando').uncheck();await admin.getByRole('button',{name:'Salvar aparência',exact:true}).click();await admin.getByRole('status').waitFor();
    await flag(game,false);await colors(game,false);
    assert.equal(await game.evaluate(()=>document.activeElement===window.campoAntes&&window.campoAntes.isConnected),true);
    assert.deepEqual(await game.evaluate(()=>({pagina:window.paginaAntes,blocos:window.baborace.repo.doc.blocos,cursor:window.baborace.editor.cursor,zoom:window.baborace.visual.zoom})),saved);
    const off=await config();assert.equal(off.cor_da_instancia_do_comando,false);
    assert.equal((await adminContext.request.post(base+'/html/admin_editor.php',{form:{csrf:token,revisao:'1',cor_da_instancia_do_comando:'1'}})).status(),409);
    migrate();assert.deepEqual(await config(),off);
    console.log('PASS: admin authentication/CSRF/validation and revision conflicts protect the flag; WebSocket recolors every nested type without reloading, changing the program, focus, cursor or zoom.');

    await game.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));
    await gameContext.setOffline(true);await game.reload();await ready(game);await flag(game,false);
    await admin.locator('#cor_da_instancia_do_comando').check();await admin.getByRole('button',{name:'Salvar aparência',exact:true}).click();await admin.getByRole('status').waitFor();
    await gameContext.setOffline(false);await flag(game,true);assert.deepEqual(await game.evaluate(()=>window.baborace.repo.doc.blocos),saved.blocos);
    // Simulate a committed change whose internal notification was lost.
    sql('UPDATE configuracoes_editor SET cor_da_instancia_do_comando=0,revisao=revisao+1 WHERE id=1');await flag(game,false);
    await admin.reload();await admin.locator('#cor_da_instancia_do_comando').check();await admin.getByRole('button',{name:'Salvar aparência',exact:true}).click();await flag(game,true);
    await game.evaluate(old=>window.baborace.editor.configurar(old),off);await flag(game,true);
    await colors(game,true);
    const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const phone=await mobile.newPage();phone.on('pageerror',e=>errors.push(e.message));await phone.goto(base+'/html/laboratorio.html?labirinto=3&treino=1&carrinho=1');await ready(phone);
    await phone.locator('#comandos [data-tipo="Fx"]').tap();await phone.locator('#comandos [data-tipo="repeticao"]').tap();
    await phone.locator('#programa [data-tipo="repeticao"] > .corpo_bloco > .sequencia_programa > .ponto_insercao > .inserir').first().tap();
    await phone.locator('#comandos [data-tipo="va_para_x"]').tap();
    await phone.evaluate(()=>document.getElementById('painel_programa').scrollTop=250);
    await phone.screenshot({path:'runtime/cores-comandos-mobile.png'});
    assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const visible=await phone.locator('#programa .bloco').evaluateAll(bs=>bs.every(b=>getComputedStyle(b.querySelector(':scope>.corpo_bloco')).backgroundColor===getComputedStyle(b.querySelector(':scope>.nome_bloco')).backgroundColor));assert.equal(visible,true);
    await admin.setViewportSize({width:390,height:844});assert.equal(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await admin.screenshot({path:'runtime/cores-comandos-admin.png',fullPage:true});
    assert.deepEqual(errors,[]);
    console.log('PASS: dark text and controls meet 4.5:1 contrast, touch works on mobile, false survives offline reload, reconnect applies the latest revision and missed notifications recover.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
