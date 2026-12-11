'use strict';

const http = require('node:http');
const mysql = require('mysql2/promise');
const { WebSocket, WebSocketServer } = require('ws');
const pool = mysql.createPool({
  host: process.env.BABORACE_DB_HOST,
  user: process.env.BABORACE_DB_USER,
  password: process.env.BABORACE_DB_PASSWORD,
  database: process.env.BABORACE_DB_NAME,
  connectionLimit: 4,
});
const players = new Map();
const server = http.createServer(async (request, response) => {
  if (request.url !== '/health') return void response.writeHead(404).end();
  try {
    await pool.query('SELECT 1');
    response.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
  } catch { response.writeHead(503).end(); }
});
const sockets = new WebSocketServer({ noServer: true, maxPayload: 2048 });
const publicOrigin = new URL(process.env.BABORACE_PUBLIC_URL || 'https://host.simserv.com.br/baborace').origin;

server.on('upgrade', (request, socket, head) => {
  const allowedOrigins = new Set([
    publicOrigin,
    'https://host.simserv.com.br', 'http://host.simserv.com.br',
    'http://127.0.0.1:18096', 'http://localhost:18096',
  ]);
  if (request.url !== '/baborace/ws' ||
      (request.headers.origin && !allowedOrigins.has(request.headers.origin))) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  sockets.handleUpgrade(request, socket, head, ws => sockets.emit('connection', ws, request));
});

function broadcast(message, sender) {
  const data = JSON.stringify(message);
  for (const client of sockets.clients) {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      if (client.bufferedAmount > 65536) client.terminate();
      else client.send(data);
    }
  }
}

async function logout(ws) {
  const player = ws.player;
  ws.player = null;
  if (!player || players.get(player.id) !== ws) return;
  players.delete(player.id);
  await pool.execute(
    "UPDATE registrados SET id_on_line = (SELECT id_chave_tipo_operacao_on_line FROM tipos_operacoes_on_line WHERE nome_on_line = 'out'), cookie = 'sem_cookie' WHERE id_chave_registrado = ? AND cookie = ?",
    [player.id, ws.cookie],
  );
  broadcast({ tipo: 'out', id_u: String(player.id), user: player.apelido }, ws);
}

async function receive(ws, data, binary) {
  if (binary || ws.readyState !== WebSocket.OPEN) return;
  let message;
  try { message = JSON.parse(data.toString()); } catch { return; }
  if (!message || typeof message !== 'object') return;
  const id = Number(message.id_u);
  if (!Number.isSafeInteger(id) || id <= 0) return;
  if (message.tipo === 'in') {
    if (ws.player || !ws.cookie) return;
    const [rows] = await pool.execute(
      'SELECT id_chave_registrado, apelido FROM registrados WHERE id_chave_registrado = ? AND cookie = ?',
      [id, ws.cookie],
    );
    if (!rows.length || ws.readyState !== WebSocket.OPEN) return;
    const previous = players.get(id);
    ws.player = { id, apelido: rows[0].apelido };
    players.set(id, ws);
    if (previous && previous !== ws) previous.close(1000, 'Reconectado');
    broadcast({ tipo: 'in', id_u: String(id), user: ws.player.apelido }, ws);
    return;
  }
  if (!ws.player || ws.player.id !== id || players.get(id) !== ws) return;
  if (message.tipo === 'out') { await logout(ws); return; }
  if (!['pos', 'outro'].includes(message.tipo)) return;
  const x = Number(message.x);
  const y = Number(message.y);
  const fantasy = Number(message.id_f);
  if (![x, y, fantasy].every(Number.isFinite) || Math.abs(x) > 1000 || Math.abs(y) > 1000) return;
  broadcast({ tipo: message.tipo, id_u: String(id), id_f: String(fantasy), x, y }, ws);
}

sockets.on('connection', (ws, request) => {
  ws.cookie = (request.headers.cookie || '').split(';').map(value => value.trim())
    .find(value => value.startsWith('BaboRace='))?.slice(9) || '';
  if (!/^[a-f0-9]{10}$/.test(ws.cookie)) ws.cookie = '';
  ws.alive = true;
  ws.queue = Promise.resolve();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (data, binary) => {
    ws.queue = ws.queue.then(() => receive(ws, data, binary)).catch(error => {
      console.error('WebSocket:', error.message);
      ws.close(1011, 'Falha de conexão');
    });
  });
  ws.on('close', () => {
    ws.queue.then(() => logout(ws)).catch(error => console.error('Logout:', error.message));
  });
  ws.on('error', error => console.error('Conexão:', error.message));
});

setInterval(() => {
  for (const ws of sockets.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 30000).unref();

async function main() {
  await pool.query("UPDATE registrados SET id_on_line = (SELECT id_chave_tipo_operacao_on_line FROM tipos_operacoes_on_line WHERE nome_on_line = 'out'), cookie = 'sem_cookie'");
  server.listen(9980, '0.0.0.0', () => console.log('BaboRace WebSocket pronto na porta 9980'));
}
main().catch(error => { console.error(error.message); process.exit(1); });
