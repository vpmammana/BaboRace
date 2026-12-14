'use strict';

const http = require('node:http');
const { timingSafeEqual } = require('node:crypto');
const mysql = require('mysql2/promise');
const { WebSocket, WebSocketServer } = require('ws');
const { PhysicsService } = require('./physics-service.cjs');
const { Biblioteca } = require('./biblioteca.cjs');
const { Partidas } = require('./partidas.cjs');
const { PhysicsWorld } = require('./physics.cjs');
const pool = mysql.createPool({
  host: process.env.BABORACE_DB_HOST,
  user: process.env.BABORACE_DB_USER,
  password: process.env.BABORACE_DB_PASSWORD,
  database: process.env.BABORACE_DB_NAME,
  connectionLimit: 4,
});
const players = new Map();
const biblioteca = new Biblioteca(pool);
const partidas = new Partidas(pool,biblioteca);
const playerQueues = new Map();
function withPlayer(id, operation) {
  const pending = (playerQueues.get(id) || Promise.resolve()).catch(() => {}).then(operation);
  playerQueues.set(id, pending);
  pending.finally(() => { if (playerQueues.get(id) === pending) playerQueues.delete(id); }).catch(() => {});
  return pending;
}
const server = http.createServer(async (request, response) => {
  if (['/internal/camera','/internal/editor','/internal/fisica','/internal/labirinto'].includes(request.url)) {
    if (request.method !== 'POST') return void response.writeHead(405, { Allow: 'POST' }).end();
    const secret = process.env.BABORACE_CONFIG_NOTIFY_TOKEN || '';
    const expected = Buffer.from('Bearer ' + secret);
    const supplied = Buffer.from(request.headers.authorization || '');
    if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return void response.writeHead(403).end();
    }
    try {
      if(request.url==='/internal/labirinto') {
        const chunks=[];let size=0;
        for await(const chunk of request){size+=chunk.length;if(size>524288)throw Error('Mapa muito grande.');chunks.push(chunk);}
        const data=JSON.parse(Buffer.concat(chunks).toString());
        if(!Array.isArray(data.atores)||data.atores.length>128||!Array.isArray(data.mapa?.pontos)||data.mapa.pontos.length>2000)throw Error('Mapa inválido.');
        new PhysicsWorld(data.mapa,data.atores);response.writeHead(204).end();return;
      }
      request.resume();
      if (request.url === '/internal/fisica') await physics.refresh();
      else if (request.url === '/internal/editor') await refreshEditor();
      else await refreshCamera();
      response.writeHead(204).end();
    }
    catch (error) { console.error('Configuração:', error.message); response.writeHead(503,{'Content-Type':'application/json'}).end(JSON.stringify({erro:error.message})); }
    return;
  }
  if (request.url !== '/health') return void response.writeHead(404).end();
  try {
    await pool.query('SELECT 1');
    response.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
  } catch { response.writeHead(503).end(); }
});
const sockets = new WebSocketServer({ noServer: true, maxPayload: 131072 });
const publicOrigin = new URL(process.env.BABORACE_PUBLIC_URL || 'http://127.0.0.1:18116/baborace').origin;

server.on('upgrade', (request, socket, head) => {
  const allowedOrigins = new Set([
    publicOrigin,
    'https://host.simserv.com.br', 'http://host.simserv.com.br',
    'http://127.0.0.1:18116', 'http://localhost:18116',
  ]);
  if (request.url !== '/baborace/ws' ||
      (request.headers.origin && !allowedOrigins.has(request.headers.origin))) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  sockets.handleUpgrade(request, socket, head, ws => sockets.emit('connection', ws, request));
});

function broadcast(message, sender, authenticatedOnly = false) {
  const data = JSON.stringify(message);
  for (const client of sockets.clients) {
    if (client !== sender && client.readyState === WebSocket.OPEN && (!authenticatedOnly || client.player || (['configuracao_camera','configuracao_editor'].includes(message.tipo) && client.visitor))) {
      if (client.bufferedAmount > 65536) client.terminate();
      else client.send(data);
    }
  }
}

let cameraRevision = 0;
const physics = new PhysicsService(pool, players, broadcast);
let cameraQueue = Promise.resolve();
function refreshCamera() {
  // Serial reads prevent a slower query from publishing an older revision last.
  cameraQueue = cameraQueue.catch(() => {}).then(async () => {
    const [rows] = await pool.query('SELECT movimento, limite, margem_x, margem_y, revisao FROM configuracoes_camera WHERE id = 1');
    if (!rows.length) throw new Error('Configuração da câmera ausente.');
    const row = rows[0];
    const config = { movimento: row.movimento, limite: row.limite, margem_x: Number(row.margem_x),
      margem_y: Number(row.margem_y), revisao: Number(row.revisao) };
    if (config.revisao > cameraRevision) {
      cameraRevision = config.revisao;
      broadcast({ tipo: 'configuracao_camera', configuracao: config }, null, true);
    }
    return config;
  });
  return cameraQueue;
}

