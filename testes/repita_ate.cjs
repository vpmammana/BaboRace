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
const oldRpc=(p,acao,data,version=5)=>p.evaluate(async({acao,data,version})=>{const old=BaboPrograma.VERSAO_LINGUAGEM;BaboPrograma.VERSAO_LINGUAGEM=version;try{return await window.baborace.rpc.pedir('biblioteca',acao,data);}finally{BaboPrograma.VERSAO_LINGUAGEM=old;}},{acao,data,version});
const saved=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.editor.posicao);
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function leave(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function choose(p,id,param,name){
 const button=p.locator(`#${param}_${id} + .abrir_variaveis`);
 // After execution, the field may be above the viewport. Let the automatic
 // scroll dispatch before opening a popup that intentionally closes on scroll.
 await button.scrollIntoViewIfNeeded();await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await button.click();await p.getByRole('listbox',{name:'Variáveis disponíveis'}).getByRole('option',{name,exact:true}).click();
}
async function variable(p,name){await p.locator('#mostrar_variaveis').click();await p.locator('#criar_variavel').click();await p.getByLabel('Nome da variável',{exact:true}).fill(name);await p.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();await p.locator('#fechar_variaveis').click();}
async function run(p,key,expected){
 await p.locator('#executar').click();await p.waitForFunction(()=>document.getElementById('executar').textContent==='Interromper · Enter');
 await p.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
 assert.equal(await p.evaluate(key=>window.baborace.editor.valores[key],key),expected);
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page,pm;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,21);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,blocos:[{id:1,tipo:'se',esquerda:2,operador:'>',direita:1,blocos:[{id:2,tipo:'limpar_eventos'}]}],operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','publicar',{id:legacy.id,revisao:legacy.revisao,operacao:randomUUID()});
  sql("DELETE FROM parametros_comando WHERE tipo_codigo='repita_ate'");sql("DELETE FROM tipos_comando WHERE codigo='repita_ate'");
  sql("ALTER TABLE comparacoes_comando DROP CONSTRAINT ck_comparacao_tipo, ADD CONSTRAINT ck_comparacao_tipo CHECK (tipo_codigo='se')");
  sql("DELETE FROM schema_migrations WHERE versao='021_repita_ate.sql'");
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.deepEqual(sql("SELECT nome,composto FROM tipos_comando WHERE codigo='repita_ate'"),[{nome:'Repita até',composto:'1'}]);
  assert.deepEqual(sql("SELECT nome FROM parametros_comando WHERE tipo_codigo='repita_ate' ORDER BY nome"),[{nome:'direita'},{nome:'esquerda'}]);
  assert.deepEqual(await oldRpc(page,'ler',{id:legacy.id}),legacy);
  assert.deepEqual(sql(`SELECT tipo_codigo,operador FROM comparacoes_comando WHERE versao_id=${legacy.id}`),[{tipo_codigo:'se',operador:'>'}]);
  console.log('PASS: fresh DDL 021 and repeatable upgrade preserve earlier checksums, Se comparisons and immutable publications.');

  await page.locator('[data-labirinto="3"]').click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await ready(page);
  await page.evaluate(async()=>{const b=window.baborace;b.editor.carregar(await b.repo.novo(3));});
  await variable(page,'contador');await page.locator('#comandos [data-tipo=definir]').click();await page.locator('#comandos [data-tipo=repita_ate]').click();
  await variable(page,'limite');const keys=await page.evaluate(()=>Object.fromEntries(window.baborace.repo.doc.variaveis.map(v=>[v.nome,v.chave])));
  await page.locator('#comando_1 select').selectOption(keys.limite);await page.locator('#valor_1').fill('3');await choose(page,2,'direita','limite');
  assert.equal(await page.locator('#esquerda_2').inputValue(),'contador');assert.deepEqual(await page.locator('#comparacao_2 option').allTextContents(),['=','>','<']);
  await page.locator('.inserir[data-pai="2"][data-indice="0"]').click();await page.locator('#comandos [data-tipo=incrementar]').click();
  await page.locator('#comandos [data-tipo=se]').click();await page.locator('#comparacao_4').selectOption('>');await page.locator('#direita_4').fill('100');
  await page.locator('.inserir[data-pai="4"][data-indice="0"]').click();await page.locator('#comandos [data-tipo=sair_laco]').click();
  assert.equal(await page.locator('#comando_5 .nome_bloco').textContent(),'Saia do laço');
  await page.locator('.inserir[data-pai="0"][data-indice="2"]').click();await page.locator('#comandos [data-tipo=incrementar]').click();await page.locator('#valor_6').fill('10');
  await saved(page);let doc=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  assert.deepEqual(sql(`SELECT comando_chave,tipo_codigo,operador FROM comparacoes_comando WHERE versao_id=${doc.id} ORDER BY comando_chave`),[
   {comando_chave:'2',tipo_codigo:'repita_ate',operador:'='},{comando_chave:'4',tipo_codigo:'se',operador:'>'}]);
  assert.equal(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${doc.id} AND comando_chave=2`)[0].n,'2');
  assert.throws(()=>sql(`UPDATE comparacoes_comando SET tipo_codigo='se' WHERE versao_id=${doc.id} AND comando_chave=2`));
  assert.throws(()=>sql(`UPDATE comparacoes_comando SET operador='!' WHERE versao_id=${doc.id} AND comando_chave=2`));
  assert.equal(await page.locator('#comando_2').evaluate(e=>getComputedStyle(e).getPropertyValue('--espessura').trim()),'2px');
  assert.equal(await page.locator('#comandos [data-tipo=repita_ate] input, #comandos [data-tipo=repita_ate] select').count(),0);
  for(const [op,expected] of [['=',13],['>',14],['<',11]]){
   await page.locator('#comparacao_2').selectOption(op);await saved(page);await run(page,keys.contador,expected);
  }
  await page.locator('#comparacao_2').selectOption('=');await saved(page);doc=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:doc.id})).blocos,doc.blocos);
  for(const version of [1,2,3,4,5])for(const action of ['ler','salvar','publicar'])
   await assert.rejects(()=>oldRpc(page,action,{...doc,blocos:[],operacao:randomUUID()},version),/Atualizar aplicativo/);
  await run(page,keys.contador,13);await page.screenshot({path:'runtime/repita-ate-desktop.png'});
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  const publication=await rpc(page,'biblioteca','ler',{id:doc.id});
  await assert.rejects(()=>oldRpc(page,'criar',{labirinto_id:3,origem_id:doc.id,operacao:randomUUID()}),/Atualizar aplicativo/);
  await page.locator('#biblioteca_jogo').click();const card=page.locator(`[data-versao="${doc.id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.equal(await card.locator('[data-tipo=repita_ate]').count(),1);assert.equal(await card.locator('[data-tipo=sair_laco]').count(),1);
  assert.equal(await card.locator('input,select').count(),0);assert.match(await card.locator('[data-tipo=repita_ate]>.corpo_bloco>.linha_bloco').textContent(),/contador.*=.*limite/);
  await page.locator('#fechar_biblioteca').click();
  console.log('PASS: real editor, immediate variable dropdowns, all three post-test comparisons, nested break, normalized persistence, stale-client guards and read-only publication preview.');

  await leave(page);await page.locator('[data-labirinto="3"]').click();await page.locator('#criar_partida').click();await page.locator('[data-carrinho="1"]').first().click();await page.waitForFunction(()=>window.baborace.modo==='grupo');
  const otherContext=await browser.newContext(),other=await open(otherContext);other.on('pageerror',e=>errors.push(e.message));
  await other.locator('[data-labirinto="3"]').click();await other.locator('[data-carrinho="2"]').first().click();await other.waitForFunction(()=>window.baborace.modo==='grupo');
  await rpc(other,'sala','executar',{variaveis:[{chave:'n',nome:'n'}],blocos:[{id:1,tipo:'loop',blocos:[{id:2,tipo:'incrementar',destino:'n',valor:1}]}]});
  await run(page,keys.contador,13);await run(page,keys.contador,13);
  const forever={id:1,tipo:'repita_ate',esquerda:1,direita:2,blocos:[]};
  await rpc(page,'sala','executar',{variaveis:[],blocos:[forever]});
  const ticks=await other.evaluate(()=>window.baborace.editor.valores.n);await other.waitForFunction(n=>window.baborace.editor.valores.n>n+2,ticks);
  assert.equal(await page.locator('#executar').textContent(),'Interromper · Enter');await page.locator('#executar').click();await page.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
  await rpc(page,'sala','executar',{variaveis:[{chave:'n',nome:'n'}],blocos:[{id:1,tipo:'definir',destino:{sistema:'cronometro'},valor:0},
   {...forever,id:2,esquerda:{sistema:'cronometro'},operador:'>',direita:1},{id:3,tipo:'definir',destino:'n',valor:7}]});
  await page.waitForFunction(()=>window.baborace.editor.valores.n===7&&document.getElementById('executar').textContent==='Executar · Enter');
  assert.equal(await other.locator('#executar').textContent(),'Interromper · Enter');await rpc(other,'sala','parar');await leave(other);await otherContext.close();await leave(page);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);
  console.log('PASS: server matches browser, repeated runs, empty-body clock wait, interruptible infinite loop and another player continuing independently.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator('[data-labirinto="3"]').tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${doc.id}"] .carregar_programa`).tap();await ready(pm);await saved(pm);
  const copy=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(copy.id,doc.id);assert.deepEqual(copy.blocos,doc.blocos);
  for(const width of [320,390]){await pm.setViewportSize({width,height:844});await pm.locator('#comparacao_2').scrollIntoViewIfNeeded();
   assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=e.parentElement.clientWidth+1)));}
  await pm.locator('#direita_2').fill('3,5');await pm.locator('#comparacao_2').selectOption('>');await saved(pm);await run(pm,keys.contador,14);
  await choose(pm,2,'direita','limite');await pm.locator('#comparacao_2').selectOption('=');await saved(pm);
  await pm.locator('#direita_2').press('ArrowDown');assert.deepEqual(await pm.evaluate(()=>window.baborace.editor.cursor),{pai:0,indice:2});
  await pm.locator('#comparacao_2').scrollIntoViewIfNeeded();await pm.screenshot({path:'runtime/repita-ate-mobile.png'});
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.reload();await ready(pm);await run(pm,keys.contador,13);
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-29-publico'));
  await mobile.setOffline(false);await pm.waitForFunction(()=>window.baborace.rpc.aberto);
  await pm.locator('#comando_2').getByRole('button',{name:'Apagar Repita até',exact:true}).tap();await pm.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true}).getByRole('button',{name:'Apagar',exact:true}).tap();await saved(pm);
  assert.equal(sql(`SELECT COUNT(*) n FROM comparacoes_comando WHERE versao_id=${copy.id}`)[0].n,'0');
  assert.equal(sql(`SELECT COUNT(*) n FROM comandos_programa WHERE versao_id=${copy.id} AND chave IN (2,3,4,5)`)[0].n,'0');
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);assert.deepEqual(errors,[]);
  console.log('PASS: 320/390 px, decimal literal/reference switch, insertion cursor, cloned publication, offline execution and nested cascade deletion.');
 }catch(e){for(const [p,name] of [[page,'desktop'],[pm,'mobile']])if(p&&!p.isClosed())await p.screenshot({path:`runtime/repita-ate-falha-${name}.png`}).catch(()=>{});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
