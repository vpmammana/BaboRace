const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { chromium } = require('playwright');
const base = (process.env.BABORACE_TEST_URL || 'http://127.0.0.1:18096/baborace').replace(/\/$/, '');
const nickname = process.env.BABORACE_TEST_PLAYER || 'babolina4';

async function main() {
  const rows = await (await fetch(`${base}/php/busca_lista_de_usuarios.php`)).json();
  assert.ok(rows.some(row => row.apelido === nickname && row.online === 'out'), 'Test car is unavailable; no login attempted.');
  await mkdir('runtime', { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  let expectedDialog;
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  page.on('dialog', async dialog => {
    if (!expectedDialog?.test(dialog.message())) errors.push(dialog.message());
    await dialog.dismiss();
  });
  async function dialog(pattern, action) {
    expectedDialog = pattern;
    await Promise.all([page.waitForEvent('dialog'), action()]);
    expectedDialog = null;
  }
  async function ready() {
    await page.waitForFunction(() => window.bloco1 && window.controle.pronto_para_animar && document.getElementById('carregamento').hidden);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.ok(await page.locator('#programa > .instrucao_div').evaluate(element => element.clientWidth > 150), 'Program editor is clipped.');
  }
  async function position(x, y) {
    await page.evaluate(([x, y]) => {
      const car = window.controle.central;
      car.guarda_vx = car.guarda_vy = car.guarda_ax = car.guarda_ay = 0;
      car.posicao_percentual_x = x;
      car.posicao_percentual_y = y;
    }, [x, y]);
  }
  async function visible(label) {
    const state = await page.evaluate(() => {
      const area = document.getElementById('area_jogo');
      const bounds = area.getBoundingClientRect();
      const car = window.controle.central;
      const rectangle = car.lista_de_fantasias[car.fantasia - 1].getBoundingClientRect();
      const panel = document.getElementById('contem').getBoundingClientRect();
      const toolbar = document.getElementById('barra_superior').getBoundingClientRect();
      return {
        car: [rectangle.left, rectangle.top, rectangle.right, rectangle.bottom],
        area: [bounds.left + area.clientLeft, bounds.top + area.clientTop, bounds.left + area.clientLeft + area.clientWidth, bounds.top + area.clientTop + area.clientHeight],
        panelOverlap: Math.min(rectangle.right, panel.right) - Math.max(rectangle.left, panel.left) > 1 && Math.min(rectangle.bottom, panel.bottom) - Math.max(rectangle.top, panel.top) > 1,
        belowToolbar: rectangle.top >= toolbar.bottom,
        scroll: [area.scrollLeft, area.scrollTop, area.scrollWidth - area.clientWidth, area.scrollHeight - area.clientHeight],
        documentFits: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
      };
    });
    assert.ok(state.car.every(Number.isFinite), `${label}: invalid geometry`);
    assert.ok(state.car[0] >= state.area[0] - 1 && state.car[1] >= state.area[1] - 1 && state.car[2] <= state.area[2] + 1 && state.car[3] <= state.area[3] + 1, `${label}: car outside viewport ${JSON.stringify(state)}`);
    assert.equal(state.panelOverlap, false, `${label}: car behind editor`);
    assert.ok(state.belowToolbar && state.documentFits, `${label}: page overflow`);
    assert.ok(state.scroll[0] >= 0 && state.scroll[1] >= 0 && state.scroll[0] <= state.scroll[2] + 1 && state.scroll[1] <= state.scroll[3] + 1, `${label}: invalid scrolling`);
  }
  async function add(name, value) {
    await page.getByText(name, { exact: true }).click();
    const input = page.locator('#programa input.entrada').last();
    await input.fill(String(value));
    return input;
  }
  async function execute() {
    await page.locator('#comandos').focus();
    await page.keyboard.press('Enter');
  }
  try {
    await page.goto(`${base}/html/game.php?usuario=${nickname}`);
    await ready();
    const sizes = [[1366, 768], [1920, 1080], [1024, 768], [800, 600], [390, 844], [320, 568], [844, 390], [3840, 2160]];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await ready();
      for (const [x, y] of [[10, 91], [0, 100], [100, 100], [100, 0], [0, 0], [50, 50]]) {
        await position(x, y);
        await visible(`${width}x${height}, ${x}/${y}`);
      }
      await page.evaluate(() => { area_jogo.scrollLeft = 0; area_jogo.scrollTop = 0; });
      await page.waitForTimeout(100);
      assert.equal(await page.evaluate(() => {
        const area = area_jogo.getBoundingClientRect();
        const board = principal.getBoundingClientRect();
        return board.left >= area.left && board.top >= area.top && area_jogo.scrollLeft === 0 && area_jogo.scrollTop === 0;
      }), true, 'Left/top edge is unreachable by manual scrolling.');
      await position(10, 91);
      await page.screenshot({ path: `runtime/enquadramento-${width}x${height}.png` });
    }
    console.log('PASS: eight window sizes, all map edges, editor separation, page resize and manual scrolling.');

    await page.setViewportSize({ width: 1366, height: 768 });
    await ready();
    await position(10, 88);
    await page.evaluate(() => { window.controle.central.Fx = -600; });
    await page.waitForFunction(() => window.controle.central.guarda_vx > 0, null, { timeout: 8000 });
    await visible('Wall collision');
    console.log('PASS: car bounces off the left wall and remains visible.');

    await page.reload();
    await ready();
    await add('vá para X (%)', 20);
    await add('vá para Y (%)', 88);
    await add('Fx (força)', 100);
    await add('Fy (força)', 100);
    await add('espera (ciclos)', 2);
    await add('freia (atrito)', 10);
    await execute();
    await page.waitForFunction(() => !window.config.em_execucao, null, { timeout: 10000 });
    assert.ok(await page.evaluate(() => window.controle.central.posicao_percentual_x > 20 && window.controle.central.posicao_percentual_y > 88));
    await visible('Program with all basic commands');
    console.log('PASS: X/Y positioning, X/Y force, delay and brake commands.');

    await page.reload();
    await ready();
    await add('repete (vezes)', 2);
    await page.locator('#comandos').focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => programa.style.ponto_de_insercao.elemento_pai.tipo), 'repeticao');
    await add('Fx (força)', 100);
    await page.locator('#comandos').focus();
    await page.keyboard.press('ArrowLeft');
    await execute();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2000);
    assert.equal(await page.evaluate(() => window.config.em_execucao), false);
    assert.equal(await page.evaluate(() => window.config.executavel.filter(instruction => instruction.funcao === 'Fx').length), 2);
    await page.keyboard.press('Delete');
    assert.equal(await page.locator('#programa input.entrada').count(), 0);
    await page.keyboard.press('d');
    await page.keyboard.press('a');
    await page.keyboard.press('s');
    assert.equal(await page.locator('#programa input.entrada').count(), 1);
    console.log('PASS: nested repetition, keyboard editing, rapid execution, deletion and A/D/S selection.');

    await page.reload();
    await ready();
    await add('vá para X (%)', 'abc');
    await dialog(/número válido/, execute);
    await page.locator('#programa input.entrada').fill('10');
    await execute();
    await page.waitForFunction(() => !window.config.em_execucao);
    await dialog(/Enter executa/, () => page.locator('#help').press('Enter'));
    await dialog(/ainda não está disponível/, () => page.getByText('se', { exact: true }).click());
    assert.deepEqual(errors, []);
    await page.locator('#sair').press('Enter');
    await page.waitForURL('**/laboratorio.html');
    console.log('PASS: invalid input, help, unsupported conditional guard and keyboard logout.');
  } catch (error) {
    console.error('Browser errors:', errors);
    throw error;
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
