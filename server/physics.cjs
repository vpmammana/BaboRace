'use strict';

const pl = require('planck');
const STEP = 1 / 60;
const COMMAND_TICKS = 18; // The existing editor's 300 ms cycle, independent of display FPS.
const MAX_STEPS = 10000;
const MAX_SPEED = 30; // World units/second; the map is 100 x 100 units.

function validateProfile(raw) {
  const p = { ...raw };
  for (const [key, min, max] of [['largura',.2,15],['altura',.2,15],['massa',.1,50],['amortecimento',0,10],['atrito',0,1],['elasticidade',0,1]]) {
    p[key] = Number(p[key]);
    if (!Number.isFinite(p[key]) || p[key] < min || p[key] > max) throw new Error('Perfil físico inválido: ' + key);
  }
  if (!['retangulo','circulo','poligono'].includes(p.forma)) throw new Error('Forma física inválida.');
  p.rotacao = Number(p.rotacao) === 1;
  if (p.forma === 'circulo') p.altura = p.largura;
  p.vertices = typeof p.vertices === 'string' ? JSON.parse(p.vertices) : p.vertices;
  if (p.forma === 'poligono') {
    if (!Array.isArray(p.vertices) || p.vertices.length < 3 || p.vertices.length > 8) throw new Error('Use de 3 a 8 vértices.');
    if (!p.vertices.every(a => Array.isArray(a) && a.length === 2 && a.every(n => Number.isFinite(n) && Math.abs(n) <= .5))) throw new Error('Vértices fora do corpo.');
    let area = 0;
    for (let i = 0; i < p.vertices.length; i++) {
      const a = p.vertices[i], b = p.vertices[(i + 1) % p.vertices.length];
      // Every other vertex must lie strictly to the left of this edge (convex, CCW).
      for (let j = 0; j < p.vertices.length; j++) {
        if (j === i || j === (i + 1) % p.vertices.length) continue;
        const c = p.vertices[j];
        if ((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) <= .0001) throw new Error('O polígono deve ser convexo, sem cruzamentos, em sentido anti-horário.');
      }
      area += a[0]*b[1]-b[0]*a[1];
    }
    if (area < .02) throw new Error('Polígono muito pequeno.');
  } else p.vertices = null;
  return p;
}

function compileProgram(nodes) {
  let visited = 0;
  function compile(list, depth) {
    if (!Array.isArray(list) || depth > 8 || list.length > 256) throw new Error('Programa muito grande ou profundo.');
    const steps = [];
    for (const node of list) {
      if (!node || typeof node !== 'object' || ++visited > 256 || !Number.isSafeInteger(node.id) || node.id < 0) throw new Error('Comando inválido.');
      const n = node.valor;
      if (node.tipo !== 'loop' && (typeof n !== 'number' || !Number.isFinite(n))) throw new Error('Informe números válidos.');
      let part, repeat = 1;
      if (node.tipo === 'loop') {
        part = compile(node.blocos, depth + 1);
        // Even an empty loop has a timed step, so it always yields and can stop.
        if (!part.length) part.push({tipo:'delay',valor:1,id:node.id});
        part.push({tipo:'volta_loop',salto:part.length,id:node.id});
      } else if (node.tipo === 'repeticao') {
        if (!Number.isInteger(n) || n < 0 || n > 100) throw new Error('Repetições: de 0 a 100.');
        part = compile(node.blocos, depth + 1); repeat = n;
      } else {
        if (!['Fx','Fy','va_para_x','va_para_y','freio','delay'].includes(node.tipo)) throw new Error('Comando não suportado.');
        if (['Fx','Fy'].includes(node.tipo) && Math.abs(n) > 10000) throw new Error('Força: de -10000 a 10000.');
        if (['va_para_x','va_para_y','freio'].includes(node.tipo) && (n < 0 || n > 100)) throw new Error('Use valores de 0 a 100.');
        if (node.tipo === 'delay') {
          if (!Number.isInteger(n) || n < 0 || n > 1000) throw new Error('Espera: de 0 a 1000 ciclos.');
          repeat = n;
        }
        part = [{ tipo: node.tipo, valor: n, id: node.id }];
      }
      if (steps.length + part.length * repeat > MAX_STEPS) throw new Error('Limite de 10000 instruções após expandir as repetições.');
      for (let i = 0; i < repeat; i++) steps.push(...part);
    }
    return steps;
  }
  return compile(nodes, 0);
}

