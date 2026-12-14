const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function php(code){return execFileSync('docker',[...compose,'exec','-T','web','php'],{input:'<?php require "/var/www/baborace/php/labirintos.php"; $db=baborace_db(); '+code,encoding:'utf8'});}
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(php(`$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`));}
function migrate(){execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);}
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const settled=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);await p.locator('[data-labirinto="3"]').waitFor();return p;}
async function exitGame(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function main(){
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];
 let page;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,19);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:1,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,variaveis:[{chave:'a',nome:'antiga'}],blocos:[{id:1,tipo:'definir',destino:'a',valor:7}],operacao:randomUUID()});
  sql('DROP TABLE alvos_contato_comando');sql("DELETE FROM tipos_comando WHERE codigo IN ('bloco','se_tocar')");sql("DELETE FROM schema_migrations WHERE versao IN ('010_se_tocar_bloco.sql','012_alvos_contato_individuais.sql')");migrate();migrate();
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:legacy.id}),legacy);
  assert.deepEqual(sql("SELECT codigo,composto FROM tipos_comando WHERE codigo IN ('bloco','se_tocar') ORDER BY codigo"),[{codigo:'bloco',composto:'1'},{codigo:'se_tocar',composto:'1'}]);
  console.log('PASS: DDL 010 installs from scratch and upgrades 009 without changing saved programs or earlier checksums.');
  // A dedicated published fixture avoids changing any existing maze or global profile.
  const fixture=JSON.parse(php(`$db->begin_transaction();
    $db->query("INSERT INTO labirintos (nome,arquivo,sha256,origem_id) SELECT 'Teste de contatos',arquivo,sha256,id FROM labirintos WHERE id=3");$id=$db->insert_id;
    $db->query("INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo) SELECT $id,id,24,50,0 FROM objetos WHERE nome='Caixa' ORDER BY id LIMIT 1");$object=$db->insert_id;
    lab_snapshot($db,$id);
    $db->query("UPDATE perfis_labirinto SET forma='retangulo',largura=2,altura=2,massa=1,amortecimento=0,atrito=0,elasticidade=1,rotacao=0,vertices=NULL WHERE labirinto_id=$id");
    $db->query("UPDATE carrinhos_labirinto SET x=CASE carrinho_id WHEN 1 THEN 20 WHEN 2 THEN 60 ELSE 90 END,y=CASE WHEN carrinho_id IN (1,2) THEN 50 ELSE 60+4*carrinho_id END WHERE labirinto_id=$id");
    $db->query("UPDATE modelos_objetos_labirinto SET corpo='estatico',comportamento='solido' WHERE labirinto_id=$id");
    $db->query("UPDATE labirintos SET publicado=1 WHERE id=$id");$db->commit();echo json_encode(['id'=>$id,'object'=>$object]);`));
  await page.reload();await page.locator(`[data-labirinto="${fixture.id}"]`).click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await page.waitForFunction(()=>window.baborace.modo==='treino');
  await page.locator('#mostrar_variaveis').click();await page.locator('#criar_variavel').click();await page.getByLabel('Nome da variável',{exact:true}).fill('toques');await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();await page.locator('#fechar_variaveis').click();
  const key=await page.evaluate(()=>window.baborace.repo.doc.variaveis[0].chave),insert=tipo=>page.locator(`#comandos [data-tipo="${tipo}"]`).click();
  await insert('Fx');await page.locator('#valor_1').fill('5000');await insert('se_tocar');
  const target=page.locator('#comando_2 .alvo_contato');assert.equal(await target.inputValue(),'qualquer');
  assert.deepEqual(await target.locator('optgroup[label=Categorias] option').allTextContents(),['Qualquer objeto','Qualquer carrinho','Qualquer um']);
  assert.equal(await target.locator('option').count(),await page.evaluate(()=>3+window.baborace.pacote.objetos.length+window.baborace.pacote.carrinhos.length));
  await target.selectOption('objeto');
  await page.locator('.inserir[data-pai="2"][data-indice="0"]').click();await insert('bloco');
  assert.equal(await page.locator('#comando_3>.corpo_bloco>.linha_bloco input').count(),0);
  await page.locator('.inserir[data-pai="3"][data-indice="0"]').click();await insert('incrementar');
  await page.locator('.inserir[data-pai="0"][data-indice="2"]').click();await insert('bloco');
  await page.locator('.inserir[data-pai="5"][data-indice="0"]').click();await insert('incrementar');await page.locator('#valor_6').fill('10');
  await page.locator('.inserir[data-pai="0"][data-indice="3"]').click();await insert('parar');await settled(page);
  const saved=await page.evaluate(()=>structuredClone(window.baborace.repo.doc));
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:saved.id})).blocos,saved.blocos);
  assert.deepEqual(sql(`SELECT filtro FROM alvos_contato_comando WHERE versao_id=${saved.id}`),[{filtro:'objeto'}]);
  assert.equal(Number(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${saved.id} AND comando_chave IN (2,3,5)`)[0].n),0);
  for(const alvo of [{tipo:'qualquer',id:1},{tipo:'parede'}]){
   const changed=structuredClone(saved.blocos);changed[1].alvo=alvo;
   await assert.rejects(()=>rpc(page,'biblioteca','salvar',{...saved,blocos:changed,operacao:randomUUID()}),/alvo/i);
  }
  assert.deepEqual((await rpc(page,'biblioteca','ler',{id:saved.id})).blocos,saved.blocos);
  sql("DELETE FROM schema_migrations WHERE versao IN ('010_se_tocar_bloco.sql','012_alvos_contato_individuais.sql')");migrate();assert.deepEqual((await rpc(page,'biblioteca','ler',{id:saved.id})).blocos,saved.blocos);
  await page.locator('#executar').click();await page.waitForFunction(k=>window.baborace.editor.valores[k]===11&&document.getElementById('executar').textContent==='Executar · Enter',key);
  await page.screenshot({path:'runtime/se-tocar-desktop.png'});
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  await page.locator('#biblioteca_jogo').click();const preview=page.locator(`[data-versao="${saved.id}"]`);await preview.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.match(await preview.locator('[data-tipo=se_tocar]>.corpo_bloco>.linha_bloco').innerText(),/Qualquer objeto.*então/s);
  assert.equal(await preview.locator('[data-tipo=bloco]').count(),2);assert.equal(await preview.locator('input,select,.inserir').count(),0);
  await page.screenshot({path:'runtime/se-tocar-biblioteca.png'});await page.locator('#fechar_biblioteca').click();
  console.log('PASS: editor creates Se tocar with three target categories and nested Bloco; normalized SQL roundtrip, target validation, repeat migration, training and public preview preserve the program.');

  await exitGame(page);const room=await rpc(page,'sala','criar',{labirinto_id:fixture.id});
  const otherContext=await browser.newContext(),other=await open(otherContext);other.on('pageerror',e=>errors.push(e.message));
  await other.locator(`[data-labirinto="${fixture.id}"]`).click();
  await page.locator(`[data-instancia="${room.id}"][data-carrinho="1"]`).click();await other.locator(`[data-instancia="${room.id}"][data-carrinho="2"]`).click();
  await Promise.all([page.waitForFunction(()=>window.baborace.modo==='grupo'),other.waitForFunction(()=>window.baborace.modo==='grupo')]);
  await page.locator('#executar').click();await page.waitForFunction(k=>window.baborace.editor.valores[k]===11&&document.getElementById('executar').textContent==='Executar · Enter',key);
  const variables=[{chave:'n',nome:'contatos'}],body=[{id:6,tipo:'incrementar',destino:'n',valor:1}];
  await rpc(other,'sala','executar',{variaveis:variables,blocos:[{id:1,tipo:'loop',blocos:[{id:2,tipo:'se_tocar',alvo:{tipo:'carrinho'},blocos:body}]}]});
  await rpc(page,'sala','executar',{variaveis:variables,blocos:[{id:1,tipo:'va_para_x',valor:55},{id:2,tipo:'va_para_y',valor:50},{id:3,tipo:'Fx',valor:5000},
   {id:4,tipo:'se_tocar',alvo:{tipo:'carrinho'},blocos:body},{id:7,tipo:'parar'}]});
  await Promise.all([page.waitForFunction(()=>window.baborace.editor.valores.n===1),other.waitForFunction(()=>window.baborace.editor.valores.n>=1)]);
  assert.equal(await other.locator('#executar').textContent(),'Interromper · Enter');
  await rpc(other,'sala','parar');await exitGame(other);await otherContext.close();await exitGame(page);
  console.log('PASS: shared server matches browser execution; two players independently detect their own car-to-car contact.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true}),pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator(`[data-labirinto="${fixture.id}"]`).tap();await pm.locator('#biblioteca_lobby').tap();
  await pm.locator(`[data-versao="${saved.id}"] .carregar_programa`).tap();await pm.waitForFunction(()=>window.baborace.modo==='treino');
  await pm.locator('#comando_2 .alvo_contato').selectOption('carrinho');await settled(pm);
  const copy=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(copy.id,saved.id);
  assert.deepEqual(sql(`SELECT filtro FROM alvos_contato_comando WHERE versao_id=${copy.id}`),[{filtro:'carrinho'}]);
  assert.deepEqual((await rpc(pm,'biblioteca','ler',{id:saved.id})).blocos,saved.blocos);
  assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=e.parentElement.clientWidth+1)));
  await pm.locator('#comando_2').scrollIntoViewIfNeeded();await pm.screenshot({path:'runtime/se-tocar-mobile.png'});
  await pm.evaluate(()=>navigator.serviceWorker.ready);await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);await mobile.setOffline(true);await pm.reload();
  await pm.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.repo.doc);assert.deepEqual(await pm.evaluate(()=>window.baborace.repo.doc.blocos),copy.blocos);
  await pm.locator('#executar').tap();await pm.waitForFunction(k=>window.baborace.editor.valores[k]===10&&document.getElementById('executar').textContent==='Executar · Enter',key);
  await mobile.setOffline(false);await settled(pm);
  await pm.getByRole('button',{name:'Apagar Se tocar',exact:true}).tap();await pm.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true}).getByRole('button',{name:'Apagar',exact:true}).tap();await settled(pm);
  assert.equal(Number(sql(`SELECT COUNT(*) n FROM alvos_contato_comando WHERE versao_id=${copy.id}`)[0].n),0);
  assert.equal(Number(sql(`SELECT COUNT(*) n FROM comandos_programa WHERE versao_id=${copy.id} AND chave IN (2,3,4)`)[0].n),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: mobile target selection, immutable published program, local recovery/offline execution and deletion cascade through contact targets and nested blocks.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/se-tocar-falha.png'});throw e;}
 finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
