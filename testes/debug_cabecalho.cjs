const assert=require('node:assert/strict'),{chromium}=require('playwright');
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(process.env.BABORACE_TEST_PROJECT||''),'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const $modo=p=>p.locator('#conteudo_barra').getAttribute('data-modo');
const mode=(p,modo)=>p.waitForFunction(m=>document.getElementById('conteudo_barra').dataset.modo===m,modo);
const animado=p=>p.waitForFunction(()=>document.getElementById('faixa_comandos').getAnimations().some(a=>a.playState==='running'));
const estavel=p=>p.waitForFunction(()=>!document.getElementById('conteudo_barra').getAnimations({subtree:true}).some(a=>a.playState==='running'));
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.editor.posicao);
const saved=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.busy);
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const loop=[{id:1,tipo:'definir',destino:'n',valor:3},{id:2,tipo:'Fx',valor:10},{id:3,tipo:'loop',blocos:[{id:4,tipo:'incrementar',destino:'n',valor:1},{id:5,tipo:'delay',valor:1}]}];
async function program(p,blocos=loop,variaveis=[{chave:'n',nome:'contador'}]){
 await p.evaluate(({blocos,variaveis})=>{const b=window.baborace;b.repo.doc.blocos=blocos;b.repo.doc.variaveis=variaveis;b.repo.mudou();b.editor.carregar(b.repo.doc);},{blocos,variaveis});await saved(p);
}
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function train(p){await p.locator('[data-labirinto="3"]').click();await p.locator('#treinar').click();await p.locator('#dialogo_acoes button').first().click();await ready(p);}
async function leave(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function layout(p){
 const r=await p.evaluate(()=>{
  const bar=document.getElementById('barra_superior').getBoundingClientRect(),area=document.getElementById('jogo').getBoundingClientRect();
  const controls=[...document.querySelectorAll('#acoes_jogo button,#acoes_jogo input')];
  return {height:bar.height,board:area.top===bar.bottom,overflow:document.documentElement.scrollWidth>innerWidth,
   controls:controls.every(e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=bar.bottom;})};
 });assert.deepEqual(r,{height:136,board:true,overflow:false,controls:true});
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page;
 try{
  const context=await browser.newContext({viewport:{width:1920,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));await train(page);await program(page);
  assert.equal(await $modo(page),'comandos');assert.equal(await page.locator('#debug_execucao').isVisible(),false);
  await page.locator('#executar').click();await mode(page,'ambos');await animado(page);await estavel(page);
  await page.waitForFunction(()=>window.baborace.editor.valores.n>=4);await layout(page);
  assert.equal(await page.locator('#chips_execucao input,#chips_execucao button').count(),0);
  assert.equal(await page.locator('#chips_execucao output[data-sistema]').count(),4);
  assert.ok(await page.evaluate(()=>['comandos','chips_execucao'].every(id=>{const e=document.getElementById(id);return e.scrollWidth<=e.clientWidth+1;})));
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#chips_execucao output')].every(out=>{
   const name=out.dataset.sistema?'sistema':'chave';return out.textContent===document.querySelector(`#chips output[data-${name}="${out.dataset[name]}"]`).textContent;
  })));
  const x=await page.locator('#chips_execucao [data-sistema=posicao_x]').textContent();
  await page.waitForFunction(x=>document.querySelector('#chips_execucao [data-sistema=posicao_x]').textContent!==x,x);
  await page.screenshot({path:'runtime/debug-cabecalho-lado-a-lado.png'});
  await page.locator('#comandos').focus();const before=await page.evaluate(()=>JSON.stringify(window.baborace.repo.doc.blocos));
  await page.setViewportSize({width:320,height:700});await mode(page,'variaveis');await animado(page);await estavel(page);await layout(page);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'programa');assert.equal(await page.locator('#comandos').isVisible(),false);
  assert.equal(await page.locator('#faixa_comandos').getAttribute('aria-hidden'),'true');
  await page.locator('#area_jogo').focus();await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>document.activeElement.id),'programa');
  await page.keyboard.press('d');await page.keyboard.press('s');assert.equal(await page.evaluate(()=>JSON.stringify(window.baborace.repo.doc.blocos)),before);
  await page.screenshot({path:'runtime/debug-cabecalho-320.png'});
  await page.setViewportSize({width:1920,height:1000});await estavel(page);assert.equal(await $modo(page),'variaveis');
  await page.keyboard.press('Enter');await mode(page,'comandos');await animado(page);await estavel(page);assert.equal(await page.locator('#comandos').isVisible(),true);
  await page.locator('#executar').click();await mode(page,'ambos');await page.locator('#executar').click();await mode(page,'comandos');await estavel(page);
  console.log('PASS: live user/system chips beside the palette, fixed header/board bounds, animated resize/stop, latch until end, safe focus/keyboard and a fresh fit calculation on the next run.');

  // Isolate numeric growth from position widths changing as the car coasts.
  await page.evaluate(()=>window.baborace.visual.world.stop(window.baborace.carro,true));
  // The reserved numeric width keeps both strips steady as value length changes.
  await program(page,[{id:1,tipo:'definir',destino:'n',valor:1},{id:2,tipo:'delay',valor:12},{id:3,tipo:'definir',destino:'n',valor:1000000000},{id:4,tipo:'delay',valor:1},
   {id:5,tipo:'definir',destino:'n',valor:-1.5},{id:6,tipo:'delay',valor:1},{id:7,tipo:'definir',destino:'n',valor:.0049},{id:8,tipo:'delay',valor:1},
   {id:9,tipo:'definir',destino:'n',valor:1},{id:10,tipo:'loop',blocos:[{id:11,tipo:'delay',valor:1}]}]);
  await page.locator('#executar').click();await mode(page,'ambos');await estavel(page);
  const width=await page.evaluate(()=>{
   const comandos=document.getElementById('faixa_comandos').getBoundingClientRect().width,grid=document.getElementById('chips_execucao'),r=grid.getBoundingClientRect();
   return Math.ceil(comandos+Math.max(...[...grid.children].map(e=>e.getBoundingClientRect().right-r.left))+10+160+4);
  });await page.setViewportSize({width,height:1000});await estavel(page);assert.equal(await $modo(page),'ambos');
  await page.waitForFunction(()=>window.baborace.editor.valores.n===1);await page.locator('#mostrar_variaveis').click();
  const measure=()=>page.evaluate(()=>[...document.querySelectorAll('#chips .chip,#chips_execucao .chip,#chips output,#chips_execucao output')].map(e=>e.getBoundingClientRect().width));
  const widths=await measure();
  for(const [value,text] of [[1000000000,'1000000000,00'],[-1.5,'-1,50'],[.0049,'0,00'],[1,'1,00']]){
   await page.waitForFunction(value=>window.baborace.editor.valores.n===value,value);
   for(const id of ['chips','chips_execucao']){
    assert.equal(await page.locator(`#${id} [data-chave=n]`).textContent(),text);
    assert.equal(await page.locator(`#${id} [data-chave=n]`).getAttribute('title'),String(value));
    assert.ok((await page.locator(`#${id} output[data-sistema^=posicao]`).allTextContents()).every(t=>/^\d+,\d{2}$/.test(t)));
   }
   assert.deepEqual(await measure(),widths);assert.equal(await $modo(page),'ambos');
  }
  await page.locator('#fechar_variaveis').click();
  await page.locator('#executar').click();await mode(page,'comandos');await estavel(page);
  // Natural completion and runtime errors both restore the command palette.
  await program(page,[{id:1,tipo:'delay',valor:1}]);await page.locator('#executar').click();await mode(page,'ambos');await mode(page,'comandos');await estavel(page);
  await program(page,[{id:1,tipo:'definir',destino:'n',valor:1000000000},{id:2,tipo:'incrementar',destino:'n',valor:1}]);await page.locator('#executar').click();await page.waitForFunction(()=>document.getElementById('conteudo_barra').dataset.modo!=='comandos');await mode(page,'comandos');await estavel(page);
  assert.match(await page.locator('#aviso').innerText(),/limite numérico/);
  console.log('PASS: two fixed decimals and reserved widths keep chips/header steady for whole, large, negative and tiny values; full precision remains in tooltips/runtime; completion/errors restore the palette.');

  await leave(page);await page.locator('[data-labirinto="3"]').click();await page.locator('#criar_partida').click();await page.locator('[data-carrinho="1"]').first().click();
  await page.waitForFunction(()=>window.baborace.modo==='grupo');await program(page);await page.setViewportSize({width:390,height:844});
  await page.locator('#executar').click();await mode(page,'variaveis');await page.waitForFunction(()=>window.baborace.editor.valores.n>=4);
  assert.equal(await page.locator('#chips_execucao [data-chave=n]').textContent(),await page.locator('#chips [data-chave=n]').textContent());
  await context.setOffline(true);await page.evaluate(()=>window.baborace.rpc.ws?.close());await page.waitForFunction(()=>window.baborace.modo==='espera');await mode(page,'comandos');
  await context.setOffline(false);await page.waitForFunction(()=>window.baborace.modo==='grupo');assert.equal(await $modo(page),'comandos');
  await page.locator('#executar').click();await mode(page,'variaveis');await rpc(page,'sala','parar');await mode(page,'comandos');
  await leave(page);assert.equal(await $modo(page),'comandos');
  console.log('PASS: authoritative shared-program status updates the header; connection loss, reconnection and server stop clear execution without replaying the program.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));await train(pm);
  const vars=Array.from({length:32},(_,i)=>({chave:i?'v'+i:'n',nome:i?'variavel_com_nome_longo_'+i:'contador'}));await program(pm,loop,vars);
  await pm.locator('#executar').tap();await mode(pm,'variaveis');
  assert.equal(await pm.evaluate(()=>document.getElementById('conteudo_barra').getAnimations({subtree:true}).length),0);
  assert.equal(await pm.locator('#chips_execucao output').count(),36);assert.ok(await pm.locator('#chips_execucao').evaluate(e=>e.scrollWidth>e.clientWidth));
  await pm.locator('#chips_execucao output').last().scrollIntoViewIfNeeded();assert.ok(await pm.locator('#chips_execucao').evaluate(e=>e.scrollLeft>0));await layout(pm);
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){await pm.setViewportSize(viewport);await layout(pm);}
  await pm.locator('#mostrar_variaveis').tap();assert.equal(await pm.locator('#variaveis').isVisible(),true);
  const n=await pm.evaluate(()=>window.baborace.editor.valores.n);await pm.waitForFunction(n=>window.baborace.editor.valores.n>n,n);
  await pm.locator('#fechar_variaveis').tap();await pm.locator('#executar').tap();await mode(pm,'comandos');
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));
  await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);await mobile.setOffline(true);await pm.reload();await ready(pm);
  assert.equal(await $modo(pm),'comandos');await pm.locator('#executar').tap();await mode(pm,'variaveis');await pm.waitForFunction(()=>window.baborace.editor.valores.n>=4);
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-23-publico'));
  await pm.locator('#executar').tap();await mode(pm,'comandos');assert.equal(await pm.locator('#comandos').isVisible(),true);assert.deepEqual(errors,[]);
  console.log('PASS: 32 variables plus system values remain scrollable on mobile/landscape; controls stay visible; reduced motion, variable modal and offline PWA execution work.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/debug-cabecalho-falha.png'});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
