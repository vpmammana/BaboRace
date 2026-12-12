// Run against the temporary Apache on localhost:18118, using deploy/apache-host.conf.
const assert = require('node:assert/strict');
const http = require('node:http');
const { WebSocket } = require('../server/node_modules/ws');
const base = 'http://127.0.0.1:18118/baborace-fisica';
const headers = { Host: 'host.simserv.com.br' };
const get = (path, extra = {}) => new Promise((resolve, reject) => {
  http.get(base + path, { headers: { ...headers, ...extra } }, response => {
    let body = '';
    response.setEncoding('utf8'); response.on('data', data => { body += data; });
    response.on('end', () => resolve({ status: response.statusCode,
      headers: new Headers(response.headers), json: async () => JSON.parse(body) }));
  }).on('error', reject);
});

async function main() {
  let response = await get('/');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/baborace-fisica/html/index.html');
  response = await get('/html/admin_login.php');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('set-cookie'), /path=\/baborace-fisica\//i);
  response = await get('/html/game.php?usuario=babolina4');
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /path=\/baborace-fisica\//i);
  const auth = { Cookie: cookie.split(';')[0] };
  const user = await (await get('/php/busca_usuario.php?usuario=babolina4')).json();
  response = await get('/php/login_usuario.php?id_usuario=' + user.id + '&operacao=in', auth);
  assert.equal(response.status, 200, 'The isolated test car is occupied.');
  const ws = new WebSocket(base.replace('http:', 'ws:') + '/ws', {
    headers: { ...headers, ...auth, Origin: 'https://host.simserv.com.br' },
  });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Proxied WebSocket did not deliver physics state.')), 10000);
      ws.on('error', reject);
      ws.on('open', () => ws.send(JSON.stringify({ tipo: 'in', id_u: String(user.id), user: 'babolina4' })));
      ws.on('message', data => {
        const message = JSON.parse(data);
        if (message.tipo === 'estado_fisico') { clearTimeout(timer); resolve(); }
      });
    });
    response = await get('/internal/fisica');
    assert.ok([403, 404].includes(response.status));
    console.log('PASS: separate Apache route, entry redirect, game/admin cookie paths, player authentication and WebSocket physics stream.');
  } finally {
    await get('/php/login_usuario.php?id_usuario=' + user.id + '&operacao=out', auth);
    ws.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
