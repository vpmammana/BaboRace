const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement){
 const code=`<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();try{$r=$db->query(base64_decode('${Buffer.from(statement).toString('base64')}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);}catch(Throwable $e){echo json_encode(['erro'=>$e->getMessage()]);}`;
 const result=JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{input:code,encoding:'utf8'}));if(result.erro)throw Error(result.erro);return result;
}
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const oldRpc=(p,acao,data,version=4)=>p.evaluate(async({acao,data,version})=>{const old=BaboPrograma.VERSAO_LINGUAGEM;BaboPrograma.VERSAO_LINGUAGEM=version;try{return await window.baborace.rpc.pedir('biblioteca',acao,data);}finally{BaboPrograma.VERSAO_LINGUAGEM=old;}},{acao,data,version});
const saved=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.editor.posicao);
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function leave(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function source(p,id,name){await p.locator(`#comando_${id} > .corpo_bloco > .linha_bloco .abrir_variaveis`).click();await p.getByRole('listbox',{name:'Variáveis disponíveis'}).getByRole('option',{name,exact:true}).click();}
async function run(p,keys){
 await p.locator('#executar').click();await p.waitForFunction(()=>document.getElementById('executar').textContent==='Interromper · Enter');
 await p.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
 const result=await p.evaluate(()=>({values:window.baborace.editor.valores,x:window.baborace.editor.posicao.x}));
 assert.deepEqual(result.values,{[keys.vezes]:2,[keys.soma]:2,[keys.decimal]:Math.trunc(result.x),[keys.negativo]:-2});
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page,pm;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,22);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,blocos:[{id:1,tipo:'definir',destino:'n',valor:7}],variaveis:[{chave:'n',nome:'n'}],operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','publicar',{id:legacy.id,revisao:legacy.revisao,operacao:randomUUID()});
  sql("DELETE FROM parametros_comando WHERE tipo_codigo='inteiro'");sql("DELETE FROM tipos_comando WHERE codigo='inteiro'");sql("DELETE FROM schema_migrations WHERE versao='020_comando_inteiro.sql'");
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.deepEqual(sql("SELECT nome,composto FROM tipos_comando WHERE codigo='inteiro'"),[{nome:'Inteiro',composto:'0'}]);
  assert.deepEqual(sql("SELECT nome FROM parametros_comando WHERE tipo_codigo='inteiro' ORDER BY nome"),[{nome:'destino'},{nome:'valor'}]);
  for(const version of [1,2,3,4])assert.deepEqual(await oldRpc(page,'ler',{id:legacy.id},version),legacy);
  console.log('PASS: fresh DDL 020, repeatable upgrade, unchanged earlier checksums/publication and old-client access to old programs.');

  await page.locator('[data-labirinto="3"]').click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await ready(page);
  await page.evaluate(async()=>{const b=window.baborace;b.editor.carregar(await b.repo.novo(3));});
  await page.locator('#comandos [data-tipo=inteiro]').click();assert.equal(await page.locator('#programa [data-tipo=inteiro]').count(),0);
  assert.match(await page.locator('#aviso').textContent(),/Crie uma variável/);
  await page.locator('#mostrar_variaveis').click();
  for(const name of ['vezes','soma','decimal','negativo']){
   await page.locator('#criar_variavel').click();await page.getByLabel('Nome da variável',{exact:true}).fill(name);
   await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();
  }
  await page.locator('#fechar_variaveis').click();
  const keys=await page.evaluate(()=>Object.fromEntries(window.baborace.repo.doc.variaveis.map(v=>[v.nome,v.chave])));
  for(const tipo of ['definir','inteiro','inteiro','repeticao'])await page.locator(`#comandos [data-tipo=${tipo}]`).click();
  await page.locator('.inserir[data-pai="4"][data-indice="0"]').click();await page.locator('#comandos [data-tipo=incrementar]').click();
  await page.locator('.inserir[data-pai="0"][data-indice="4"]').click();await page.locator('#comandos [data-tipo=inteiro]').click();
  for(const [id,name] of [[1,'decimal'],[2,'negativo'],[3,'vezes'],[5,'soma'],[6,'decimal']])await page.locator(`#comando_${id} select[aria-label="Variável de destino"]`).selectOption(keys[name]);
  await page.locator('#valor_1').fill('-2,8');await source(page,2,'decimal');await page.locator('#valor_3').fill('2,8');await source(page,4,'vezes');await source(page,6,'posição X');await saved(page);
  let doc=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:doc.id})).blocos,doc.blocos);
  assert.equal(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${doc.id} AND tipo_codigo='inteiro'`)[0].n,'6');
  assert.equal(await page.locator('#programa [data-tipo=inteiro] select option[value^="sistema:"]').count(),0);
  assert.equal(await page.locator('#comandos [data-tipo=inteiro] input').count(),0);
  assert.match(await page.locator('#comandos [data-tipo=repeticao]').getAttribute('title'),/inteiro de 0 a 100/);
  // A fractional count must explain the requirement and preserve the last saved program.
  await page.locator('#valor_4').fill('2,8');await page.locator('#executar').click();
  await page.waitForFunction(()=>document.getElementById('aviso').textContent.includes('Repetições: use um número inteiro de 0 a 100.'));
  assert.equal(await page.locator('#executar').textContent(),'Executar · Enter');assert.deepEqual((await rpc(page,'biblioteca','ler',{id:doc.id})).blocos,doc.blocos);
  await source(page,4,'vezes');await saved(page);doc=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  for(const version of [1,2,3,4])for(const action of ['ler','salvar','publicar'])
   await assert.rejects(()=>oldRpc(page,action,{...doc,blocos:[],operacao:randomUUID()},version),/Atualizar aplicativo/);
  await assert.rejects(()=>rpc(page,'biblioteca','salvar',{...doc,blocos:[{id:1,tipo:'inteiro',destino:{sistema:'posicao_x'},valor:2.8}],operacao:randomUUID()}),/variável de destino/);
  assert.throws(()=>sql(`UPDATE argumentos_comando SET variavel_chave=NULL,sistema_codigo='batidas_parede' WHERE versao_id=${doc.id} AND comando_chave=2 AND parametro='destino'`));
  await run(page,keys);await run(page,keys);await page.screenshot({path:'runtime/inteiro-desktop.png'});
  console.log('PASS: palette/comboboxes accept comma decimals and user/system sources; explicit Repete validation, normalized save, stale-client guards and two browser executions.');

  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  const publication=await rpc(page,'biblioteca','ler',{id:doc.id});
  await assert.rejects(()=>oldRpc(page,'criar',{labirinto_id:3,origem_id:doc.id,operacao:randomUUID()}),/Atualizar aplicativo/);
  await page.locator('#biblioteca_jogo').click();const card=page.locator(`[data-versao="${doc.id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.equal(await card.locator('[data-tipo=inteiro]').count(),3);assert.equal(await card.locator('input,select').count(),0);await page.locator('#fechar_biblioteca').click();
  await leave(page);await page.locator('[data-labirinto="3"]').click();await page.locator('#criar_partida').click();await page.locator('[data-carrinho="1"]').first().click();await page.waitForFunction(()=>window.baborace.modo==='grupo');
  await run(page,keys);await run(page,keys);
  // A fractional variable must also be diagnosed when the server reaches Repete.
  await rpc(page,'sala','executar',{variaveis:[{chave:'n',nome:'n'}],blocos:[{id:1,tipo:'definir',destino:'n',valor:2.8},{id:2,tipo:'repeticao',valor:{variavel:'n'},blocos:[]}]});
  await page.waitForFunction(()=>document.getElementById('aviso').textContent.includes('Repetições: use um número inteiro de 0 a 100.'));
  await leave(page);assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);
  console.log('PASS: immutable publication/preview, server conversion and repeated execution; dynamic fractional Repete gives the same error.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator('[data-labirinto="3"]').tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${doc.id}"] .carregar_programa`).tap();await ready(pm);await saved(pm);
  const copy=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(copy.id,doc.id);assert.deepEqual(copy.blocos,doc.blocos);
  for(const width of [320,390]){await pm.setViewportSize({width,height:844});await pm.locator('#comando_2').scrollIntoViewIfNeeded();
   assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=e.parentElement.clientWidth+1)));}
  // A selected variable can still be replaced by a literal in the same field.
  await pm.locator('#valor_2').fill('-2.8');await saved(pm);assert.equal((await rpc(pm,'biblioteca','ler',{id:copy.id})).blocos[1].valor,-2.8);
  await source(pm,2,'decimal');await saved(pm);await pm.screenshot({path:'runtime/inteiro-mobile.png'});
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.reload();await ready(pm);await run(pm,keys);
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-30-publico'));
  await mobile.setOffline(false);await pm.waitForFunction(()=>window.baborace.rpc.aberto);
  await pm.locator('#comando_2').getByRole('button',{name:'Apagar Inteiro',exact:true}).tap();await pm.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true}).getByRole('button',{name:'Apagar',exact:true}).tap();await saved(pm);
  assert.equal(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${copy.id} AND comando_chave=2`)[0].n,'0');
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);assert.deepEqual(errors,[]);
  console.log('PASS: 320/390 px, clone, switching reference/literal, offline PWA execution and cascade deletion; publication unchanged.');
 }catch(e){for(const [p,name] of [[page,'desktop'],[pm,'mobile']])if(p&&!p.isClosed())await p.screenshot({path:`runtime/inteiro-falha-${name}.png`}).catch(()=>{});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
