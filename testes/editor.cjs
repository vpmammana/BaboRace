const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { testLoop } = require('./loop.cjs');
const base = (process.env.BABORACE_TEST_URL || 'http://127.0.0.1:18096/baborace').replace(/\/$/, '');
const nickname = process.env.BABORACE_TEST_PLAYER || 'babolina4';

async function main() {
  const players = await (await fetch(`${base}/php/busca_lista_de_usuarios.php`)).json();
  assert.ok(players.some(player => player.apelido === nickname && player.online === 'out'), 'Test car unavailable; no login attempted.');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', headless: true,
    ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  const errors = [];
  let expectedDialog;
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', async dialog => { if (!expectedDialog?.test(dialog.message())) errors.push(dialog.message()); await dialog.dismiss(); });
  async function ready() {
    await page.waitForFunction(() => window.bloco1 && window.controle?.pronto_para_animar && window.conexao_socket?.websocket_aberto);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  async function reset() { await page.reload(); await ready(); }
  const types = () => page.evaluate(() => window.bloco1.instrucoes.map(item => item.tipo));
  const selected = () => page.evaluate(() => window.config_comandos.lista_de_exemplos[window.config_comandos.posicao_seta_selecao].tipo);
  const camera = () => page.evaluate(() => [area_jogo.scrollLeft, area_jogo.scrollTop]);
  async function panel(id) {
    assert.deepEqual(await page.evaluate(() => ({ selected: window.controle.toggle_comandos_programa, focused: document.activeElement.id,
      commands: comandos.dataset.ativo, program: programa.dataset.ativo })),
    { selected: id, focused: id, commands: String(id === 'comandos'), program: String(id === 'programa') });
  }
  async function clickCommand(label) { await page.getByText(label, { exact: true }).click(); }
  try {
    await page.goto(`${base}/html/game.php?usuario=${nickname}`); await ready();
    for (const [width, height] of [[1366,768], [390,844]]) {
      await page.setViewportSize({ width, height }); await reset();
      await clickCommand('Fx (força)');
      assert.equal(await selected(), 'Fx_exemplo');
      await panel('comandos');
      await page.keyboard.press('s');
      assert.deepEqual(await types(), ['Fx','Fx','insercao']);
      await page.keyboard.press('d'); assert.equal(await selected(), 'Fy_exemplo');
      await page.keyboard.press('a'); assert.equal(await selected(), 'Fx_exemplo');
      await page.keyboard.press('ArrowUp');
      await clickCommand('vá para Y (%)');
      assert.deepEqual(await types(), ['Fx','va_para_y','insercao','Fx']);
      assert.equal(await selected(), 'va_para_y_exemplo');
      assert.ok(await page.evaluate(() => {
        const selected = window.config_comandos.lista_de_exemplos[window.config_comandos.posicao_seta_selecao].face.getBoundingClientRect();
        const arrow = seta.getBoundingClientRect(), bar = comandos.getBoundingClientRect();
        return Math.abs(arrow.left + arrow.width / 2 - selected.left - selected.width / 2) <= 1 && selected.left >= bar.left && selected.right <= bar.right;
      }), 'The arrow or selected command is misplaced.');
      console.log(`PASS: ${width}x${height}: mouse selection, S insertion, A/D and insertion in the middle agree.`);

      const geometry = () => page.evaluate(() => [comandos.clientWidth, comandos.clientHeight, programa.clientWidth, programa.clientHeight]);
      const beforeGeometry = await geometry();
      await page.keyboard.press('Space'); await panel('programa');
      await page.keyboard.press('Space'); await panel('comandos');
      await page.keyboard.down('Space'); await page.keyboard.down('Space'); await page.keyboard.up('Space');
      await panel('programa');
      await page.keyboard.press('Space'); await panel('comandos');
      assert.deepEqual(await geometry(), beforeGeometry, 'Switching focus resized the panels.');

      const input = page.locator('#programa input[id^="va_para_y_"]');
      await input.fill('123');
      const inputId = await input.getAttribute('id');
      const count = await page.locator('#programa input.entrada').count();
      await input.evaluate(element => element.setSelectionRange(1,1));
      await page.keyboard.press('ArrowRight');
      assert.equal(await input.evaluate(element => element.selectionStart), 2);
      await page.keyboard.press('ArrowLeft');
      assert.equal(await input.evaluate(element => element.selectionStart), 1);
      for (const key of ['a','d','s']) await page.keyboard.press(key);
      assert.equal(await input.inputValue(), '1ads23');
      assert.equal(await selected(), 'va_para_y_exemplo');
      await input.fill('123'); await page.keyboard.press('Backspace'); assert.equal(await input.inputValue(), '12');
      await page.keyboard.press('Home'); await page.keyboard.press('Delete'); assert.equal(await input.inputValue(), '2');
      await page.keyboard.press('Control+a');
      assert.deepEqual(await input.evaluate(element => [element.selectionStart, element.selectionEnd]), [0,1]);
      assert.equal(await page.locator('#programa input.entrada').count(), count);
      await page.locator('#comandos').hover();
      assert.equal(await page.evaluate(() => document.activeElement.id), inputId, 'Mouse hover stole focus from the value field.');
      await page.keyboard.press('Space'); await panel('comandos');
      assert.equal(await input.inputValue(), '2', 'Space inserted whitespace in a numeric value.');
      await page.keyboard.press('Space'); await panel('programa');
      console.log(`PASS: ${width}x${height}: Space alternates once; fields keep caret, typing, deletion and selection; hover does not steal focus.`);
      await page.screenshot({ path: `runtime/editor-${width}x${height}.png` });

      await reset();
      await clickCommand('espera (ciclos)');
      await page.locator('#programa input.entrada').fill('1');
      await page.evaluate(() => { area_jogo.scrollLeft = 700; area_jogo.scrollTop = 650; });
      for (const key of ['a','d','s','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Delete','Backspace']) {
        await page.locator('#area_jogo').click({ position: { x: 80, y: 100 } });
        assert.equal(await page.evaluate(() => document.activeElement.id), 'area_jogo');
        const before = await camera();
        await page.keyboard.press(key);
        await page.waitForTimeout(150);
        assert.deepEqual(await camera(), before, `${key} scrolled the maze.`);
        assert.ok(await page.evaluate(() => comandos.contains(document.activeElement) || programa.contains(document.activeElement)), `${key} did not route focus to the editor.`);
      }
      const beforeShortcut = await selected();
      assert.equal(await page.locator('#area_jogo').evaluate(area => {
        const event = new KeyboardEvent('keydown', { key:'d', ctrlKey:true, bubbles:true, cancelable:true });
        area.dispatchEvent(event); return event.defaultPrevented;
      }), false);
      assert.equal(await selected(), beforeShortcut);
      const beforeGrowth = await camera();
      for (let count = 0; count < 12; count++) {
        await page.locator('#area_jogo').focus();
        await page.keyboard.press('s');
      }
      await page.waitForTimeout(150);
      assert.deepEqual(await camera(), beforeGrowth, 'Growing the program repositioned the maze.');
      const area = await page.locator('#area_jogo').boundingBox();
      await page.mouse.move(area.x + 80, area.y + 100);
      const oldY = (await camera())[1];
      await page.mouse.wheel(0,100);
      await page.waitForFunction(y => area_jogo.scrollTop > y, oldY);
      console.log(`PASS: ${width}x${height}: maze-focused shortcuts reach the editor without scrolling; wheel and browser shortcuts remain available.`);

      await reset();
      await clickCommand('repete (vezes)');
      await page.locator('#programa input.entrada').fill('2');
      await page.locator('#comandos').focus();
      for (const key of ['ArrowUp','ArrowRight','End','ArrowRight']) await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => programa.style.ponto_de_insercao.elemento_pai.tipo), 'repeticao');
      assert.equal(await page.locator('[id^="insercao_"]').count(), 1);
      await clickCommand('espera (ciclos)');
      await page.locator('#programa input.entrada').last().fill('1');
      await page.locator('#area_jogo').click({ position: { x: 80, y: 100 } });
      await page.keyboard.press('ArrowLeft');
      assert.equal(await page.evaluate(() => programa.style.ponto_de_insercao.elemento_pai.tipo), 'principal');
      await page.locator('#area_jogo').focus();
      const beforeEnter = await camera();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !window.config.em_execucao);
      assert.deepEqual(await camera(), beforeEnter);
      assert.equal(await page.evaluate(() => window.config.executavel.filter(item => item.funcao === 'espera').length), 2);

      await testLoop(page, 'local');

      await page.locator('#zoom_aumentar').press('Space');
      assert.equal(await page.locator('#nivel_zoom').innerText(), '125%');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'zoom_aumentar');
      expectedDialog = /Espaço alterna/;
      await Promise.all([page.waitForEvent('dialog'), page.locator('#help').press('Enter')]);
      expectedDialog = null;
      console.log(`PASS: ${width}x${height}: nested blocks, maze-focused execution and native button activation.`);
    }
    assert.deepEqual(errors, []);
    await page.locator('#sair').press('Enter'); await page.waitForURL('**/laboratorio.html');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
