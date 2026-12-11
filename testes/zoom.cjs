// Visual zoom and camera isolation in two tabs, using available test cars only.
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { chromium } = require('playwright');
const base = (process.env.BABORACE_TEST_URL || 'http://127.0.0.1:18096/baborace').replace(/\/$/, '');
const nicknames = (process.env.BABORACE_TEST_PLAYERS || 'babolina2,babolina3').split(',');

async function main() {
  const rows = await (await fetch(`${base}/php/busca_lista_de_usuarios.php`)).json();
  const players = nicknames.map(nickname => rows.find(row => row.apelido === nickname));
  assert.ok(new Set(nicknames).size === 2 && players.length === 2 && players.every(player => player?.online === 'out'), 'Test cars are occupied or missing; no login attempted.');
  await mkdir('runtime', { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
    headless: true,
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  // Same browser context deliberately: zoom must be independent even between tabs.
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  async function openPlayer(index) {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    page.on('dialog', async dialog => { errors.push(dialog.message()); await dialog.dismiss(); });
    await page.goto(`${base}/html/game.php?usuario=${encodeURIComponent(nicknames[index])}`);
    await ready(page);
    // This suite exercises the always-centered option; bounded modes have their own suite.
    await page.evaluate(() => window.controle.palco.define_configuracao_camera({ movimento: 'acompanhar', limite: 'carrinho' }));
    return page;
  }
  async function ready(page) {
    await page.waitForFunction(() => window.bloco1 && window.controle?.pronto_para_animar && window.conexao_socket?.websocket_aberto && document.getElementById('carregamento').hidden);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  async function stop(page) {
    await page.evaluate(() => {
      const car = window.controle.central;
      car.guarda_vx = car.guarda_vy = car.guarda_ax = car.guarda_ay = 0;
    });
  }
  async function position(page, x, y) {
    await stop(page);
    await page.evaluate(([x, y]) => {
      window.controle.central.posicao_percentual_x = x;
      window.controle.central.posicao_percentual_y = y;
    }, [x, y]);
  }
  async function zoom(page, percent) {
    await page.bringToFront();
    let current = parseInt(await page.locator('#nivel_zoom').innerText());
    while (current !== percent) {
      await page.locator(current < percent ? '#zoom_aumentar' : '#zoom_diminuir').click();
      const next = parseInt(await page.locator('#nivel_zoom').innerText());
      assert.notEqual(next, current, 'Zoom button had no effect.');
      current = next;
    }
  }
  async function panels(page) {
    return page.evaluate(() => ['barra_superior', 'contem', 'programa', 'controles_zoom'].map(id => {
      const rect = document.getElementById(id).getBoundingClientRect();
      return [rect.left, rect.top, rect.width, rect.height];
    }));
  }
  async function world(page) {
    return page.evaluate(() => {
      const control = window.controle;
      const car = control.central;
      const img = car.lista_de_fantasias[car.fantasia - 1];
      return [car.posicao_percentual_x, car.posicao_percentual_y, car.guarda_vx, car.guarda_vy,
        img.width, img.height, control.tabuleiro.clientWidth, control.tabuleiro.clientHeight,
        control.sistema_de_colisao.largura_tabuleiro, control.sistema_de_colisao.altura_tabuleiro];
    });
  }
  async function camera(page) {
    return page.evaluate(() => [area_jogo.scrollLeft, area_jogo.scrollTop, document.getElementById('nivel_zoom').textContent]);
  }
  async function centered(page, percent, label) {
    const state = await page.evaluate(() => {
      const area = document.getElementById('area_jogo');
      const rect = area.getBoundingClientRect();
      const car = window.controle.central;
      const img = car.lista_de_fantasias[car.fantasia - 1];
      const carRect = img.getBoundingClientRect();
      const wall = window.controle.objetos_fixos[0].lista_de_fantasias[0];
      const controls = document.getElementById('controles_zoom').getBoundingClientRect();
      return {
        offsetX: carRect.left + carRect.width / 2 - rect.left - area.clientLeft - area.clientWidth / 2,
        offsetY: carRect.top + carRect.height / 2 - rect.top - area.clientTop - area.clientHeight / 2,
        carScale: carRect.width / img.width,
        wallScale: wall.getBoundingClientRect().width / wall.width,
        carId: car.id_usuario,
        userId: window.usuarios.usuario_local.id,
        fits: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
        controlsInside: controls.left >= rect.left && controls.right <= rect.right && controls.top >= rect.top && controls.bottom <= rect.bottom,
      };
    });
    assert.ok(Math.abs(state.offsetX) <= 1 && Math.abs(state.offsetY) <= 1, `${label}: local car not centered ${JSON.stringify(state)}`);
    assert.ok(Math.abs(state.carScale - percent / 100) < 0.001 && Math.abs(state.wallScale - percent / 100) < 0.001, `${label}: inconsistent visual scale`);
    assert.equal(String(state.carId), String(state.userId), `${label}: camera follows another player`);
    assert.ok(state.fits && state.controlsInside, `${label}: page or zoom controls overflow`);
  }
  async function command(page, label, value) {
    await page.bringToFront();
    await page.getByText(label, { exact: true }).click();
    await page.locator('#programa input.entrada').last().fill(String(value));
    await page.locator('#comandos').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !window.config.em_execucao);
  }
  try {
    const page1 = await openPlayer(0);
    const sizes = [[1366, 768], [1920, 1080], [1024, 768], [800, 600], [390, 844], [320, 568], [844, 390], [3840, 2160]];
    for (const [width, height] of sizes) {
      await page1.setViewportSize({ width, height });
      await ready(page1);
      const beforePanels = await panels(page1);
      for (const percent of [25, 75, 100, 200]) {
        const beforeWorld = await world(page1);
        await zoom(page1, percent);
        assert.deepEqual(await world(page1), beforeWorld, 'Zoom changed simulation coordinates or dimensions.');
        assert.deepEqual(await panels(page1), beforePanels, 'Zoom resized or moved a fixed panel.');
        for (const [x, y] of [[10, 88], [0, 100], [100, 100], [100, 0], [0, 0], [50, 50]]) {
          await position(page1, x, y);
          await centered(page1, percent, `${width}x${height}, ${percent}%, ${x}/${y}`);
        }
      }
    }
    assert.equal(await page1.locator('#zoom_aumentar').isDisabled(), true);
    await zoom(page1, 25);
    assert.equal(await page1.locator('#zoom_diminuir').isDisabled(), true);
    await page1.locator('#zoom_aumentar').press('Enter');
    assert.equal(await page1.locator('#nivel_zoom').innerText(), '50%');
    await page1.locator('#zoom_restaurar').press('Space');
    assert.equal(await page1.locator('#nivel_zoom').innerText(), '100%');
    await centered(page1, 100, 'Keyboard reset');
    console.log('PASS: zoom controls and reset, eight window sizes, all map corners, unchanged panels and simulation coordinates.');

    await page1.setViewportSize({ width: 1366, height: 768 });
    await ready(page1);
    const collisions = [];
    for (const percent of [25, 100, 200]) {
      await zoom(page1, percent);
      await position(page1, 10, 88);
      collisions.push(await page1.evaluate(() => new Promise((resolve, reject) => {
        const car = window.controle.central;
        const deadline = performance.now() + 8000;
        car.Fx = -600;
        function observe() {
          if (car.guarda_vx > 0) {
            const result = [car.posicao_percentual_x, car.posicao_percentual_y, car.guarda_vx, car.guarda_vy];
            car.guarda_vx = car.guarda_vy = car.guarda_ax = car.guarda_ay = 0;
            resolve(result);
          } else if (performance.now() > deadline) reject(new Error('Car did not bounce off the left wall.'));
          else requestAnimationFrame(observe);
        }
        requestAnimationFrame(observe);
      })));
      await centered(page1, percent, 'Wall collision');
    }
    assert.deepEqual(collisions[0], collisions[1], 'Zoom changed collision behavior.');
    assert.deepEqual(collisions[1], collisions[2], 'Zoom changed collision behavior.');
    console.log('PASS: identical wall collisions at 25%, 100% and 200%.');

    const page2 = await openPlayer(1);
    await zoom(page1, 50);
    await zoom(page2, 175);
    await position(page1, 20, 88);
    await position(page2, 30, 88);
    const camera2 = await camera(page2);
    await command(page1, 'vá para X (%)', 25);
    await page2.waitForFunction(id => Math.abs(window.controle.objetos_remotos.find(car => car.id_usuario == id).posicao_percentual_x - 25) < 0.1, players[0].id_usuario, { polling: 100 });
    await command(page1, 'Fx (força)', 100);
    await page2.waitForFunction(id => window.controle.objetos_remotos.find(car => car.id_usuario == id).posicao_percentual_x > 25.5, players[0].id_usuario, { polling: 100 });
    await stop(page1);
    assert.deepEqual(await camera(page2), camera2, 'Remote movement changed the second player camera or zoom.');
    await centered(page1, 50, 'First player after moving');
    await centered(page2, 175, 'Second player watching first player');
    const camera1 = await camera(page1);
    await command(page2, 'vá para X (%)', 35);
    await page1.waitForFunction(id => Math.abs(window.controle.objetos_remotos.find(car => car.id_usuario == id).posicao_percentual_x - 35) < 0.1, players[1].id_usuario, { polling: 100 });
    assert.deepEqual(await camera(page1), camera1, 'Remote movement changed the first player camera or zoom.');
    await page1.locator('#zoom_restaurar').click();
    assert.equal(await page1.locator('#nivel_zoom').innerText(), '100%');
    assert.equal(await page2.locator('#nivel_zoom').innerText(), '175%');
    await centered(page1, 100, 'First player reset');
    await centered(page2, 175, 'Second player after moving');
    await page1.screenshot({ path: 'runtime/zoom-jogador-1.png' });
    await page2.screenshot({ path: 'runtime/zoom-jogador-2.png' });
    await page2.setViewportSize({ width: 390, height: 844 });
    await ready(page2);
    await centered(page2, 175, 'Mobile resize keeps local zoom and center');
    await page2.screenshot({ path: 'runtime/zoom-celular.png' });
    console.log('PASS: independent cameras and zoom in two tabs, synchronized world positions, reset and mobile resize.');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