let editorRevision = 0, editorQueue = Promise.resolve();
function refreshEditor() {
  editorQueue = editorQueue.catch(() => {}).then(async () => {
    const [[row]] = await pool.query('SELECT cor_da_instancia_do_comando, revisao FROM configuracoes_editor WHERE id = 1');
    if (!row) throw new Error('Configuração do editor ausente.');
    const config = {cor_da_instancia_do_comando: Boolean(Number(row.cor_da_instancia_do_comando)), revisao: Number(row.revisao)};
    if (config.revisao > editorRevision) {
      editorRevision = config.revisao;
      broadcast({tipo:'configuracao_editor',configuracao:config},null,true);
    }
    return config;
  });
  return editorQueue;
}

// Recover a notification lost between the PHP commit and the internal request.
// Browsers receive WebSocket messages, with no configuration polling per player.
setInterval(() => {
  if (sockets.clients.size) refreshCamera().catch(error => console.error('Configuração:', error.message));
  if (sockets.clients.size) refreshEditor().catch(error => console.error('Editor:', error.message));
  if (sockets.clients.size) physics.refresh().catch(error => console.error('Física:', error.message));
  if (partidas.rooms.size) partidas.refreshConfig().catch(error => console.error('Partidas:',error.message));
}, 5000).unref();

async function logout(ws) {
  const player = ws.player;
  if (!player) return;
  await withPlayer(player.id, async () => {
    ws.player = null;
    if (players.get(player.id) !== ws) return;
    players.delete(player.id);
    physics.disconnect(player.id);
    await release(player.id, ws.cookie);
    broadcast({ tipo: 'out', id_u: String(player.id), user: player.apelido }, ws, true);
  });
}

async function release(id, cookie) {
  await pool.execute("UPDATE registrados SET id_on_line = (SELECT id_chave_tipo_operacao_on_line FROM tipos_operacoes_on_line WHERE nome_on_line = 'out'), cookie = 'sem_cookie' WHERE id_chave_registrado = ? AND cookie = ?", [id, cookie]);
}

function availability() {
  return { modo: physics.mode, revisao: physics.revision, epoca: physics.epoch };
}

async function enter(ws, message, id) {
  return withPlayer(id, async () => {
    if (ws.readyState !== WebSocket.OPEN || ws.player || !ws.cookie) return;
    await physics.refresh();
    const returning = message.tipo === 'retomar';
    const session = typeof message.sessao === 'string' && /^[a-f0-9-]{36}$/.test(message.sessao) ? message.sessao : '';
    const request = Number.isSafeInteger(message.solicitacao) ? message.solicitacao : 0;
    const matches = () => message.revisao === physics.revision && message.epoca === physics.epoch &&
      (!physics.enabled || message.aceita_compartilhada === true);
    const refuse = reason => {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({tipo:'entrada_recusada', motivo:reason, solicitacao:request, ...availability()}));
    };
    if (returning && !matches()) return refuse('modo_alterado');
    const current = players.get(id);
    if (returning && current && (!session || current.session !== session)) return refuse('ocupado');
    const db = await pool.getConnection();
    let row, acquired = false;
    try {
      await db.beginTransaction();
      const [rows] = await db.execute(`SELECT r.apelido, r.cookie, t.nome_on_line
        FROM registrados r JOIN tipos_operacoes_on_line t ON t.id_chave_tipo_operacao_on_line=r.id_on_line
        WHERE r.id_chave_registrado=? FOR UPDATE`, [id]);
      row = rows[0];
      if (!row || (row.nome_on_line === 'in' && row.cookie !== ws.cookie)) {
        await db.rollback(); return refuse(row ? 'ocupado' : 'inexistente');
      }
      if (ws.readyState !== WebSocket.OPEN) { await db.rollback(); return; }
      if (row.nome_on_line !== 'in' || row.cookie !== ws.cookie) {
        await db.execute("UPDATE registrados SET cookie=?, id_on_line=(SELECT id_chave_tipo_operacao_on_line FROM tipos_operacoes_on_line WHERE nome_on_line='in') WHERE id_chave_registrado=?",[ws.cookie,id]);
        await db.execute("INSERT INTO operacoes_on_line (id_registrado,id_operacao) VALUES (?,(SELECT id_chave_tipo_operacao_on_line FROM tipos_operacoes_on_line WHERE nome_on_line='in'))",[id]);
        acquired = true;
      }
      await db.commit();
    } catch (error) { await db.rollback(); throw error; }
    finally { db.release(); }
    if (ws.readyState !== WebSocket.OPEN || (returning && !matches())) {
      if (acquired && !players.has(id)) await release(id,ws.cookie);
      return refuse('modo_alterado');
    }
    const previous = players.get(id);
    // A reconnection must never inherit a still-running program from an old socket.
    if (returning || previous) physics.disconnect(id);
    ws.player = {id, apelido:row.apelido}; ws.session = session; players.set(id,ws);
    if (previous && previous !== ws) previous.close(1000,'Reconectado');
    ws.send(JSON.stringify({tipo:'entrada_confirmada',solicitacao:request,...availability()}));
    physics.initial(ws);
    if (!physics.enabled) for (const [other, position] of physics.legacyPositions) {
      if (other !== id) ws.send(JSON.stringify({tipo:'pos',id_u:String(other),...position}));
    }
    broadcast({tipo:'in',id_u:String(id),user:row.apelido},ws,true);
    try {
      const config = await refreshCamera();
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({tipo:'configuracao_camera',configuracao:config}));
    } catch (error) { console.error('Configuração inicial:',error.message); }
  });
}