class PhysicsWorld {
  constructor(map, actors, onProgram = () => {}) {
    this.world = new pl.World(pl.Vec2(0, 0));
    this.actors = new Map(); this.tick = 0; this.onProgram = onProgram;
    this.contactChanged = false;
    this.world.on('begin-contact', () => { this.contactChanged = true; });
    const wall = (x, y, w, h) => this.world.createBody(pl.Vec2(x,y)).createFixture(pl.Box(w/2,h/2), { friction: .1, restitution: 0 });
    for (const p of map.pontos) {
      const x = Number(p.left_percentual), y = Number(p.top_percentual);
      const w = Number(p.right_percentual)-x, h = Number(p.bottom_percentual)-y;
      if (![x,y,w,h].every(Number.isFinite) || w <= 0 || h <= 0) throw new Error('Mapa físico inválido.');
      wall(x+w/2,y+h/2,w,h);
    }
    for (const b of [[-.5,50,1,102],[100.5,50,1,102],[50,-.5,100,1],[50,100.5,100,1]]) wall(...b);
    for (const actor of actors) this.add(actor);
  }

  add(actor) {
    const profile = validateProfile(actor.profile);
    const body = this.world.createDynamicBody({ position: pl.Vec2(Number(actor.x),Number(actor.y)),
      fixedRotation: !profile.rotacao, bullet: true, linearDamping: profile.amortecimento, angularDamping: 2 });
    const shape = profile.forma === 'circulo' ? pl.Circle(profile.largura/2)
      : profile.forma === 'poligono' ? pl.Polygon(profile.vertices.map(([x,y]) => pl.Vec2(x*profile.largura,y*profile.altura)))
        : pl.Box(profile.largura/2,profile.altura/2);
    body.createFixture(shape, { density: 1, friction: profile.atrito, restitution: profile.elasticidade });
    const mass = { mass: 0, center: pl.Vec2(), I: 0 }; body.getMassData(mass);
    body.setMassData({ mass: profile.massa, center: mass.center, I: mass.I * profile.massa / mass.mass });
    const entry = { id: Number(actor.id), profile, body, jump: 0, run: 0, program: null, brakeTicks: 0 };
    body.setUserData(entry.id); this.actors.set(entry.id, entry);
    if (!this.place(entry, Number(actor.x), Number(actor.y))) {
      this.world.destroyBody(body); this.actors.delete(entry.id); throw new Error('Sem espaço para o objeto ' + actor.id);
    }
    return entry;
  }

  fits(actor, x, y) {
    const fixture = actor.body.getFixtureList();
    const transform = new pl.Transform(pl.Vec2(x,y), actor.body.getAngle());
    const shape = fixture.getShape(), bounds = new pl.AABB(); shape.computeAABB(bounds, transform, 0);
    let free = true;
    this.world.queryAABB(bounds, other => {
      if (other.getBody() === actor.body) return true;
      if (pl.testOverlap(shape,0,other.getShape(),0,transform,other.getBody().getTransform())) { free = false; return false; }
      return true;
    });
    return free;
  }

  place(actor, x, y) {
    const hw = actor.profile.largura/2+.01, hh = actor.profile.altura/2+.01;
    x = Math.max(hw,Math.min(100-hw,x)); y = Math.max(hh,Math.min(100-hh,y));
    const tryPoint = (px,py) => {
      if (px < hw || px > 100-hw || py < hh || py > 100-hh || !this.fits(actor,px,py)) return false;
      actor.body.setTransform(pl.Vec2(px,py),actor.body.getAngle());
      actor.body.setLinearVelocity(pl.Vec2()); actor.body.setAngularVelocity(0); actor.jump++;
      return true;
    };
    if (tryPoint(x,y)) return true;
    // Teleports/spawns cannot place bodies inside walls or other players.
    for (let radius = .5; radius <= 12; radius += .5) {
      for (let i = 0; i < 24; i++) if (tryPoint(x+radius*Math.cos(i*Math.PI/12),y+radius*Math.sin(i*Math.PI/12))) return true;
    }
    return false;
  }

