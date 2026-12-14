const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||''),'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const button=(page,id)=>page.locator(`[data-labirinto="${id}"]`);
const card=(page,id)=>page.locator('#labirintos>.cartao').filter({has:button(page,id)});
async function open(context,errors){
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/html/laboratorio.html');
    await page.waitForFunction(()=>window.baborace?.rpc.aberto&&document.querySelectorAll('.miniatura_labirinto > svg').length===5&&window.baborace.rpc.pendentes.size===0);
    return page;
}
async function selected(page,id){
    await page.waitForFunction(id=>{
        const selected=document.querySelectorAll('#labirintos>.selecionado');
        return selected.length===1&&Number(selected[0].querySelector('[data-labirinto]').dataset.labirinto)===id&&
            selected[0].querySelector('button').getAttribute('aria-pressed')==='true'&&window.baborace.pacote?.id===id&&
            document.getElementById('nome_labirinto').textContent===window.baborace.pacote.nome&&!document.getElementById('treinar').disabled&&
            document.getElementById('partidas').parentElement===selected[0]&&
            document.getElementById('nome_labirinto').parentElement===selected[0]&&
            document.getElementById('status_offline').closest('#partidas')===document.getElementById('partidas');
    },id);
    assert.equal(await page.locator('#labirintos [aria-pressed="true"]').count(),1);
}
async function hold(page,area,acao,id){
    await page.evaluate(({area,acao,id})=>{
        const rpc=window.baborace.rpc,pedir=rpc.pedir.bind(rpc);
        window.selectionGate={ready:false,done:false};
        rpc.pedir=async(...args)=>{
            if(args[0]!==area||args[1]!==acao||args[2]?.labirinto_id!==id)return pedir(...args);
            rpc.pedir=pedir;
            const value=await pedir(...args),gate=window.selectionGate;
            try{return await new Promise((resolve,reject)=>{
                gate.release=kind=>kind==='error'?reject(Error('Resposta antiga de teste')):resolve(kind==='rooms'?[{id:'atrasada',ativos:0,vagas:1,reservados:0,carrinhos:[]}]:value);
                gate.ready=true;
            });}finally{gate.done=true;}
        };
    },{area,acao,id});
}
async function release(page,kind='ok'){
    await page.evaluate(kind=>window.selectionGate.release(kind),kind);
    await page.waitForFunction(()=>window.selectionGate.done);
}
async function choicesVisible(page){
    await page.waitForFunction(()=>['nome_labirinto','criar_partida','treinar','biblioteca_lobby'].every(id=>{
        const r=document.getElementById(id).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;
    }));
}
async function main(){
    const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];
    try{
        const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await open(context,errors);
        await button(page,1).click();await selected(page,1);
        await card(page,2).locator('h2').click();await selected(page,2);
        await button(page,3).focus();await page.keyboard.press('Enter');await selected(page,3);
        assert.equal(await page.evaluate(()=>scrollY),0);
        await page.locator('#biblioteca_lobby').focus();
        await page.evaluate(()=>{window.oldCatalogCard=document.querySelector('#labirintos>.cartao');window.baborace.rpc.ws.close();});
        await page.waitForFunction(()=>window.baborace.rpc.aberto&&document.querySelector('#labirintos>.cartao')!==window.oldCatalogCard);
        assert.equal(await page.evaluate(()=>document.activeElement.id),'biblioteca_lobby');
        await selected(page,3);await card(page,2).locator('.miniatura_labirinto').click();await selected(page,2);
        console.log('PASS: button, title, thumbnail and keyboard select the same maze and update one highlight; reconnect preserves the highlight without blocking later choices.');

        await hold(page,'biblioteca','labirinto',1);await button(page,1).click();await page.waitForFunction(()=>window.selectionGate.ready);
        assert.equal(await card(page,1).getAttribute('class'),'cartao selecionado');
        assert.equal(await page.locator('#status_offline').textContent(),'Preparando treino offline…');
        for(const id of ['treinar','criar_partida','biblioteca_lobby'])assert.equal(await page.locator('#'+id).isDisabled(),true);
        await button(page,2).click();await selected(page,2);await release(page);await selected(page,2);
        await hold(page,'biblioteca','labirinto',1);await button(page,1).click();await page.waitForFunction(()=>window.selectionGate.ready);
        await button(page,3).click();await selected(page,3);await release(page,'error');await selected(page,3);
        assert.notEqual(await page.locator('#aviso').textContent(),'Resposta antiga de teste');
        await hold(page,'sala','listar',1);await button(page,1).click();await page.waitForFunction(()=>window.selectionGate.ready);
        await button(page,2).click();await selected(page,2);await page.waitForFunction(()=>!document.getElementById('criar_partida').disabled);
        await release(page,'rooms');await selected(page,2);
        assert.equal(await page.locator('#lista_partidas').textContent(),'');assert.equal(await page.locator('#criar_partida').isDisabled(),false);
        console.log('PASS: delayed maps, errors and room lists from an earlier choice cannot replace the latest choice; actions stay disabled while its map is loading.');

        await context.setOffline(true);await page.waitForFunction(()=>!window.baborace.rpc.aberto);
        await card(page,3).locator('.miniatura_labirinto').click();await selected(page,3);
        await button(page,1).click();await selected(page,1);assert.equal(await page.locator('#criar_partida').isDisabled(),true);
        assert.equal(await page.evaluate(()=>window.baborace.repo.doc),null);await context.close();
        console.log('PASS: cached maze choices and their highlight work offline without enabling group creation.');

        for(const [width,height,reducedMotion] of [[390,844,'no-preference'],[320,568,'reduce']]){
            const mobile=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion});
            const pm=await open(mobile,errors);
            await card(pm,1).locator('.miniatura_labirinto').tap();await selected(pm,1);await choicesVisible(pm);
            assert.ok(await pm.evaluate(()=>scrollY)>0);
            await pm.screenshot({path:`runtime/selecao-mobile-${width}.png`});
            await button(pm,2).tap();await selected(pm,2);await choicesVisible(pm);
            assert.equal(await pm.evaluate(()=>window.baborace.repo.doc),null);await mobile.close();
            console.log(`PASS: ${width}px mobile scroll shows the chosen maze title and all race/training actions (${reducedMotion}).`);
        }
        const actions=await browser.newContext({viewport:{width:320,height:800},isMobile:true,hasTouch:true}),pa=await open(actions,errors);
        await button(pa,3).tap();await selected(pa,3);await choicesVisible(pa);
        await pa.evaluate(()=>{const rpc=window.baborace.rpc,original=rpc.pedir.bind(rpc);window.mazeReads=0;rpc.pedir=(area,acao,...args)=>{if(area==='biblioteca'&&acao==='labirinto')window.mazeReads++;return original(area,acao,...args);};});
        await pa.locator('#biblioteca_lobby').tap();await pa.locator('#biblioteca').waitFor({state:'visible'});await pa.locator('#fechar_biblioteca').tap();
        await pa.locator('#treinar').tap();await pa.locator('#dialogo_acoes').getByRole('button',{name:'Cancelar',exact:true}).tap();
        await pa.locator('#criar_partida').tap();await pa.waitForFunction(()=>document.querySelectorAll('#lista_partidas [data-carrinho]').length>0);
        assert.equal(await pa.locator('#lista_partidas').evaluate(e=>e.closest('#labirintos>.selecionado')!==null),true);
        assert.equal(await pa.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        await pa.screenshot({path:'runtime/acoes-card-partida-mobile.png',fullPage:true});
        await pa.locator('#lista_partidas [data-carrinho]').first().tap();await pa.waitForFunction(()=>window.baborace.modo==='grupo');
        assert.equal(await pa.evaluate(()=>window.mazeReads),0,'Clicks inside the expanded article must not select/reload its maze.');
        await pa.locator('#sair').tap();await pa.locator('#dialogo_acoes').getByRole('button',{name:'Sair da partida',exact:true}).tap();await pa.waitForFunction(()=>window.baborace.modo==='lobby');
        await selected(pa,3);assert.equal(await pa.locator('#lista_partidas [data-carrinho]').count(),0);
        await actions.close();
        console.log('PASS: title, actions, room list and offline status belong to the selected article; internal buttons open library/training and create/join/leave a room without reselecting the maze, overflowing a 320 px screen or losing the panel on reconnect.');
        assert.deepEqual(errors,[]);
    }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
