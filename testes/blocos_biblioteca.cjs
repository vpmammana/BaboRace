const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {chromium}=require('playwright');
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(process.env.BABORACE_TEST_PROJECT||''),'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const rpc=(page,acao,data={})=>page.evaluate(({acao,data})=>window.baborace.rpc.pedir('biblioteca',acao,data),{acao,data});
const settled=page=>page.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
async function main(){
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let lastPage;const errors=[];
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();lastPage=page;
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/html/laboratorio.html');await page.waitForFunction(()=>window.baborace?.rpc.aberto);
  await page.locator('[data-labirinto="1"]').waitFor();
  const ast={variaveis:[{chave:'n',nome:'contador'}],blocos:[{id:1,tipo:'definir',destino:'n',valor:3},{id:2,tipo:'repeticao',valor:{variavel:'n'},blocos:[{id:3,tipo:'Fx',valor:10},{id:4,tipo:'loop',blocos:[{id:5,tipo:'delay',valor:1}]}]}]};
  const criar=async(tree=ast,origem=null)=>{
   const d=await rpc(page,'criar',{labirinto_id:1,operacao:randomUUID(),origem_id:origem});
   return rpc(page,'salvar',{...d,...tree,titulo:'Meu programa',operacao:randomUUID()});
  };
  const primeiro=await criar(),pub1=await rpc(page,'publicar',{id:primeiro.id,revisao:primeiro.revisao,operacao:randomUUID()});
  const segundo=await criar(ast,pub1.id),pub2=await rpc(page,'publicar',{id:segundo.id,revisao:segundo.revisao,operacao:randomUUID()});
  const vazio=await criar({variaveis:[],blocos:[]}),privado=await criar();
  const ids=[pub1.id,pub2.id,vazio.id,privado.id];
  await page.locator('[data-labirinto="1"]').click();await page.locator('#biblioteca_lobby').click();
  await page.waitForFunction(()=>document.querySelectorAll('.previa_programa[data-pronto=true]').length===3);
  assert.equal(await page.locator('.publicacao').count(),3);
  const labels=await page.locator('.identidade_programa').allTextContents();assert.equal(new Set(labels).size,3);
  assert.equal(await page.locator('.publicacao h3').filter({hasText:'Meu programa'}).count(),3);
  assert.equal(await page.locator(`[data-versao="${vazio.id}"]`).count(),0);
  assert.equal(await page.locator('#lista_programas input,#lista_programas select,#lista_programas .inserir').count(),0);
  assert.equal(await page.locator(`[data-versao="${pub2.id}"] .nome_bloco`).count(),5);
  await page.screenshot({path:'runtime/cards-biblioteca-integracao.png'});
  await page.locator('#fechar_biblioteca').click();
  // Duplicate pages and overlapping opens must not duplicate cards or leak an older listing.
  await page.evaluate(()=>{
   const rpc=window.baborace.rpc,original=rpc.pedir.bind(rpc);window.originalLibraryRPC=original;
   rpc.pedir=async(...args)=>{const value=await original(...args);return args[0]==='biblioteca'&&args[1]==='listar'?[...value,...value]:value;};
   document.getElementById('biblioteca_lobby').onclick();document.getElementById('biblioteca_lobby').onclick();
  });
  await page.waitForFunction(()=>document.querySelectorAll('.previa_programa[data-pronto=true]').length===3);
  assert.equal(await page.locator('.publicacao').count(),3);
  await page.evaluate(()=>window.baborace.rpc.pedir=window.originalLibraryRPC);
  console.log('PASS: same-title drafts and published versions have distinct cards and full read-only previews; repeated responses/opens do not duplicate entries.');

  await page.locator(`[data-versao="${pub2.id}"] .carregar_programa`).click();
  await page.waitForFunction(()=>window.baborace.modo==='treino'&&!!window.baborace.visual.world);await settled(page);
  const copy=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.ok(!ids.includes(copy.id));assert.deepEqual(copy.blocos,ast.blocos);
  assert.equal(await page.getByRole('button',{name:/Entrar no/}).count(),0);
  assert.equal(await page.locator('#origem_1').count(),0);
  assert.ok((await page.locator('#comando_2>.corpo_bloco>.linha_bloco').textContent()).includes('vezes'));
  assert.ok((await page.locator('#programa .inserir').allTextContents()).every(x=>x==='+'));
  await page.locator('#criar_variavel').click();await page.getByLabel('Nome da variável',{exact:true}).fill('passo');await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();
  const newKey=await page.evaluate(()=>window.baborace.repo.doc.variaveis.find(v=>v.nome==='passo').chave);
  assert.equal(await page.locator('#comando_1 select option').filter({hasText:'passo'}).count(),1);
  await page.locator('#comando_3 .abrir_variaveis').click();await page.getByRole('listbox',{name:'Variáveis disponíveis'}).getByRole('option',{name:'passo',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>window.baborace.repo.doc.blocos[1].blocos[0].valor),{variavel:newKey});
  assert.equal(await page.locator('#valor_3').inputValue(),'passo');
  await page.locator('#valor_3').fill('-2,5');assert.equal(await page.evaluate(()=>window.baborace.repo.doc.blocos[1].blocos[0].valor),-2.5);
  await page.locator('#valor_3').press('ArrowDown');assert.equal(await page.locator('#valor_3').inputValue(),'-2.5');
  assert.deepEqual(await page.evaluate(()=>window.baborace.editor.cursor),{pai:2,indice:1});
  await page.locator('#valor_3').press('Alt+ArrowDown');await page.keyboard.press('End');await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(()=>window.baborace.repo.doc.blocos[1].blocos[0].valor),{variavel:newKey});
  await page.locator('#valor_3').fill('abc');assert.equal(await page.locator('#valor_3').getAttribute('aria-invalid'),'true');
  await page.locator('#valor_3').fill('20');
  await page.locator('.inserir[data-pai="4"][data-indice="1"]').click();await page.locator('#comandos [data-tipo="freio"]').click();
  assert.equal(await page.evaluate(()=>window.baborace.repo.doc.blocos[1].blocos[1].blocos[1].tipo),'freio');await settled(page);
  assert.deepEqual((await rpc(page,'ler',{id:pub2.id})).blocos,ast.blocos);
  const readonly=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  await page.reload();await page.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.repo.doc);assert.deepEqual(await page.evaluate(()=>window.baborace.repo.doc.blocos),readonly.blocos);
  console.log('PASS: one editable value field supports variables, new variables, numeric typing, negatives/decimal comma and keyboard navigation; + inserts inside loops and publication data stays immutable.');

  for(const width of [390,320]){
   await page.setViewportSize({width,height:844});
   const sizes=await page.locator('#programa .bloco').evaluateAll(xs=>xs.map(e=>({width:e.getBoundingClientRect().width,parent:e.parentElement.clientWidth,overflow:e.scrollWidth>e.clientWidth+1,tab:e.querySelector(':scope>.nome_bloco').getBoundingClientRect().bottom,body:e.querySelector(':scope>.corpo_bloco').getBoundingClientRect().top})));
   assert.ok(sizes.every(s=>!s.overflow&&s.width<=s.parent+1&&Math.abs(s.tab-s.body)<=2));
   const plus=await page.locator('.inserir').first().boundingBox();assert.ok(plus.width<=36);
   await page.locator('#biblioteca_jogo').click();await page.waitForFunction(()=>document.querySelectorAll('.previa_programa[data-pronto=true]').length>=4);
   assert.equal(await page.locator('#biblioteca').evaluate(e=>e.scrollWidth>e.clientWidth+1),false);
   await page.screenshot({path:`runtime/cards-mobile-${width}.png`});await page.locator('#fechar_biblioteca').click();
  }
  await context.setOffline(true);await page.reload();await page.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.repo.doc);
  await page.evaluate(()=>window.baborace.repo.guardar({labirinto_id:1,localId:crypto.randomUUID(),titulo:'Rascunho vazio local',estado:'rascunho',dirty:true,blocos:[],variaveis:[]}));
  await page.locator('#biblioteca_jogo').click();await page.waitForFunction(()=>document.querySelectorAll('.previa_programa[data-pronto=true]').length>0);
  assert.equal(await page.locator('.publicacao h3').filter({hasText:'Rascunho vazio local'}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: tabs, content-sized blocks, compact + and card previews fit mobile; cached editor and local previews work offline.');
 }catch(e){
  if(lastPage){console.error('Browser diagnostic:',errors,await lastPage.evaluate(()=>({aviso:document.getElementById('aviso').textContent,lobby:document.getElementById('rede_lobby').textContent,modo:window.baborace?.modo,cartoes:document.querySelectorAll('[data-labirinto]').length})));await lastPage.screenshot({path:'runtime/cards-falha.png'});}
  throw e;
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
