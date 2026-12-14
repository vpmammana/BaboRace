const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{
 input:`<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`,encoding:'utf8'}));}
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const settled=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);await p.locator('[data-labirinto="3"]').waitFor();return p;}
async function variable(p,name){await p.locator('#mostrar_variaveis').click();await p.locator('#criar_variavel').click();await p.getByLabel('Nome da variável',{exact:true}).fill(name);await p.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();await p.locator('#fechar_variaveis').click();}
async function choose(p,field,name){await p.locator(field).locator('..').locator('.abrir_variaveis').click();await p.getByRole('listbox',{name:'Variáveis disponíveis'}).getByRole('option',{name,exact:true}).click();}
async function exitGame(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function main(){
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let page;const errors=[];
 try{
  const a=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(a);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,21);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:1,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,variaveis:[{chave:'a',nome:'antiga'}],blocos:[{id:1,tipo:'definir',destino:'a',valor:7}],operacao:randomUUID()});
  // Recreate schema 006 in this disposable DB with an existing normalized tree.
  sql("DELETE FROM parametros_comando WHERE tipo_codigo='se'");sql('DROP TABLE comparacoes_comando');sql("DELETE FROM schema_migrations WHERE versao IN ('014_comparacoes_se.sql','021_repita_ate.sql')");sql("DELETE FROM tipos_comando WHERE codigo IN ('se','sair_laco','parar')");
  sql("ALTER TABLE argumentos_comando DROP CONSTRAINT ck_argumento_valor, ADD CONSTRAINT CONSTRAINT_1 CHECK ((literal IS NOT NULL AND variavel_chave IS NULL AND parametro='valor') OR (literal IS NULL AND variavel_chave IS NOT NULL))");
  sql("DELETE FROM schema_migrations WHERE versao IN ('007_controle_fluxo.sql','008_variaveis_posicao.sql')");
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:legacy.id}),legacy);
  assert.deepEqual(sql("SELECT nome FROM parametros_comando WHERE tipo_codigo='se' ORDER BY nome"),[{nome:'direita'},{nome:'esquerda'}]);
  console.log('PASS: fresh DDL 007 and upgrading 006 preserve earlier checksums, saved programs and normalized variable references; migration reruns safely.');

  await page.locator('[data-labirinto="3"]').click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();
  await page.waitForFunction(()=>window.baborace.modo==='treino');
  for(const name of ['contador','limite'])await variable(page,name);
  const keys=await page.evaluate(()=>Object.fromEntries(window.baborace.repo.doc.variaveis.map(v=>[v.nome,v.chave])));
  const insert=tipo=>page.locator(`#comandos [data-tipo="${tipo}"]`).click();
  await insert('sair_laco');assert.equal(await page.locator('#programa [data-tipo=sair_laco]').count(),0);assert.match(await page.locator('#aviso').innerText(),/dentro de Repete/);
  await insert('definir');await insert('definir');await page.locator('#comando_2 select').selectOption(keys.limite);await page.locator('#valor_2').fill('3');
  await insert('loop');await page.locator('.inserir[data-pai="3"][data-indice="0"]').click();await insert('incrementar');await insert('se');
  await choose(page,'#direita_5','limite');assert.equal(await page.locator('#esquerda_5').inputValue(),'contador');
  assert.match(await page.locator('#comando_5>.corpo_bloco>.linha_bloco').innerText(),/=.*então/s);
  await page.locator('#direita_5').press('ArrowDown');assert.deepEqual(await page.evaluate(()=>window.baborace.editor.cursor),{pai:3,indice:2});
  await page.locator('.inserir[data-pai="5"][data-indice="0"]').click();await insert('sair_laco');
  await page.locator('.inserir[data-pai="0"][data-indice="3"]').click();await insert('incrementar');await page.locator('#valor_7').fill('10');
  await insert('parar');await insert('incrementar');await page.locator('#valor_9').fill('100');await settled(page);
  const saved=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:saved.id})).blocos,saved.blocos);
  const operands=sql(`SELECT parametro,variavel_chave,literal FROM argumentos_comando WHERE versao_id=${saved.id} AND comando_chave=5 ORDER BY parametro`);
  assert.deepEqual(operands,[{parametro:'direita',variavel_chave:keys.limite,literal:null},{parametro:'esquerda',variavel_chave:keys.contador,literal:null}]);
  assert.equal(Number(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${saved.id} AND comando_chave IN (6,8)`)[0].n),0);
  await page.locator('#executar').click();await page.waitForFunction(k=>window.baborace.editor.valores[k]===13&&document.getElementById('executar').textContent==='Executar · Enter',keys.contador);
  assert.equal(await page.evaluate(()=>window.baborace.visual.world.actors.get(window.baborace.carro).program),null);
  await page.screenshot({path:'runtime/fluxo-editor-desktop.png'});
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  await page.locator('#biblioteca_jogo').click();const preview=page.locator(`[data-versao="${saved.id}"]`);await preview.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.equal(await preview.locator('[data-tipo=se]>.corpo_bloco>.linha_bloco .referencia_variavel').count(),2);
  assert.equal(await preview.locator('[data-tipo=parar] .argumento_bloco').count(),0);
  assert.equal(await preview.locator('input,select,.inserir').count(),0);await page.screenshot({path:'runtime/fluxo-biblioteca.png'});await page.locator('#fechar_biblioteca').click();
  console.log('PASS: UI creates Se with editable operands, nested break, program stop and internal +; SQL roundtrip and read-only library preview preserve the program; training ends at 13, skipping later commands.');

  await exitGame(page);const room=await rpc(page,'sala','criar',{labirinto_id:3});
  const b=await browser.newContext({viewport:{width:1280,height:900}}),other=await open(b);other.on('pageerror',e=>errors.push(e.message));
  await other.locator('[data-labirinto="3"]').click();
  await page.locator(`[data-instancia="${room.id}"][data-carrinho="1"]`).click();await other.locator(`[data-instancia="${room.id}"][data-carrinho="2"]`).click();
  await Promise.all([page.waitForFunction(()=>window.baborace.modo==='grupo'),other.waitForFunction(()=>window.baborace.modo==='grupo')]);
  await rpc(other,'sala','executar',{variaveis:[{chave:'n',nome:'n'}],blocos:[{id:1,tipo:'loop',blocos:[{id:2,tipo:'incrementar',destino:'n',valor:1}]}]});
  await page.locator('#executar').click();await page.waitForFunction(k=>window.baborace.editor.valores[k]===13&&document.getElementById('executar').textContent==='Executar · Enter',keys.contador);
  assert.equal(await other.locator('#executar').textContent(),'Interromper · Enter');assert.ok(await other.evaluate(()=>window.baborace.editor.valores.n>0));
  await rpc(other,'sala','parar');await exitGame(other);await b.close();await exitGame(page);
  console.log('PASS: shared server execution matches browser training; stop affects only its own player while the other program continues.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});const pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator('[data-labirinto="3"]').tap();await pm.locator('#treinar').tap();await pm.locator('#dialogo_acoes button').first().tap();await pm.waitForFunction(()=>window.baborace.modo==='treino');
  await variable(pm,'esquerda');await pm.locator('#comandos [data-tipo=se]').tap();await variable(pm,'direita');
  await choose(pm,'#direita_1','direita');
  await pm.locator('#mostrar_variaveis').tap();for(const name of ['esquerda','direita']){await pm.getByRole('button',{name:'Excluir variável '+name,exact:true}).tap();assert.match(await pm.locator('#aviso').innerText(),/variável está em uso/);assert.equal(await pm.locator('#dialogo[open]').count(),0);}
  await pm.locator('#fechar_variaveis').tap();await pm.locator('#esquerda_1').fill('0');await pm.locator('#direita_1').fill('0');
  await pm.locator('.inserir[data-pai="1"][data-indice="0"]').tap();await pm.locator('#comandos [data-tipo=parar]').tap();await settled(pm);
  const mobileDoc=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.deepEqual((await rpc(pm,'biblioteca','ler',{id:mobileDoc.id})).blocos,mobileDoc.blocos);
  assert.deepEqual(sql(`SELECT parametro,literal FROM argumentos_comando WHERE versao_id=${mobileDoc.id} AND comando_chave=1 ORDER BY parametro`),[{parametro:'direita',literal:'0'},{parametro:'esquerda',literal:'0'}]);
  assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=e.parentElement.clientWidth+1)));
  await pm.screenshot({path:'runtime/fluxo-mobile.png'});
  await pm.evaluate(()=>navigator.serviceWorker.ready);await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);await mobile.setOffline(true);await pm.reload();
  await pm.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.repo.doc);assert.deepEqual(await pm.evaluate(()=>window.baborace.repo.doc.blocos),mobileDoc.blocos);
  await pm.locator('#executar').tap();await pm.waitForFunction(()=>!window.baborace.visual.world.actors.get(window.baborace.carro).program);
  await mobile.setOffline(false);await settled(pm);
  // Confirmed deletion of Se must cascade through its body and operands.
  await pm.getByRole('button',{name:'Apagar Se',exact:true}).tap();await pm.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true}).getByRole('button',{name:'Apagar',exact:true}).tap();await settled(pm);
  assert.deepEqual((await rpc(pm,'biblioteca','ler',{id:mobileDoc.id})).blocos,[]);
  assert.equal(Number(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${mobileDoc.id}`)[0].n),0);
  assert.equal(Number(sql(`SELECT COUNT(*) n FROM comandos_programa WHERE versao_id=${mobileDoc.id}`)[0].n),1);
  assert.deepEqual(errors,[]);
  console.log('PASS: mobile operands include newly created variables, both sides protect referenced variables, literals roundtrip, offline execution works and Se deletion cascades through children/arguments.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/fluxo-falha.png'});throw e;}
 finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
