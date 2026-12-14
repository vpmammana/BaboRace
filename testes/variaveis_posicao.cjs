const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{
 input:`<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();try{$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);}catch(Throwable $e){echo json_encode(['erro'=>$e->getMessage()]);}`,encoding:'utf8'}));}
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const settled=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.visual.world&&!!window.baborace.editor.posicao);
const pos=p=>p.evaluate(()=>{const s=window.baborace.editor.posicao;return {x:s.x,y:s.y};});
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);await p.locator('[data-labirinto="3"]').waitFor();return p;}
async function choose(p,field,name){await p.locator(field).locator('..').locator('.abrir_variaveis').click();await p.getByRole('listbox',{name:'Variáveis disponíveis'}).getByRole('option',{name,exact:true}).click();}
async function exitGame(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function main(){
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let page;const errors=[];
 try{
  const a=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(a);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,20);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:2,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,variaveis:[{chave:'n',nome:'anterior'}],blocos:[{id:1,tipo:'definir',destino:'n',valor:7}],operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','publicar',{id:legacy.id,revisao:legacy.revisao,operacao:randomUUID()});
  // Recreate 007 before any system references exist in this isolated suite.
  const down=sql("ALTER TABLE argumentos_comando DROP FOREIGN KEY fk_destino_sistema_definivel, DROP COLUMN exige_definivel, DROP FOREIGN KEY fk_argumento_sistema, DROP CONSTRAINT ck_argumento_valor, DROP COLUMN sistema_codigo, ADD CONSTRAINT ck_argumento_valor CHECK ((literal IS NOT NULL AND variavel_chave IS NULL AND parametro IN ('valor','esquerda','direita')) OR (literal IS NULL AND variavel_chave IS NOT NULL))");assert.equal(down.erro,undefined);
  sql('DROP TABLE variaveis_sistema');sql("DELETE FROM schema_migrations WHERE versao IN ('008_variaveis_posicao.sql','011_batidas_parede.sql','013_variaveis_sistema_definiveis.sql','015_texto_cronometro.sql')");
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);assert.deepEqual(await rpc(page,'biblioteca','ler',{id:legacy.id}),legacy);
  assert.deepEqual(sql('SELECT codigo FROM variaveis_sistema ORDER BY codigo'),[{codigo:'batidas_parede'},{codigo:'cronometro'},{codigo:'posicao_x'},{codigo:'posicao_y'}]);
  console.log('PASS: fresh DDL 008 and 007→008 upgrade preserve existing publications and prior migration checksums; catalog has the position variables and wall counter.');

  await page.locator('[data-labirinto="3"]').click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await ready(page);await settled(page);
  assert.equal(await page.locator('#chips .chip_sistema').count(),4);assert.equal(await page.locator('#chips .chip_sistema button,#chips .chip_sistema input').count(),0);
  assert.deepEqual(await page.locator('#chips .chip_sistema output').evaluateAll(xs=>xs.map(e=>e.getAttribute('aria-live'))),['off','off','off','off']);
  assert.deepEqual(await page.evaluate(()=>window.baborace.repo.doc.variaveis),[]);
  const initial=await pos(page);assert.ok(initial.x>0&&initial.y>0);await page.locator('#zoom_mais').click();assert.deepEqual(await pos(page),initial);
  await page.locator('#comandos [data-tipo=se]').click();await choose(page,'#esquerda_1','posição X');await choose(page,'#direita_1','posição X');
  await page.locator('.inserir[data-pai="1"][data-indice="0"]').click();await page.locator('#comandos [data-tipo=Fx]').click();await choose(page,'#valor_2','posição Y');
  await page.locator('#comandos [data-tipo=Fy]').click();await choose(page,'#valor_3','posição X');await settled(page);
  const saved=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.deepEqual(saved.variaveis,[]);
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:saved.id})).blocos,saved.blocos);
  const operands=sql(`SELECT parametro,literal,variavel_chave,sistema_codigo FROM argumentos_comando WHERE versao_id=${saved.id} ORDER BY comando_chave,parametro`);
  assert.equal(operands.length,4);assert.ok(operands.every(v=>v.literal===null&&v.variavel_chave===null&&['posicao_x','posicao_y'].includes(v.sistema_codigo)));
  assert.equal(Number(sql(`SELECT COUNT(*) n FROM variaveis_programa WHERE versao_id=${saved.id}`)[0].n),0);
  assert.ok(sql(`UPDATE argumentos_comando SET literal=1 WHERE versao_id=${saved.id}`).erro);
  assert.ok(sql(`UPDATE argumentos_comando SET variavel_chave=NULL,sistema_codigo='posicao_x' WHERE versao_id=${legacy.id} AND parametro='destino'`).erro);
  assert.ok(sql("DELETE FROM variaveis_sistema WHERE codigo='posicao_x'").erro);
  for(const tipo of ['definir','incrementar','multiplicar'])await assert.rejects(()=>rpc(page,'biblioteca','salvar',{...saved,blocos:[{id:1,tipo,destino:'posicao_x',valor:0}],operacao:randomUUID()}),/variável de destino/);
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  const publication=await rpc(page,'biblioteca','ler',{id:saved.id});
  await page.locator('#executar').click();await page.waitForFunction(()=>!window.baborace.visual.world.actors.get(window.baborace.carro).program);
  const after=await pos(page);assert.notDeepEqual(after,initial);
  await page.waitForFunction(previous=>{const s=window.baborace.editor.posicao;return s.x!==previous.x||s.y!==previous.y;},after);
  const check=await page.evaluate(()=>{const b=window.baborace,p=b.editor.posicao,s=b.visual.lastStates.get(b.carro);return {same:p.x===s.x&&p.y===s.y,dirty:b.repo.doc.dirty,values:[...document.querySelectorAll('#chips output[data-sistema]')].map(e=>e.textContent)};});
  assert.equal(check.same,true);assert.equal(check.dirty,false);assert.ok(check.values.every(s=>s!=='—'));
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:saved.id}),publication);
  await page.locator('#biblioteca_jogo').click();const card=page.locator(`[data-versao="${saved.id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.match(await card.innerText(),/posição X \(carrinho\)/);assert.match(await card.innerText(),/posição Y \(carrinho\)/);await page.locator('#fechar_biblioteca').click();
  await page.screenshot({path:'runtime/posicao-desktop.png'});
  console.log('PASS: permanent read-only chips exist with zero declarations, remain independent of zoom, update after execution stops and never autosave current coordinates; normalized references, immutable publications and SQL guards pass.');

  await exitGame(page);const room=await rpc(page,'sala','criar',{labirinto_id:3});
  const b=await browser.newContext({viewport:{width:1280,height:900}}),other=await open(b);other.on('pageerror',e=>errors.push(e.message));await other.locator('[data-labirinto="3"]').click();
  await page.locator(`[data-instancia="${room.id}"][data-carrinho="1"]`).click();await other.locator(`[data-instancia="${room.id}"][data-carrinho="2"]`).click();
  for(const p of [page,other])await p.waitForFunction(()=>window.baborace.modo==='grupo'&&!!window.baborace.editor.posicao);
  const positions=await Promise.all([pos(page),pos(other)]);assert.notDeepEqual(positions[0],positions[1]);
  const read={variaveis:[{chave:'a',nome:'leitura X'},{chave:'b',nome:'leitura Y'}],blocos:[{id:1,tipo:'definir',destino:'a',valor:{sistema:'posicao_x'}},{id:2,tipo:'definir',destino:'b',valor:{sistema:'posicao_y'}}],posicao_x:999,posicao_y:999};
  await Promise.all([rpc(page,'sala','executar',read),rpc(other,'sala','executar',read)]);
  for(const [i,p] of [page,other].entries()){
   await p.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter'&&window.baborace.editor.valores.b!==undefined);
   const values=await p.evaluate(()=>window.baborace.editor.valores);assert.ok(Math.abs(values.a-positions[i].x)<.0001&&Math.abs(values.b-positions[i].y)<.0001);
  }
  await exitGame(other);await b.close();await exitGame(page);
  console.log('PASS: identical programs on two shared cars read their own authoritative positions; client-supplied coordinate values are ignored.');

  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator('[data-labirinto="3"]').tap();await pm.locator('#treinar').tap();await pm.locator('#dialogo_acoes button').first().tap();await ready(pm);
  await pm.locator('#comandos [data-tipo=Fx]').tap();await choose(pm,'#valor_1','posição Y');await settled(pm);
  await pm.locator('#mostrar_variaveis').click();await pm.locator('#criar_variavel').click();await pm.getByLabel('Nome da variável',{exact:true}).fill('minha variável');await pm.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();await pm.locator('#fechar_variaveis').click();
  await pm.locator('#comandos [data-tipo=definir]').tap();
  assert.deepEqual(await pm.locator('#comando_2 select option').allTextContents(),['minha variável','batidas na parede (carrinho)','cronômetro (s) (carrinho)']);await settled(pm);
  await pm.evaluate(()=>navigator.serviceWorker.ready);await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.reload();await ready(pm);
  assert.equal(await pm.locator('#chips .chip_sistema').count(),4);assert.equal(await pm.locator('#valor_1').inputValue(),'posição Y');
  const offline=await pos(pm);await pm.locator('#executar').tap();await pm.waitForFunction(p=>window.baborace.editor.posicao.x!==p.x,offline);
  await pm.locator('#mostrar_variaveis').tap();await pm.getByRole('button',{name:'Excluir variável minha variável',exact:true}).tap();assert.match(await pm.locator('#aviso').innerText(),/variável está em uso/);
  await pm.setViewportSize({width:320,height:700});assert.equal(await pm.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await pm.locator('#chips output[data-sistema=posicao_y]').scrollIntoViewIfNeeded();await pm.screenshot({path:'runtime/posicao-mobile-offline.png'});
  await mobile.setOffline(false);await settled(pm);assert.deepEqual(errors,[]);
  console.log('PASS: mobile and offline reload preserve permanent positions and references; arithmetic destinations only contain user variables and the viewport does not overflow.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/posicao-falha.png'});throw e;}
 finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
