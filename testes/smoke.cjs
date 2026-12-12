// Run against the isolated test database, with Playwright available in NODE_PATH.
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { chromium } = require('playwright');
const nicknames = (process.env.BABORACE_TEST_PLAYERS || 'victor,victoria').split(',');
const base = (process.env.BABORACE_TEST_URL || 'http://127.0.0.1:18096/baborace').replace(/\/$/, '');

async function main() {
  const rows = await (await fetch(`${base}/php/busca_lista_de_usuarios.php`)).json();
  const players = nicknames.map(nickname => rows.find(row => row.apelido === nickname));
  assert.ok(players.length === 2 && players.every(player => player?.online === 'out'), 'Test cars are occupied or missing; no test login attempted.');
  await mkdir('runtime', { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const errors = [];
  const contexts = [];
  async function newPage() {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    contexts.push(context);
    const page = await context.newPage();
    page.cameraSnapshots = [];
    page.on('websocket', ws => ws.on('framereceived', frame => {
      try {
        const data = JSON.parse(frame.payload);
        if (data.tipo === 'configuracao_camera') page.cameraSnapshots.push(data.configuracao);
      } catch {}
    }));
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    page.on('dialog', async dialog => { errors.push(dialog.message()); await dialog.dismiss(); });
    return page;
  }
  async function ready(page) {
    await page.waitForFunction(() => window.bloco1 && window.controle?.central && window.conexao_socket?.websocket_aberto, null, { timeout: 15000 });
    await waitUntil(() => page.cameraSnapshots.length > 0, 'The socket did not send the current camera settings.');
    assert.ok(await page.evaluate(rev => window.controle.palco.revisao_camera >= rev, page.cameraSnapshots.at(-1).revisao));
    assert.equal(await page.evaluate(() => [...document.images].filter(image => !image.complete || !image.naturalWidth).length), 0);
  }
  async function playerStatus(nickname) {
    const rows = await (await fetch(`${base}/php/busca_lista_de_usuarios.php`)).json();
    return rows.find(row => row.apelido === nickname).online;
  }
  async function waitUntil(check, description) {
    for (let attempt = 0; attempt < 50; attempt++) {
      if (await check()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error(description);
  }
  try {
    const page1 = await newPage();
    await page1.goto(`${base}/html/classico.html`);
    assert.equal(await page1.locator('a.carrinho').count(), 6);
    await page1.screenshot({ path: 'runtime/menu.png' });
    await page1.locator('a').filter({ hasText: players[0].nome_movel }).click();
    await ready(page1);
    assert.equal(await playerStatus(nicknames[0]), 'in');

    const page2 = await newPage();
    await page2.goto(`${base}/html/classico.html`);
    await page2.locator('a').filter({ hasText: players[1].nome_movel }).click();
    await ready(page2);
    assert.equal(await playerStatus(nicknames[1]), 'in');

    await page1.getByText('vá para X (%)', { exact: true }).click();
    await page1.locator('#programa input.entrada').fill('20');
    await page1.locator('#comandos').focus();
    await page1.keyboard.press('Enter');
    await page1.waitForFunction(() => Math.abs(window.controle.central.posicao_percentual_x - 20) < 0.1);
    await page2.waitForFunction(id => Math.abs(window.controle.objetos_remotos.find(player => player.id_usuario == id).posicao_percentual_x - 20) < 0.1, players[0].id_usuario);

    await page1.getByText('Fx (força)', { exact: true }).click();
    await page1.locator('#programa input[id^="Fx_"]').fill('100');
    await page1.locator('#comandos').focus();
    await page1.keyboard.press('Enter');
    await page1.waitForFunction(() => window.controle.central.posicao_percentual_x > 20.5);
    await page2.waitForFunction(id => window.controle.objetos_remotos.find(player => player.id_usuario == id).posicao_percentual_x > 20.5, players[0].id_usuario);
    await page1.screenshot({ path: 'runtime/game.png' });

    await page1.reload();
    await ready(page1);
    assert.equal(await playerStatus(nicknames[0]), 'in');
    await page1.locator('#sair').click();
    await page1.waitForURL('**/laboratorio.html');
    await waitUntil(async () => await playerStatus(nicknames[0]) === 'out', 'Explicit logout did not release the car');
    await contexts[1].close();
    await waitUntil(async () => await playerStatus(nicknames[1]) === 'out', 'Closing the browser did not release the car');

    const paths = ['/.env', '/.git/config', '/php/conexao.php', '/php/autophp/backoffice.html', '/sql/gera_sql_vigla.sql',
      '/php/admin.php', '/php/admin_cli.php', '/php/migrar.php', '/sql/migrations/001_admin_camera.sql',
      '/sql/migrations/002_camera_adaptativa.sql', '/internal/camera', '/ws/internal/camera', '/php/read_json.php?arquivo=../../.env'];
    for (const path of paths) {
      const response = await fetch(base + path);
      assert.ok([403, 404].includes(response.status), `Unexpected access to ${path}`);
    }
    const injection = await fetch(`${base}/php/busca_usuario.php?usuario=${encodeURIComponent("' OR '1'='1")}`);
    assert.equal(injection.status, 404);
    assert.deepEqual(errors, []);
    console.log('PASS: six cars, game/assets, current camera over WebSocket, commands, two-player synchronization, reload/logout and private-file isolation.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
