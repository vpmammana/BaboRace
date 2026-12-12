const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,env=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'') && env,'Use an isolated test database.');
const compose=['compose','--env-file',env,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
const base='http://127.0.0.1:18106/baborace';
function php(code) {return execFileSync('docker',[...compose,'exec','-T','web','php'],{encoding:'utf8',input:`<?php ${code}`});}
function sql(statement) {
  const encoded=Buffer.from(statement).toString('base64');
  return JSON.parse(php(`require '/var/www/baborace/php/conexao.php'; $db=baborace_db(); $r=$db->query(base64_decode('${encoded}')); echo json_encode($r instanceof mysqli_result ? $r->fetch_all(MYSQLI_ASSOC) : ['ok'=>true]);`));
}
function mode(value) {
  assert.ok(['local','servidor'].includes(value));
  sql(`UPDATE configuracoes_fisica SET modo='${value}',revisao=revisao+1 WHERE id=1`);
  assert.equal(php("require '/var/www/baborace/php/fisica.php'; echo baborace_notifica_fisica() ? 'ok' : 'failed';"),'ok');
}
const ready=page=>page.waitForFunction(()=>window.bloco1 && controle.pronto_para_animar && controle.conectividade.emGrupo && controle.fisica.conectada);
const position=page=>page.evaluate(()=>({x:controle.central.posicao_percentual_x,y:controle.central.posicao_percentual_y}));
const remotes=page=>page.evaluate(()=>controle.objetos_remotos.map(o=>[o.id_usuario,o.posicao_percentual_x,o.posicao_percentual_y]));
const code=page=>page.evaluate(()=>controle.fisica.serializa(programa.style.principal));
async function program(page,commands) {
  await page.evaluate(commands=>{
    const root=programa.style.principal;
    for(const child of root.instrucoes)if(child.tipo!=='insercao')child.face.remove();
    root.instrucoes=[programa.style.ponto_de_insercao];root.indice_ponto_de_insercao=0;root.indice_ponto_de_blinking=1;
    for(const [tipo,valor]of commands){window.insere_bloco(root,tipo);const field=root.instrucoes[root.indice_ponto_de_insercao-1].edit_box;if(field)field.value=String(valor);}
    bloco1.monta_executavel(root);
  },commands);
}
async function loss(page,link) {
  link.drop=true;
  await page.context().setOffline(true);
  await page.waitForFunction(()=>controle.conectividade.estado==='espera');
  return page.evaluate(()=>controle.conectividade.fimEspera);
}
async function solo(page,deadline) {
  await page.getByRole('dialog',{name:'Conexão interrompida',exact:true}).waitFor({timeout:16000});
  assert.ok(await page.evaluate(()=>Date.now())>=deadline,'Solo was offered before the ten-second deadline.');
  await page.getByRole('button',{name:'Jogar sozinho',exact:true}).last().click();
  await page.waitForFunction(()=>controle.conectividade.estado==='solo' && !controle.conectividade.pausada);
}
async function recover(page,link) {link.drop=false;await page.context().setOffline(false);}
async function main(){
  const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const context=await browser.newContext({viewport:{width:1366,height:768}});
  const a=await context.newPage(),b=await browser.newPage();
  const link={drop:false,sent:[],received:[],hold:false,held:null};
  const errors=[];
  for(const page of[a,b]){page.on('pageerror',e=>errors.push(e.message));page.on('dialog',async d=>{errors.push(d.message());await d.dismiss();});}
  await a.routeWebSocket('**/ws',ws=>{
    const server=ws.connectToServer();
    ws.onMessage(data=>{
      const message=JSON.parse(String(data));link.sent.push(message);
      if(link.hold && message.tipo==='retomar'){link.hold=false;link.held=()=>server.send(data);return;}
      if(!link.drop)server.send(data);
    });
    server.onMessage(data=>{const msg=JSON.parse(String(data));link.received.push(msg);if(!link.drop)ws.send(data);});
  });
  try{
    mode('servidor');
    await a.goto(base+'/html/game.php?usuario=babolina2');await ready(a);
    await b.goto(base+'/html/game.php?usuario=babolina3');await ready(b);
    const id=await a.evaluate(()=>Number(controle.central.id_usuario));
    const online=()=>sql(`SELECT t.nome_on_line AS estado FROM registrados r JOIN tipos_operacoes_on_line t ON t.id_chave_tipo_operacao_on_line=r.id_on_line WHERE r.id_chave_registrado=${id}`)[0].estado;
    await program(a,[['loop']]);await a.waitForFunction(()=>config.em_execucao);
    const initialCode=await code(a);
    await a.evaluate(()=>conexao_socket.conn_websocket.close());
    await a.waitForFunction(()=>controle.conectividade.estado==='espera');
    assert.match(await a.locator('#texto_conexao').innerText(),/10 s/);
    assert.equal(await a.locator('#acao_conexao').isVisible(),false);
    await ready(a);
    assert.equal(await a.evaluate(()=>config.em_execucao),false);
    assert.deepEqual(await code(a),initialCode);
    assert.equal(await a.locator('#dialogo_conexao').isVisible(),false);
    console.log('PASS: brief Shared outage shows countdown, automatically rejoins within ten seconds, preserves code and never replays a loop.');

    // Keep the transport open but silently discard traffic: no close/offline event.
    await program(a,[['loop']]);await a.waitForFunction(()=>config.em_execucao);
    link.drop=true;const silentStart=Date.now();
    await a.waitForFunction(()=>controle.conectividade.estado==='espera',null,{timeout:6500});
    assert.ok(Date.now()-silentStart<6000,'Heartbeat did not detect an idle silent failure.');
    const deadline=await a.evaluate(()=>controle.conectividade.fimEspera);
    const frozen=await remotes(a),ownFrozen=await position(a);
    await a.waitForTimeout(8100);
    assert.equal(await a.locator('#dialogo_conexao').isVisible(),false);
    assert.equal(await a.locator('#acao_conexao').isVisible(),false);
    assert.deepEqual(await position(a),ownFrozen);
    assert.equal(await a.evaluate(()=>controle.conectividade.fimEspera),deadline,'Retries restarted the grace period.');
    await a.getByRole('dialog',{name:'Conexão interrompida',exact:true}).waitFor({timeout:4000});
    assert.ok(await a.evaluate(()=>Date.now())>=deadline);
    await a.getByRole('button',{name:'Continuar tentando',exact:true}).click();
    assert.equal(await a.evaluate(()=>controle.conectividade.estado),'espera');
    await a.locator('#acao_conexao').click();
    await a.screenshot({path:'runtime/conexao-perdida-desktop.png'});
    await a.getByRole('dialog').getByRole('button',{name:'Jogar sozinho',exact:true}).click();
    assert.equal(await a.evaluate(()=>controle.fisica.ativa),false);
    assert.deepEqual(await remotes(a),frozen);
    assert.equal(online(),'out','Solo retained a server membership.');
    await program(a,[['va_para_x',61],['va_para_y',90],['loop']]);
    await a.waitForFunction(()=>config.pc>=2 && config.em_execucao);
    assert.equal((await position(a)).x,61);
    assert.deepEqual(await remotes(a),frozen);
    const soloCode=await code(a),soloPosition=await position(a);
    // A moving remote must remain frozen on the disconnected screen.
    await program(b,[['va_para_x',40],['va_para_y',90],['Fx',100]]);
    const sinceRecovery=link.sent.length;
    await recover(a,link);
    await a.getByRole('dialog',{name:'Voltar ao jogo em grupo?',exact:true}).waitFor({timeout:10000});
    assert.equal(online(),'out','A return prompt claimed the car before consent.');
    const pc=await a.evaluate(()=>config.pc);
    await a.waitForTimeout(900);
    assert.equal(await a.evaluate(()=>config.pc),pc);
    assert.deepEqual(await position(a),soloPosition);
    assert.deepEqual(await remotes(a),frozen);
    await a.getByRole('button',{name:'Continuar sozinho',exact:true}).click();
    await a.waitForTimeout(2500);
    assert.equal(await a.locator('#dialogo_conexao').isVisible(),false);
    assert.equal(online(),'out');
    assert.ok(link.sent.slice(sinceRecovery).every(m=>['sonda','consulta_jogo'].includes(m.tipo)),'Solo sent positions/programs or joined without consent.');
    await a.locator('#acao_conexao').click();
    await a.getByRole('dialog').getByRole('button',{name:'Voltar ao grupo',exact:true}).click();
    await ready(a);await a.waitForFunction(()=>controle.fisica.estados.length>0);
    await a.waitForTimeout(250);
    assert.equal(await a.evaluate(()=>config.em_execucao),false);
    assert.deepEqual(await code(a),soloCode);
    assert.ok(Math.abs((await position(a)).x-soloPosition.x)>1,'Shared return retained the offline trajectory.');
    assert.ok(!link.sent.slice(sinceRecovery).some(m=>['pos','programa'].includes(m.tipo)),'Offline commands were replayed.');
    console.log('PASS: silent failure, full ten-second grace, repeated retries, explicit Solo, frozen ghost cars, consent before membership, decline/manual return, authoritative position and preserved editor.');

    mode('local');await a.waitForFunction(()=>!controle.fisica.ativa);
    await a.setViewportSize({width:390,height:844});
    await a.locator('#zoom_diminuir').click();
    await program(a,[['va_para_x',52],['va_para_y',90],['loop']]);
    await a.waitForFunction(()=>config.pc>=2 && config.em_execucao);
    const originalPosition=await position(a),originalCode=await code(a);
    const deadline2=await loss(a,link);
    await solo(a,deadline2);
    assert.equal(await a.evaluate(()=>config.em_execucao),true,'Original loop was discarded during Solo fallback.');
    const sinceOriginal=link.sent.length;
    await recover(a,link);await ready(a);
    assert.equal(await a.evaluate(()=>config.em_execucao),true);
    assert.deepEqual(await position(a),originalPosition);
    assert.deepEqual(await code(a),originalCode);
    assert.equal(await a.locator('#dialogo_conexao').isVisible(),false);
    assert.equal(await a.locator('#nivel_zoom').innerText(),'75%');
    assert.equal(link.sent.slice(sinceOriginal).filter(m=>m.tipo==='pos').length,1,'Original return must send just the current position, not a backlog.');
    console.log('PASS: Original offline fallback and automatic return preserve position, active loop, code and independent zoom, with one current position.');

    const deadline3=await loss(a,link);await solo(a,deadline3);
    mode('servidor');await b.waitForFunction(()=>controle.fisica.ativa);
    await recover(a,link);
    await a.getByRole('dialog',{name:'Voltar ao jogo em grupo?',exact:true}).waitFor();
    await a.screenshot({path:'runtime/conexao-retorno-mobile.png'});
    assert.equal(await a.evaluate(()=>controle.fisica.ativa),false,'A new global mode overrode local play without consent.');
    link.hold=true;
    await a.getByRole('dialog').getByRole('button',{name:'Voltar ao grupo',exact:true}).click();
    for(let i=0;i<40 && !link.held;i++)await a.waitForTimeout(50);
    assert.ok(link.held);mode('local');link.held();link.held=null;
    await ready(a);
    assert.ok(link.received.some(m=>m.tipo==='entrada_recusada' && m.motivo==='modo_alterado'));
    assert.equal(await a.evaluate(()=>controle.fisica.ativa),false);
    assert.equal(await a.evaluate(()=>config.em_execucao),true);
    assert.deepEqual(await code(a),originalCode);
    console.log('PASS: Original -> Shared requires consent; stale mode/epoch at join is rejected and re-evaluated without losing the local program.');

    // A second tab may share the browser cookie; its distinct page session still owns the car.
    mode('servidor');await a.waitForFunction(()=>controle.fisica.ativa);
    const deadline4=await loss(a,link);await solo(a,deadline4);
    await recover(a,link);
    await a.getByRole('dialog',{name:'Voltar ao jogo em grupo?',exact:true}).waitFor();
    await a.getByRole('button',{name:'Continuar sozinho',exact:true}).click();
    const other=await a.context().newPage();
    await other.goto(base+'/html/game.php?usuario=babolina2');await ready(other);
    const otherSession=await other.evaluate(()=>conexao_socket.sessao);
    await a.locator('#acao_conexao').click();
    await a.getByRole('dialog').getByRole('button',{name:'Voltar ao grupo',exact:true}).click();
    await a.getByRole('dialog',{name:'Carrinho ocupado',exact:true}).waitFor();
    await a.getByRole('button',{name:'Continuar sozinho',exact:true}).click();
    assert.equal(await other.evaluate(()=>conexao_socket.sessao),otherSession);
    assert.equal(await other.evaluate(()=>controle.conectividade.emGrupo),true);
    assert.equal(await a.evaluate(()=>controle.conectividade.estado),'solo');
    assert.deepEqual(await code(a),originalCode);
    link.drop=true;
    await a.context().setOffline(true);
    await a.evaluate(()=>usuarios.logout());
    assert.equal(await a.evaluate(()=>controle.conectividade.estado),'encerrado');
    assert.equal(await a.locator('#dialogo_conexao').isVisible(),false);
    await a.context().setOffline(false);await other.close();
    assert.deepEqual(errors,[]);
    console.log('PASS: occupied car in another tab is never taken over, editor survives, and offline logout stops retries without native alerts.');
  }catch(error){
    console.error('Connection diagnostic',await a.evaluate(()=>({estado:controle?.conectividade?.estado,texto:document.getElementById('texto_conexao')?.textContent,modal:document.getElementById('mensagem_conexao')?.textContent,physics:controle?.fisica?.ativa,executando:config?.em_execucao,conectada:controle?.fisica?.conectada,deadline:controle?.conectividade?.fimEspera,errors:[]})).catch(()=>null));
    console.error('Page errors',errors);await a.screenshot({path:'runtime/conexao-falha.png'}).catch(()=>{});throw error;
  }finally{for(const page of[a,b])await page.evaluate(()=>window.usuarios?.logout()).catch(()=>{});await browser.close();mode('local');}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
