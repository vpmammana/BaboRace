const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { randomBytes, createHash } = require('node:crypto');
const { chromium } = require('playwright');
const { testLiveCamera } = require('./camera_ao_vivo.cjs');
const project = process.env.BABORACE_TEST_PROJECT;
const envFile = process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project || '') && envFile, 'An isolated test project and env file are required.');
const base = 'http://127.0.0.1:18106/baborace';
const mailUrl = 'http://127.0.0.1:18107/messages';
const compose = ['compose', '--env-file', envFile, '-p', project, '-f', 'compose.yaml', '-f', 'testes/compose-admin.yaml'];
function php(code) {
  return execFileSync('docker', [...compose, 'exec', '-T', 'web', 'php'], { input: '<?php require "/var/www/baborace/php/admin.php"; $db=baborace_db(); ' + code, encoding: 'utf8' });
}
function sql(statement) {
  const encoded = Buffer.from(statement).toString('base64');
  return JSON.parse(php(`$r=$db->query(base64_decode('${encoded}')); echo json_encode($r instanceof mysqli_result ? $r->fetch_all(MYSQLI_ASSOC) : ['ok'=>true]);`));
}
async function config() { return (await fetch(`${base}/html/configuracoes.php`)).json(); }
async function messages() { return (await fetch(mailUrl)).json(); }
async function csrf(page) { return page.locator('input[name=csrf]').first().inputValue(); }
async function requestLink(page, email) {
  await page.goto(`${base}/html/admin_login.php`);
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Enviar link de acesso', exact: true }).click();
  await page.getByRole('status').waitFor();
  return page.getByRole('status').innerText();
}
function linkFrom(message) {
  const match = message.body.match(/href="(http[^"\s]+#t=[a-f0-9]{64})"/);
  assert.ok(match, 'Captured email is missing its sign-in link.');
  return match[1];
}