async function receive(ws, data, binary) {
  if (binary || ws.readyState !== WebSocket.OPEN) return;
  let message;
  try { message = JSON.parse(data.toString()); } catch { return; }
  if (!message || typeof message !== 'object') return;
  if(message.tipo==='biblioteca_rpc'||message.tipo==='sala_rpc') {
    if(typeof message.pedido!=='string'||message.pedido.length>64)return;
    try {
      const visitor=await biblioteca.identity(ws);
      const result=message.tipo==='biblioteca_rpc'?await biblioteca.handle(visitor,message):await partidas.handle(ws,visitor,message);
      partidas.send(ws,{tipo:'rpc_resposta',pedido:message.pedido,resultado:result});
      if(message.acao==='entrar')partidas.send(ws,{tipo:'configuracao_camera',configuracao:await refreshCamera()});
      if(!ws.editorConfigSent) {
        try {
          const config=await refreshEditor();
          partidas.send(ws,{tipo:'configuracao_editor',configuracao:config});ws.editorConfigSent=true;
        } catch(error) { console.error('Editor inicial:',error.message); }
      }
    } catch(error) {
      const known=['invalido','conflito','identidade','ausente','ocupado','encerrada','vagas','atualizar_aplicativo'].includes(error.code);
      if(!known && error.code)console.error('Biblioteca:',error.message);
      partidas.send(ws,{tipo:'rpc_resposta',pedido:message.pedido,erro:error.code&&!known?'Não foi possível gravar. Tente novamente.':error.message,
        codigo:known?error.code:error.code&&error.code!=='ER_DUP_ENTRY'?'temporario':'invalido'});
    }
    return;
  }
  if (message.tipo === 'sonda' && Number.isSafeInteger(message.ordem)) {
    ws.send(JSON.stringify({tipo:'sonda',ordem:message.ordem,...availability()}));
    return;
  }
  if (message.tipo === 'consulta_jogo') {
    await physics.refresh();
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({tipo:'disponibilidade',...availability()}));
    return;
  }
  const id = Number(message.id_u);
  if (!Number.isSafeInteger(id) || id <= 0) return;
  if (message.tipo === 'in' || message.tipo === 'retomar') return enter(ws,message,id);
  if (!ws.player || ws.player.id !== id || players.get(id) !== ws) return;
  if (message.tipo === 'out') { await logout(ws); return; }
  if (physics.receive(ws, message)) return;
  if (!['pos', 'outro'].includes(message.tipo)) return;
  const x = Number(message.x);
  const y = Number(message.y);
  const fantasy = Number(message.id_f);
  if (![x, y, fantasy].every(Number.isFinite) || Math.abs(x) > 1000 || Math.abs(y) > 1000) return;
  physics.legacyPositions.set(id, { x, y });
  broadcast({ tipo: message.tipo, id_u: String(id), id_f: String(fantasy), x, y }, ws, true);
}

sockets.on('connection', (ws, request) => {
  ws.visitorToken=(request.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('BaboVisitante='))?.slice(14)||'';
  ws.cookie = (request.headers.cookie || '').split(';').map(value => value.trim())
    .find(value => value.startsWith('BaboRace='))?.slice(9) || '';
  if (!/^[a-f0-9]{10}$/.test(ws.cookie)) ws.cookie = '';
  ws.alive = true;
  ws.queue = Promise.resolve();
  ws.pending = 0;
  ws.received = 0;
  ws.windowStart = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (data, binary) => {
    if (Date.now()-ws.windowStart >= 1000) { ws.received = 0; ws.windowStart = Date.now(); }
    if (++ws.received > 80 || ws.pending >= 64) { ws.close(1008,'Excesso de mensagens'); return; }
    ws.pending++;
    ws.queue = ws.queue.then(() => receive(ws, data, binary)).catch(error => {
      console.error('WebSocket:', error.message);
      ws.close(1011, 'Falha de conexão');
    }).finally(() => { ws.pending--; });
  });
  ws.on('close', () => {
    ws.queue.then(() => logout(ws)).catch(error => console.error('Logout:', error.message));
    ws.queue.then(()=>partidas.serial(()=>partidas.leave(ws,false))).catch(error=>console.error('Reserva:',error.message));
  });
  ws.on('error', error => console.error('Conexão:', error.message));
});

setInterval(() => {
  for (const ws of sockets.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 2500).unref();

async function main() {
  await pool.query("UPDATE registrados SET id_on_line = (SELECT id_chave_tipo_operacao_on_line FROM tipos_operacoes_on_line WHERE nome_on_line = 'out'), cookie = 'sem_cookie'");
  server.listen(9980, '0.0.0.0', () => console.log('BaboRace WebSocket pronto na porta 9980'));
}
main().catch(error => { console.error(error.message); process.exit(1); });
