'use strict';
const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');
const { PhysicsWorld, STEP } = require('./physics.cjs');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const map = JSON.parse(readFileSync(existsSync(join(__dirname,'mapa.json'))
  ? join(__dirname,'mapa.json') : join(__dirname,'../html/mapa_gigante_percentual.json'),'utf8'));

class PhysicsService {
  constructor(pool, players, broadcast) {
    this.pool = pool; this.players = players; this.broadcast = broadcast;
    this.mode = 'local'; this.revision = 0; this.epoch = randomUUID(); this.sequence = 0;
    this.queue = Promise.resolve(); this.legacyPositions = new Map(); this.world = null;
    this.last = performance.now(); this.accumulator = 0; this.lastSend = 0; this.lastState = '';
    this.timer = setInterval(() => this.advance(), 8); this.timer.unref();
  }
  get enabled() { return this.mode === 'servidor'; }
  async refresh() {
    this.queue = this.queue.catch(() => {}).then(async () => {
      const connection = await this.pool.getConnection();
      let config, rows;
      try {
        await connection.beginTransaction();
        [config] = await connection.query('SELECT modo, revisao FROM configuracoes_fisica WHERE id = 1');
        if (!config.length) throw new Error('Configuração da física ausente.');
        if (Number(config[0].revisao) === this.revision) { await connection.commit(); return; }
        [rows] = await connection.query(`SELECT r.id_chave_registrado AS actor_id, m.x_inicial AS x, m.y_inicial AS y, p.*
          FROM registrados r JOIN moveis m ON m.id_chave_movel=r.id_movel
          JOIN perfis_fisicos p ON p.id=m.perfil_fisico_id ORDER BY r.id_chave_registrado`);
        await connection.commit();
      } catch (error) { await connection.rollback(); throw error; }
      finally { connection.release(); }
      if (rows.length > 128) throw new Error('Limite de 128 objetos por mundo.');
      const previous = this.world ? new Map(this.world.states().map(s => [s.id,s])) : this.legacyPositions;
      const actors = rows.map(row => ({ id: Number(row.actor_id), x: previous.get(Number(row.actor_id))?.x ?? row.x,
        y: previous.get(Number(row.actor_id))?.y ?? row.y,
        profile: Object.fromEntries(['id','nome','forma','largura','altura','massa','amortecimento','atrito','elasticidade','rotacao','vertices'].map(k => [k,row[k]])) }));
      const nextWorld = config[0].modo === 'servidor' ? new PhysicsWorld(map, actors, (id,status) => {
        const ws = this.players.get(id);
        if (ws?.readyState === 1) ws.send(JSON.stringify(status));
      }) : null;
      if (this.world) for (const id of this.world.actors.keys()) this.world.stop(id,true);
      this.legacyPositions = new Map(previous);
      this.mode = config[0].modo; this.revision = Number(config[0].revisao);
      this.world = nextWorld; this.epoch = randomUUID(); this.sequence = 0;
      this.accumulator = 0; this.last = performance.now(); this.lastSend = 0; this.lastState = '';
      this.broadcast(this.description(), null, true);
      if (this.enabled) this.snapshot(true);
    });
    return this.queue;
  }
  description() {
    return { tipo: 'fisica', modo: this.mode, revisao: this.revision, epoca: this.epoch,
      passo: STEP, intervalo: 50, atraso_visual: 100, objetos: this.world?.descriptors() ?? [] };
  }
  packet() {
    return { tipo: 'estado_fisico', epoca: this.epoch, sequencia: ++this.sequence, tick: this.world.tick,
      tempo: performance.now(), objetos: this.world.states().map(s => ({ ...s, online: this.players.has(s.id) })) };
  }
  initial(ws) {
    ws.send(JSON.stringify(this.description()));
    if (this.enabled) ws.send(JSON.stringify(this.packet()));
  }
  snapshot(force = false) {
    const now = performance.now();
    const state = JSON.stringify(this.world.states());
    if (!force && state === this.lastState && now-this.lastSend < 1000) return;
    this.broadcast(this.packet(),null,true); this.lastSend = now; this.lastState = state;
  }
  advance() {
    const now = performance.now(), elapsed = Math.min(.1, (now-this.last)/1000); this.last = now;
    if (!this.enabled || !this.world) return;
    this.accumulator += elapsed;
    for (let i = 0; this.accumulator >= STEP && i < 6; i++) {
      this.world.step(); this.accumulator -= STEP;
    }
    if (this.world.contactChanged || now-this.lastSend >= 50) {
      this.snapshot(this.world.contactChanged); this.world.contactChanged = false;
    }
  }
  receive(ws, message) {
    if (!this.enabled) return false;
    if (message.tipo === 'programa' || message.tipo === 'parar_programa') {
      try {
        if (message.tipo === 'programa') this.world.start(ws.player.id, message.blocos);
        else this.world.stop(ws.player.id);
      } catch (error) { ws.send(JSON.stringify({tipo:'erro_programa', mensagem:error.message, ativo:!!this.world.actors.get(ws.player.id)?.program})); }
      return true;
    }
    // Authoritative mode never accepts positions or velocities supplied by a player.
    return true;
  }
  disconnect(id) { this.world?.stop(id,true); }
}
module.exports = { PhysicsService };
