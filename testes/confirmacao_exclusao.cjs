const assert=require('node:assert/strict');
const {chromium}=require('playwright');
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(process.env.BABORACE_TEST_PROJECT||''),'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const settled=p=>p.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
const saved=p=>p.evaluate(()=>window.baborace.rpc.pedir('biblioteca','ler',{id:window.baborace.repo.doc.id}));
const tree=p=>p.evaluate(()=>structuredClone(window.baborace.repo.doc.blocos));
const closed=p=>p.waitForFunction(()=>!document.getElementById('dialogo').open&&!window.baborace.editor.confirmandoExclusao);
async function main(){
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let page;const errors=[];
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/html/laboratorio.html');await page.waitForFunction(()=>window.baborace?.rpc.aberto);
  await page.locator('[data-labirinto="3"]').click();await page.locator('#treinar').click();await page.locator('#dialogo_acoes button').first().click();
  await page.waitForFunction(()=>window.baborace.modo==='treino'&&!!window.baborace.visual.world);
  const dialog=page.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true});
  for(const name of ['contador','temporária']){
   await page.locator('#mostrar_variaveis').click();await page.locator('#criar_variavel').click();await page.getByLabel('Nome da variável',{exact:true}).fill(name);
   await page.locator('#dialogo_acoes').getByRole('button',{name:'Criar',exact:true}).click();await page.locator('#fechar_variaveis').click();
  }
  for(const tipo of ['Fx','repeticao'])await page.locator(`#comandos [data-tipo="${tipo}"]`).click();
  await page.locator('.inserir[data-pai="2"][data-indice="0"]').click();await page.locator('#comandos [data-tipo="loop"]').click();
  await page.locator('.inserir[data-pai="3"][data-indice="0"]').click();await page.locator('#comandos [data-tipo="Fy"]').click();
  await page.locator('.inserir[data-pai="0"][data-indice="2"]').click();await page.locator('#comandos [data-tipo="definir"]').click();await settled(page);
  const before=await saved(page),cursor=await page.evaluate(()=>window.baborace.editor.cursor);
  const repeat=page.locator('#comando_2').getByRole('button',{name:'Apagar Repete',exact:true});
  await repeat.click();await dialog.waitFor();
  assert.match(await dialog.innerText(),/Todos os comandos dentro dele também serão apagados/);
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Cancelar');
  assert.deepEqual(await tree(page),before.blocos);assert.deepEqual(await saved(page),before);
  await page.screenshot({path:'runtime/exclusao-desktop.png'});
  await dialog.getByRole('button',{name:'Cancelar',exact:true}).click();await closed(page);
  assert.deepEqual(await tree(page),before.blocos);assert.deepEqual(await page.evaluate(()=>window.baborace.editor.cursor),cursor);
  assert.equal(await repeat.evaluate(e=>e===document.activeElement),true);
  await repeat.press('Enter');await dialog.waitFor();await page.keyboard.press('Enter');await closed(page);
  assert.deepEqual(await tree(page),before.blocos);assert.equal(await page.evaluate(()=>!!window.baborace.visual.world.actors.get(window.baborace.carro).program),false);
  await repeat.press('Space');await dialog.waitFor();await page.keyboard.press('Escape');await closed(page);
  assert.deepEqual(await saved(page),before);
  await page.locator('.inserir[data-pai="0"][data-indice="1"]').click();await page.locator('#programa').press('Delete');await dialog.waitFor();
  await page.keyboard.press('Escape');await closed(page);assert.deepEqual(await tree(page),before.blocos);
  console.log('PASS: mouse, Enter, Space and Delete ask before deletion; Cancel/Escape preserve the tree, revision and insertion point; Enter defaults to Cancel.');

  // An asynchronous answer belongs only to the document and object that opened it.
  await repeat.click();await dialog.waitFor();
  await page.evaluate(()=>{const editor=window.baborace.editor;window.originalDeleteDoc=editor.doc;editor.carregar(structuredClone(editor.doc));});
  await dialog.getByRole('button',{name:'Apagar',exact:true}).click();await closed(page);
  assert.deepEqual(await page.evaluate(()=>window.baborace.editor.doc.blocos),before.blocos);
  await page.evaluate(()=>{window.baborace.editor.carregar(window.originalDeleteDoc);delete window.originalDeleteDoc;});
  await page.locator('.inserir[data-pai="3"][data-indice="1"]').click();
  await page.evaluate(()=>{window.baborace.editor.apagar(2);window.baborace.editor.apagar(2);});await dialog.waitFor();
  await dialog.getByRole('button',{name:'Apagar',exact:true}).click();await closed(page);await settled(page);
  assert.deepEqual((await saved(page)).blocos,[before.blocos[0],before.blocos[2]]);
  assert.deepEqual(await page.evaluate(()=>window.baborace.editor.cursor),{pai:0,indice:1});
  assert.equal(await page.locator('#dialogo[open]').count(),0);assert.equal(await page.locator('#programa .bloco').count(),2);
  await page.reload();await page.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.repo.doc);await settled(page);
  assert.deepEqual(await tree(page),[before.blocos[0],before.blocos[2]]);
  console.log('PASS: explicit confirmation removes the whole nested subtree and persists it; duplicate requests and late answers cannot delete another document.');

  await page.locator('#mostrar_variaveis').click();await page.getByRole('button',{name:'Excluir variável contador',exact:true}).click();
  assert.equal(await page.locator('#dialogo[open]').count(),0);assert.match(await page.locator('#aviso').innerText(),/variável está em uso/);
  const spare=page.getByRole('button',{name:'Excluir variável temporária',exact:true});
  await spare.press('Space');await dialog.waitFor();assert.match(await dialog.innerText(),/temporária/);
  await page.keyboard.press('Escape');await closed(page);assert.equal((await saved(page)).variaveis.length,2);
  await spare.click();await dialog.getByRole('button',{name:'Apagar',exact:true}).click();await closed(page);await settled(page);
  assert.deepEqual((await saved(page)).variaveis.map(v=>v.nome),['contador']);
  await page.locator('#fechar_variaveis').click();console.log('PASS: unused variables require confirmation and persist after approval; referenced variables keep their deletion protection.');

  await context.close();
  const mobile=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});page=await mobile.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/html/laboratorio.html?labirinto=3&treino=1&carrinho=1');await page.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.visual.world);
  for(const tipo of ['Fx','Fy','delay'])await page.locator(`#comandos [data-tipo="${tipo}"]`).tap();await settled(page);
  const mobileBefore=await saved(page),mobileDialog=page.getByRole('dialog',{name:'Quer mesmo apagar?',exact:true});
  await page.getByRole('button',{name:'Apagar Força X',exact:true}).tap();await mobileDialog.waitFor();
  const rect=await mobileDialog.boundingBox();assert.ok(rect.x>=0&&rect.x+rect.width<=320&&rect.y>=0&&rect.y+rect.height<=568);
  await page.screenshot({path:'runtime/exclusao-mobile.png'});
  await mobileDialog.getByRole('button',{name:'Cancelar',exact:true}).tap();await closed(page);assert.deepEqual(await saved(page),mobileBefore);
  await page.locator('.inserir[data-pai="0"][data-indice="2"]').tap();
  await page.getByRole('button',{name:'Apagar Força X',exact:true}).tap();await mobileDialog.getByRole('button',{name:'Apagar',exact:true}).tap();await closed(page);await settled(page);
  assert.deepEqual((await saved(page)).blocos,mobileBefore.blocos.slice(1));assert.deepEqual(await page.evaluate(()=>window.baborace.editor.cursor),{pai:0,indice:1});
  assert.deepEqual(errors,[]);
  console.log('PASS: touch confirmation fits a 320 px screen; deletion preserves insertion relative to remaining siblings; no JavaScript errors.');
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:'runtime/exclusao-falha.png'});throw e;}
 finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
