const assert = require('node:assert/strict');

async function testLiveCamera({ browser, admin, base, sql, php }) {
  const contexts = [], games = [], frames = [];
  const errors = [];
  let releaseHttp;
  const old = await (await fetch(`${base}/html/configuracoes.php`)).json();
  async function open(nickname, delayed = false) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    contexts.push(context);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    games.push(page);
    page.cameraNavigations = 0;
    page.cameraFetches = 0;
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) page.cameraNavigations++; });
    page.on('request', request => { if (request.url().endsWith('/configuracoes.php')) page.cameraFetches++; });
    page.on('websocket', ws => ws.on('framereceived', frame => {
      try { const data = JSON.parse(frame.payload); if (data.tipo === 'configuracao_camera') frames.push({ page, data }); } catch {}
    }));
    if (delayed) {
      const held = new Promise(resolve => { releaseHttp = resolve; });
      await page.route('**/configuracoes.php', async route => {
        await held;
        await route.fulfill({ contentType: 'application/json', body: JSON.stringify(old) });
      });
    }
    await page.goto(`${base}/html/game.php?usuario=${nickname}`);
    await page.waitForFunction(rev => window.controle?.palco.revisao_camera >= rev && window.conexao_socket?.websocket_aberto, old.revisao);
    if (!delayed) await page.waitForFunction(() => window.controle?.pronto_para_animar);
    return page;
  }
  async function save(limite, movimento = 'margem') {
    await admin.getByLabel('Prioridade do enquadramento').selectOption(limite);
    await admin.getByLabel('Movimento da câmera').selectOption(movimento);
    await admin.getByRole('button', { name: 'Salvar configurações', exact: true }).click();
    await admin.getByRole('status').waitFor();
    return (await fetch(`${base}/html/configuracoes.php`)).json();
  }
  async function applied(config, timeout = 2000) {
    for (const page of games) {
      await page.waitForFunction(config => window.controle.palco.revisao_camera === config.revisao &&
        window.controle.palco.configuracao_camera.limite === config.limite, config, { timeout, polling: 50 });
      const { revisao, ...expected } = config;
      assert.deepEqual(await page.evaluate(() => window.controle.palco.configuracao_camera), expected);
    }
  }
  try {
    const game1 = await open('babolina4');
    const game2 = await open('babolina3');
    for (let n = 0; n < 3; n++) await game1.locator('#zoom_diminuir').click();
    for (let n = 0; n < 4; n++) await game2.locator('#zoom_aumentar').click();
    await game1.getByText('Fx (força)', { exact: true }).click();
    await game1.locator('#programa input.entrada').last().fill('123');
    await game1.evaluate(() => { window.controle.central.posicao_percentual_x = 20; });
    await game2.evaluate(() => { window.controle.central.posicao_percentual_x = 60; });
    const world = page => page.evaluate(() => {
      const c = window.controle.central;
      return [c.id_usuario, c.posicao_percentual_x, c.posicao_percentual_y, c.guarda_vx, c.guarda_vy];
    });
    const worlds = await Promise.all([world(game1), world(game2)]);
    const loading = await open('babolina2', true);
    assert.equal(await loading.evaluate(() => window.controle.pronto_para_animar), false);
    let current = await save('adaptativo');
    await applied(current);
    releaseHttp();
    await loading.waitForFunction(() => window.controle?.pronto_para_animar);
    await applied(current);
    assert.equal(await game1.locator('#nivel_zoom').innerText(), '25%');
    assert.equal(await game2.locator('#nivel_zoom').innerText(), '200%');
    assert.deepEqual(await Promise.all([world(game1), world(game2)]), worlds);
    assert.equal(await game1.locator('#programa input.entrada').last().inputValue(), '123');
    for (const page of games) {
      assert.equal(page.cameraNavigations, 1, 'A setting change reloaded the game.');
      assert.equal(page.cameraFetches, 1, 'A setting change polled HTTP instead of using the socket.');
      assert.ok(frames.some(frame => frame.page === page && frame.data.configuracao.revisao === current.revisao));
    }
    console.log('PASS: live WebSocket updates reach three games without reload, preserving independent zoom, world state and program; delayed HTTP cannot revert them.');

    await game1.evaluate(old => window.conexao_socket.trata_mensagem(JSON.stringify({ tipo: 'configuracao_camera', configuracao: old })), old);
    await applied(current);
    await game1.evaluate(config => window.conexao_socket.conn_websocket.send(JSON.stringify({
      tipo: 'configuracao_camera', id_u: window.controle.central.id_usuario,
      configuracao: { ...config, limite: 'carrinho', revisao: config.revisao + 1000 },
    })), current);
    await game2.waitForTimeout(300);
    await applied(current);
    assert.deepEqual(await (await fetch(`${base}/html/configuracoes.php`)).json(), current);
    assert.equal(php("putenv('BABORACE_CONFIG_NOTIFY_TOKEN=invalid'); echo baborace_notifica_camera() ? 'accepted' : 'denied';").trim(), 'denied');
    console.log('PASS: stale revisions, forged player messages and unauthorized internal notifications cannot replace saved settings.');

    // The service must recover even if PHP committed but its notification was lost.
    sql('UPDATE configuracoes_camera SET margem_x = 17, revisao = revisao + 1 WHERE id = 1');
    current = await (await fetch(`${base}/html/configuracoes.php`)).json();
    await applied(current, 7000);
    for (const page of games) assert.equal(page.cameraFetches, 1);
    await admin.reload();
    current = await save('carrinho', 'acompanhar');
    await applied(current);
    current = await save('adaptativo');
    await applied(current);
    console.log('PASS: missed notifications recover over WebSocket and successive changes apply in revision order.');
    assert.deepEqual(errors, []);
    return current;
  } finally {
    releaseHttp?.();
    for (const context of contexts) await context.close();
  }
}
module.exports = { testLiveCamera };
