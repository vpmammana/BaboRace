/* Planck world shared by multiplayer and browser training. */
(function(root,factory){
  if(typeof module==='object' && module.exports) module.exports=factory(require(require.resolve('planck',{paths:[__dirname,__dirname+'/../server']})),require('./programa-core.js'));
  else root.BaboFisica=factory(root.planck,root.BaboPrograma);
})(typeof globalThis==='object'?globalThis:this,function(pl,programa){
'use strict';
const {ProgramaVM,VARIAVEIS_SISTEMA,DIRECOES_PAREDE,validaEscritaSistema}=programa;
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
        if (!Number.isInteger(n) || n < 0 || n > 100) throw new Error('Repetições: use um número inteiro de 0 a 100.');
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
  constructor(map, actors, onProgram = () => {}, options = {}) {
    this.world = new pl.World(pl.Vec2(0, 0));
    this.actors = new Map(); this.tick = 0; this.onProgram = onProgram;
    this.contactChanged = false; this.options=options; this.events=options.events||[];
    this.pendingSensors=[]; this.impactAt=new Map(); this.impactSequence=0; this.eventSequence=0;
    this.contactSequence=0;
    this.world.on('begin-contact', contact => {
      this.contactChanged = true;
      const a=this.actors.get(contact.getFixtureA().getBody().getUserData());
      const b=this.actors.get(contact.getFixtureB().getBody().getUserData());
      const sequence=++this.contactSequence;
      for(const [car,other] of [[a,b],[b,a]])if(car?.kind==='carrinho'&&other!==car&&['objeto','carrinho'].includes(other?.kind)){
        car.contacts[other.kind]++;
        car.touches[other.kind]=sequence;
        car.contactsById.set(other.id,(car.contactsById.get(other.id)||0)+1);
        car.touchesById.set(other.id,sequence);
      }
      for(const [sensor,car] of [[a,b],[b,a]]) if(sensor && car?.kind==='carrinho' &&
        ['coleta','gatilho','objetivo'].includes(sensor.behavior)) this.pendingSensors.push([sensor.id,car.id]);
    });
    this.world.on('end-contact', contact => {
      contact.baboWallCounted=false;
      const a=this.actors.get(contact.getFixtureA().getBody().getUserData());
      const b=this.actors.get(contact.getFixtureB().getBody().getUserData());
      for(const [car,other] of [[a,b],[b,a]])if(car?.kind==='carrinho'&&other!==car&&['objeto','carrinho'].includes(other?.kind)){
        car.contacts[other.kind]=Math.max(0,car.contacts[other.kind]-1);
        const remaining=(car.contactsById.get(other.id)||0)-1;
        if(remaining>0)car.contactsById.set(other.id,remaining);else car.contactsById.delete(other.id);
      }
    });
    this.world.on('pre-solve', contact => {
      const m=contact.getWorldManifold(null); if(!m?.points?.length)return;
      const a=contact.getFixtureA().getBody().getLinearVelocityFromWorldPoint(m.points[0]);
      const b=contact.getFixtureB().getBody().getLinearVelocityFromWorldPoint(m.points[0]);
      contact.baboClosing=Math.max(0,(a.x-b.x)*m.normal.x+(a.y-b.y)*m.normal.y);
    });
    this.world.on('post-solve', (contact,impulse) => {
      const strength=impulse.normalImpulses.reduce((a,b)=>a+b,0);
      const fa=contact.getFixtureA(),fb=contact.getFixtureB();
      const car=fa.getUserData()==='parede'?this.actors.get(fb.getBody().getUserData()):
        fb.getUserData()==='parede'?this.actors.get(fa.getBody().getUserData()):null;
      // Count a real approaching collision, once until contact ends. Resting,
      // sliding tangentially and the solver's repeated impulses aren't new hits.
      if(car?.kind==='carrinho'&&!contact.baboWallCounted&&strength>0&&contact.baboClosing>1e-6){
        contact.baboWallCounted=true;
        // Two faces of a corner hit in one simulation step form a single impact.
        if(car.wallHitTick!==this.tick){car.batidas_parede++;car.wallHitTick=this.tick;this.contactChanged=true;}
      }
      if(strength<.03 || !(contact.baboClosing>.3))return;
      const ids=[contact.getFixtureA().getBody().getUserData()??0,contact.getFixtureB().getBody().getUserData()??0];
      const key=ids.slice().sort((a,b)=>a-b).join(':');
      if(this.tick-(this.impactAt.get(key)??-1000)<8)return;
      this.impactAt.set(key,this.tick);
      const m=contact.getWorldManifold(null); if(!m)return;
      this.options.onImpact?.({tipo:'impacto',id:++this.impactSequence,tick:this.tick,objetos:ids,
        normal:{x:m.normal.x,y:m.normal.y},forca:strength,velocidade:contact.baboClosing});
    });
    this.walls=[];
    const wall = (x, y, w, h) => {
      this.walls.push({left:x-w/2,right:x+w/2,bottom:y-h/2,top:y+h/2});
      return this.world.createBody(pl.Vec2(x,y)).createFixture(pl.Box(w/2,h/2), { friction: .1, restitution: 0,userData:'parede' });
    };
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
    const fixed=actor.corpo==='estatico';
    const sensor=['coleta','gatilho','objetivo'].includes(actor.comportamento);
    const body = this.world.createBody({ type:fixed||sensor?'static':'dynamic', position: pl.Vec2(Number(actor.x),Number(actor.y)),
      angle:Number(actor.angulo)||0,
      fixedRotation: !profile.rotacao, bullet: true, linearDamping: profile.amortecimento, angularDamping: 2 });
    const shape = profile.forma === 'circulo' ? pl.Circle(profile.largura/2)
      : profile.forma === 'poligono' ? pl.Polygon(profile.vertices.map(([x,y]) => pl.Vec2(x*profile.largura,y*profile.altura)))
        : pl.Box(profile.largura/2,profile.altura/2);
    body.createFixture(shape, { density: 1, friction: profile.atrito, restitution: profile.elasticidade,isSensor:sensor });
    const mass = { mass: 0, center: pl.Vec2(), I: 0 }; body.getMassData(mass);
    if(!fixed && !sensor) {
      if(!(mass.mass>0))throw new Error('O corpo móvel precisa ter massa positiva.');
      body.setMassData({ mass: profile.massa, center: mass.center, I: mass.I * profile.massa / mass.mass });
    }
    const entry = { id: Number(actor.id), profile, body, jump: 0, run: 0, program: null, brakeTicks: 0,
      kind:actor.kind||'carrinho',behavior:actor.comportamento||'solido',corpo:fixed?'estatico':'dinamico',batidas_parede:0,wallHitTick:-1,contactsById:new Map(),touchesById:new Map(),
      texto:'',cronometroBase:0,cronometroTick:this.tick,cronometroRevisao:0,
      imagem:actor.imagem||null,aparencia:actor.aparencia||'padrao',nome:actor.nome||'',deformacao:actor.deformacao??.12,ativo:true,acionado:false,valores:{},contacts:{objeto:0,carrinho:0},touches:{objeto:0,carrinho:0} };
    body.setUserData(entry.id); this.actors.set(entry.id, entry);
    if (!(sensor || fixed || this.place(entry, Number(actor.x), Number(actor.y)))) {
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
      if(other.isSensor())return true;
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

  touched(actor, target, since) {
    // Counts and last-touch cursors, bounded by the actors in this world. Each
    // Se tocar sees short impacts/collected sensors independently; no event queue.
    if(target.id!==undefined){
      const id=target.tipo==='objeto'?-target.id:target.id;
      return (actor.contactsById.get(id)||0)>0||(actor.touchesById.get(id)||0)>since;
    }
    const matches=kind=>actor.contacts[kind]>0||actor.touches[kind]>since;
    return target.tipo==='qualquer'?matches('objeto')||matches('carrinho'):matches(target.tipo);
  }

  lerSistema(a,codigo){
    if(codigo==='cronometro')return a.cronometroBase+(this.tick-a.cronometroTick)*STEP;
    const meta=VARIAVEIS_SISTEMA[codigo];
    return meta.eixo?a.body.getPosition()[meta.eixo]:a[meta.campo];
  }
  definirSistema(a,codigo,value){
    value=validaEscritaSistema(codigo,value);
    if(codigo==='cronometro'){
      // Derive from integer world ticks: no accumulated rounding or browser clock.
      a.cronometroBase=value;a.cronometroTick=this.tick;a.cronometroRevisao++;
    }else a[VARIAVEIS_SISTEMA[codigo].campo]=value;
    this.contactChanged=true;
  }
  medirParede(a,direcao){
    const d=DIRECOES_PAREDE[direcao];if(!d)throw new Error('Direção da parede inválida.');
    // Fixed map axes. Project the whole collision shape into the wall's strip,
    // so an off-center wall in the car's path is detected as well as a central one.
    const project=p=>({u:p.x*d.x+p.y*d.y,v:-p.x*d.y+p.y*d.x}),p=a.profile,c=project(a.body.getPosition());
    const radius=p.largura/2;
    const local=p.forma==='poligono'?p.vertices.map(([x,y])=>[x*p.largura,y*p.altura]):
      [[-radius,-p.altura/2],[radius,-p.altura/2],[radius,p.altura/2],[-radius,p.altura/2]];
    const vertices=p.forma==='circulo'?[]:local.map(([x,y])=>project(a.body.getWorldPoint(pl.Vec2(x,y))));
    const minV=p.forma==='circulo'?c.v-radius:Math.min(...vertices.map(p=>p.v));
    const maxV=p.forma==='circulo'?c.v+radius:Math.max(...vertices.map(p=>p.v));
    const clip=(points,bound,lower)=>{
      const result=[];for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length],inside=p=>lower?p.v>=bound:p.v<=bound;
        if(inside(a))result.push(a);
        if(inside(a)!==inside(b)){const t=(bound-a.v)/(b.v-a.v);result.push({u:a.u+t*(b.u-a.u),v:bound});}
      }return result;
    };
    let distance=Infinity;
    for(const wall of this.walls){
      const corners=[[wall.left,wall.bottom],[wall.right,wall.top]].map(([x,y])=>project({x,y}));
      const near=Math.min(...corners.map(p=>p.u)),far=Math.max(...corners.map(p=>p.u));
      const low=Math.min(...corners.map(p=>p.v)),high=Math.max(...corners.map(p=>p.v));
      // Ignore tangential contact and the physics solver's tiny perpendicular
      // penetration (up to about 0.005), which must not block a parallel reading.
      if(Math.min(maxV-low,high-minV)<=.01)continue;
      let rear,front;
      if(p.forma==='circulo'){
        const offset=Math.max(low-c.v,0,c.v-high),extent=Math.sqrt(Math.max(0,radius*radius-offset*offset));
        rear=c.u-extent;front=c.u+extent;
      }else{
        const cut=clip(clip(vertices,low,true),high,false);if(!cut.length)continue;
        rear=Math.min(...cut.map(p=>p.u));front=Math.max(...cut.map(p=>p.u));
      }
      if(far<=rear+.01)continue; // A wall behind the car cannot block this direction.
      distance=Math.min(distance,Math.max(0,near-front));
    }
    if(!Number.isFinite(distance))throw new Error('Não foi possível medir a distância da parede.');
    return Math.min(100,distance);
  }
  start(id, nodes, variables) {
    const a = this.actors.get(id); if (!a) throw new Error('Objeto não encontrado.');
    if(a.kind!=='carrinho')throw new Error('Somente carrinhos executam programas.');
    if(variables!==undefined) {
      const since=this.contactSequence,checked=new Map();
      const vm=new ProgramaVM(nodes,variables,codigo=>this.lerSistema(a,codigo),(target,command)=>{
        const previous=checked.get(command)??since;checked.set(command,this.contactSequence);
        return this.touched(a,target,previous);
      },this.options.labirinto,(codigo,value)=>{
        // A program can only write the explicitly permitted state of its own car.
        // Keep contact bookkeeping intact: resetting a resting contact is not a new hit.
        this.definirSistema(a,codigo,value);
      },direcao=>this.medirParede(a,direcao));
      a.valores=vm.valores; a.run++;a.program={vm,steps:[],pc:0,continuous:vm.continuo,next:this.tick+COMMAND_TICKS};
      this.report(a,'iniciado'); return;
    }
    const steps = compileProgram(nodes);
    a.run++; a.program = steps.length ? { steps, pc: 0, continuous: steps.some(s => s.tipo === 'volta_loop'), next: this.tick + COMMAND_TICKS } : null;
    this.report(a, 'iniciado'); return steps.length;
  }
  report(a, reason, block = null) {
    this.onProgram(a.id, { tipo: 'programa_status', execucao: a.run, ativo: !!a.program,
      pc: a.program?.pc ?? 0, total: a.program?.steps.length ?? 0, continuo: a.program?.continuous ?? false, bloco: block, motivo: reason,
      variaveis:{...a.valores} });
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
      if(!a.ativo)continue;
      const run = a.program;
      if (run && this.tick >= run.next) {
        let cmd;
        try {cmd=run.vm?run.vm.proximo():run.steps[run.pc++];}
        catch(error){a.program=null;this.report(a,error.message);continue;}
        if(!cmd){a.program=null;this.report(a,'concluido');continue;}
        if(run.vm)run.pc++;
        if(cmd.tipo==='parar'){a.program=null;this.report(a,'interrompido',cmd.id);continue;}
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
        } else if(cmd.tipo==='mostrar_texto'){a.texto=cmd.texto;this.contactChanged=true;}
        else if(cmd.tipo==='limpar_eventos'){
          // Discard this car's ended touches for every Se tocar, including branches
          // not reached yet. Keep live contacts and the world's monotonic sequence:
          // later touches still reach each branch, and other players are unaffected.
          a.touches.objeto=0;a.touches.carrinho=0;a.touchesById.clear();
        }
        else if (cmd.tipo === 'freio') { a.brakeTicks = COMMAND_TICKS; a.brake = cmd.valor; }
        else if (cmd.tipo === 'va_para_x' || cmd.tipo === 'va_para_y') {
          if (!this.place(a,cmd.tipo === 'va_para_x' ? cmd.valor : p.x,cmd.tipo === 'va_para_y' ? cmd.valor : p.y)) {
            a.program = null; this.report(a,'destino_ocupado',cmd.id); continue;
          }
        }
        run.next += COMMAND_TICKS;
        if (!run.vm && run.pc >= run.steps.length) a.program = null;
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
    // Contact callbacks run while the world is locked: change bodies only afterwards.
    for(const [sensorId,carId] of this.pendingSensors.splice(0)) {
      const object=this.actors.get(sensorId);
      if(!object?.ativo || object.acionado || (this.options.canInteract && !this.options.canInteract(carId)))continue;
      object.acionado=true;
      if(object.behavior==='coleta'){object.ativo=false;object.body.setActive(false);}
      const actions=this.events.filter(e=>Number(e.origem_objeto_id)===-sensorId);
      let concluido=object.behavior==='objetivo';
      for(const action of actions) {
        if(action.tipo_codigo==='concluir')concluido=true;
        if(action.tipo_codigo==='abrir') {
          const target=this.actors.get(-Number(action.destino_objeto_id));
          if(target){target.ativo=false;target.body.setActive(false);}
        }
      }
      this.options.onEvent?.({tipo:'evento_objeto',id:++this.eventSequence,tick:this.tick,objeto:sensorId,carrinho:carId,
        acao:concluido?'concluir':object.behavior});
      this.contactChanged=true;
    }
  }
  states() {
    const round = n => Math.round(n*100000)/100000;
    return [...this.actors.values()].map(a => {
      const p = a.body.getPosition(), v = a.body.getLinearVelocity();
      return { id: a.id, x: round(p.x), y: round(p.y), vx: round(v.x), vy: round(v.y),
        angulo: round(a.body.getAngle()), salto: a.jump,ativo:a.ativo,acionado:a.acionado,
        ...(a.kind==='carrinho'?{batidas_parede:a.batidas_parede,texto:a.texto,
          cronometro:this.lerSistema(a,'cronometro'),cronometro_revisao:a.cronometroRevisao}:{}) };
    });
  }
  descriptors() { return [...this.actors.values()].map(a => ({id:a.id,perfil:a.profile,kind:a.kind,corpo:a.corpo,
    comportamento:a.behavior,imagem:a.imagem,aparencia:a.aparencia,nome:a.nome,deformacao:a.deformacao})); }
}

return { PhysicsWorld, compileProgram, validateProfile, STEP, MAX_SPEED };
});
