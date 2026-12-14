const assert=require('node:assert/strict'),{chromium}=require('playwright');
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(process.env.BABORACE_TEST_PROJECT||''),'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
// Zero-repeat blocks make a long visual program whose real interpreter alternates
// between two distant instructions every 300 ms, including the loop return.
const blocks=[{id:1,tipo:'loop',blocos:[{id:2,tipo:'delay',valor:1},
 ...Array.from({length:20},(_,i)=>({id:i+3,tipo:'repeticao',valor:0,blocos:[]})),{id:30,tipo:'delay',valor:1}]}];
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function train(p){await p.locator('[data-labirinto="3"]').click();await p.locator('#treinar').click();await p.locator('#dialogo_acoes button').first().click();await p.waitForFunction(()=>window.baborace.modo==='treino'&&!!window.baborace.editor.posicao);}
async function program(p){
 await p.evaluate(blocos=>{const b=window.baborace;b.repo.doc.blocos=blocos;b.repo.doc.variaveis=[];b.repo.mudou();b.editor.carregar(b.repo.doc);},blocks);
 await p.waitForFunction(()=>window.baborace.repo.doc.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.busy);
 await p.evaluate(()=>{const b=window.baborace;if(b.visual.world){b.visual.pausado=true;b.visual.world.start(b.carro,b.repo.doc.blocos,[]);}document.getElementById('area_jogo').focus({preventScroll:true});document.getElementById('painel_programa').scrollTop=0;});
}
async function sample(p,id,{step=false,follow=false}={}){
 return p.evaluate(async({id,step,follow})=>{
  const b=window.baborace,painel=document.getElementById('painel_programa'),comando=document.getElementById('comando_'+id);
  const unchanged=()=>({focus:document.activeElement.id,cursor:{...b.editor.cursor},ast:JSON.stringify(b.repo.doc.blocos),
   page:[scrollX,scrollY],board:[document.getElementById('area_jogo').scrollLeft,document.getElementById('area_jogo').scrollTop],horizontal:painel.scrollLeft});
  const before=unchanged(),positions=[painel.scrollTop];
  if(step)for(let i=0;i<18;i++)b.visual.world.step();
  if(follow)b.editor.acompanharExecucao(id);
  const until=performance.now()+300;
  do{await new Promise(requestAnimationFrame);positions.push(painel.scrollTop);}while(performance.now()<until);
  const area=painel.getBoundingClientRect(),r=comando.getBoundingClientRect(),line=comando.querySelector(':scope > .corpo_bloco > .linha_bloco').getBoundingClientRect();
  return {positions,before,after:unchanged(),top:r.top,bottom:line.bottom,wholeBottom:r.bottom,
   panelTop:Math.max(0,area.top+painel.clientTop),panelBottom:Math.min(innerHeight,area.top+painel.clientTop+painel.clientHeight)};
 },{id,step,follow});
}
function visible(r){assert.ok(r.top>=r.panelTop-1,JSON.stringify(r));assert.ok(r.bottom<=r.panelBottom+1,JSON.stringify(r));assert.deepEqual(r.after,r.before,'Following must not move focus, insertion, program, board or page.');}
function smooth(r,direction){const from=r.positions[0],to=r.positions.at(-1);assert.ok((to-from)*direction>50);assert.ok(r.positions.some(n=>(n-from)*direction>1&&(to-n)*direction>1),'Expected intermediate animation frames.');visible(r);}
async function top(p){await p.evaluate(()=>{window.baborace.editor.cancelarRolagem();document.getElementById('painel_programa').scrollTop=0;});}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));await train(page);await program(page);
  let r=await sample(page,2,{step:true});visible(r);assert.ok(r.positions.every(n=>n===r.positions[0]),'Fully visible instruction should not scroll.');
  r=await sample(page,30,{step:true});smooth(r,1);assert.ok(r.panelBottom-r.bottom<30,'Reveal near the edge, without recentering.');
  r=await sample(page,2,{step:true});smooth(r,-1);assert.ok(r.top-r.panelTop<15);
  r=await sample(page,2,{follow:true});visible(r);assert.ok(r.positions.every(n=>n===r.positions[0]));
  await sample(page,30,{follow:true});r=await sample(page,1,{follow:true});smooth(r,-1);assert.ok(r.wholeBottom>r.panelBottom,'Only the loop tab/own fields must fit.');
  r=await sample(page,1,{follow:true});visible(r);assert.ok(r.positions.every(n=>n===r.positions[0]),'A tall loop must not scroll while its header is visible.');
  await page.evaluate(()=>{const p=document.getElementById('painel_programa'),line=document.querySelector('#comando_30 > .corpo_bloco > .linha_bloco');p.scrollTop+=line.getBoundingClientRect().bottom-p.getBoundingClientRect().bottom-4;});
  r=await sample(page,30,{follow:true});visible(r);assert.ok(r.positions.at(-1)-r.positions[0]>0&&r.positions.at(-1)-r.positions[0]<40,'Partially clipped fields need only a small adjustment.');
  console.log('PASS: real local execution follows distant commands and loop returns smoothly; visible blocks stay still; partial clipping moves minimally; nested loop contents never force recentering.');

  await top(page);await page.evaluate(async()=>{const e=window.baborace.editor;e.acompanharExecucao(30);for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);e.acompanharExecucao(2);});
  r=await sample(page,2);visible(r);
  for(const action of ['wheel','touchstart','pointerdown','keydown','render','stop']){
   await top(page);await page.evaluate(async action=>{const b=window.baborace;b.editor.acompanharExecucao(30);for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
    if(action==='render')b.editor.renderizar();else if(action==='stop')b.visual.world.stop(b.carro);else document.getElementById('painel_programa').dispatchEvent(action==='keydown'?new KeyboardEvent(action,{key:'Shift',bubbles:true}):new Event(action,{bubbles:true}));},action);
   r=await sample(page,30);assert.ok(r.positions.every(n=>n===r.positions[0]),action+' must cancel pending movement.');
  }
  await top(page);await page.evaluate(()=>{const b=window.baborace;b.editor.acompanharExecucao('missing');b.visual.world.start(b.carro,[{id:30,tipo:'parar'}],[]);});
  r=await sample(page,30,{step:true});smooth(r,1);assert.equal(await page.locator('#conteudo_barra').getAttribute('data-modo'),'comandos');
  console.log('PASS: new targets supersede old animations; manual interaction and editor refresh cancel movement without changing the insertion cursor or program.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true}),pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));await train(pm);await program(pm);
  for(const viewport of [{width:320,height:700},{width:390,height:844},{width:320,height:360}]){
   await pm.setViewportSize(viewport);await top(pm);r=await sample(pm,30,{follow:true});smooth(r,1);r=await sample(pm,2,{follow:true});smooth(r,-1);
   assert.equal(await pm.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  await pm.screenshot({path:'runtime/rolagem-execucao-mobile.png'});
  await pm.emulateMedia({reducedMotion:'reduce'});await top(pm);
  const immediate=await pm.evaluate(()=>{const p=document.getElementById('painel_programa');window.baborace.editor.acompanharExecucao(30);return {scroll:p.scrollTop,frame:window.baborace.editor.rolagemQuadro};});assert.ok(immediate.scroll>0);assert.equal(immediate.frame,null);
  r=await sample(pm,30);visible(r);assert.ok(r.positions.every(n=>n===r.positions[0]));await pm.emulateMedia({reducedMotion:'no-preference'});
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline')&&!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.reload();await pm.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.editor.posicao);
  await pm.evaluate(()=>{const b=window.baborace;b.visual.pausado=true;b.visual.world.start(b.carro,b.repo.doc.blocos,[]);});
  r=await sample(pm,2,{step:true});visible(r);r=await sample(pm,30,{step:true});smooth(r,1);r=await sample(pm,2,{step:true});smooth(r,-1);
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-29-publico'));
  console.log('PASS: mobile 320/390 px and short viewport, reduced-motion preference, and offline PWA all reveal the current command without moving the maze.');

  await page.locator('#sair').click();await page.getByRole('button',{name:'Sair da partida',exact:true}).click();await page.waitForFunction(()=>window.baborace.modo==='lobby');
  await page.locator('[data-labirinto="3"]').click();await page.locator('#criar_partida').click();await page.locator('[data-carrinho="1"]').first().click();await page.waitForFunction(()=>window.baborace.modo==='grupo');await program(page);
  const observations=await page.evaluate(()=>new Promise((resolve,reject)=>{
   const b=window.baborace,seen=[];const timer=setTimeout(()=>{b.rpc.removeEventListener('mensagem',listener);reject(Error('Missing shared execution status'));},6000);
   const listener=event=>{const m=event.detail;if(m.tipo!=='programa_status'||m.instancia!==b.sala||![2,30].includes(m.bloco))return;
    setTimeout(()=>{const p=document.getElementById('painel_programa'),c=document.getElementById('comando_'+m.bloco),line=c.querySelector(':scope > .corpo_bloco > .linha_bloco');
     seen.push({id:m.bloco,scroll:p.scrollTop,visible:c.getBoundingClientRect().top>=p.getBoundingClientRect().top-1&&line.getBoundingClientRect().bottom<=p.getBoundingClientRect().bottom+1});
     if(seen.length===6){clearTimeout(timer);b.rpc.removeEventListener('mensagem',listener);resolve(seen);}},240);
   };b.rpc.addEventListener('mensagem',listener);b.rpc.pedir('sala','executar',{blocos:b.repo.doc.blocos,variaveis:[]}).catch(reject);
  }));await rpc(page,'sala','parar');assert.deepEqual(observations.map(o=>o.id),[2,30,2,30,2,30]);assert.ok(observations.every(o=>o.visible),JSON.stringify(observations));
  await page.screenshot({path:'runtime/rolagem-execucao-desktop.png'});assert.deepEqual(errors,[]);
  console.log('PASS: authoritative server status follows six alternating instructions/loop returns before the next 300 ms instruction.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/rolagem-execucao-falha.png'});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
