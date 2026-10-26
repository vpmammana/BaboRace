// Exercise slow/out-of-order images and a failed download in a real browser.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = (process.env.BABORACE_TEST_URL || 'http://127.0.0.1:18096/baborace').replace(/\/$/, '');
const nickname = process.env.BABORACE_TEST_PLAYER || 'babolina4';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function player() {
  const rows = await (await fetch(`${base}/php/busca_lista_de_usuarios.php`)).json();
  return rows.find(row => row.apelido === nickname);
}
async function released() {
  for (let i = 0; i < 50; i++) {
    if ((await player()).online === 'out') return;
    await sleep(100);
  }
  throw new Error('The test car was not released.');
}
async function ready(page) {
  await page.waitForFunction(() => window.bloco1 && window.controle.pronto_para_animar && document.getElementById('carregamento').hidden, null, { timeout: 20000 });
  const invalid = await page.evaluate(() => {
    const control = window.controle;
    const objects = [...control.objetos_fixos, ...control.objetos_em_cena, ...control.objetos_remotos];
    return objects.filter(object => {
      const current = object.lista_de_fantasias[object.fantasia - 1];
      return object.estado !== 'sucesso' || !current.width || !current.height ||
        !Number.isFinite(object.esquerda) || !Number.isFinite(object.topo) ||
        object.lista_de_fantasias.some(image => !image.complete || !image.naturalWidth || !image.width || !image.height);
    }).length;
  });
  assert.equal(invalid, 0, 'An image or its position/size is not ready.');
}

async function main() {
  const available = await player();
  assert.ok(available && available.online === 'out', `${nickname} is occupied; no test login attempted.`);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  async function scenario(run) {
    await released();
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', async dialog => { errors.push(dialog.message()); await dialog.dismiss(); });
    try {
      await run(page);
      assert.deepEqual(errors, [], 'Unexpected dialog or JavaScript error.');
    } finally {
      await context.close();
      await released();
    }
  }
  try {
    await scenario(async page => {
      await page.route('**/*', async route => {
        const path = new URL(route.request().url()).pathname;
        if ((path.includes('/php/imagens/') && !path.endsWith('/seta_boa.png')) || path.endsWith('/fogo_victor.png') || path.endsWith('/parede_pequena.jpeg')) {
          await sleep(path.endsWith('carrinho_amarelo4.png') ? 5500 : path.endsWith('/fogo_victor.png') ? 4500 : 3500);
        }
        await route.continue();
      });
      await page.goto(`${base}/html/game.php?usuario=${nickname}`);
      await page.waitForFunction(() => window.controle?.central);
      assert.equal(await page.evaluate(() => window.controle.pronto_para_animar), false);
      assert.equal(await page.locator('#carregamento').isVisible(), true);
      await page.evaluate(() => {
        window.controle.central.posicao_percentual_x = 24;
        window.controle.central.posicao_percentual_y = 50;
        window.controle.central.posicao_percentual_x = 28;
        window.controle.central.posicao_percentual_y = 52;
      });
      await ready(page);
      assert.deepEqual(await page.evaluate(() => [window.controle.central.posicao_percentual_x, window.controle.central.posicao_percentual_y]), [28, 52]);
      assert.equal(await page.evaluate(() => {
        const control = window.controle;
        return [...control.objetos_em_cena, ...control.objetos_remotos].every(object =>
          object.lista_de_fantasias[object.fantasia - 1].src === new URL(control.usuarios.usuarios[object.id_usuario].imagem, location.href).href);
      }), true, 'The active costume changed with download order.');
      await page.getByText('vá para X (%)', { exact: true }).click();
      await page.locator('#programa input.entrada').fill('30');
      await page.locator('#comandos').focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => Math.abs(window.controle.central.posicao_percentual_x - 30) < 0.1);
      console.log('PASS: delayed images, consistent costume order, latest position and command execution.');
    });
    await scenario(async page => {
      const path = new URL(available.imagem, `${base}/html/`).pathname;
      const blocked = url => url.pathname === path;
      await page.route(blocked, route => route.abort('failed'));
      await page.goto(`${base}/html/game.php?usuario=${nickname}`);
      await page.locator('#tentar_novamente').waitFor({ state: 'visible' });
      assert.match(await page.locator('#mensagem_carregamento').innerText(), /Não foi possível carregar/);
      assert.equal(await page.evaluate(() => window.controle.pronto_para_animar), false);
      await released();
      await page.unroute(blocked);
      await page.getByRole('button', { name: 'Tentar novamente' }).click();
      await ready(page);
      console.log('PASS: failed image shows one recoverable message, releases the car and retries successfully.');
    });
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
