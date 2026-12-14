const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function php(code){return execFileSync('docker',[...compose,'exec','-T','web','php'],{input:'<?php require "/var/www/baborace/php/labirintos.php"; $db=baborace_db(); '+code,encoding:'utf8'});}
function sql(statement){return JSON.parse(php(`$r=$db->query(base64_decode('${Buffer.from(statement).toString('base64')}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`));}
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const oldRpc=(p,acao,data,version=3)=>p.evaluate(async({acao,data,version})=>{const old=BaboPrograma.VERSAO_LINGUAGEM;BaboPrograma.VERSAO_LINGUAGEM=version;try{return await window.baborace.rpc.pedir('biblioteca',acao,data);}finally{BaboPrograma.VERSAO_LINGUAGEM=old;}},{acao,data,version});
const saved=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.editor.posicao);
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function leave(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function program(p,blocos){await p.evaluate(blocos=>{const b=window.baborace;b.repo.doc.blocos=blocos;b.repo.doc.variaveis=[];b.repo.mudou();b.editor.carregar(b.repo.doc);},blocos);await saved(p);}
async function run(p,text='Chegou!',y=7){
 await p.locator('#executar').click();await p.waitForFunction(()=>document.getElementById('executar').textContent==='Interromper · Enter');
 await p.waitForFunction(({text,y})=>document.getElementById('executar').textContent==='Executar · Enter'&&
  Math.abs(window.baborace.editor.posicao.y-y)<.01&&document.querySelector(`[data-fala="${window.baborace.carro}"]`)?.textContent===text,{text,y});
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page,pm;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,20);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,blocos:[{id:1,tipo:'mostrar_texto',texto:'Programa anterior'}],operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','publicar',{id:legacy.id,revisao:legacy.revisao,operacao:randomUUID()});
  sql("DELETE FROM tipos_comando WHERE codigo='limpar_eventos'");sql("DELETE FROM schema_migrations WHERE versao='016_limpar_eventos.sql'");
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.deepEqual(sql("SELECT nome,composto FROM tipos_comando WHERE codigo='limpar_eventos'"),[{nome:'Limpar eventos',composto:'0'}]);
  assert.deepEqual(await oldRpc(page,'ler',{id:legacy.id}),legacy);
  console.log('PASS: fresh DDL 016, repeatable upgrade from 015, old publication/checksums preserved and language-3 access to old programs.');
  const fixture=JSON.parse(php(`$db->begin_transaction();
   $db->query("INSERT INTO labirintos (nome,arquivo,sha256,origem_id) SELECT 'Teste Limpar eventos',arquivo,sha256,id FROM labirintos WHERE id=3");$id=$db->insert_id;
   $db->query("INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo) SELECT $id,id,10,7,0 FROM objetos WHERE nome='Chegada' ORDER BY id LIMIT 1");$object=$db->insert_id;
   lab_snapshot($db,$id);
   $db->query("UPDATE perfis_labirinto SET forma='retangulo',largura=2,altura=2,massa=1,amortecimento=0,atrito=0,elasticidade=1,rotacao=0,vertices=NULL WHERE labirinto_id=$id");
   $db->query("UPDATE carrinhos_labirinto SET x=CASE carrinho_id WHEN 1 THEN 20 ELSE 70 END,y=CASE carrinho_id WHEN 1 THEN 90 ELSE 30+5*carrinho_id END WHERE labirinto_id=$id");
   $db->query("UPDATE labirintos SET publicado=1 WHERE id=$id");$db->commit();echo json_encode(['id'=>$id,'object'=>$object]);`));
  const goal={tipo:'objeto',id:fixture.object},nodes=[{id:1,tipo:'va_para_x',valor:10},{id:2,tipo:'va_para_y',valor:90},{id:3,tipo:'limpar_eventos'},
   {id:4,tipo:'se_tocar',alvo:goal,blocos:[{id:5,tipo:'mostrar_texto',texto:'Prematura'},{id:6,tipo:'parar'}]},
   {id:7,tipo:'va_para_y',valor:7},{id:8,tipo:'va_para_x',valor:20},
   {id:9,tipo:'se_tocar',alvo:goal,blocos:[{id:10,tipo:'mostrar_texto',texto:'Chegou!'},{id:11,tipo:'parar'}]}];
  await page.reload();await page.locator(`[data-labirinto="${fixture.id}"]`).click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await ready(page);
  await program(page,nodes.filter(n=>n.tipo!=='limpar_eventos'));await run(page);await run(page,'Prematura',90);
  await page.locator('.inserir[data-pai="0"][data-indice="2"]').click();await page.locator('#comandos [data-tipo=limpar_eventos]').click();await saved(page);
  assert.equal(await page.locator('#comandos [data-tipo=limpar_eventos] input, #programa [data-tipo=limpar_eventos] input, #programa [data-tipo=limpar_eventos] select').count(),0);
  const doc=await page.evaluate(()=>structuredClone(window.baborace.repo.doc)),clean=doc.blocos[2];assert.equal(clean.tipo,'limpar_eventos');
  assert.deepEqual(sql(`SELECT chave,pai_chave,ordem FROM comandos_programa WHERE versao_id=${doc.id} AND tipo_codigo='limpar_eventos'`),[{chave:String(clean.id),pai_chave:'0',ordem:'2'}]);
  assert.equal(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${doc.id} AND comando_chave=${clean.id}`)[0].n,'0');
  for(const version of [1,2,3])for(const action of ['ler','salvar','publicar'])
   await assert.rejects(()=>oldRpc(page,action,{...doc,blocos:[],operacao:randomUUID()},version),/Atualizar aplicativo/);
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:doc.id})).blocos,doc.blocos);
  await run(page);await run(page);await page.screenshot({path:'runtime/limpar-eventos-desktop.png'});
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');const publication=await rpc(page,'biblioteca','ler',{id:doc.id});
  await assert.rejects(()=>oldRpc(page,'criar',{labirinto_id:fixture.id,origem_id:doc.id,operacao:randomUUID()}),/Atualizar aplicativo/);
  await page.locator('#biblioteca_jogo').click();const card=page.locator(`[data-versao="${doc.id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.equal(await card.locator('[data-tipo=limpar_eventos] .nome_bloco').textContent(),'Limpar eventos');assert.equal(await card.locator('input,select').count(),0);await page.locator('#fechar_biblioteca').click();
  console.log('PASS: real browser reproduces the second-run failure; inserting Limpar eventos via palette resolves it, saves without operands, publishes/previews and rejects stale-client edits.');
  await leave(page);await page.locator(`[data-labirinto="${fixture.id}"]`).click();await page.locator('#criar_partida').click();await page.locator('[data-carrinho="1"]').first().click();await page.waitForFunction(()=>window.baborace.modo==='grupo');
  const otherContext=await browser.newContext(),other=await open(otherContext);other.on('pageerror',e=>errors.push(e.message));
  await other.locator(`[data-labirinto="${fixture.id}"]`).click();await other.locator('[data-carrinho="2"]').first().click();await other.waitForFunction(()=>window.baborace.modo==='grupo');
  await rpc(other,'sala','executar',{variaveis:[{chave:'n',nome:'conservar'}],blocos:[{id:1,tipo:'definir',destino:'n',valor:123},{id:2,tipo:'mostrar_texto',texto:'Outro carro'}]});
  await run(page);await run(page);assert.equal(await other.evaluate(()=>window.baborace.editor.valores.n),123);
  assert.equal(await other.locator('[data-fala="2"]').textContent(),'Outro carro');assert.equal(await other.locator('[data-fala="1"]').textContent(),'Chegou!');
  await leave(other);await otherContext.close();await leave(page);assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);
  console.log('PASS: shared server completes two executions with another player present, preserves the other player’s state and shows the correct arrival remotely.');
  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator(`[data-labirinto="${fixture.id}"]`).tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${doc.id}"] .carregar_programa`).tap();await ready(pm);await saved(pm);
  const copy=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(copy.id,doc.id);assert.deepEqual(copy.blocos,doc.blocos);
  for(const width of [320,390]){await pm.setViewportSize({width,height:844});await pm.locator('#programa [data-tipo=limpar_eventos]').scrollIntoViewIfNeeded();
   assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=e.parentElement.clientWidth+1)));}
  await pm.screenshot({path:'runtime/limpar-eventos-mobile.png'});
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.reload();await ready(pm);await run(pm);await run(pm);
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-28-publico'));await mobile.setOffline(false);await pm.waitForFunction(()=>window.baborace.rpc.aberto);
  await pm.getByRole('button',{name:'Apagar Limpar eventos',exact:true}).tap();await pm.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true}).getByRole('button',{name:'Apagar',exact:true}).tap();await saved(pm);
  assert.equal(sql(`SELECT COUNT(*) n FROM comandos_programa WHERE versao_id=${copy.id} AND tipo_codigo='limpar_eventos'`)[0].n,'0');
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);assert.deepEqual(errors,[]);
  console.log('PASS: 320/390 px, public clone, two offline executions, current PWA, confirmed deletion and immutable publication.');
 }catch(e){for(const [p,name] of [[page,'desktop'],[pm,'mobile']])if(p&&!p.isClosed())await p.screenshot({path:`runtime/limpar-eventos-falha-${name}.png`}).catch(()=>{});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
