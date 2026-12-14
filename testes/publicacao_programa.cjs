const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement){return JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{input:
 `<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();$r=$db->query(base64_decode('${Buffer.from(statement).toString('base64')}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`,encoding:'utf8'}));}
const rpc=(p,area,acao,data={})=>p.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const saved=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const doc=p=>p.evaluate(()=>structuredClone(window.baborace.repo.doc));
const dialog=p=>p.getByRole('dialog',{name:'Publicar programa',exact:true});
const confirm=p=>dialog(p).getByRole('button',{name:'Publicar',exact:true}).click();
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);return p;}
async function metadata(p,title,comment){await p.locator('#publicar').click();await p.locator('#publicacao_titulo').fill(title);await p.locator('#publicacao_comentario').fill(comment);}
async function published(p){await p.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado'&&!window.baborace.repo.doc.pubOperacao&&!document.getElementById('painel_programa').inert);return doc(p);}
async function preview(p,id,title,comment,button='#biblioteca_jogo'){
 await p.locator(button).click();const card=p.locator(`[data-versao="${id}"]`);await card.locator('.previa_programa[data-pronto=true]').waitFor();
 assert.equal(await card.locator('h3').textContent(),title);assert.equal(await card.locator('.comentario_programa').textContent(),comment);
 assert.equal(await card.locator('.comentario_programa').isVisible(),!!comment);assert.equal(await card.locator('h3 img,.comentario_programa img,.comentario_programa script').count(),0);
 return card;
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];let page,pm;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await open(context);page.on('pageerror',e=>errors.push(e.message));
  const migrations=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');assert.equal(migrations.length,21);
  let old=await rpc(page,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
  old=await rpc(page,'biblioteca','salvar',{...old,titulo:'Publicação anterior',blocos:[{id:1,tipo:'delay',valor:1}],operacao:randomUUID()});
  old=await rpc(page,'biblioteca','publicar',{id:old.id,revisao:old.revisao,operacao:randomUUID()});
  sql('ALTER TABLE versoes_programa DROP COLUMN comentario');sql("DELETE FROM schema_migrations WHERE versao='017_comentario_programa.sql'");
  for(let i=0;i<2;i++)execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:old.id}),old);assert.equal(old.comentario,'');
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),migrations);
  console.log('PASS: fresh DDL 017 and repeatable 016 upgrade preserve old publications, titles, command trees and migration checksums.');

  await page.locator('[data-labirinto="3"]').click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();await page.waitForFunction(()=>window.baborace.modo==='treino');
  await page.evaluate(async()=>{const b=window.baborace;b.editor.carregar(await b.repo.novo(3));});
  await page.locator('#comandos [data-tipo=delay]').click();await saved(page);const initial=await doc(page),initialSaved=await rpc(page,'biblioteca','ler',{id:initial.id});
  await metadata(page,'Não confirmar','Não deve ser gravado');await dialog(page).getByRole('button',{name:'Cancelar',exact:true}).click();
  assert.equal(await page.locator('#publicar').evaluate(e=>e===document.activeElement),true);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:initial.id}),initialSaved);
  assert.equal((await doc(page)).revisao,initial.revisao);assert.equal((await doc(page)).estado,'rascunho');
  await metadata(page,'Cancelar por Escape','Descartar também');await page.keyboard.press('Escape');assert.equal(await dialog(page).count(),0);assert.equal((await doc(page)).titulo,initial.titulo);
  await page.locator('#publicar').click();assert.equal(await page.locator('#publicacao_titulo').inputValue(),initial.titulo);
  assert.equal(await page.locator('#publicacao_comentario').inputValue(),'');
  for(const title of ['', '   ']){await page.locator('#publicacao_titulo').fill(title);await confirm(page);assert.equal(await dialog(page).isVisible(),true);assert.equal((await doc(page)).estado,'rascunho');}
  const title='Percurso 🏁 <img src=x>',comment='Primeira linha: chegada.\n\nSegunda linha: <img src=x onerror=alert(1)> & detalhes.';
  await page.locator('#publicacao_titulo').fill(title);await page.locator('#publicacao_comentario').fill('Linha');await page.locator('#publicacao_comentario').press('Enter');
  assert.equal(await dialog(page).isVisible(),true);assert.equal(await page.locator('#publicacao_comentario').inputValue(),'Linha\n');
  await page.locator('#publicacao_comentario').fill(comment);await page.screenshot({path:'runtime/publicacao-programa-modal-desktop.png'});
  await confirm(page);const first=await published(page);assert.equal(first.numero,1);assert.equal(first.titulo,title);assert.equal(first.comentario,comment);
  const publication=await rpc(page,'biblioteca','ler',{id:first.id});assert.equal(publication.titulo,title);assert.equal(publication.comentario,comment);
  assert.deepEqual(sql(`SELECT titulo,comentario,estado FROM versoes_programa WHERE id=${first.id}`),[{titulo:title,comentario:comment,estado:'publicado'}]);
  assert.equal(await page.locator('#titulo_programa').inputValue(),title);await preview(page,first.id,title,comment);await page.screenshot({path:'runtime/publicacao-programa-biblioteca.png'});await page.locator('#fechar_biblioteca').click();
  await assert.rejects(()=>rpc(page,'biblioteca','salvar',{...publication,titulo:'Outra coisa',comentario:'Mudou',operacao:randomUUID()}),/não pode ser editada/);
  const otherContext=await browser.newContext(),other=await open(otherContext);await other.locator('[data-labirinto="3"]').click();
  await preview(other,first.id,title,comment,'#biblioteca_lobby');await other.locator('#fechar_biblioteca').click();
  console.log('PASS: publish modal prefill, cancel/Escape, required title, multiline optional comment, atomic draft metadata save, immutable publication and safe public cards.');

  let draft=await rpc(other,'biblioteca','criar',{labirinto_id:3,origem_id:first.id,operacao:randomUUID()});assert.equal(draft.comentario,comment);
  const {comentario:omitted,...cached}=draft;
  draft=await rpc(other,'biblioteca','salvar',{...cached,titulo:'Cliente anterior',operacao:randomUUID()});assert.equal(draft.comentario,comment);
  for(const invalid of [null,42,{},'x'.repeat(1001),'a\0b'])await assert.rejects(()=>rpc(other,'biblioteca','salvar',{...draft,comentario:invalid,operacao:randomUUID()}),/Comentário/);
  draft=await rpc(other,'biblioteca','salvar',{...draft,comentario:'x'.repeat(1000),operacao:randomUUID()});assert.equal(draft.comentario.length,1000);
  draft=await rpc(other,'biblioteca','salvar',{...draft,comentario:'  Linha A\r\nLinha B  ',operacao:randomUUID()});assert.equal(draft.comentario,'Linha A\nLinha B');
  draft=await rpc(other,'biblioteca','salvar',{...draft,comentario:'',operacao:randomUUID()});assert.equal(draft.comentario,'');
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:first.id}),publication);await otherContext.close();
  console.log('PASS: cloned metadata, backward-compatible writes without comment, boundary/type validation, newline normalization and explicit empty comments preserve source publications.');

  // Metadata-only edits create another immutable version in the same family.
  await metadata(page,'Segunda versão','Ajuste de descrição');await confirm(page);const second=await published(page);
  assert.notEqual(second.id,first.id);assert.equal(second.origem_id,first.id);assert.equal(second.numero,2);
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:first.id}),publication);
  // Lose the acknowledgement after the server publishes, then edit both fields.
  await page.evaluate(()=>{const rpc=window.baborace.rpc,original=rpc.pedir.bind(rpc);let once=true;rpc.pedir=async(...args)=>{const result=await original(...args);if(once&&args[0]==='biblioteca'&&args[1]==='publicar'){once=false;throw Object.assign(Error('Confirmação perdida'),{codigo:'offline'});}return result;};});
  await metadata(page,'Terceira versão','Comentário confirmado pelo servidor');await confirm(page);
  await page.waitForFunction(()=>window.baborace.repo.doc.pubOperacao&&!document.getElementById('painel_programa').inert);const lost=await doc(page);
  assert.equal(sql(`SELECT estado FROM versoes_programa WHERE id=${lost.id}`)[0].estado,'publicado');
  await metadata(page,'Quarta versão','Outra descrição após a confirmação perdida');await confirm(page);const fourth=await published(page);
  assert.notEqual(fourth.id,lost.id);assert.equal(fourth.numero,4);assert.equal(fourth.origem_id,lost.id);
  const third=await rpc(page,'biblioteca','ler',{id:lost.id});assert.equal(third.titulo,'Terceira versão');assert.equal(third.comentario,'Comentário confirmado pelo servidor');
  assert.equal(sql(`SELECT COUNT(*) n FROM versoes_programa WHERE programa_id=${fourth.programa_id} AND estado='publicado'`)[0].n,'4');
  console.log('PASS: metadata-only changes fork a published program; lost acknowledgements retry once without duplicating versions or losing later title/comment edits.');

  const mobile=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});pm=await open(mobile);pm.on('pageerror',e=>errors.push(e.message));
  await pm.locator('[data-labirinto="3"]').tap();await pm.locator('#biblioteca_lobby').tap();await pm.locator(`[data-versao="${first.id}"] .carregar_programa`).tap();
  await pm.waitForFunction(()=>window.baborace.modo==='treino');await saved(pm);
  await metadata(pm,'Título no celular','Comentário no celular');
  for(const [width,height] of [[320,700],[390,844],[320,360]]){await pm.setViewportSize({width,height});
   assert.ok(await dialog(pm).evaluate(e=>e.scrollWidth<=e.clientWidth+1));await dialog(pm).getByRole('button',{name:'Publicar',exact:true}).scrollIntoViewIfNeeded();
   assert.equal(await dialog(pm).getByRole('button',{name:'Publicar',exact:true}).isVisible(),true);}
  await pm.screenshot({path:'runtime/publicacao-programa-modal-mobile.png'});await dialog(pm).getByRole('button',{name:'Cancelar',exact:true}).tap();
  await pm.waitForFunction(()=>document.getElementById('status_offline').textContent.includes('pronto para treino offline'));await pm.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await mobile.setOffline(true);await pm.evaluate(()=>window.baborace.rpc.ws?.close());await pm.waitForFunction(()=>!window.baborace.rpc.aberto);
  await metadata(pm,'Preparado sem conexão','Descrição guardada offline');await confirm(pm);await pm.waitForFunction(()=>!document.getElementById('painel_programa').inert);
  assert.equal((await doc(pm)).estado,'rascunho');await pm.reload();await pm.waitForFunction(()=>window.baborace?.modo==='treino');
  await pm.locator('#publicar').tap();assert.equal(await pm.locator('#publicacao_titulo').inputValue(),'Preparado sem conexão');assert.equal(await pm.locator('#publicacao_comentario').inputValue(),'Descrição guardada offline');
  await dialog(pm).getByRole('button',{name:'Cancelar',exact:true}).tap();await mobile.setOffline(false);await pm.waitForFunction(()=>window.baborace.rpc.aberto);await saved(pm);
  await metadata(pm,'Publicação sem comentário','');await confirm(pm);const empty=await published(pm);
  assert.equal(empty.comentario,'');await preview(pm,empty.id,'Publicação sem comentário','');
  assert.ok((await pm.evaluate(()=>caches.keys())).includes('baborace-lab-29-publico'));
  assert.deepEqual(await rpc(page,'biblioteca','ler',{id:first.id}),publication);assert.deepEqual(errors,[]);
  console.log('PASS: 320/390 px and short viewport scrolling, cloned prefill, offline metadata recovery, publication after reconnect and hidden empty comment on the card.');
 }catch(e){for(const [p,name] of [[page,'desktop'],[pm,'mobile']])if(p&&!p.isClosed())await p.screenshot({path:`runtime/publicacao-programa-falha-${name}.png`}).catch(()=>{});throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
