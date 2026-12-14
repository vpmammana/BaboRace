const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function php(code){return execFileSync('docker',[...compose,'exec','-T','web','php'],{input:'<?php require "/var/www/baborace/php/labirintos.php"; $db=baborace_db(); '+code,encoding:'utf8'});}
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(php(`try{$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);}catch(Throwable $e){echo json_encode(['erro'=>$e->getMessage()]);}`));}
const migrate=()=>execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const settled=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function exitGame(p){await p.locator('#sair').click();await p.getByRole('button',{name:'Sair da partida',exact:true}).click();await p.waitForFunction(()=>window.baborace.modo==='lobby');}
async function main(){
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(before.length,20);
  let legacy=await rpc(page,'biblioteca','criar',{labirinto_id:1,operacao:randomUUID()});
  legacy=await rpc(page,'biblioteca','salvar',{...legacy,blocos:[{id:1,tipo:'se_tocar',alvo:{tipo:'objeto'},blocos:[]}],operacao:randomUUID()});
  assert.equal(sql('ALTER TABLE alvos_contato_comando DROP FOREIGN KEY fk_alvo_objeto, DROP FOREIGN KEY fk_alvo_carrinho, DROP CONSTRAINT ck_alvo_identidade, DROP COLUMN objeto_colocacao_id, DROP COLUMN carrinho_id').erro,undefined);
  sql("DELETE FROM schema_migrations WHERE versao='012_alvos_contato_individuais.sql'");migrate();migrate();
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);assert.deepEqual(await rpc(page,'biblioteca','ler',{id:legacy.id}),legacy);
  const fixture=JSON.parse(php(`$db->begin_transaction();
   $db->query("INSERT INTO labirintos (nome,arquivo,sha256,origem_id) SELECT 'Teste de alvos individuais',arquivo,sha256,id FROM labirintos WHERE id=3");$id=$db->insert_id;
   $db->query("INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo) SELECT $id,id,24,50,0 FROM objetos WHERE nome='Caixa' ORDER BY id LIMIT 1");$box1=$db->insert_id;
   $db->query("INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo) SELECT $id,id,60,50,0 FROM objetos WHERE nome='Caixa' ORDER BY id LIMIT 1");$box2=$db->insert_id;
   $db->query("INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo) SELECT $id,id,80,50,0 FROM objetos WHERE nome='Chegada' ORDER BY id LIMIT 1");$finish=$db->insert_id;
   lab_snapshot($db,$id);
   $db->query("UPDATE perfis_labirinto SET forma='retangulo',largura=2,altura=2,massa=1,amortecimento=0,atrito=0,elasticidade=1,rotacao=0,vertices=NULL WHERE labirinto_id=$id");
   $db->query("UPDATE carrinhos_labirinto SET x=CASE carrinho_id WHEN 1 THEN 20 WHEN 2 THEN 40 ELSE 90 END,y=CASE WHEN carrinho_id IN (1,2) THEN 50 ELSE 60+4*carrinho_id END WHERE labirinto_id=$id");
   $db->query("UPDATE modelos_objetos_labirinto SET corpo='estatico' WHERE labirinto_id=$id");
   $db->query("UPDATE labirintos SET publicado=1 WHERE id=$id");$db->commit();echo json_encode(['id'=>$id,'box1'=>$box1,'box2'=>$box2,'finish'=>$finish]);`));
  await page.reload();await page.locator(`[data-labirinto="${fixture.id}"]`).click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await page.waitForFunction(()=>window.baborace.modo==='treino');
  await page.locator('#mostrar_variaveis').click();await page.locator('#criar_variavel').click();await page.getByLabel('Nome da variável',{exact:true}).fill('toques');await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();await page.locator('#fechar_variaveis').click();
  const insert=t=>page.locator(`#comandos [data-tipo="${t}"]`).click(),slot=(pai,indice)=>page.locator(`.inserir[data-pai="${pai}"][data-indice="${indice}"]`).click();
  await insert('Fx');await page.locator('#valor_1').fill('5000');await insert('se_tocar');
  const target=page.locator('#comando_2 .alvo_contato');
  assert.deepEqual(await target.locator('optgroup[label=Categorias] option').allTextContents(),['Qualquer objeto','Qualquer carrinho','Qualquer um']);
  assert.deepEqual(await target.locator('optgroup[label="Objetos deste labirinto"] option').allTextContents(),['Caixa 1','Caixa 2','Chegada']);
  assert.equal(await target.locator('optgroup[label="Carrinhos deste labirinto"] option').count(),await page.evaluate(()=>window.baborace.pacote.carrinhos.length));
  assert.match(await target.locator('option[value="carrinho:1"]').innerText(),/seu carrinho/);
  await target.selectOption('objeto:'+fixture.box1);await slot(2,0);await insert('incrementar');
  await slot(0,2);await insert('se_tocar');await page.locator('#comando_4 .alvo_contato').selectOption('objeto:'+fixture.box2);await slot(4,0);await insert('incrementar');await page.locator('#valor_5').fill('10');
  await slot(0,3);await insert('se_tocar');await page.locator('#comando_6 .alvo_contato').selectOption('objeto');await slot(6,0);await insert('incrementar');await page.locator('#valor_7').fill('100');
  await slot(0,4);await insert('parar');await settled(page);
  const saved=await page.evaluate(()=>structuredClone(window.baborace.repo.doc)),key=saved.variaveis[0].chave;
  const stored=await rpc(page,'biblioteca','ler',{id:saved.id});assert.deepEqual(stored.blocos,saved.blocos);
  const rows=sql(`SELECT filtro,objeto_colocacao_id,carrinho_id FROM alvos_contato_comando WHERE versao_id=${saved.id} ORDER BY comando_chave`);
  assert.deepEqual(rows,[{filtro:'objeto',objeto_colocacao_id:String(fixture.box1),carrinho_id:null},{filtro:'objeto',objeto_colocacao_id:String(fixture.box2),carrinho_id:null},{filtro:'objeto',objeto_colocacao_id:null,carrinho_id:null}]);
  const foreign=Number(sql('SELECT id FROM labirinto_objetos WHERE labirinto_id=3 ORDER BY id LIMIT 1')[0].id);
  for(const alvo of [{tipo:'objeto',id:foreign},{tipo:'carrinho',id:999999}]){
   const blocks=structuredClone(saved.blocos);blocks[1].alvo=alvo;
   await assert.rejects(()=>rpc(page,'biblioteca','salvar',{...saved,blocos:blocks,operacao:randomUUID()}),/não pertence/);
  }
  assert.ok(sql(`UPDATE alvos_contato_comando SET carrinho_id=1 WHERE versao_id=${saved.id} AND comando_chave=2`).erro);
  assert.ok(sql(`UPDATE alvos_contato_comando SET objeto_colocacao_id=4294967295 WHERE versao_id=${saved.id} AND comando_chave=2`).erro);
  assert.ok(sql(`DELETE FROM labirinto_objetos WHERE id=${fixture.box1}`).erro);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:saved.id}),stored);
  sql("DELETE FROM schema_migrations WHERE versao='012_alvos_contato_individuais.sql'");migrate();assert.deepEqual(await rpc(page,'biblioteca','ler',{id:saved.id}),stored);
  await page.locator('#executar').click();await page.waitForFunction(k=>window.baborace.editor.valores[k]===101&&document.getElementById('executar').textContent==='Executar · Enter',key);
  await page.screenshot({path:'runtime/alvos-desktop.png'});
  await page.locator('#publicar').click();await page.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await page.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
  const publication=await rpc(page,'biblioteca','ler',{id:saved.id});await exitGame(page);await page.locator('#biblioteca_lobby').click();
  const card=page.locator(`[data-versao="${saved.id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
  assert.match(await card.innerText(),/Caixa 1/);assert.match(await card.innerText(),/Caixa 2/);assert.doesNotMatch(await card.innerText(),/indisponível/);await page.locator('#fechar_biblioteca').click();
  console.log('PASS: DDL 012 upgrade/idempotence preserves categories; all actors and repeated placements listed; exact target roundtrip, relational guards, foreign-maze rejection, training and named lobby library previews.');

  const room=await rpc(page,'sala','criar',{labirinto_id:fixture.id}),otherContext=await browser.newContext(),other=await open(otherContext);other.on('pageerror',e=>errors.push(e.message));
  await other.locator(`[data-labirinto="${fixture.id}"]`).click();await page.locator(`[data-instancia="${room.id}"][data-carrinho="1"]`).click();await other.locator(`[data-instancia="${room.id}"][data-carrinho="2"]`).click();
  await page.locator('#executar').click();await page.waitForFunction(k=>window.baborace.editor.valores[k]===101,key);
  const variables=[{chave:'n',nome:'toques'}],child=[{id:9,tipo:'incrementar',destino:'n',valor:1}];
  await assert.rejects(()=>rpc(page,'sala','executar',{variaveis:variables,blocos:[{id:1,tipo:'se_tocar',alvo:{tipo:'objeto',id:foreign},blocos:child}]}),/não pertence/);
  await rpc(other,'sala','executar',{variaveis:variables,blocos:[{id:1,tipo:'loop',blocos:[{id:2,tipo:'se_tocar',alvo:{tipo:'carrinho',id:1},blocos:child}]}]});
  await rpc(page,'sala','executar',{variaveis:variables,blocos:[{id:1,tipo:'va_para_x',valor:35},{id:2,tipo:'Fx',valor:5000},{id:3,tipo:'se_tocar',alvo:{tipo:'carrinho',id:2},blocos:child}]});
  await Promise.all([page.waitForFunction(()=>window.baborace.editor.valores.n===1),other.waitForFunction(()=>window.baborace.editor.valores.n>=1)]);
  await rpc(page,'sala','executar',{variaveis:variables,blocos:[{id:1,tipo:'va_para_x',valor:76},{id:2,tipo:'Fx',valor:5000},{id:3,tipo:'se_tocar',alvo:{tipo:'objeto',id:fixture.finish},blocos:child}]});
  await page.waitForFunction(()=>window.baborace.editor.valores.n===1);await exitGame(other);await otherContext.close();await exitGame(page);
  console.log('PASS: shared execution distinguishes selected boxes, both players detect the selected other car, specific arrival sensor triggers, and cross-maze targets are rejected by the execution API.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true}),pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator(`[data-labirinto="${fixture.id}"]`).tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${saved.id}"] .carregar_programa`).tap();await pm.waitForFunction(()=>window.baborace.modo==='treino');
  await pm.locator('#comando_2 .alvo_contato').selectOption('carrinho:2');await settled(pm);
  const copy=await pm.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(copy.id,saved.id);
  assert.deepEqual(sql(`SELECT filtro,objeto_colocacao_id,carrinho_id FROM alvos_contato_comando WHERE versao_id=${copy.id} AND comando_chave=2`),[{filtro:'carrinho',objeto_colocacao_id:null,carrinho_id:'2'}]);
  assert.deepEqual(await rpc(pm,'biblioteca','ler',{id:saved.id}),{...publication,minha:false});
  assert.ok(await pm.locator('#programa .bloco').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=e.parentElement.clientWidth+1)));
  await pm.locator('#comando_2').scrollIntoViewIfNeeded();await pm.screenshot({path:'runtime/alvos-mobile.png'});
  await pm.evaluate(()=>navigator.serviceWorker.ready);await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);await mobile.setOffline(true);await pm.reload();await pm.waitForFunction(()=>window.baborace?.modo==='treino');
  assert.equal(await pm.locator('#comando_2 .alvo_contato').inputValue(),'carrinho:2');assert.equal(await pm.locator('#comando_4 .alvo_contato').inputValue(),'objeto:'+fixture.box2);
  await pm.locator('#executar').tap();await pm.waitForFunction(k=>window.baborace.editor.valores[k]===100,key);
  await mobile.setOffline(false);await settled(pm);await pm.getByRole('button',{name:'Apagar Se tocar',exact:true}).first().tap();await pm.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true}).getByRole('button',{name:'Apagar',exact:true}).tap();await settled(pm);
  assert.equal(Number(sql(`SELECT COUNT(*) n FROM alvos_contato_comando WHERE versao_id=${copy.id} AND comando_chave=2`)[0].n),0);
  assert.deepEqual(await rpc(pm,'biblioteca','ler',{id:saved.id}),{...publication,minha:false});assert.deepEqual(errors,[]);
  console.log('PASS: mobile options fit, derived copy keeps exact identities, offline restoration/execution treats absent cars as no contact, and deleting a branch cascades without changing its publication.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/alvos-falha.png'});throw e;}
 finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
