const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const {testLoop}=require('./loop.cjs');
const project=process.env.BABORACE_TEST_PROJECT,env=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'') && env,'Use an isolated test database.');
const base='http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',env,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement) {
  const encoded=Buffer.from(statement).toString('base64');
  return JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{encoding:'utf8',input:
    `<?php require '/var/www/baborace/php/admin.php'; $db=baborace_db(); $r=$db->query(base64_decode('${encoded}')); echo json_encode($r instanceof mysqli_result ? $r->fetch_all(MYSQLI_ASSOC) : ['ok'=>true]);`}));
}
async function main() {
  assert.equal(Number(sql('SELECT COUNT(*) n FROM schema_migrations')[0].n),15);
  assert.equal(sql('SELECT modo FROM configuracoes_fisica')[0].modo,'local');
  sql("DELETE FROM admin_limites");
  sql("UPDATE admin_usuarios SET ativo=1,papel='admin' WHERE email='admin@example.test'");
  const before=sql('SELECT * FROM perfis_fisicos');
  execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT * FROM perfis_fisicos'),before,'Repeated migration overwrote profiles.');
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/google/chrome/chrome',headless:true,
    ignoreDefaultArgs:['--hide-scrollbars'],args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const admin=await browser.newPage(), a=await browser.newPage(), b=await browser.newPage();
  const errors=[];
  for (const page of [admin,a,b]) {
    page.on('pageerror',e=>errors.push(e.message));
    page.on('dialog',async d=>{errors.push(d.message());await d.dismiss();});
  }
  const ready=page=>page.waitForFunction(()=>window.bloco1 && controle.pronto_para_animar && conexao_socket.websocket_aberto && controle.fisica.conectada);
  const state=(page,id)=>page.evaluate(id=>controle.fisica.estados.at(-1)?.objetos.find(o=>o.id===id),id);
  async function mode(value) {
    await admin.goto(base+'/html/admin_fisica.php');
    await admin.locator('#modo_fisica').selectOption(value);
    await admin.getByRole('button',{name:'Salvar modo',exact:true}).click();
    await admin.getByRole('status').waitFor();
    for (const page of [a,b]) if (page.url().includes('game.php')) await page.waitForFunction(on=>controle.fisica.ativa===on,value==='servidor');
  }
  async function program(page,commands) {
    await page.evaluate(commands=>{
      const root=programa.style.principal;
      for (const command of root.instrucoes) if (command.tipo!=='insercao') command.face.remove();
      root.instrucoes=[programa.style.ponto_de_insercao];
      root.indice_ponto_de_insercao=0; root.indice_ponto_de_blinking=1;
      for (const [tipo,valor] of commands) {
        window.insere_bloco(root,tipo);
        const field=root.instrucoes[root.indice_ponto_de_insercao-1].edit_box;
        if (field) field.value=String(valor);
      }
      window.bloco1.monta_executavel(root);
    },commands);
  }
  async function finished(page) { await page.waitForFunction(()=>!config.em_execucao); }
  try {
    let response=await a.request.get(base+'/html/admin_fisica.php',{maxRedirects:0}); assert.equal(response.status(),303);
    response=await a.request.post(base+'/html/admin_fisica.php',{form:{acao:'modo',modo:'servidor'}}); assert.equal(response.status(),403);
    await admin.goto(base+'/html/admin_login.php');
    await admin.getByLabel('E-mail',{exact:true}).fill('admin@example.test');
    await admin.getByRole('button',{name:'Enviar link de acesso',exact:true}).click();
    await admin.getByRole('status').waitFor();
    const mail=await(await fetch('http://127.0.0.1:18107/messages')).json();
    const link=mail.at(-1).body.match(/href="(http[^"\s]+#t=[a-f0-9]{64})"/)[1];
    await admin.goto(link);
    await admin.getByRole('button',{name:'Entrar na administração',exact:true}).click();
    await admin.waitForURL('**/admin.php');
    await admin.goto(base+'/html/admin_fisica.php?perfil=1');
    await admin.locator('#perfil_amortecimento').fill('0');
    await admin.locator('#perfil_atrito').fill('0');
    await admin.locator('#perfil_elasticidade').fill('1');
    await admin.getByRole('button',{name:'Salvar perfil',exact:true}).click();
    await admin.getByRole('status').waitFor();
    const csrf=await admin.locator('input[name=csrf]').first().inputValue();
    response=await admin.request.post(base+'/html/admin_fisica.php',{form:{acao:'modo',modo:'servidor',revisao:'1',csrf:'bad'}});
    assert.equal(response.status(),403);
    response=await admin.request.post(base+'/html/admin_fisica.php',{form:{acao:'modo',modo:'servidor',revisao:'1',csrf}});
    assert.equal(response.status(),409);
    console.log('PASS: fresh/repeated DDL, administrator-only physics settings, CSRF and revision conflict.');

    await a.goto(base+'/html/game.php?usuario=babolina2'); await ready(a);
    await b.goto(base+'/html/game.php?usuario=babolina3'); await ready(b);
    const idA=await a.evaluate(()=>Number(controle.central.id_usuario)),idB=await b.evaluate(()=>Number(controle.central.id_usuario));
    await mode('servidor');
    for (const page of [a,b]) await page.waitForFunction(()=>controle.fisica.estados.length>=2);
    await program(a,[['va_para_x',35],['va_para_y',90]]); await finished(a);
    await program(b,[['va_para_x',45],['va_para_y',90]]); await finished(b);
    await program(a,[['Fx',1000]]); await finished(a);
    await b.waitForFunction(([x,y])=>{
      const s=controle.fisica.estados.at(-1)?.objetos;
      return s && Math.abs(s.find(o=>o.id===x).vx)<1 && s.find(o=>o.id===y).vx>5;
    },[idA,idB]);
    assert.ok((await state(a,idA)).x<(await state(b,idB)).x);
    const statesA=await a.evaluate(()=>controle.fisica.estados),statesB=await b.evaluate(()=>controle.fisica.estados);
    const common=statesA.findLast(s=>statesB.some(t=>t.sequencia===s.sequencia)); assert.ok(common);
    assert.deepEqual(common.objetos,statesB.find(s=>s.sequencia===common.sequencia).objetos);
    console.log('PASS: two players share identical snapshots and exchange momentum in a real car-to-car collision.');

    await a.bringToFront();
    const samples=await a.evaluate(id=>new Promise(resolve=>{
      const positions=[],start=performance.now(),remote=controle.objetos_remotos.find(o=>Number(o.id_usuario)===id);
      function sample(now){positions.push(remote.posicao_percentual_x);if(now-start<500)requestAnimationFrame(sample);else resolve(positions);}
      requestAnimationFrame(sample);
    }),idB);
    assert.ok(new Set(samples.map(x=>x.toFixed(3))).size>=15,'Remote rendering still jumps only once per network message.');
    assert.ok(samples.slice(1).every((x,i)=>Math.abs(x-samples[i])<1),'Remote movement has large visual jumps.');
    console.log('PASS: remote movement interpolates between network updates.');

    const old=await state(a,idA);
    await a.evaluate(id=>conexao_socket.conn_websocket.send(JSON.stringify({tipo:'pos',id_u:String(id),id_f:'1',x:99,y:99})),idA);
    await a.waitForTimeout(150);
    assert.equal((await state(a,idA)).salto,old.salto);
    assert.ok(Math.abs((await state(a,idA)).x-99)>10,'The server trusted a forged client position.');
    await a.evaluate(id=>conexao_socket.conn_websocket.send(JSON.stringify({tipo:'programa',id_u:String(id),blocos:[{id:0,tipo:'eval',valor:1}]})),idA);
    await a.getByRole('status').filter({hasText:'Comando não suportado'}).waitFor();
    console.log('PASS: client positions are ignored and invalid programs are rejected.');

    await admin.goto(base+'/html/admin_fisica.php');
    await admin.locator('#perfil_nome').fill('Triângulo de teste');
    await admin.locator('#perfil_forma').selectOption('poligono');
    await admin.locator('#perfil_pontos').fill('-0.5, -0.5\n0.5, -0.5\n0, 0.5');
    await admin.locator('input[name=rotacao]').check();
    await admin.getByRole('button',{name:'Salvar perfil',exact:true}).click(); await admin.getByRole('status').waitFor();
    const profileId=Number(sql("SELECT id FROM perfis_fisicos WHERE nome='Triângulo de teste'")[0].id);
    const objectId=Number(sql(`SELECT id_movel FROM registrados WHERE id_chave_registrado=${idA}`)[0].id_movel);
    const binding=admin.locator('.vinculo_fisico').filter({has:admin.locator(`input[name=movel_id][value="${objectId}"]`)});
    await binding.locator('select').selectOption(String(profileId)); await binding.getByRole('button').click();
    await admin.getByRole('status').waitFor();
    await a.waitForFunction(()=>controle.central.perfil_fisico?.forma==='poligono');
    const shape=await a.evaluate(()=>controle.central.perfil_fisico);
    await a.evaluate(async()=>{
      const car=controle.central,image=car.lista_de_fantasias[car.fantasia-1];
      image.src='../fantasias/parede_pequena.jpeg'; await image.decode(); car.aplica_medidas();
    });
    assert.deepEqual(await a.evaluate(()=>controle.central.perfil_fisico),shape);
    console.log('PASS: live polygon profile assignment; swapping the image preserves collision geometry and mass.');

    await a.setViewportSize({width:1366,height:768}); await testLoop(a,'servidor');
    await a.setViewportSize({width:390,height:844}); await testLoop(a,'servidor');

    await program(a,[['loop'],['Fx',1000]]);
    await a.waitForFunction(()=>config.em_execucao);
    await a.evaluate(id=>conexao_socket.conn_websocket.send(JSON.stringify({tipo:'programa',id_u:String(id),blocos:[{id:0,tipo:'eval',valor:1}]})),idA);
    await a.getByRole('status').filter({hasText:'Comando não suportado'}).waitFor();
    assert.equal(await a.evaluate(()=>config.em_execucao),true,'Rejected replacement hid the existing running program.');
    await a.evaluate(()=>{window.socketAntes=conexao_socket.conn_websocket;conexao_socket.conn_websocket.close();});
    await a.waitForFunction(()=>conexao_socket.conn_websocket!==window.socketAntes && conexao_socket.websocket_aberto && controle.fisica.conectada);
    assert.equal(await a.evaluate(()=>config.em_execucao),false);
    assert.ok(Math.abs((await state(a,idA)).vx)<.01);
    console.log('PASS: reconnect reauthenticates, restores shared state and does not replay the interrupted program.');

    await program(a,[['loop']]); await a.waitForFunction(()=>config.em_execucao);
    await mode('local');
    assert.equal(await a.evaluate(()=>config.em_execucao),false,'Mode switching left a loop running.');
    assert.equal(await a.evaluate(()=>controle.central.perfil_fisico),null);
    await testLoop(a,'local');
    await mode('servidor');
    await a.waitForFunction(()=>controle.fisica.estados.length>0);
    await a.setViewportSize({width:390,height:844}); await a.locator('#zoom_diminuir').click();
    assert.equal(await a.locator('#nivel_zoom').innerText(),'75%');
    await a.screenshot({path:'runtime/fisica-compartilhada-mobile.png'});
    await b.setViewportSize({width:1366,height:768}); await b.screenshot({path:'runtime/fisica-compartilhada-desktop.png'});
    console.log('PASS: original/shared mode switches live; camera and independent zoom work on mobile.');
    assert.deepEqual(errors,[]);
  } catch (error) {
    for (const [name,page] of [['a',a],['b',b]]) {
      console.log('Diagnostic '+name,await page.evaluate(()=>({status:document.getElementById('status_fisica')?.textContent,
        mode:window.controle?.fisica?.ativa,states:window.controle?.fisica?.estados.at(-1)?.objetos,
        errors:window.config?.em_execucao,profile:window.controle?.central?.perfil_fisico})).catch(()=>null));
      await page.screenshot({path:`runtime/fisica-falha-${name}.png`}).catch(()=>{});
    }
    console.log('Page errors:',errors);
    throw error;
  } finally {
    for (const page of [a,b]) await page.evaluate(()=>window.usuarios?.logout()).catch(()=>{});
    sql("UPDATE configuracoes_fisica SET modo='local',revisao=revisao+1 WHERE id=1");
    sql("UPDATE moveis SET perfil_fisico_id=1 WHERE perfil_fisico_id IN (SELECT id FROM perfis_fisicos WHERE nome='Triângulo de teste')");
    sql("DELETE FROM perfis_fisicos WHERE nome='Triângulo de teste'");
    const original=before.find(p=>Number(p.id)===1);
    sql(`UPDATE perfis_fisicos SET amortecimento=${Number(original.amortecimento)},atrito=${Number(original.atrito)},elasticidade=${Number(original.elasticidade)} WHERE id=1`);
    await browser.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
