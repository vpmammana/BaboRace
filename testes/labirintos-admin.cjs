const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function sql(statement){const b=Buffer.from(statement).toString('base64');return JSON.parse(execFileSync('docker',[...compose,'exec','-T','web','php'],{input:`<?php require '/var/www/baborace/php/admin.php';$db=baborace_db();$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);`,encoding:'utf8'}));}
async function main(){
  const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox']});
  const originalMass=Number(sql('SELECT massa FROM perfis_fisicos WHERE id=1')[0].massa);
  try{
    const context=await browser.newContext(),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/html/admin_labirintos.php');assert.ok(page.url().includes('admin_login.php'));
    await page.getByLabel('E-mail',{exact:true}).fill('admin@example.test');await page.getByRole('button',{name:'Enviar link de acesso',exact:true}).click();
    await page.getByRole('status').waitFor();
    let messages=[];for(let i=0;i<20;i++){messages=await(await fetch('http://127.0.0.1:18107/messages')).json();if(messages.length)break;await page.waitForTimeout(100);}
    const mail=messages.at(-1);const link=mail.body.match(/href="(http[^"\s]+#t=[a-f0-9]{64})"/)[1];
    await page.goto(link);await page.getByRole('button',{name:'Entrar na administração',exact:true}).click();await page.waitForURL(/admin\.php/);
    await page.goto(base+'/html/admin_labirintos.php?labirinto=3');
    const csrf=await page.locator('input[name=csrf]').first().inputValue();
    const forbidden=await context.request.post(base+'/html/admin_labirintos.php',{form:{csrf:'incorreto',acao:'inatividade',segundos:'100'}});assert.equal(forbidden.status(),403);
    const name='Oficina de teste '+Date.now();const form=page.locator('form:has(input[name="acao"][value="clonar"])');
    await form.locator('[name=nome]').fill(name);await form.getByRole('button').click();await page.getByRole('status').waitFor();
    const id=Number(new URL(page.url()).searchParams.get('labirinto'));assert.ok(id>3);
    assert.equal(sql(`SELECT publicado FROM labirintos WHERE id=${id}`)[0].publicado,'0');
    const catalogPage=await context.newPage();await catalogPage.goto(base+'/html/laboratorio.html');await catalogPage.waitForFunction(()=>window.baborace?.rpc.aberto);
    let catalog=await catalogPage.evaluate(()=>window.baborace.rpc.pedir('biblioteca','labirintos'));
    assert.ok(!catalog.some(m=>Number(m.id)===id),'Unpublished maze leaked into lobby.');
    const model=page.locator('form:has(input[name="acao"][value="modelo"])');await model.locator('[name=nome]').fill('Obstáculo de teste');
    await model.locator('[name=corpo]').selectOption('estatico');await model.locator('[name=perfil_id]').selectOption('4');await model.getByRole('button').click();await page.getByRole('status').waitFor();
    const object=Number(sql("SELECT id FROM objetos WHERE nome='Obstáculo de teste' ORDER BY id DESC LIMIT 1")[0].id);
    const place=page.locator('form:has(input[name="acao"][value="posicionar"])');await place.locator('[name=objeto_id]').selectOption(String(object));await place.locator('[name=x]').fill('20');await place.locator('[name=y]').fill('20');
    await place.getByRole('button').click();await page.getByRole('status').waitFor();
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM labirinto_objetos WHERE labirinto_id=${id}`)[0].n),6);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM eventos_labirinto WHERE labirinto_id=${id}`)[0].n),1);
    sql('UPDATE perfis_fisicos SET massa=1.25 WHERE id=1');
    await page.locator('form:has(input[name="acao"][value="publicar"])').getByRole('button').click();
    await page.getByRole('status').waitFor();assert.equal(sql(`SELECT publicado FROM labirintos WHERE id=${id}`)[0].publicado,'1');
    assert.equal(Number(sql(`SELECT massa FROM perfis_labirinto WHERE labirinto_id=${id} AND perfil_origem_id=1`)[0].massa),1.25);
    assert.equal(Number(sql('SELECT massa FROM perfis_labirinto WHERE labirinto_id=3 AND perfil_origem_id=1')[0].massa),.5);
    const immutable=await context.request.post(base+'/html/admin_labirintos.php',{form:{csrf,acao:'posicionar',labirinto_id:String(id),objeto_id:String(object),x:'30',y:'30'}});
    assert.equal(immutable.status(),422);assert.equal(Number(sql(`SELECT COUNT(*) n FROM labirinto_objetos WHERE labirinto_id=${id}`)[0].n),6);
    const pkg=await catalogPage.evaluate(id=>window.baborace.rpc.pedir('biblioteca','labirinto',{labirinto_id:id}),id);
    assert.equal(pkg.objetos.length,6);assert.equal(pkg.eventos.length,1);assert.equal(Number(pkg.carrinhos[0].profile.massa),1.25);
    sql('UPDATE perfis_fisicos SET massa=2 WHERE id=1');
    const frozen=await catalogPage.evaluate(id=>window.baborace.rpc.pedir('biblioteca','labirinto',{labirinto_id:id}),id);
    assert.equal(Number(frozen.carrinhos[0].profile.massa),1.25);
    const inactivity=page.locator('form:has(input[name="acao"][value="inatividade"])');await inactivity.locator('[name=segundos]').fill('300');await inactivity.getByRole('button').click();
    await page.getByRole('status').waitFor();assert.equal(sql('SELECT inatividade_segundos FROM configuracoes_partidas')[0].inatividade_segundos,'300');
    await page.screenshot({path:'runtime/biblioteca-admin.png',fullPage:true});
    assert.deepEqual(errors,[]);
    console.log('PASS: admin-only maze management, CSRF, draft cloning, object placement, copied events, physical validation, immutable publication and configurable inactivity.');
  }finally{sql('UPDATE perfis_fisicos SET massa='+originalMass+' WHERE id=1');sql('UPDATE configuracoes_partidas SET inatividade_segundos=900 WHERE id=1');await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
