const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{
 input:`<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();try{$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);}catch(mysqli_sql_exception $e){echo json_encode(['erro'=>$e->getCode()]);}`,encoding:'utf8'}));}
const migrate=()=>execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const oldRpc=(p,acao,data={})=>p.evaluate(async({acao,data})=>{const old=BaboPrograma.VERSAO_LINGUAGEM;BaboPrograma.VERSAO_LINGUAGEM=1;try{return await window.baborace.rpc.pedir('biblioteca',acao,data);}finally{BaboPrograma.VERSAO_LINGUAGEM=old;}},{acao,data});
const ready=p=>p.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.editor.posicao);
const saved=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const count=p=>p.evaluate(()=>window.baborace.editor.posicao.batidas_parede);
const counter={sistema:'batidas_parede'};
async function open(c){const p=await c.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function leave(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function run(p,key){await p.locator('#executar').click();await p.waitForFunction(k=>document.getElementById('executar').textContent==='Executar · Enter'&&window.baborace.editor.valores[k]===9&&window.baborace.editor.posicao.batidas_parede===5,key);}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page,pm;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,21);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,titulo:'Igualdade anterior',variaveis:[{chave:'n',nome:'pontos'}],blocos:[{id:1,tipo:'se',esquerda:1,direita:1,blocos:[{id:2,tipo:'definir',destino:'n',valor:3}]}],operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','publicar',{id:legacy.id,revisao:legacy.revisao,operacao:randomUUID()});
  for(const statement of ['DROP TABLE comparacoes_comando','DROP TABLE operadores_comparacao',
   'ALTER TABLE argumentos_comando DROP FOREIGN KEY fk_destino_sistema_definivel, DROP COLUMN exige_definivel',
   "ALTER TABLE argumentos_comando DROP CONSTRAINT ck_argumento_valor, ADD CONSTRAINT ck_argumento_valor CHECK ((literal IS NOT NULL AND variavel_chave IS NULL AND sistema_codigo IS NULL AND parametro IN ('valor','esquerda','direita')) OR (literal IS NULL AND variavel_chave IS NOT NULL AND sistema_codigo IS NULL) OR (literal IS NULL AND variavel_chave IS NULL AND sistema_codigo IS NOT NULL AND parametro IN ('valor','esquerda','direita')))",
   'ALTER TABLE variaveis_sistema DROP INDEX uq_variavel_sistema_definivel, DROP CONSTRAINT ck_variavel_sistema_definivel, DROP COLUMN definivel',
   "DELETE FROM schema_migrations WHERE versao IN ('013_variaveis_sistema_definiveis.sql','014_comparacoes_se.sql','015_texto_cronometro.sql','021_repita_ate.sql')"])
   assert.equal(sql(statement).erro,undefined,statement);
  migrate();migrate();assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:legacy.id}),legacy);assert.deepEqual(await oldRpc(page,'ler',{id:legacy.id}),legacy);
  assert.deepEqual(sql('SELECT codigo,definivel FROM variaveis_sistema ORDER BY codigo'),[{codigo:'batidas_parede',definivel:'1'},{codigo:'cronometro',definivel:'1'},{codigo:'posicao_x',definivel:'0'},{codigo:'posicao_y',definivel:'0'}]);
  assert.deepEqual(sql(`SELECT operador FROM comparacoes_comando WHERE versao_id=${legacy.id}`),[{operador:'='}]);
  console.log('PASS: fresh DDL 013/014 and upgrade from 012 are repeatable; old equality publication/AST/checksums are preserved and remain readable by old clients.');

  await page.locator('[data-labirinto="3"]').click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await ready(page);
  // A legacy publication may have become the current draft; start a separate blank program.
  await page.evaluate(async()=>{const b=window.baborace;b.editor.carregar(await b.repo.novo(3));});
  await page.locator('#comandos [data-tipo=definir]').click();
  assert.equal(await page.locator('#comando_1 select').inputValue(),'sistema:batidas_parede');assert.equal(await page.locator('#valor_1').inputValue(),'0');
  assert.equal(await page.locator('#comando_1 select option').count(),2);
  await page.locator('#mostrar_variaveis').click();await page.locator('#criar_variavel').click();await page.getByLabel('Nome da variável',{exact:true}).fill('batidas na parede');
  await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();await page.locator('#fechar_variaveis').click();
  const key=await page.evaluate(()=>window.baborace.repo.doc.variaveis[0].chave);
  const blocks=[{id:1,tipo:'definir',destino:counter,valor:7},
   {id:2,tipo:'se',esquerda:counter,direita:6,blocos:[{id:3,tipo:'definir',destino:counter,valor:0}]},
   {id:4,tipo:'se',esquerda:counter,direita:1,blocos:[{id:5,tipo:'definir',destino:counter,valor:5}]},
   {id:6,tipo:'se',esquerda:counter,direita:5,blocos:[{id:7,tipo:'definir',destino:key,valor:9}]},
   {id:8,tipo:'incrementar',destino:key,valor:0},{id:9,tipo:'multiplicar',destino:key,valor:1}];
  await page.evaluate(blocos=>{const b=window.baborace;b.repo.doc.blocos=blocos;b.repo.mudou();b.editor.renderizar();},blocks);
  assert.deepEqual(await page.locator('#comparacao_2 option').allTextContents(),['=','>','<']);
  await page.locator('#comparacao_2').selectOption('>');await page.locator('#comparacao_4').selectOption('<');assert.equal(await page.locator('#comparacao_6').inputValue(),'=');
  for(const id of [8,9])assert.equal(await page.locator(`#comando_${id} select option[value^="sistema:"]`).count(),0);
  assert.equal(await page.locator('#comando_1 select option').count(),3);await saved(page);
  const doc=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  assert.deepEqual(sql(`SELECT comando_chave,operador FROM comparacoes_comando WHERE versao_id=${doc.id} ORDER BY comando_chave`),[{comando_chave:'2',operador:'>'},{comando_chave:'4',operador:'<'},{comando_chave:'6',operador:'='}]);
  const destinations=sql(`SELECT comando_chave,variavel_chave,sistema_codigo,exige_definivel FROM argumentos_comando WHERE versao_id=${doc.id} AND parametro='destino' ORDER BY comando_chave`);
  assert.equal(destinations.filter(d=>d.sistema_codigo==='batidas_parede'&&d.variavel_chave===null&&d.exige_definivel==='1').length,3);
  assert.equal(destinations.filter(d=>d.variavel_chave===key&&d.sistema_codigo===null&&d.exige_definivel===null).length,3);
  for(const statement of [
   `UPDATE argumentos_comando SET sistema_codigo='posicao_x' WHERE versao_id=${doc.id} AND comando_chave=1 AND parametro='destino'`,
   `UPDATE argumentos_comando SET variavel_chave='${key}' WHERE versao_id=${doc.id} AND comando_chave=1 AND parametro='destino'`,
   `UPDATE comparacoes_comando SET operador='!' WHERE versao_id=${doc.id}`,
   `UPDATE comparacoes_comando SET tipo_codigo='definir' WHERE versao_id=${doc.id}`,
   "UPDATE variaveis_sistema SET definivel=0 WHERE codigo='batidas_parede'",
   "DELETE FROM variaveis_sistema WHERE codigo='batidas_parede'"])assert.ok(sql(statement).erro,statement);
  for(const node of [{id:1,tipo:'definir',destino:{sistema:'posicao_y'},valor:0},{id:1,tipo:'incrementar',destino:counter,valor:1},
   {id:1,tipo:'definir',destino:counter,valor:-1},{id:1,tipo:'definir',destino:counter,valor:.5},{id:1,tipo:'se',operador:'>=',esquerda:0,direita:0,blocos:[]}])
   await assert.rejects(()=>rpc(page,'biblioteca','salvar',{...doc,blocos:[node],operacao:randomUUID()}));
  await assert.rejects(()=>oldRpc(page,'ler',{id:doc.id}),/Atualizar aplicativo/);
  await assert.rejects(()=>oldRpc(page,'salvar',{...doc,blocos:[],operacao:randomUUID()}),/Atualizar aplicativo/);
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:doc.id})).blocos,doc.blocos);
  await run(page,key);assert.equal(await count(page),5);
  assert.equal(await page.locator('#chips [data-sistema=batidas_parede]').textContent(),'5');assert.equal(await page.locator(`#chips [data-chave="${key}"]`).textContent(),'9,00');
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');const publication=await rpc(page,'biblioteca','ler',{id:doc.id});
  await assert.rejects(()=>oldRpc(page,'criar',{labirinto_id:3,origem_id:doc.id,operacao:randomUUID()}),/Atualizar aplicativo/);
  await page.locator('#biblioteca_jogo').click();const card=page.locator(`[data-versao="${doc.id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
  const preview=await card.innerText();assert.ok(preview.includes('>')&&preview.includes('<')&&preview.includes('batidas na parede (carrinho)'));
  await page.screenshot({path:'runtime/batidas-comparacoes-biblioteca.png'});await page.locator('#fechar_biblioteca').click();
  console.log('PASS: Defina works without declarations; system/user names remain distinct; all three Se operators, normalized destinations, SQL/API guards, browser execution, publication preview and old-cache protection work.');

  await leave(page);await page.locator('[data-labirinto="3"]').click();await page.locator('#criar_partida').click();await page.locator('[data-carrinho="1"]').first().click();await page.waitForFunction(()=>window.baborace.modo==='grupo');
  const otherContext=await browser.newContext(),other=await open(otherContext);other.on('pageerror',e=>errors.push(e.message));await other.locator('[data-labirinto="3"]').click();await other.locator('[data-carrinho="2"]').first().click();await other.waitForFunction(()=>window.baborace.modo==='grupo');
  await run(page,key);assert.equal(await count(other),0);
  await rpc(other,'sala','executar',{variaveis:[],blocos:[{id:1,tipo:'definir',destino:counter,valor:30},{id:2,tipo:'se',operador:'>',esquerda:counter,direita:20,blocos:[{id:3,tipo:'definir',destino:counter,valor:40}]}]});
  await other.waitForFunction(()=>window.baborace.editor.posicao.batidas_parede===40);assert.equal(await count(page),5);
  await rpc(page,'sala','executar',{variaveis:[{chave:'n',nome:'origem'}],blocos:[{id:1,tipo:'definir',destino:'n',valor:-2},{id:2,tipo:'definir',destino:counter,valor:{variavel:'n'}}]});
  await page.waitForFunction(()=>document.getElementById('aviso').textContent.includes('inteiro de 0'));assert.equal(await count(page),5);assert.equal(await count(other),40);
  await leave(other);await otherContext.close();await leave(page);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);
  console.log('PASS: shared server comparisons/writes affect only the executing car; invalid dynamic value preserves its counter and interrupts only its program; publication contains instructions, never live values.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator('[data-labirinto="3"]').tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${doc.id}"] .carregar_programa`).tap();await ready(pm);await saved(pm);
  const copy=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(copy.id,doc.id);assert.deepEqual(copy.blocos,doc.blocos);
  for(const width of [320,390]){
   await pm.setViewportSize({width,height:844});await pm.locator('#comparacao_2').scrollIntoViewIfNeeded();
   assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=e.parentElement.clientWidth+1)));
  }
  await pm.screenshot({path:'runtime/batidas-comparacoes-mobile.png'});await pm.locator('#comparacao_2').selectOption('<');await saved(pm);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:doc.id}),publication);await pm.locator('#comparacao_2').selectOption('>');await saved(pm);
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.reload();await ready(pm);assert.equal(await pm.locator('#comparacao_2').inputValue(),'>');await run(pm,key);
  assert.equal(await count(pm),5);assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-29-publico'));
  await mobile.setOffline(false);await pm.waitForFunction(()=>window.baborace.rpc.aberto);
  const cloned=await rpc(pm,'biblioteca','ler',{id:copy.id});await rpc(pm,'biblioteca','salvar',{...cloned,blocos:[],variaveis:[],operacao:randomUUID()});
  assert.equal(sql(`SELECT COUNT(*) n FROM comparacoes_comando WHERE versao_id=${copy.id}`)[0].n,'0');
  assert.equal(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${copy.id}`)[0].n,'0');
  assert.deepEqual(errors,[]);console.log('PASS: 320/390 px, cloned-version independence, offline PWA comparison/counter execution, and cascade cleanup preserve immutable publications.');
 }catch(e){for(const [p,name] of [[page,'desktop'],[pm,'mobile']])if(p&&!p.isClosed())await p.screenshot({path:`runtime/batidas-comparacoes-falha-${name}.png`}).catch(()=>{});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
