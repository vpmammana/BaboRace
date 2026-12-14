const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement){return JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{input:
 `<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();try{$r=$db->query(base64_decode('${Buffer.from(statement).toString('base64')}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);}catch(mysqli_sql_exception $e){echo json_encode(['erro'=>$e->getCode()]);}`,encoding:'utf8'}));}
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const oldRpc=(p,acao,data)=>p.evaluate(async({acao,data})=>{const old=BaboPrograma.VERSAO_LINGUAGEM;BaboPrograma.VERSAO_LINGUAGEM=2;try{return await window.baborace.rpc.pedir('biblioteca',acao,data);}finally{BaboPrograma.VERSAO_LINGUAGEM=old;}},{acao,data});
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.editor.posicao);
const saved=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const timer={sistema:'cronometro'},text='Cheguei! 🏁 <img src=x onerror=alert(1)>';
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function leave(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function program(p,blocos,variaveis=[]){await p.evaluate(({blocos,variaveis})=>{const b=window.baborace;b.repo.doc.blocos=blocos;b.repo.doc.variaveis=variaveis;b.repo.mudou();b.editor.carregar(b.repo.doc);},{blocos,variaveis});await saved(p);}
async function bubble(p,id,expected){await p.waitForFunction(({id,expected})=>document.querySelector(`[data-fala="${id}"]`)?.textContent===expected,{id,expected});}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page,pm;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,22);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,titulo:'Anterior ao cronômetro',blocos:[{id:1,tipo:'delay',valor:1}],operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','publicar',{id:legacy.id,revisao:legacy.revisao,operacao:randomUUID()});
  for(const s of ['DROP TABLE textos_comando',"DELETE FROM tipos_comando WHERE codigo='mostrar_texto'","DELETE FROM variaveis_sistema WHERE codigo='cronometro'","DELETE FROM schema_migrations WHERE versao='015_texto_cronometro.sql'"])assert.equal(sql(s).erro,undefined,s);
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.deepEqual(await oldRpc(page,'ler',{id:legacy.id}),legacy);
  assert.deepEqual(sql("SELECT codigo,definivel FROM variaveis_sistema WHERE codigo='cronometro'"),[{codigo:'cronometro',definivel:'1'}]);
  console.log('PASS: fresh DDL 015, repeatable upgrade from 014 and previous publication/AST/checksum preservation.');

  await page.locator('[data-labirinto="3"]').click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await ready(page);
  await page.evaluate(async()=>{const b=window.baborace;b.editor.carregar(await b.repo.novo(3));});
  await page.locator('#comandos [data-tipo=mostrar_texto]').click();await page.getByLabel('Texto acima do carrinho').fill(text);await saved(page);
  assert.equal(await page.locator('#comandos [data-tipo=mostrar_texto] input').count(),0);
  await page.locator('#executar').click();await bubble(page,1,text);assert.equal(await page.locator('[data-fala="1"] img').count(),0);
  await page.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
  const initial=await page.evaluate(()=>window.baborace.editor.posicao.cronometro);assert.ok(initial>0);
  await page.waitForFunction(t=>window.baborace.editor.posicao.cronometro>t+.3,initial);
  const nodes=[{id:1,tipo:'definir',destino:timer,valor:0},{id:2,tipo:'mostrar_texto',texto:text},
   {id:3,tipo:'delay',valor:2},{id:4,tipo:'se',esquerda:timer,operador:'>',direita:.8,blocos:[{id:5,tipo:'definir',destino:'t',valor:timer}]}];
  await program(page,nodes,[{chave:'t',nome:'tempo de chegada'}]);
  assert.equal(await page.locator('#comando_1 select').inputValue(),'sistema:cronometro');
  await page.locator('#executar').click();await page.waitForFunction(()=>window.baborace.editor.valores.t===1.2);
  await page.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
  const doc=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  assert.deepEqual(sql(`SELECT texto FROM textos_comando WHERE versao_id=${doc.id}`),[{texto:text}]);
  assert.equal(sql(`SELECT COUNT(*) n FROM variaveis_programa WHERE versao_id=${doc.id}`)[0].n,'1');
  for(const s of [`UPDATE textos_comando SET tipo_codigo='delay' WHERE versao_id=${doc.id}`,`UPDATE textos_comando SET comando_chave=1 WHERE versao_id=${doc.id}`])assert.ok(sql(s).erro);
  for(const bad of [{id:1,tipo:'mostrar_texto',texto:'x'.repeat(121)},{id:1,tipo:'mostrar_texto',texto:12},{id:1,tipo:'definir',destino:timer,valor:-1}])
   await assert.rejects(()=>rpc(page,'biblioteca','salvar',{...doc,blocos:[bad],operacao:randomUUID()}));
  for(const acao of ['ler','salvar','publicar'])await assert.rejects(()=>oldRpc(page,acao,{...doc,blocos:[],operacao:randomUUID()}),/Atualizar aplicativo/);
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:doc.id})).blocos,nodes);
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');const publication=await rpc(page,'biblioteca','ler',{id:doc.id});
  await assert.rejects(()=>oldRpc(page,'criar',{labirinto_id:3,origem_id:doc.id,operacao:randomUUID()}),/Atualizar aplicativo/);
  await page.locator('#biblioteca_jogo').click();const card=page.locator(`[data-versao="${doc.id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.ok((await card.innerText()).includes(text));assert.ok((await card.innerText()).includes('cronômetro (s)'));assert.equal(await card.locator('.previa_programa img').count(),0);
  await page.screenshot({path:'runtime/texto-cronometro-biblioteca.png'});await page.locator('#fechar_biblioteca').click();
  console.log('PASS: literal editor, ordered browser execution, continuous timer/reset/read/condition, normalized typed storage, SQL/API guards, safe text preview and old-cache protection.');

  await leave(page);await page.locator('[data-labirinto="3"]').click();await page.locator('#criar_partida').click();await page.locator('[data-carrinho="1"]').first().click();await page.waitForFunction(()=>window.baborace.modo==='grupo');
  const otherContext=await browser.newContext({viewport:{width:1440,height:1000}}),other=await open(otherContext);other.on('pageerror',e=>errors.push(e.message));
  await other.locator('[data-labirinto="3"]').click();await other.locator('[data-carrinho="2"]').first().click();await other.waitForFunction(()=>window.baborace.modo==='grupo');
  await rpc(page,'sala','executar',{variaveis:[],blocos:[{id:1,tipo:'mostrar_texto',texto:'Carro 1'},{id:2,tipo:'definir',destino:timer,valor:20}]});
  await rpc(other,'sala','executar',{variaveis:[],blocos:[{id:1,tipo:'mostrar_texto',texto:'Carro 2'},{id:2,tipo:'definir',destino:timer,valor:40}],cronometro:999});
  await bubble(page,2,'Carro 2');await bubble(other,1,'Carro 1');
  await page.waitForFunction(()=>window.baborace.visual.lastStates.get(1)?.cronometro>=20&&window.baborace.visual.lastStates.get(2)?.cronometro>=40);
  const pair=await page.evaluate(()=>[1,2].map(id=>window.baborace.visual.lastStates.get(id).cronometro));
  await page.waitForFunction(t=>window.baborace.visual.lastStates.get(1).cronometro>t+1,pair[0]);
  const next=await page.evaluate(()=>[1,2].map(id=>window.baborace.visual.lastStates.get(id).cronometro));
  assert.ok(Math.abs((next[0]-pair[0])-(next[1]-pair[1]))<1e-8,'Every car advances by identical simulation seconds.');
  await rpc(page,'sala','executar',{variaveis:[],blocos:[{id:1,tipo:'definir',destino:timer,valor:0},{id:2,tipo:'mostrar_texto',texto:''}]});
  await bubble(page,1,'');assert.equal(await page.locator('[data-fala="1"]').isVisible(),false);
  assert.ok(await other.evaluate(()=>window.baborace.editor.posicao.cronometro>=40));
  // A reserved reconnection keeps text and the timer baseline, without replaying.
  await context.setOffline(true);await page.evaluate(()=>window.baborace.rpc.ws?.close());await page.waitForFunction(()=>window.baborace.modo==='espera');
  const frozen=await page.evaluate(()=>window.baborace.editor.posicao.cronometro);
  await page.evaluate(()=>new Promise(r=>setTimeout(r,250)));assert.equal(await page.evaluate(()=>window.baborace.editor.posicao.cronometro),frozen);
  await context.setOffline(false);await page.waitForFunction(()=>window.baborace.modo==='grupo');
  assert.ok(await page.evaluate(t=>window.baborace.editor.posicao.cronometro>=t,frozen));
  // Exercise the same solo transition used after the ten-second reconnect offer.
  const solo=await page.evaluate(()=>{const v=window.baborace.visual;v.congelar();const before=[...v.lastStates.values()];v.local({solo:true});v.pausado=true;
   const after=v.world.states();for(let i=0;i<60;i++)v.world.step();return {before,after,later:v.world.states(),frozen:v.frozen};});
  assert.equal(solo.after.find(s=>s.id===1).cronometro,solo.before.find(s=>s.id===1).cronometro);
  assert.equal(solo.later.find(s=>s.id===1).cronometro,solo.after.find(s=>s.id===1).cronometro+1);
  assert.deepEqual(solo.frozen.find(s=>s.id===2),solo.before.find(s=>s.id===2));
  await leave(other);await otherContext.close();await leave(page);assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);
  console.log('PASS: real shared peers see each other’s text; timers advance equally, reset independently, ignore client values, preserve reserved reconnections and resume solo with other cars frozen.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator('[data-labirinto="3"]').tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${doc.id}"] .carregar_programa`).tap();await ready(pm);await saved(pm);
  const copy=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(copy.id,doc.id);
  await pm.getByLabel('Texto acima do carrinho').fill('Venci 🏁');await saved(pm);assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);
  await pm.locator('#executar').tap();await bubble(pm,1,'Venci 🏁');await pm.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
  // Rotation and maze zoom never rotate or shrink the screen-space message.
  await pm.evaluate(()=>{const v=window.baborace.visual;v.world.actors.get(v.carId).body.setAngle(Math.PI/2);});
  for(const width of [320,390])for(const zoom of [.25,1,3]){
   await pm.setViewportSize({width,height:844});await pm.evaluate(zoom=>{const v=window.baborace.visual;v.zoom=zoom;v.camera(true);},zoom);
   const r=await pm.locator('[data-fala="1"]').evaluate(e=>{const r=e.getBoundingClientRect(),a=document.getElementById('area_jogo').getBoundingClientRect();return {font:getComputedStyle(e).fontSize,transform:getComputedStyle(e).transform,fit:r.x>=a.x&&r.right<=a.right&&r.top>=a.top&&r.bottom<=a.bottom,overflow:document.documentElement.scrollWidth>innerWidth};});
   assert.deepEqual(r,{font:'14px',transform:'none',fit:true,overflow:false});
   assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1)));
  }
  await pm.locator('#mostrar_variaveis').tap();assert.match(await pm.locator('#chips [data-sistema=cronometro]').textContent(),/^\d+,\d{2}$/);await pm.locator('#fechar_variaveis').tap();
  await pm.screenshot({path:'runtime/texto-cronometro-mobile.png'});
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.reload();await ready(pm);assert.equal(await pm.getByLabel('Texto acima do carrinho').inputValue(),'Venci 🏁');
  await pm.locator('#executar').tap();await bubble(pm,1,'Venci 🏁');await pm.waitForFunction(()=>window.baborace.editor.valores.t===1.2);
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-30-publico'));
  assert.equal(sql(`DELETE FROM comandos_programa WHERE versao_id=${copy.id} AND chave=0`).erro,undefined);
  assert.equal(sql(`SELECT COUNT(*) n FROM textos_comando WHERE versao_id=${copy.id}`)[0].n,'0');assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);
  assert.deepEqual(errors,[]);console.log('PASS: mobile input/clone, 320/390 px, readable upright text across zoom/rotation, fixed-decimal timer chips, offline execution, cascade and immutable publication.');
 }catch(e){for(const [p,name] of [[page,'desktop'],[pm,'mobile']])if(p&&!p.isClosed())await p.screenshot({path:`runtime/texto-cronometro-falha-${name}.png`}).catch(()=>{});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