  start(id, nodes) {
    const a = this.actors.get(id); if (!a) throw new Error('Objeto não encontrado.');
    const steps = compileProgram(nodes);
    a.run++; a.program = steps.length ? { steps, pc: 0, continuous: steps.some(s => s.tipo === 'volta_loop'), next: this.tick + COMMAND_TICKS } : null;
    this.report(a, 'iniciado'); return steps.length;
  }
  report(a, reason, block = null) {
    this.onProgram(a.id, { tipo: 'programa_status', execucao: a.run, ativo: !!a.program,
      pc: a.program?.pc ?? 0, total: a.program?.steps.length ?? 0, continuo: a.program?.continuous ?? false, bloco: block, motivo: reason });
  }
  stop(id, halt = false) {
    const a = this.actors.get(id); if (!a) return;
    a.program = null; a.run++;
    if (halt) { a.body.setLinearVelocity(pl.Vec2()); a.body.setAngularVelocity(0); }
    this.report(a, 'interrompido');
  }
  step() {
    this.tick++;
    for (const a of this.actors.values()) {
      const run = a.program;
      if (run && this.tick >= run.next) {
        let cmd = run.steps[run.pc++];
        // Compiler-generated jumps always lead to a timed instruction. A jump
        // does not add a pause between iterations or expand the tape in memory.
        if (cmd.tipo === 'volta_loop') {
          run.pc -= cmd.salto + 1;
          cmd = run.steps[run.pc++];
        }
        const p = a.body.getPosition();
        if (cmd.tipo === 'Fx' || cmd.tipo === 'Fy') {
          // Preserve approximately the existing impulse at 60 display FPS.
          a.body.applyLinearImpulse(pl.Vec2(cmd.tipo === 'Fx' ? cmd.valor*.006 : 0,cmd.tipo === 'Fy' ? cmd.valor*.006 : 0),a.body.getWorldCenter(),true);
        } else if (cmd.tipo === 'freio') { a.brakeTicks = COMMAND_TICKS; a.brake = cmd.valor; }
        else if (cmd.tipo === 'va_para_x' || cmd.tipo === 'va_para_y') {
          if (!this.place(a,cmd.tipo === 'va_para_x' ? cmd.valor : p.x,cmd.tipo === 'va_para_y' ? cmd.valor : p.y)) {
            a.program = null; this.report(a,'destino_ocupado',cmd.id); continue;
          }
        }
        run.next += COMMAND_TICKS;
        if (run.pc >= run.steps.length) a.program = null;
        this.report(a,a.program ? 'passo' : 'concluido',cmd.id);
      }
      a.body.setLinearDamping(a.profile.amortecimento + (a.brakeTicks-- > 0 ? a.brake*.3 : 0));
      const v = a.body.getLinearVelocity(), speed = v.length();
      if (speed > MAX_SPEED) a.body.setLinearVelocity(v.clone().mul(MAX_SPEED/speed));
      else if (speed < .002 && Math.abs(a.body.getAngularVelocity()) < .002) {
        a.body.setLinearVelocity(pl.Vec2()); a.body.setAngularVelocity(0);
      }
    }
    this.world.step(STEP, 8, 3);
  }
  states() {
    const round = n => Math.round(n*100000)/100000;
    return [...this.actors.values()].map(a => {
      const p = a.body.getPosition(), v = a.body.getLinearVelocity();
      return { id: a.id, x: round(p.x), y: round(p.y), vx: round(v.x), vy: round(v.y),
        angulo: round(a.body.getAngle()), salto: a.jump };
    });
  }
  descriptors() { return [...this.actors.values()].map(a => ({id:a.id,perfil:a.profile})); }
}

module.exports = { PhysicsWorld, compileProgram, validateProfile, STEP, MAX_SPEED };