async function main() {
  const tables = sql('SHOW TABLES').map(row => Object.values(row)[0]);
  for (const table of ['registrados', 'schema_migrations', 'admin_usuarios', 'admin_magic_tokens', 'admin_limites', 'admin_eventos', 'configuracoes_camera']) assert.ok(tables.includes(table), 'Fresh DDL missing ' + table);
  assert.equal(Number(sql('SELECT COUNT(*) n FROM registrados')[0].n), 6);
  assert.deepEqual(sql('SELECT email, papel, ativo FROM admin_usuarios'), [{ email: 'admin@example.test', papel: 'admin', ativo: '1' }]);
  assert.equal(Number(sql('SELECT COUNT(*) n FROM schema_migrations')[0].n), 22);
  console.log('PASS: fresh database creates game data, admin identity, tokens, audit, settings and migration history.');

  // Reproduce the previously deployed schema with saved settings, then upgrade.
  sql("UPDATE configuracoes_camera SET limite = 'carrinho', margem_x = 19, revisao = revisao + 1 WHERE id = 1");
  const beforeUpgrade = await config();
  sql("ALTER TABLE configuracoes_camera MODIFY limite ENUM('labirinto', 'carrinho') NOT NULL DEFAULT 'labirinto'");
  sql("DELETE FROM schema_migrations WHERE versao = '002_camera_adaptativa.sql'");
  execFileSync('docker', [...compose, 'exec', '-T', 'web', 'php', '/var/www/baborace/php/migrar.php']);
  assert.deepEqual(await config(), beforeUpgrade, 'Upgrade modified previously saved settings.');
  assert.ok(sql("SHOW COLUMNS FROM configuracoes_camera LIKE 'limite'")[0].Type.includes('adaptativo'));
  sql("UPDATE configuracoes_camera SET limite = 'labirinto', margem_x = 10, revisao = revisao + 1 WHERE id = 1");
  console.log('PASS: upgrading the old schema preserves settings and enables the third framing priority.');

  const oldObjects = sql('SELECT id_chave_movel,nome_movel,x_inicial,y_inicial FROM moveis ORDER BY id_chave_movel');
  const oldPlayers = sql('SELECT * FROM registrados ORDER BY id_chave_registrado');
  // In this disposable database, reconstruct the actual pre-physics schema,
  // including absence of the later library tables, before replaying upgrades.
  const libraryDDL = require('node:fs').readFileSync('sql/migrations/004_biblioteca_labirintos.sql','utf8');
  const libraryTables = ['sinais_incremento_comando','distancias_parede_comando','largadas_labirinto','textos_comando','comparacoes_comando','operadores_comparacao','alvos_contato_comando', ...[...libraryDDL.matchAll(/^CREATE TABLE (\w+)/gm)].map(m=>m[1])];
  php('$db->query("SET FOREIGN_KEY_CHECKS=0");'+libraryTables.map(t=>`$db->query("DROP TABLE ${t}");`).join('')+'$db->query("SET FOREIGN_KEY_CHECKS=1");');
  sql("DELETE FROM schema_migrations WHERE versao IN ('004_biblioteca_labirintos.sql','005_comando_multiplicar.sql','007_controle_fluxo.sql','008_variaveis_posicao.sql','009_chegada_previa.sql','010_se_tocar_bloco.sql','011_batidas_parede.sql','012_alvos_contato_individuais.sql','013_variaveis_sistema_definiveis.sql','014_comparacoes_se.sql','015_texto_cronometro.sql','016_limpar_eventos.sql','017_comentario_programa.sql','018_largadas_labirinto.sql','019_catalogo_inicial.sql','020_comando_inteiro.sql','021_repita_ate.sql','022_incremento_distancia.sql')");
  sql('ALTER TABLE moveis DROP FOREIGN KEY fk_movel_perfil_fisico, DROP COLUMN perfil_fisico_id');
  sql('DROP TABLE configuracoes_fisica, perfis_fisicos');
  sql("DELETE FROM schema_migrations WHERE versao = '003_fisica_compartilhada.sql'");
  execFileSync('docker', [...compose, 'exec', '-T', 'web', 'php', '/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT id_chave_movel,nome_movel,x_inicial,y_inicial FROM moveis ORDER BY id_chave_movel'), oldObjects);
  assert.deepEqual(sql('SELECT * FROM registrados ORDER BY id_chave_registrado'), oldPlayers);
  assert.equal(sql('SELECT modo FROM configuracoes_fisica')[0].modo, 'local');
  assert.equal(Number(sql('SELECT COUNT(*) n FROM moveis WHERE perfil_fisico_id IS NOT NULL')[0].n), 6);
  console.log('PASS: physics DDL upgrades the previous schema without changing players or initial positions; original simulation stays selected.');

  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const before = await config();
    let response = await context.request.get(`${base}/html/admin.php`, { maxRedirects: 0 });
    assert.equal(response.status(), 303);
    await context.addCookies([{ name: 'BaboRace', value: 'abcdef1234', url: base }]);
    response = await context.request.post(`${base}/html/admin.php`, { form: { movimento: 'margem', limite: 'carrinho', admin_id: 1 } });
    assert.equal(response.status(), 403, 'A player cookie must not grant administration.');
    response = await context.request.post(`${base}/html/configuracoes.php`, { data: { limite: 'carrinho' } });
    assert.equal(response.status(), 405);
    assert.deepEqual(await config(), before);
    sql("INSERT INTO admin_usuarios (email, papel) VALUES ('comum@example.test', 'usuario')");
    const unknown = await requestLink(page, 'desconhecido@example.test');
    const ordinary = await requestLink(page, 'comum@example.test');
    assert.equal(unknown, ordinary);
    assert.equal((await messages()).length, 0);
    assert.equal(Number(sql('SELECT COUNT(*) n FROM admin_magic_tokens')[0].n), 0);
    assert.equal(Number(sql('SELECT COUNT(*) n FROM admin_usuarios')[0].n), 2);
    console.log('PASS: anonymous access, player cookies and non-admin accounts cannot edit settings or receive admin links.');

    assert.equal(await requestLink(page, 'admin@example.test'), unknown);
    const captured = await messages();
    assert.equal(captured.length, 1);
    const link = linkFrom(captured[0]);
    const token = new URLSearchParams(new URL(link).hash.slice(1)).get('t');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    assert.equal(sql('SELECT token_hash FROM admin_magic_tokens')[0].token_hash, tokenHash);
    for (const method of ['GET', 'HEAD', 'GET']) {
      response = await context.request.fetch(`${base}/html/admin_acessar.php`, { method });
      assert.equal(response.status(), 200);
    }
    assert.equal(sql('SELECT usado_em FROM admin_magic_tokens')[0].usado_em, null);
    await page.goto(link);
    assert.equal(new URL(page.url()).hash, '', 'Token was not removed from the address bar.');
    await page.getByRole('button', { name: 'Entrar na administração', exact: true }).click();
    await page.waitForURL('**/admin.php');
    await page.getByRole('heading', { name: 'Configurações da câmera' }).waitFor();
    const session = (await context.cookies()).find(cookie => cookie.name === 'BaboRaceAdmin');
    assert.ok(session.httpOnly && session.sameSite === 'Lax');
    assert.notEqual(sql('SELECT usado_em FROM admin_magic_tokens')[0].usado_em, null);
    console.log('PASS: captured SMTP email, hashed expiring token, scanner-safe GET/HEAD and authenticated confirmation.');

    const oldRevision = before.revisao;
    await page.getByLabel('Movimento da câmera').selectOption('margem');
    await page.getByLabel('Prioridade do enquadramento').selectOption('labirinto');
    await page.locator('#margem_x').fill('18');
    await page.locator('#margem_y').fill('24');
    await page.getByRole('button', { name: 'Salvar configurações', exact: true }).click();
    await page.getByRole('status').waitFor();
    let saved = await config();
    assert.deepEqual(saved, { movimento: 'margem', limite: 'labirinto', margem_x: 18, margem_y: 24, revisao: oldRevision + 1 });
    let form = { ...saved, csrf: await csrf(page) };
    response = await context.request.post(`${base}/html/admin.php`, { form: { ...form, csrf: 'invalid' } });
    assert.equal(response.status(), 403);
    for (const invalid of [{ margem_x: -1 }, { margem_y: 41 }, { movimento: 'invalido' }, { limite: 'invalido' }, { margem_x: 1.5 }]) {
      response = await context.request.post(`${base}/html/admin.php`, { form: { ...form, ...invalid } });
      assert.equal(response.status(), 422);
    }
    response = await context.request.post(`${base}/html/admin.php`, { form: { ...form, revisao: oldRevision } });
    assert.equal(response.status(), 409);
    assert.deepEqual(await config(), saved);
    const gameContext = await browser.newContext();
    const game = await gameContext.newPage();
    await game.goto(`${base}/html/game.php?usuario=babolina4`);
    await game.waitForFunction(() => window.controle?.pronto_para_animar);
    assert.deepEqual(await game.evaluate(() => window.controle.palco.configuracao_camera), { movimento: 'margem', limite: 'labirinto', margem_x: 18, margem_y: 24 });
    await gameContext.close();
    saved = await testLiveCamera({ browser, admin: page, base, sql, php });
    form = { ...saved, csrf: await csrf(page) };
    await page.screenshot({ path: 'runtime/admin-camera.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: 'runtime/admin-camera-celular.png' });
    console.log('PASS: admin settings persist, game loads flags, CSRF and validation protect writes, stale edits rejected.');

    const other = await browser.newContext();
    const secondPage = await other.newPage();
    await secondPage.goto(link);
    await secondPage.getByRole('button', { name: 'Entrar na administração', exact: true }).click();
    await secondPage.getByRole('alert').waitFor();
    assert.equal((await other.request.get(`${base}/html/admin.php`, { maxRedirects: 0 })).status(), 303);
    const expiredToken = randomBytes(32).toString('hex');
    const expiredHash = createHash('sha256').update(expiredToken).digest('hex');
    sql(`INSERT INTO admin_magic_tokens (id_usuario, token_hash, expira_em) SELECT id, '${expiredHash}', DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) FROM admin_usuarios WHERE email = 'admin@example.test'`);
    await secondPage.goto(`${base}/html/admin_acessar.php#t=${expiredToken}`);
    await secondPage.getByRole('button', { name: 'Entrar na administração', exact: true }).click();
    await secondPage.getByRole('alert').waitFor();
    await other.close();
    execFileSync('docker', [...compose, 'exec', '-T', 'web', 'php', '/var/www/baborace/php/admin_cli.php', 'revogar', 'admin@example.test']);
    assert.equal((await context.request.get(`${base}/html/admin.php`, { maxRedirects: 0 })).status(), 303);
    assert.equal((await context.request.post(`${base}/html/admin.php`, { form })).status(), 403);
    for (let count = 0; count < 2; count++) execFileSync('docker', [...compose, 'exec', '-T', 'web', 'php', '/var/www/baborace/php/migrar.php']);
    assert.equal(Number(sql("SELECT ativo FROM admin_usuarios WHERE email = 'admin@example.test'")[0].ativo), 0, 'Bootstrap reactivated a revoked admin.');
    assert.deepEqual(await config(), saved, 'Reapplying migrations overwrote saved settings.');
    assert.equal(Number(sql('SELECT COUNT(*) n FROM registrados')[0].n), 6);
    console.log('PASS: used/expired links rejected, revocation invalidates sessions, migrations are repeatable without data loss.');

    execFileSync('docker', [...compose, 'exec', '-T', 'web', 'php', '/var/www/baborace/php/admin_cli.php', 'autorizar', 'admin@example.test']);
    sql('DELETE FROM admin_limites');
    await fetch(mailUrl, { method: 'DELETE' });
    for (let attempt = 0; attempt < 4; attempt++) await requestLink(page, 'admin@example.test');
    assert.equal((await messages()).length, 3, 'Email rate limit did not stop the fourth request.');
    console.log('PASS: rate limits restrict repeated email requests.');
    await page.goto(linkFrom((await messages())[0]));
    await page.getByRole('button', { name: 'Entrar na administração', exact: true }).click();
    await page.waitForURL('**/admin.php');
    await page.getByRole('button', { name: 'Sair da administração', exact: true }).click();
    await page.waitForURL('**/admin_login.php');
    assert.equal((await context.request.get(`${base}/html/admin.php`, { maxRedirects: 0 })).status(), 303);
    sql('DELETE FROM admin_limites');
    execFileSync('docker', [...compose, 'stop', 'smtp'], { stdio: 'pipe' });
    try {
      assert.equal(await requestLink(page, 'admin@example.test'), unknown);
      assert.notEqual(sql('SELECT usado_em FROM admin_magic_tokens ORDER BY id DESC LIMIT 1')[0].usado_em, null, 'Failed delivery left an active token.');
      assert.equal(Number(sql("SELECT sucesso FROM admin_eventos WHERE evento = 'link_solicitado' ORDER BY id DESC LIMIT 1")[0].sucesso), 0);
    } finally { execFileSync('docker', [...compose, 'start', 'smtp'], { stdio: 'pipe' }); }
    console.log('PASS: logout removes access; SMTP failure invalidates the link and records the failure.');
    assert.deepEqual(errors, []);
    // Leave the isolated test database at the deployment defaults for game suites.
    sql("UPDATE configuracoes_camera SET movimento = 'acompanhar', limite = 'labirinto', margem_x = 10, margem_y = 10, revisao = revisao + 1 WHERE id = 1");
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
