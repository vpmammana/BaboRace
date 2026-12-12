const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = (process.env.BABORACE_TEST_URL || 'http://127.0.0.1:18096/baborace').replace(/\/$/, '');
const nickname = process.env.BABORACE_TEST_PLAYER || 'babolina4';

async function main() {
  const rows = await (await fetch(`${base}/php/busca_lista_de_usuarios.php`)).json();
  assert.ok(rows.some(row => row.apelido === nickname && row.online === 'out'), 'Test car is unavailable; no login attempted.');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', headless: true,
    ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', async dialog => { errors.push(dialog.message()); await dialog.dismiss(); });
  async function ready() {
    await page.waitForFunction(() => window.controle?.pronto_para_animar && window.conexao_socket?.websocket_aberto);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  async function state() {
    return page.evaluate(() => {
      const area = document.getElementById('area_jogo');
      const rect = area.getBoundingClientRect();
      const originX = rect.left + area.clientLeft, originY = rect.top + area.clientTop;
      const car = window.controle.central;
      const box = element => {
        const r = element.getBoundingClientRect();
        return { x: r.left - originX, y: r.top - originY, w: r.width, h: r.height };
      };
      return { car: box(car.lista_de_fantasias[car.fantasia - 1]), map: box(document.getElementById('principal')),
        w: area.clientWidth, h: area.clientHeight, x: area.scrollLeft, y: area.scrollTop,
        fits: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
        config: window.controle.palco.configuracao_camera };
    });
  }
  function geometry(s, label) {
    assert.ok(s.fits, label + ': page overflow');
    assert.ok(s.car.x >= -1 && s.car.y >= -1 && s.car.x + s.car.w <= s.w + 1 && s.car.y + s.car.h <= s.h + 1,
      label + ': car is clipped ' + JSON.stringify(s));
    if (s.config.limite === 'carrinho') {
      assert.ok(Math.abs(s.car.x + s.car.w / 2 - s.w / 2) <= 1 && Math.abs(s.car.y + s.car.h / 2 - s.h / 2) <= 1,
        label + ': center priority is not honored');
    } else {
      for (const [axis, size] of [['x', 'w'], ['y', 'h']]) {
        if (s.map[size] <= s[size]) {
          const expected = s.config.limite === 'adaptativo' ? (s[size] - s.map[size]) / 2 : 0;
          assert.ok(Math.abs(s.map[axis] - expected) <= 1 && s[axis] === 0, label + ': small maze is not correctly aligned');
        }
        else assert.ok(s.map[axis] <= 1 && s.map[axis] + s.map[size] >= s[size] - 1, label + ': external margin wastes visible maze');
      }
    }
  }
  async function position(x, y) {
    await page.evaluate(([x, y]) => {
      const car = window.controle.central;
      car.guarda_vx = car.guarda_vy = car.guarda_ax = car.guarda_ay = 0;
      car.posicao_percentual_x = x; car.posicao_percentual_y = y;
    }, [x, y]);
  }
  // Move by displayed pixels using the actual sprite geometry, without changing camera code.
  async function moveScreen(dx, dy) {
    await page.evaluate(([dx, dy]) => {
      const control = window.controle, car = control.central, zoom = control.palco.zoom;
      car.posicao_percentual_x += dx / zoom / control.tabuleiro.clientWidth * 100;
      car.posicao_percentual_y -= dy / zoom / control.tabuleiro.clientHeight * 100;
    }, [dx, dy]);
  }
  try {
    await page.goto(`${base}/html/game.php?usuario=${encodeURIComponent(nickname)}`);
    await ready();
    for (const [width, height] of [[1366,768], [1920,1080], [1024,768], [800,600], [390,844], [320,568], [844,390], [3840,2160]]) {
      await page.setViewportSize({ width, height }); await ready();
      for (const movimento of ['acompanhar', 'margem']) for (const limite of ['labirinto', 'carrinho', 'adaptativo']) {
        await page.evaluate(config => window.controle.palco.define_configuracao_camera(config), { movimento, limite, margem_x: 20, margem_y: 25 });
        for (const zoom of [0.25, 0.75, 1, 2]) {
          await page.evaluate(zoom => window.controle.palco.define_zoom(zoom), zoom); await ready();
          for (const [x, y] of [[0,100], [100,100], [100,0], [0,0], [50,50]]) {
            await position(x, y);
            geometry(await state(), `${width}x${height} ${movimento}/${limite} zoom=${zoom} position=${x}/${y}`);
          }
        }
      }
    }
    console.log('PASS: six flag combinations, eight viewports, four zoom levels, all corners, small-map alignment and full car visibility.');

    for (const movimento of ['acompanhar', 'margem']) {
      await page.evaluate(movimento => {
        window.controle.palco.define_configuracao_camera({ movimento, limite: 'adaptativo', margem_x: 20, margem_y: 25 });
        window.controle.palco.define_zoom(0.25);
      }, movimento);
      for (const [width, height, fitsX, fitsY] of [[1366,768,true,false], [650,1400,false,true], [1920,1080,true,true], [390,844,false,false],
        [749,1400,false,true], [750,1400,true,true], [751,1400,true,true], [1600,813,true,false], [1600,814,true,true], [1600,815,true,true]]) {
        await page.setViewportSize({ width, height }); await ready();
        for (const [x,y] of [[0,100], [100,0], [50,50]]) {
          await position(x,y);
          const s = await state();
          assert.equal(s.map.w <= s.w, fitsX, `Unexpected width fit at ${width}x${height}`);
          assert.equal(s.map.h <= s.h, fitsY, `Unexpected height fit at ${width}x${height}`);
          geometry(s, `${movimento} adaptive axis ${width}x${height}`);
        }
      }
    }
    await page.setViewportSize({ width: 1366, height: 768 }); await ready();
    await page.locator('#zoom_restaurar').click();
    for (let count = 0; count < 3; count++) await page.locator('#zoom_diminuir').click();
    await position(10, 88);
    await page.screenshot({ path: 'runtime/camera-adaptativa-horizontal.png' });
    await page.setViewportSize({ width: 650, height: 1400 }); await ready();
    await page.screenshot({ path: 'runtime/camera-adaptativa-vertical.png' });
    console.log('PASS: independent horizontal/vertical fit, both/neither fitting and transitions within one pixel of each boundary.');

    await page.setViewportSize({ width: 1366, height: 768 }); await ready();
    for (const zoom of [0.75, 1, 2]) {
      await page.evaluate(zoom => {
        const palco = window.controle.palco;
        palco.define_configuracao_camera({ movimento: 'acompanhar', limite: 'labirinto' });
        palco.define_zoom(zoom);
      }, zoom);
      await position(50, 50);
      await page.evaluate(() => window.controle.palco.define_configuracao_camera({ movimento: 'margem', limite: 'labirinto', margem_x: 20, margem_y: 25 }));
      let before = await state();
      await moveScreen(20, 15);
      let after = await state();
      assert.equal(after.x, before.x); assert.equal(after.y, before.y);
      assert.ok(after.car.x > before.car.x && after.car.y > before.car.y, 'Car should move within the stationary viewport.');
      for (const [axis, size, percent, sign] of [['x','w',20,1], ['y','h',25,1], ['x','w',20,-1], ['y','h',25,-1]]) {
        before = await state();
        const target = sign > 0 ? before[size] * (1 - percent / 100) - before.car[size] + 25 : before[size] * percent / 100 - 25;
        await moveScreen(axis === 'x' ? target - before.car[axis] : 0, axis === 'y' ? target - before.car[axis] : 0);
        after = await state(); geometry(after, 'Margin crossing ' + axis + sign);
        assert.ok(sign * (after[axis] - before[axis]) > 20, 'Camera did not scroll when car crossed the margin.');
        const gap = sign > 0 ? after[size] - after.car[axis] - after.car[size] : after.car[axis];
        assert.ok(Math.abs(gap - after[size] * percent / 100) <= 2, 'Margin percentage does not match visible game dimensions.');
      }
      await position(0, 100);
      after = await state();
      assert.ok(after.x === 0 && after.y === 0 && after.car.x < 1 && after.car.y < 1, 'Car may enter the margin only at the map boundary.');
    }
    console.log('PASS: car moves freely inside margins; camera scrolls at each percentage threshold and stops at map boundaries.');
    await page.screenshot({ path: 'runtime/camera-bordas.png' });
    await page.setViewportSize({ width: 390, height: 844 }); await ready();
    geometry(await state(), 'Resize in margin mode');
    await page.screenshot({ path: 'runtime/camera-celular.png' });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
