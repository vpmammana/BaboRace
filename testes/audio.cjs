const assert=require('node:assert/strict');
const {chromium}=require('playwright');
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(process.env.BABORACE_TEST_PROJECT||''),'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const ready=page=>page.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.visual.world);
async function measure(page){
  await page.waitForFunction(()=>!window.baborace.visual.vozes);
  return page.evaluate(async()=>{
    const v=window.baborace.visual,a=v.contexto,recorder=a.createScriptProcessor(1024,1,1),mute=a.createGain();
    mute.gain.value=0;v.ganhoSom.connect(recorder);recorder.connect(mute);mute.connect(a.destination);
    // Capture every audio block: painting frames can miss the short impact's peak.
    const end=a.currentTime+.3;let peak=0,timer;
    try{return await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('Audio capture timed out.')),5000);
      recorder.onaudioprocess=e=>{for(const x of e.inputBuffer.getChannelData(0))peak=Math.max(peak,Math.abs(x));if(e.playbackTime>=end)resolve(peak);};
      v.batida(1);
    });}finally{clearTimeout(timer);recorder.onaudioprocess=null;v.ganhoSom.disconnect(recorder);recorder.disconnect();mute.disconnect();}
  });
}
const setVolume=(page,value)=>page.locator('#volume_som').evaluate((input,value)=>{input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));},value);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const context=await browser.newContext({viewport:{width:1366,height:768}}),page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/html/laboratorio.html?labirinto=3&treino=1&carrinho=1');await ready(page);
    assert.equal(await page.locator('#volume_som').inputValue(),'75');assert.equal(await page.locator('#som').isChecked(),false);
    await page.locator('#som').check();await page.waitForFunction(()=>window.baborace.visual.contexto?.state==='running');
    await setVolume(page,25);const quarter=await measure(page);
    await page.locator('#volume_som').focus();await page.locator('#volume_som').press('End');
    assert.equal(await page.locator('#nivel_volume').innerText(),'100%');const full=await measure(page);
    assert.ok(quarter>.02&&full>quarter*3.5&&full<quarter*4.5,JSON.stringify({quarter,full}));assert.ok(full<1,'A single impact clipped.');
    await page.locator('#volume_som').press('Home');assert.equal(await page.locator('#nivel_volume').innerText(),'0%');
    assert.equal(await page.locator('#som').isChecked(),true);assert.equal(await measure(page),0);
    await setVolume(page,100);await page.locator('#som').uncheck();assert.equal(await measure(page),0);
    console.log('PASS: actual Web Audio signal scales fourfold from 25% to 100%; keyboard control, zero volume and sound checkbox mute correctly.');
    await setVolume(page,63);await page.locator('#som').check();await page.reload();await ready(page);
    assert.equal(await page.locator('#volume_som').inputValue(),'63');assert.equal(await page.locator('#nivel_volume').innerText(),'63%');
    assert.equal(await page.locator('#som').isChecked(),true);assert.equal(await page.evaluate(()=>localStorage.getItem('baborace.volume')),'63');
    await page.evaluate(()=>navigator.serviceWorker.ready);assert.ok((await page.evaluate(()=>caches.keys())).includes('baborace-lab-25-publico'));
    console.log('PASS: sound and volume preferences persist after reload and the PWA installs the updated assets.');

    const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),pm=await mobile.newPage();
    pm.on('pageerror',e=>errors.push(e.message));await pm.goto(base+'/html/laboratorio.html?labirinto=3&treino=1&carrinho=1');await ready(pm);
    assert.equal(await pm.locator('#volume_som').inputValue(),'75');await pm.locator('#som').tap();
    const box=await pm.locator('#volume_som').boundingBox();await pm.locator('#volume_som').tap({position:{x:box.width*.9,y:box.height/2}});
    assert.ok(Number(await pm.locator('#volume_som').inputValue())>=80);await pm.screenshot({path:'runtime/volume-mobile.png'});
    for(const [width,height] of [[320,568],[390,844],[640,360],[800,600],[1366,768]]){
      await pm.setViewportSize({width,height});
      const layout=await pm.evaluate(()=>{
        const header=document.getElementById('barra_superior').getBoundingClientRect(),area=document.getElementById('acoes_jogo').getBoundingClientRect();
        return {height:header.height,overflow:document.documentElement.scrollWidth>innerWidth,
          inside:[...document.querySelectorAll('#acoes_jogo input,#acoes_jogo output,#acoes_jogo button')].every(el=>{
            const r=el.getBoundingClientRect();return r.top>=header.top&&r.bottom<=header.bottom&&r.left>=area.left&&r.right<=area.right;
          })};
      });
      assert.equal(layout.height,136);assert.equal(layout.inside,true,JSON.stringify({width,height,layout}));assert.equal(layout.overflow,false);
    }
    assert.deepEqual(errors,[]);console.log('PASS: touch volume control and all sound/help/exit controls fit the unchanged header on phone, landscape and desktop.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
