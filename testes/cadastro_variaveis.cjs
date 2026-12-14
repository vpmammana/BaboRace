const assert=require('node:assert/strict'),{chromium}=require('playwright');
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(process.env.BABORACE_TEST_PROJECT||''),'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.repo.doc);
const saved=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const count=p=>p.evaluate(()=>window.baborace.repo.doc.variaveis.length);
async function create(p,nome){
 await p.locator('#criar_variavel').click();await p.getByLabel('Nome da variável',{exact:true}).fill(nome);
 await p.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();
 await p.waitForFunction(()=>!document.getElementById('dialogo').open);
}
async function program(p,blocos,variaveis){
 await p.evaluate(({blocos,variaveis})=>{const b=window.baborace;Object.assign(b.repo.doc,{blocos,variaveis});b.repo.mudou();b.editor.carregar(b.repo.doc);},{blocos,variaveis});await saved(p);
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/html/laboratorio.html?labirinto=3&treino=1&carrinho=1');await ready(page);
  const variables=['repeticao','forçay','forca','offset'].map((nome,i)=>({chave:'v'+i,nome}));
  await program(page,[{id:1,tipo:'Fx',valor:10},{id:2,tipo:'mostrar_texto',texto:'Mensagem de teste'}],variables);
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  const id=await page.evaluate(()=>window.baborace.repo.doc.id),publication=await rpc(page,'biblioteca','ler',{id});
  // Reproduce the report: clear a numeric operand in the just-published program,
  // then create the variable needed to complete that operand.
  await page.locator('#valor_1').fill('');await page.locator('#mostrar_variaveis').click();await create(page,'teste');
  assert.equal(await count(page),5);assert.equal(await page.locator('#chips .chip:not(.chip_sistema)').filter({hasText:'teste'}).count(),1);
  assert.equal(await page.locator('#aviso_variaveis').isVisible(),false);
  assert.equal(await page.evaluate(()=>window.baborace.repo.doc.blocos[0].valor),null,'Creation must not silently repair or replace the command.');
  await assert.rejects(()=>page.evaluate(()=>window.baborace.repo.salvar()),/número válido/);
  const local=await page.evaluate(async()=>{const {localLer}=await import('./cliente_rpc.js');return localLer('doc:'+window.baborace.repo.doc.localId);});
  assert.equal(local.variaveis.length,5);assert.equal(local.blocos[0].valor,null);assert.equal(local.dirty,true);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id}),publication);
  await create(page,'teste');assert.equal(await count(page),5);assert.match(await page.locator('#aviso_variaveis').textContent(),/nomes.*diferentes/);
  await create(page,'123');assert.equal(await count(page),5);assert.match(await page.locator('#aviso_variaveis').textContent(),/Nome ou identificador/);
  await create(page,'outra');assert.equal(await count(page),6);assert.equal(await page.locator('#aviso_variaveis').isVisible(),false);
  await page.locator('#fechar_variaveis').click();await page.locator('#comando_1 .abrir_variaveis').click();await page.getByRole('option',{name:'teste',exact:true}).click();await saved(page);
  const draft=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(draft.id,id);assert.equal(draft.origem_id,id);
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:draft.id})).variaveis,draft.variaveis.slice().sort((a,b)=>a.chave.localeCompare(b.chave)));
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id}),publication);
  console.log('PASS: creating a variable works with an unfinished operand after publication; it immediately enters the dropdown, local recovery retains the unfinished edit, complete validation still protects SQL, and the original publication is unchanged.');

  await page.locator('#executar').click();await page.waitForFunction(()=>document.querySelector('[data-fala="1"]').textContent==='Mensagem de teste');
  await page.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
  await page.getByLabel('Texto acima do carrinho').fill('');await saved(page);
  assert.equal((await rpc(page,'biblioteca','ler',{id:draft.id})).blocos[1].texto,'');
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  await page.locator('#executar').click();await page.waitForFunction(()=>document.querySelector('[data-fala="1"]').hidden);
  assert.equal(await page.locator('[data-fala="1"]').textContent(),'');assert.deepEqual(await rpc(page,'biblioteca','ler',{id}),publication);
  await page.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
  console.log('PASS: clearing Mostre texto through the edit box saves and publishes an empty literal; executing it removes the previous balloon.');

  // Limits apply to declarations only, even with an out-of-range command.
  const all=[...draft.variaveis,...Array.from({length:25},(_,i)=>({chave:'extra'+i,nome:'extra '+i}))];
  await program(page,[{id:1,tipo:'Fx',valor:10},{id:2,tipo:'mostrar_texto',texto:''}],all);
  await page.locator('#valor_1').fill('10001');await page.locator('#mostrar_variaveis').click();await create(page,'última');assert.equal(await count(page),32);
  await create(page,'excedente');assert.equal(await count(page),32);assert.match(await page.locator('#aviso_variaveis').textContent(),/máximo 32/);
  assert.equal(await page.locator('#chips .chip_sistema').count(),4);
  for(const width of [320,390]){
   await page.setViewportSize({width,height:700});
   assert.ok(await page.locator('#variaveis').evaluate(d=>d.scrollHeight>d.clientHeight&&getComputedStyle(d).overflowY==='auto'));
   await page.locator('#criar_variavel').scrollIntoViewIfNeeded();assert.ok(await page.locator('#variaveis').evaluate(d=>d.scrollTop>0));
  }
  await page.screenshot({path:'runtime/cadastro-variaveis-32-mobile.png'});await page.locator('#fechar_variaveis').click();await page.locator('#valor_1').fill('0');await saved(page);
  console.log('PASS: invalid names, duplicates and the 32-variable limit are still enforced; four system chips do not consume that limit; the modal scrolls on 320/390 px screens.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true}),pm=await mobile.newPage();pm.on('pageerror',e=>errors.push(e.message));
  await pm.goto(base+'/html/laboratorio.html?labirinto=3&treino=1&carrinho=1');await ready(pm);
  await pm.locator('#comandos [data-tipo=Fx]').tap();await pm.locator('#valor_1').fill('');await pm.locator('#mostrar_variaveis').tap();await create(pm,'toque');assert.equal(await count(pm),1);
  await pm.locator('#fechar_variaveis').tap();await pm.locator('#comando_1 .abrir_variaveis').tap();await pm.getByRole('option',{name:'toque',exact:true}).tap();await saved(pm);
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.locator('#valor_1').fill('');await pm.locator('#mostrar_variaveis').tap();await create(pm,'offline');assert.equal(await count(pm),2);
  await pm.locator('#fechar_variaveis').tap();await pm.reload();await ready(pm);assert.equal(await count(pm),2);assert.equal(await pm.locator('#valor_1').inputValue(),'');
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-29-publico'));assert.deepEqual(errors,[]);
  console.log('PASS: touch creation, immediate selection and offline recovery preserve new declarations even while the program is incomplete.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/cadastro-variaveis-falha.png'}).catch(()=>{});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
