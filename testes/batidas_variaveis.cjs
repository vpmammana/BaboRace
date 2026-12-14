const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function php(code){return execFileSync('docker',[...compose,'exec','-T','web','php'],{input:'<?php require "/var/www/baborace/php/labirintos.php"; $db=baborace_db(); '+code,encoding:'utf8'});}
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(php(`$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`));}
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const settled=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.editor.posicao);
const count=p=>p.evaluate(()=>window.baborace.editor.posicao.batidas_parede);
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function exitGame(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function layout(p){
 const result=await p.evaluate(()=>{
  const bar=document.getElementById('barra_superior').getBoundingClientRect(),actions=[...document.querySelectorAll('#acoes_jogo button,#acoes_jogo input')];
  return {overflow:document.documentElement.scrollWidth>innerWidth,controls:actions.every(e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.y>=bar.y&&r.bottom<=bar.bottom;}),
   templates:[...document.querySelectorAll('#comandos button')].every(e=>e.querySelector('.nome_bloco')&&e.querySelector('.corpo_bloco')&&!e.querySelector('input,select')&&e.getBoundingClientRect().height>=44)};
 });assert.deepEqual(result,{overflow:false,controls:true,templates:true});
}
async function main(){
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,18);
  sql("DELETE FROM variaveis_sistema WHERE codigo='batidas_parede'");sql("DELETE FROM schema_migrations WHERE versao IN ('011_batidas_parede.sql','013_variaveis_sistema_definiveis.sql')");
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.equal(sql("SELECT nome FROM variaveis_sistema WHERE codigo='batidas_parede'")[0].nome,'batidas na parede');
  const fixture=JSON.parse(php(`$db->begin_transaction();
   $db->query("INSERT INTO labirintos (nome,arquivo,sha256,origem_id) SELECT 'Teste de batidas',arquivo,sha256,id FROM labirintos WHERE id=3");$id=$db->insert_id;
   $db->query("INSERT INTO paredes_labirinto (labirinto_id,ordem,esquerda,topo,direita,baixo) VALUES ($id,0,50,0,52,100)");lab_snapshot($db,$id);
   $db->query("UPDATE perfis_labirinto SET forma='retangulo',largura=2,altura=2,massa=1,amortecimento=0,atrito=0,elasticidade=0,rotacao=0,vertices=NULL WHERE labirinto_id=$id");
   $db->query("UPDATE carrinhos_labirinto SET x=CASE carrinho_id WHEN 1 THEN 44 ELSE 80 END,y=10*carrinho_id WHERE labirinto_id=$id");
   $db->query("UPDATE labirintos SET publicado=1 WHERE id=$id");$db->commit();echo json_encode(['id'=>$id]);`));
  await page.reload();await page.locator(`[data-labirinto="${fixture.id}"]`).click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await ready(page);
  await layout(page);assert.equal(await page.locator('#variaveis').isVisible(),false);assert.equal(await count(page),0);
  assert.equal(await page.locator('#comandos .template_comando').count(),17);
  await page.locator('#mostrar_variaveis').focus();await page.keyboard.press('Space');assert.equal(await page.locator('#chips .chip_sistema').count(),4);
  assert.equal(await page.locator('#chips .chip_sistema input,#chips .chip_sistema button').count(),0);
  await page.locator('#criar_variavel').click();await page.getByLabel('Nome da variável',{exact:true}).fill('1inválida');await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();
  assert.equal(await page.locator('#aviso_variaveis').isVisible(),true);assert.match(await page.locator('#aviso_variaveis').innerText(),/inválido/);
  await page.locator('#criar_variavel').click();await page.getByLabel('Nome da variável',{exact:true}).fill('leitura');await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();
  assert.equal(await page.locator('#variaveis').isVisible(),true);await page.locator('#fechar_variaveis').click();
  for(const tipo of ['Fx','delay','definir'])await page.locator(`#comandos [data-tipo="${tipo}"]`).click();
  await page.locator('#valor_1').fill('5000');await page.locator('#valor_2').fill('3');
  await page.locator('#valor_3').locator('..').locator('.abrir_variaveis').click();
  await page.getByRole('listbox',{name:'Variáveis disponíveis'}).getByRole('option',{name:'batidas na parede',exact:true}).click();await settled(page);
  const saved=await page.evaluate(()=>structuredClone(window.baborace.repo.doc)),key=saved.variaveis[0].chave;
  assert.deepEqual(sql(`SELECT sistema_codigo FROM argumentos_comando WHERE versao_id=${saved.id} AND comando_chave=3 AND parametro='valor'`),[{sistema_codigo:'batidas_parede'}]);
  for(const tipo of ['definir','incrementar','multiplicar'])await assert.rejects(()=>rpc(page,'biblioteca','salvar',{...saved,blocos:[{id:1,tipo,destino:'batidas_parede',valor:8}],operacao:randomUUID()}),/destino/);
  await page.locator('#executar').click();await page.locator('#mostrar_variaveis').click();
  await page.waitForFunction(k=>window.baborace.editor.valores[k]===1&&document.getElementById('executar').textContent==='Executar · Enter',key);
  assert.equal(await page.locator('#chips [data-sistema=batidas_parede]').textContent(),'1');
  await page.screenshot({path:'runtime/batidas-modal-desktop.png'});await page.keyboard.press('Escape');
  assert.equal(await page.locator('#variaveis').isVisible(),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'mostrar_variaveis');
  assert.equal(await page.locator('#dialogo[open]').count(),0);
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  const publication=await rpc(page,'biblioteca','ler',{id:saved.id});await page.locator('#biblioteca_jogo').click();
  await page.locator(`[data-versao="${saved.id}"] .previa_programa[data-pronto=true]`).waitFor();assert.match(await page.locator(`[data-versao="${saved.id}"]`).innerText(),/batidas na parede/);await page.locator('#fechar_biblioteca').click();
  await page.screenshot({path:'runtime/batidas-barra-desktop.png'});
  // Falling back to solo keeps the last authoritative snapshot's runtime count.
  await page.evaluate(()=>window.baborace.visual.local({solo:true}));assert.equal(await count(page),1);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:saved.id}),publication);
  console.log('PASS: DDL 011 upgrade/idempotence; compact templates; nested variable creation; real wall counter continues with Variables open; normalized read-only reference and immutable publication.');

  await exitGame(page);const room=await rpc(page,'sala','criar',{labirinto_id:fixture.id});
  const otherContext=await browser.newContext(),other=await open(otherContext);other.on('pageerror',e=>errors.push(e.message));await other.locator(`[data-labirinto="${fixture.id}"]`).click();
  await page.locator(`[data-instancia="${room.id}"][data-carrinho="1"]`).click();await other.locator(`[data-instancia="${room.id}"][data-carrinho="2"]`).click();
  await page.waitForFunction(()=>window.baborace.modo==='grupo'&&window.baborace.editor.posicao?.batidas_parede===0);
  await page.locator('#executar').click();await page.locator('#mostrar_variaveis').click();await page.waitForFunction(k=>window.baborace.editor.valores[k]===1,key);
  assert.equal(await count(page),1);assert.equal(await count(other),0);
  await rpc(other,'sala','executar',{variaveis:[{chave:'n',nome:'leitura'}],blocos:[{id:1,tipo:'definir',destino:'n',valor:{sistema:'batidas_parede'}}],batidas_parede:999});
  await other.waitForFunction(()=>window.baborace.editor.valores.n===0);await page.locator('#fechar_variaveis').click();
  await exitGame(other);await otherContext.close();await page.locator('#mostrar_variaveis').click();
  await page.evaluate(()=>window.baborace.rpc.dispatchEvent(new CustomEvent('mensagem',{detail:{tipo:'sala_encerrada',motivo:'Partida encerrada para teste.'}})));
  await page.getByRole('dialog',{name:'Partida encerrada',exact:true}).getByRole('button',{name:'Escolher outra partida',exact:true}).click();
  await page.waitForFunction(()=>window.baborace.modo==='lobby');assert.equal(await page.locator('#variaveis').isVisible(),false);
  console.log('PASS: shared server owns each car counter; another car stays at zero and forged client values are ignored.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true}),pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator(`[data-labirinto="${fixture.id}"]`).tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${saved.id}"] .carregar_programa`).tap();await ready(pm);
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]){await pm.setViewportSize(viewport);await layout(pm);}
  await pm.setViewportSize({width:320,height:700});await pm.locator('#comandos button').last().scrollIntoViewIfNeeded();
  await pm.locator('#mostrar_variaveis').tap();const rect=await pm.locator('#variaveis').boundingBox();assert.ok(rect.x>=0&&rect.x+rect.width<=320&&rect.y>=0&&rect.y+rect.height<=700);
  await pm.locator('#criar_variavel').tap();await pm.getByLabel('Nome da variável',{exact:true}).fill('nova');await pm.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).tap();
  await pm.getByRole('button',{name:'Excluir variável nova',exact:true}).tap();await pm.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true}).getByRole('button',{name:'Apagar',exact:true}).tap();
  assert.equal(await pm.getByRole('button',{name:'Excluir variável nova',exact:true}).count(),0);await pm.locator('#fechar_variaveis').tap();await settled(pm);
  await pm.evaluate(()=>navigator.serviceWorker.ready);await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);await mobile.setOffline(true);await pm.reload();await ready(pm);
  assert.equal(await count(pm),0);assert.equal(await pm.locator('#valor_3').inputValue(),'batidas na parede');
  await pm.locator('#executar').tap();await pm.locator('#mostrar_variaveis').tap();await pm.waitForFunction(k=>window.baborace.editor.valores[k]===1,key);await layout(pm);
  await pm.screenshot({path:'runtime/batidas-modal-mobile-offline.png'});await pm.locator('#fechar_variaveis').tap();await pm.screenshot({path:'runtime/batidas-barra-mobile.png'});
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-27-publico'));assert.deepEqual(errors,[]);
  console.log('PASS: Variables remains visible after palette scrolling at 320/390 px and landscape; touch creation/deletion, offline reload/execution, current PWA, and live modal values.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/batidas-falha.png'});throw e;}
 finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
