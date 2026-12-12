const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = (process.env.BABORACE_TEST_URL || 'http://127.0.0.1:18096/baborace').replace(/\/$/, '');
const nickname = process.env.BABORACE_TEST_PLAYER || 'babolina4';

async function main() {
  const players = await (await fetch(`${base}/php/busca_lista_de_usuarios.php`)).json();
  assert.ok(players.some(player => player.apelido === nickname && player.online === 'out'), 'Test car unavailable; no login attempted.');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', headless: true,
    ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', async dialog => { errors.push(dialog.message()); await dialog.dismiss(); });
  const settled = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  async function checkLayout() {
    const layout = await page.evaluate(() => {
      const bar = comandos.getBoundingClientRect(), arrow = seta.getBoundingClientRect();
      const face = config_comandos.lista_de_exemplos[config_comandos.posicao_seta_selecao].face;
      const block = face.getBoundingClientRect(), label = face.querySelector('.exemplo').getBoundingClientRect();
      return {
        block: block.toJSON(), arrow: arrow.toJSON(), label: label.toJSON(),
        safe: { left: bar.left + 5, right: bar.left + comandos.clientLeft + comandos.clientWidth - 4,
          top: bar.top + 5, bottom: bar.top + comandos.clientTop + comandos.clientHeight - 1 },
        height: bar.height, font: parseFloat(getComputedStyle(face.querySelector('.exemplo')).fontSize),
      };
    });
    const { block, arrow, label, safe } = layout;
    assert.equal(layout.height, 64, 'The command strip moved the game viewport.');
    assert.equal(layout.font, 20, 'The labels became smaller.');
    assert.ok(block.top >= safe.top, 'The command overlaps the top focus border.');
    assert.ok(block.left >= safe.left - 1 && block.right <= safe.right + 1, 'The selected command overlaps a side focus border.');
    assert.ok(label.left >= block.left && label.right <= block.right && label.top >= block.top && label.bottom <= block.bottom, 'A command label is clipped.');
    assert.ok(arrow.top >= block.bottom + 1 && arrow.bottom <= safe.bottom + 1, 'The scrollbar clips the selection arrow.');
    assert.ok(arrow.height >= 12, 'The selection arrow is too small to see.');
    assert.ok(Math.abs(arrow.left + arrow.width / 2 - block.left - block.width / 2) <= 1, 'The arrow is not centered below the selected command.');
  }
  try {
    await page.goto(`${base}/html/game.php?usuario=${nickname}`);
    await page.waitForFunction(() => window.config_comandos && window.controle?.pronto_para_animar && window.conexao_socket?.websocket_aberto);
    const count = await page.evaluate(() => config_comandos.lista_de_exemplos.length);
    for (const [width, height] of [[1366,768], [1024,768], [800,600], [390,844], [320,568], [640,360], [1366,768]]) {
      await page.setViewportSize({ width, height }); await settled();
      await page.locator('#comandos').focus();
      for (let index = 0; index < count; index++) {
        await checkLayout();
        if (index < count - 1) await page.keyboard.press('d');
      }
      await page.keyboard.press('Space'); await checkLayout();
      await page.keyboard.press('Space'); await checkLayout();
      for (let index = count - 1; index > 0; index--) { await page.keyboard.press('a'); await checkLayout(); }
      await page.screenshot({ path: `runtime/faixa-comandos-${width}x${height}.png` });
      console.log(`PASS: ${width}x${height}: every command and selection arrow fit clear of the borders and scrollbar, with stable focus layout.`);
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.evaluate(() => window.usuarios?.logout()).catch(() => {});
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
