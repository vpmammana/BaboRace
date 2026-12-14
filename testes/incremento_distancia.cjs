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
const oldRpc=(p,acao,data,version=6)=>p.evaluate(async({acao,data,version})=>{const old=BaboPrograma.VERSAO_LINGUAGEM;BaboPrograma.VERSAO_LINGUAGEM=version;try{return await window.baborace.rpc.pedir('biblioteca',acao,data);}finally{BaboPrograma.VERSAO_LINGUAGEM=old;}},{acao,data,version});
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
async function run(p,keys){
 await p.locator('#executar').click();await p.waitForFunction(()=>document.getElementById('executar').textContent==='Interromper · Enter');
 await p.waitForFunction(()=>document.getElementById('executar').textContent==='Executar · Enter');
 const values=await p.evaluate(()=>({...window.baborace.editor.valores}));
 assert.deepEqual(values,{[keys.resultado]:5,[keys.origem]:-3,[keys.direita]:43,[keys.esquerda]:18,[keys.acima]:79.25,[keys.abaixo]:19.25});
}
const dst=(p,id,key)=>p.locator(`#comando_${id} > .corpo_bloco > .linha_bloco select[aria-label="Variável de destino"]`).selectOption(key);
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page,pm;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},permissions:['clipboard-read','clipboard-write']});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,22);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,blocos:[{id:1,tipo:'incrementar',destino:'n',valor:-5}],variaveis:[{chave:'n',nome:'antiga'}],operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','publicar',{id:legacy.id,revisao:legacy.revisao,operacao:randomUUID()});
  // Remove only this release's empty structures, reproducing a DDL 021 upgrade.
  sql('DROP TABLE sinais_incremento_comando,distancias_parede_comando');
  sql("DELETE FROM parametros_comando WHERE tipo_codigo='distancia_parede'");sql("DELETE FROM tipos_comando WHERE codigo='distancia_parede'");
  sql("DELETE FROM schema_migrations WHERE versao='022_incremento_distancia.sql'");
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.deepEqual(sql("SELECT nome,composto FROM tipos_comando WHERE codigo='distancia_parede'"),[{nome:'Distância da parede',composto:'0'}]);
  assert.deepEqual(sql("SELECT nome FROM parametros_comando WHERE tipo_codigo='distancia_parede'"),[{nome:'destino'}]);
  assert.deepEqual(await oldRpc(page,'ler',{id:legacy.id},1),legacy);
  assert.equal(sql(`SELECT COUNT(*) n FROM sinais_incremento_comando WHERE versao_id=${legacy.id}`)[0].n,'0');
  console.log('PASS: fresh DDL 022 and repeatable upgrade preserve old negative literals, immutable publications and earlier migration checksums.');

  await page.locator('[data-labirinto="3"]').click();await page.locator('#biblioteca_lobby').click();
  const oldCard=page.locator(`[data-versao="${legacy.id}"]`);await oldCard.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.match(await oldCard.locator('.linha_bloco').textContent(),/antiga.*−.*5/);
  await oldCard.locator('.carregar_programa').click();await ready(page);await saved(page);
  assert.equal(await page.locator('#sinal_1').inputValue(),'-');assert.equal(await page.locator('#valor_1').inputValue(),'5');
  assert.equal(await page.evaluate(()=>window.baborace.repo.doc.blocos[0].valor),-5);
  await page.locator('#executar').click();await page.waitForFunction(()=>window.baborace.editor.valores.n===-5&&document.getElementById('executar').textContent==='Executar · Enter');
  await page.locator('#sinal_1').selectOption('+');await saved(page);
  assert.equal(await page.evaluate(()=>window.baborace.repo.doc.blocos[0].valor),5);assert.deepEqual(await rpc(page,'biblioteca','ler',{id:legacy.id}),legacy);

  await page.evaluate(async()=>{const b=window.baborace;b.editor.carregar(await b.repo.novo(3));});
  await page.locator('#comandos [data-tipo=distancia_parede]').click();assert.equal(await page.locator('#programa [data-tipo=distancia_parede]').count(),0);
  assert.match(await page.locator('#aviso').textContent(),/Crie uma variável/);
  for(const name of ['resultado','origem','direita','esquerda','acima'])await variable(page,name);
  const insert=tipo=>page.locator(`#comandos [data-tipo=${tipo}]`).click();
  for(const tipo of ['va_para_x','va_para_y','definir','bloco'])await insert(tipo);
  await page.locator('#valor_1').fill('20');await page.locator('#valor_2').fill('20');await page.locator('#valor_3').fill('-3');
  await page.locator('.inserir[data-pai="4"][data-indice="0"]').click();
  for(let i=0;i<4;i++)await insert('distancia_parede');await variable(page,'abaixo');
  for(let i=0;i<2;i++)await insert('incrementar');
  const keys=await page.evaluate(()=>Object.fromEntries(window.baborace.repo.doc.variaveis.map(v=>[v.nome,v.chave])));
  await dst(page,3,keys.origem);
  for(const [id,direction] of [[5,'direita'],[6,'esquerda'],[7,'acima'],[8,'abaixo']]){
   await page.locator(`#direcao_${id}`).selectOption(direction);await dst(page,id,keys[direction]);
   assert.equal(await page.locator(`#comando_${id} input`).count(),0);
   assert.equal(await page.locator(`#comando_${id} select[aria-label="Variável de destino"] option[value^="sistema:"]`).count(),0);
  }
  assert.equal(await page.locator('#sinal_9').inputValue(),'+');assert.deepEqual(await page.locator('#sinal_9 option').allTextContents(),['+','−']);
  assert.equal(await page.locator('#comandos [data-tipo=distancia_parede] input, #comandos [data-tipo=distancia_parede] select').count(),0);
  const field=page.locator('#valor_9');await field.fill('5');await field.press('Home');
  for(const sign of ['-','+']){await field.press(sign);assert.equal(await field.inputValue(),'5');}
  await field.selectText();await field.press('-');assert.equal(await field.inputValue(),'5');
  await page.evaluate(()=>navigator.clipboard.writeText('-8,5'));await field.press('Control+V');assert.equal(await field.inputValue(),'8,5');
  await field.fill('+3');assert.equal(await field.inputValue(),'3');await field.fill('−4');assert.equal(await field.inputValue(),'4');
  await field.fill('1e-3');assert.equal(await field.inputValue(),'1e-3');await saved(page);assert.equal(await page.evaluate(()=>window.baborace.repo.doc.blocos[3].blocos[4].valor),.001);
  await page.locator('#sinal_9').selectOption('-');await choose(page,9,'valor','origem');
  await field.selectText();await field.press('-');assert.equal(await field.inputValue(),'origem');
  await page.locator('#sinal_9').selectOption('+');await page.locator('#sinal_9').selectOption('-');
  await page.locator('#valor_10').fill('2');await saved(page);let doc=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  assert.deepEqual(doc.blocos[3].blocos[4].valor,{variavel:keys.origem});
  assert.deepEqual(sql(`SELECT comando_chave,sinal FROM sinais_incremento_comando WHERE versao_id=${doc.id}`),[{comando_chave:'9',sinal:'-'}]);
  assert.deepEqual(sql(`SELECT comando_chave,direcao FROM distancias_parede_comando WHERE versao_id=${doc.id} ORDER BY comando_chave`),[
   {comando_chave:'5',direcao:'direita'},{comando_chave:'6',direcao:'esquerda'},{comando_chave:'7',direcao:'acima'},{comando_chave:'8',direcao:'abaixo'}]);
  assert.equal(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${doc.id} AND tipo_codigo='distancia_parede'`)[0].n,'4');
  for(const statement of [`UPDATE sinais_incremento_comando SET sinal='x' WHERE versao_id=${doc.id}`,
   `UPDATE distancias_parede_comando SET direcao='frente' WHERE versao_id=${doc.id}`,
   `UPDATE sinais_incremento_comando SET comando_chave=5 WHERE versao_id=${doc.id}`,
   `UPDATE distancias_parede_comando SET comando_chave=9 WHERE versao_id=${doc.id} AND comando_chave=5`])assert.throws(()=>sql(statement));
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:doc.id})).blocos,doc.blocos);
  for(const version of [1,2,3,4,5,6])for(const action of ['ler','salvar','publicar'])
   await assert.rejects(()=>oldRpc(page,action,{...doc,blocos:[],operacao:randomUUID()},version),/Atualizar aplicativo/);
  await run(page,keys);await run(page,keys);await page.screenshot({path:'runtime/incremento-distancia-desktop.png'});
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  const publication=await rpc(page,'biblioteca','ler',{id:doc.id});
  await assert.rejects(()=>oldRpc(page,'criar',{labirinto_id:3,origem_id:doc.id,operacao:randomUUID()}),/Atualizar aplicativo/);
  await page.locator('#biblioteca_jogo').click();const card=page.locator(`[data-versao="${doc.id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.equal(await card.locator('[data-tipo=distancia_parede]').count(),4);assert.equal(await card.locator('input,select').count(),0);
  assert.match(await card.locator('[data-tipo=distancia_parede]').first().locator('.linha_bloco').textContent(),/Direita.*→.*direita/);
  assert.match(await card.locator('[data-tipo=incrementar]').first().locator('.linha_bloco').textContent(),/resultado.*−.*origem/);
  await page.locator('#fechar_biblioteca').click();
  console.log('PASS: real editor, immediate dropdowns, signs blocked for typing/paste, signed variables, legacy preview, normalized persistence and stale-client protection.');

  await leave(page);await page.locator('[data-labirinto="3"]').click();await page.locator('#criar_partida').click();await page.locator('[data-carrinho="1"]').first().click();await page.waitForFunction(()=>window.baborace.modo==='grupo');
  await run(page,keys);await run(page,keys);
  await leave(page);assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);
  console.log('PASS: four wall distances and variable subtraction agree in browser training and authoritative shared physics on repeated runs.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator('[data-labirinto="3"]').tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${doc.id}"] .carregar_programa`).tap();await ready(pm);await saved(pm);
  const copy=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(copy.id,doc.id);assert.deepEqual(copy.blocos,doc.blocos);
  for(const width of [320,390]){await pm.setViewportSize({width,height:844});await pm.locator('#sinal_9').scrollIntoViewIfNeeded();
   assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=e.parentElement.clientWidth+1)));}
  await pm.locator('#valor_9').fill('-2,5');assert.equal(await pm.locator('#valor_9').inputValue(),'2,5');
  const blocked=await pm.locator('#valor_9').evaluate(e=>{e.setSelectionRange(0,0);return !e.dispatchEvent(new InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'insertText',data:'-'}));});assert.equal(blocked,true);
  await choose(pm,9,'valor','origem');await saved(pm);await pm.locator('#valor_9').press('ArrowDown');
  assert.deepEqual(await pm.evaluate(()=>window.baborace.editor.cursor),{pai:4,indice:5});
  await pm.locator('#direcao_5').scrollIntoViewIfNeeded();await pm.screenshot({path:'runtime/incremento-distancia-mobile.png'});
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.reload();await ready(pm);await run(pm,keys);
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-30-publico'));
  await mobile.setOffline(false);await pm.waitForFunction(()=>window.baborace.rpc.aberto);
  await pm.locator('#comando_4').getByRole('button',{name:'Apagar Bloco',exact:true}).tap();await pm.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true}).getByRole('button',{name:'Apagar',exact:true}).tap();await saved(pm);
  for(const table of ['distancias_parede_comando','sinais_incremento_comando'])assert.equal(sql(`SELECT COUNT(*) n FROM ${table} WHERE versao_id=${copy.id}`)[0].n,'0');
  assert.equal(sql(`SELECT COUNT(*) n FROM comandos_programa WHERE versao_id=${copy.id} AND chave IN (4,5,6,7,8,9,10)`)[0].n,'0');
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);assert.deepEqual(errors,[]);
  console.log('PASS: 320/390 px, mobile sign filtering, offline PWA execution, nested cascade deletion and immutable original publication.');
 }catch(e){for(const [p,name] of [[page,'desktop'],[pm,'mobile']])if(p&&!p.isClosed())await p.screenshot({path:`runtime/incremento-distancia-falha-${name}.png`}).catch(()=>{});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
