const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(process.env.BABORACE_TEST_PROJECT||''),'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const oldRef='275b6beef74270af2a0f4b45001af605a9188017';
const historical=name=>execFileSync('git',['show',oldRef+':html/'+name],{encoding:'utf8'});
const oldWorker=historical('sw.js'),assetList=oldWorker.match(/const ASSETS=(\[[\s\S]*?\]);/)[1];
const assets=[...assetList.matchAll(/'\.\/([^']+)'/g)].map(([,name])=>({name,body:historical(name),type:name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':name.endsWith('.svg')?'image/svg+xml':name.endsWith('.webmanifest')?'application/manifest+json':'text/javascript'}));
const fixture='pwa-antigo-'+process.pid+'.js',fixturePath=path.resolve('html',fixture);
const ready=page=>page.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.visual.world);
(async()=>{
  fs.writeFileSync(fixturePath,oldWorker,{flag:'wx',mode:0o644});fs.chmodSync(fixturePath,0o644);let browser,page;const errors=[];
  try{
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/html/classico.html');
    await page.evaluate(async fixture=>{await navigator.serviceWorker.register('./'+fixture,{scope:'./'});await navigator.serviceWorker.ready;},fixture);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await page.evaluate(async assets=>{
      const cache=await caches.open('baborace-lab-2-publico');
      for(const a of assets)await cache.put(new URL(a.name,location).href,new Response(a.body,{headers:{'Content-Type':a.type+'; charset=utf-8'}}));
      localStorage.setItem('baborace.volume','42');localStorage.setItem('teste.pwa','preservar');
    },assets);
    // The historical build has a first-visit deep-link/catalog race; enter through its normal lobby.
    await page.goto(base+'/html/laboratorio.html');await page.locator('[data-labirinto="3"]').tap();
    await page.locator('#treinar').tap();await page.locator('#dialogo_acoes').getByRole('button',{name:'carrinho_amarelo',exact:true}).tap();await ready(page);
    assert.equal(await page.locator('#volume_som').count(),0);
    await page.locator('#criar_variavel').tap();await page.getByLabel('Nome da variável',{exact:true}).fill('pontos');
    await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).tap();
    await page.locator('#comandos [data-tipo="definir"]').tap();await page.locator('#valor_1').fill('7');
    await page.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.busy);
    const saved=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
    const identity=(await context.cookies()).find(c=>c.name==='BaboVisitante').value;
    await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
    await page.reload();await ready(page);assert.equal(await page.locator('#volume_som').count(),0);
    console.log('PASS: reproduced the old PWA cache retaining the interface without volume after a normal reload, with a newer worker waiting.');

    const other=await context.newPage();other.on('pageerror',e=>errors.push(e.message));
    await other.goto(base+'/html/laboratorio.html?labirinto=3&treino=1&carrinho=2');await ready(other);
    await other.evaluate(()=>{window.pwaSentinela='sem-recarga';window.baborace.visual.zoom=1.25;});
    await page.goto(base+'/html/atualizar.html');await page.waitForURL('**/html/laboratorio.html');
    await page.waitForFunction(()=>!!window.baborace);assert.equal(await page.locator('#volume_som').count(),1);
    assert.equal(await other.evaluate(()=>window.pwaSentinela),'sem-recarga');assert.equal(await other.evaluate(()=>window.baborace.visual.zoom),1.25);
    assert.equal((await context.cookies()).find(c=>c.name==='BaboVisitante').value,identity);
    assert.equal(await page.evaluate(()=>localStorage.getItem('teste.pwa')),'preservar');
    assert.equal(await page.evaluate(()=>localStorage.getItem('baborace.volume')),'42');
    const local=await page.evaluate(async id=>{const {localLer}=await import('./cliente_rpc.js');return localLer('doc:'+id);},saved.localId);
    assert.deepEqual(local.blocos,saved.blocos);assert.deepEqual(local.variaveis,saved.variaveis);
    await page.locator('[data-labirinto="3"]').tap();await page.waitForFunction(()=>window.baborace.pacote?.id===3);
    await page.locator('#treinar').tap();await page.locator('#dialogo_acoes').getByRole('button',{name:'carrinho_amarelo',exact:true}).tap();await ready(page);
    assert.equal(await page.locator('#volume_som').isVisible(),true);assert.equal(await page.locator('#volume_som').inputValue(),'42');
    assert.deepEqual(await page.evaluate(()=>window.baborace.repo.doc.blocos),saved.blocos);
    await page.screenshot({path:'runtime/pwa-atualizada-mobile.png'});
    const cachesNow=await page.evaluate(()=>caches.keys());assert.ok(cachesNow.includes('baborace-lab-30-publico'));assert.ok(!cachesNow.includes('baborace-lab-2-publico'));
    const cached=await page.evaluate(async()=>(await (await caches.open('baborace-lab-30-publico')).keys()).map(r=>new URL(r.url).pathname));
    assert.ok(cached.every(p=>!/(?:atualizar\.html|atualizar\.js|versao\.js)$/.test(p)));
    console.log('PASS: explicit update activates the latest PWA, reveals volume and preserves identity, preferences, IndexedDB/programs and another running tab.');

    const retry=await context.newPage();await retry.route('**/versao.js',r=>r.abort());
    await retry.goto(base+'/html/atualizar.html');await retry.locator('#tentar_atualizacao').waitFor();
    assert.match(await retry.locator('#estado_atualizacao').innerText(),/Seus dados continuam guardados/);
    await retry.unroute('**/versao.js');await retry.locator('#tentar_atualizacao').tap();await retry.waitForURL('**/html/laboratorio.html');
    assert.equal(await retry.evaluate(()=>localStorage.getItem('teste.pwa')),'preservar');
    await page.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));
    await context.setOffline(true);await page.reload();await ready(page);
    assert.equal(await page.locator('#volume_som').inputValue(),'42');assert.deepEqual(await page.evaluate(()=>window.baborace.repo.doc.blocos),saved.blocos);
    await context.setOffline(false);assert.deepEqual(errors,[]);
    console.log('PASS: failed update offers a working retry; already-current update and offline reload preserve the program and volume.');
  }catch(e){
    console.error('PWA page errors:',errors);
    if(page){
      console.error('PWA worker state:',await page.evaluate(async()=>{
        const r=await navigator.serviceWorker.getRegistration(),describe=w=>w?{state:w.state,url:w.scriptURL}:null;
        return {path:location.pathname,expected:window.BABORACE_VERSAO,controller:describe(navigator.serviceWorker.controller),
          active:describe(r?.active),waiting:describe(r?.waiting),installing:describe(r?.installing),status:document.getElementById('estado_atualizacao')?.textContent};
      }).catch(()=>null));
      await page.screenshot({path:'runtime/pwa-falha.png'}).catch(()=>{});
    }
    throw e;
  }
  finally{if(browser)await browser.close();fs.unlinkSync(fixturePath);}
})().catch(e=>{console.error(e);process.exitCode=1;});
