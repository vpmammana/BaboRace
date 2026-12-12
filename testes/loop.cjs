const assert = require('node:assert/strict');

async function testLoop(page, mode) {
  await page.reload();
  await page.waitForFunction(() => window.bloco1 && controle.pronto_para_animar && controle.fisica.conectada);
  assert.equal(await page.evaluate(() => controle.fisica.ativa), mode === 'servidor');
  const click = label => page.locator('#comandos').getByText(label, {exact:true}).click();
  const keys = async (...values) => {
    await page.locator('#programa').focus();
    for (const key of values) await page.keyboard.press(key);
  };

  await click('loop (sempre)');
  assert.equal(await page.locator('#programa input.entrada').count(), 0, 'Loop must not have a repetition count.');
  await keys('ArrowUp');
  await page.waitForTimeout(350); // The selected loop blinks without a numeric input.
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => programa.style.ponto_de_insercao.elemento_pai.tipo), 'loop');
  await click('repete (vezes)');
  await page.locator('#programa input.entrada').fill('2');
  await keys('ArrowUp', 'ArrowRight', 'End', 'ArrowRight');
  assert.equal(await page.evaluate(() => programa.style.ponto_de_insercao.elemento_pai.tipo), 'repeticao');
  await click('espera (ciclos)');
  await page.locator('#programa input.entrada').last().fill('1');
  await page.locator('#comandos').focus(); await page.keyboard.press('s');
  await page.locator('#programa input.entrada').last().fill('1');
  await keys('ArrowLeft', 'ArrowLeft', 'ArrowDown');
  assert.equal(await page.evaluate(() => programa.style.ponto_de_insercao.elemento_pai.tipo), 'principal');
  assert.equal(await page.locator('[id^="insercao_"]').count(), 1);
  await click('vá para X (%)');
  await page.locator('#programa input.entrada').last().fill('98');
  await page.locator('#area_jogo').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => config.em_execucao);
  if (mode === 'servidor') await page.locator('#status_fisica').filter({hasText:'Executando no servidor · loop'}).waitFor();
  await page.waitForTimeout(2900);
  assert.equal(await page.evaluate(() => config.em_execucao), true, 'Loop stopped after one iteration.');
  assert.ok(await page.evaluate(() => controle.central.posicao_percentual_x < 90), 'A command after the loop was reached.');

  // Running programs keep their snapshot, even when their blocks are removed.
  await keys('ArrowUp', 'Delete', 'ArrowUp', 'Delete');
  assert.equal(await page.locator('#programa input.entrada').count(), 0);
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => config.em_execucao), true);
  await page.locator('#programa').focus();
  await page.keyboard.down('Enter'); await page.keyboard.down('Enter');
  await page.waitForFunction(() => !config.em_execucao);
  await page.keyboard.down('Enter');
  await page.waitForTimeout(1100);
  assert.equal(await page.evaluate(() => config.em_execucao), false, 'Enter restarted the interrupted loop.');
  await page.keyboard.up('Enter');

  await click('loop (sempre)');
  await keys('Enter'); await page.waitForFunction(() => config.em_execucao);
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => config.em_execucao), true);
  await keys('Enter'); await page.waitForFunction(() => !config.em_execucao);
  console.log(`PASS: ${mode}, ${page.viewportSize().width}px: loop without a counter, nested repeat, keyboard/mouse insertion, unchanged running snapshot, empty loop and Enter cancellation.`);
  await page.reload();
  await page.waitForFunction(() => window.bloco1 && controle.pronto_para_animar && controle.fisica.conectada);
}
module.exports = {testLoop};
