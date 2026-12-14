'use strict';
const {randomUUID}=require('node:crypto');
const {PhysicsWorld,STEP}=require('./physics.cjs');
const {positive,operation,fail}=require('./biblioteca.cjs');
const RESERVA_MS=10000;
class Partidas {
  constructor(pool,library) {
    this.pool=pool;this.library=library;this.rooms=new Map();this.queue=Promise.resolve();this.boot=null;
    this.last=performance.now();this.accumulator=0;this.nextMaintenance=0;this.inactivity=900000;
    this.timer=setInterval(()=>this.advance(),8);this.timer.unref();
  }
  serial(fn) {const p=this.queue.catch(()=>{}).then(fn);this.queue=p;return p;}
  async init() {
    if(!this.boot)this.boot=(async()=>{
      // Runtime state never survives a server restart; library data does.
      await this.pool.query('DELETE FROM ocupacoes_instancia');
      await this.pool.query('UPDATE instancias_labirinto SET encerrada_em=NOW() WHERE encerrada_em IS NULL');
    })().catch(e=>{this.boot=null;throw e;});
    await this.boot;
  }
  send(ws,msg) {
    if(ws?.readyState!==1)return;
    if(ws.bufferedAmount>65536){ws.terminate();return;}
    ws.send(JSON.stringify(msg));
  }
  broadcast(room,msg) {for(const seat of room.seats.values())this.send(seat.ws,msg);}
  view(room,visitor) {
    let ativos=0,reservados=0;
    const carrinhos=room.package.carrinhos.map(car=>{
      const seat=room.seats.get(car.id);
      const ativo=seat?.ws?.readyState===1,reservado=!!seat&&!ativo&&seat.until>Date.now();
      if(ativo)ativos++;if(reservado)reservados++;
      return {id:car.id,nome:car.nome,imagem:car.imagem,estado:ativo?'ocupado':reservado?'reservado':'livre',
        minha:seat?.visitor===visitor,reserva_segundos:reservado?Math.ceil((seat.until-Date.now())/1000):0};
    });
    return {id:room.id,labirinto_id:room.package.id,ativos,reservados,vagas:carrinhos.length-ativos-reservados,carrinhos};
  }
  packet(room,events=true) {
    return {tipo:'sala_estado',instancia:room.id,sequencia:++room.sequence,tempo:performance.now(),tick:room.world.tick,
      objetos:room.world.states().map(s=>({...s,online:room.seats.get(s.id)?.ws?.readyState===1})),
      impactos:events?room.impacts.splice(0):[],eventos:events?room.events.splice(0):[]};
  }
  async create(maze,visitor) {
    const candidates=[...this.rooms.values()].filter(r=>r.package.id===maze);
    if(candidates.some(r=>this.view(r,visitor).vagas>0))fail('Ainda há vagas em uma partida deste labirinto. Escolha uma delas.','vagas');
    if(this.rooms.size>=64)fail('O servidor está com todas as partidas disponíveis em uso.');
    const pkg=await this.library.maze(maze);
    if(!pkg.carrinhos.length)fail('O labirinto precisa de carrinhos disponíveis.');
    const room={id:randomUUID(),package:pkg,seats:new Map(),sequence:0,impacts:[],events:[],lastSend:0,lastState:'',
      created:Date.now(),activity:Date.now(),hadPlayer:false};
    room.world=new PhysicsWorld(pkg.mapa,[...pkg.carrinhos,...pkg.objetos],(id,msg)=>this.send(room.seats.get(id)?.ws,{...msg,instancia:room.id}),{
      events:pkg.eventos,labirinto:pkg,
      canInteract:id=>room.seats.get(id)?.ws?.readyState===1,
      onImpact:msg=>{if(room.impacts.length<128)room.impacts.push({...msg,tempo:performance.now()});},
      onEvent:msg=>{if(room.events.length<128)room.events.push({...msg,tempo:performance.now()});}
    });
    await this.pool.execute('INSERT INTO instancias_labirinto (id,labirinto_id) VALUES (?,?)',[room.id,maze]);
    this.rooms.set(room.id,room);return this.view(room,visitor);
  }
  async join(ws,visitor,r) {
    const room=this.rooms.get(r.instancia),id=positive(r.carrinho_id),session=operation(r.sessao);
    if(!room)fail('Esta partida terminou. Escolha outra instância.','encerrada');
    if(!room.package.carrinhos.some(c=>c.id===id))fail('Carrinho não encontrado.');
    const old=room.seats.get(id);
    if(old && (old.visitor!==visitor||(old.ws?.readyState===1&&old.session!==session)))fail('Este carrinho está ocupado ou reservado.','ocupado');
    if([...room.seats.entries()].some(([other,s])=>other!==id&&s.visitor===visitor))fail('Sua identidade já ocupa um carrinho nesta partida.','ocupado');
    if(ws.room && (ws.room!==room||ws.car!==id))await this.leave(ws,true);
    await this.pool.execute('INSERT INTO ocupacoes_instancia (instancia_id,carrinho_id,visitante_id,sessao,reserva_ate) VALUES (?,?,?,?,NULL) ON DUPLICATE KEY UPDATE visitante_id=VALUES(visitante_id),sessao=VALUES(sessao),reserva_ate=NULL',[room.id,id,visitor,session]);
    if(ws.readyState!==1){await this.pool.execute('DELETE FROM ocupacoes_instancia WHERE instancia_id=? AND carrinho_id=?',[room.id,id]);return null;}
    if(old?.ws && old.ws!==ws){old.ws.room=null;this.send(old.ws,{tipo:'sala_encerrada',motivo:'Este carrinho foi retomado em outra conexão.'});}
    room.world.stop(id,true);
    // A reserved seat resumes its counter; a newly occupied car starts at zero.
    if(!old){const actor=room.world.actors.get(id);actor.batidas_parede=0;actor.texto='';room.world.definirSistema(actor,'cronometro',0);}
    room.seats.set(id,{visitor,session,ws,until:0});room.activity=Date.now();room.hadPlayer=true;
    ws.room=room;ws.car=id;
    return {instancia:room.id,carrinho_id:id,objetos:room.world.descriptors(),estado:this.packet(room,false)};
  }
  async leave(ws,explicit) {
    const room=ws.room,id=ws.car;if(!room)return;
    const seat=room.seats.get(id);ws.room=null;ws.car=null;
    if(seat?.ws!==ws)return;
    room.world.stop(id,true);seat.ws=null;seat.until=explicit?0:Date.now()+RESERVA_MS;
    if(explicit){room.seats.delete(id);await this.pool.execute('DELETE FROM ocupacoes_instancia WHERE instancia_id=? AND carrinho_id=?',[room.id,id]);}
    else await this.pool.execute('UPDATE ocupacoes_instancia SET reserva_ate=? WHERE instancia_id=? AND carrinho_id=?',[new Date(seat.until),room.id,id]);
    this.broadcast(room,this.packet(room));
    if(explicit && !room.seats.size)await this.end(room,'Todos os jogadores saíram.');
  }
  async end(room,reason) {
    this.rooms.delete(room.id);
    for(const [id,seat] of room.seats){room.world.stop(id,true);this.send(seat.ws,{tipo:'sala_encerrada',motivo:reason});if(seat.ws){seat.ws.room=null;seat.ws.car=null;}}
    await this.pool.execute('DELETE FROM ocupacoes_instancia WHERE instancia_id=?',[room.id]);
    await this.pool.execute('UPDATE instancias_labirinto SET encerrada_em=NOW() WHERE id=?',[room.id]);
  }
  async expire() {
    const now=Date.now();
    for(const room of [...this.rooms.values()]) {
      for(const [id,seat] of room.seats)if(!seat.ws&&seat.until<=now){
        room.seats.delete(id);await this.pool.execute('DELETE FROM ocupacoes_instancia WHERE instancia_id=? AND carrinho_id=?',[room.id,id]);
      }
      if(!room.seats.size&&(room.hadPlayer||now-room.created>60000))await this.end(room,'A partida ficou sem jogadores.');
      else if(now-room.activity>this.inactivity && ![...room.seats.values()].some(s=>!s.ws&&s.until>now))await this.end(room,'A partida terminou por inatividade. Seu programa continua guardado.');
    }
  }
  advance() {
    const now=performance.now(),elapsed=Math.min(.1,(now-this.last)/1000);this.last=now;
    if(!this.rooms.size)return;
    this.accumulator+=elapsed;
    for(let i=0;this.accumulator>=STEP&&i<6;i++) {
      for(const room of this.rooms.values())room.world.step();
      this.accumulator-=STEP;
    }
    for(const room of this.rooms.values()) {
      if([...room.world.actors.values()].some(a=>a.program))room.activity=Date.now();
      if(now-room.lastSend<50&&!room.world.contactChanged)continue;
      // The timer must not turn a stationary room into a 20 Hz motion stream.
      // Publish idle simulation time at 10 Hz; moving bodies keep their cadence.
      const state=JSON.stringify(room.world.states().map(({cronometro,...s})=>s));
      if(state!==room.lastState||room.impacts.length||room.events.length||now-room.lastSend>=100) {
        this.broadcast(room,this.packet(room));room.lastSend=now;room.lastState=state;room.world.contactChanged=false;
      }
    }
    if(now>=this.nextMaintenance){this.nextMaintenance=now+1000;this.serial(()=>this.expire()).catch(e=>console.error('Partidas:',e.message));}
  }
  async handle(ws,visitor,r) {
    return this.serial(async()=>{
      await this.init();await this.expire();
      switch(r.acao) {
        case 'listar':return [...this.rooms.values()].filter(room=>room.package.id===positive(r.labirinto_id)).map(room=>this.view(room,visitor));
        case 'criar':return this.create(positive(r.labirinto_id),visitor);
        case 'entrar':return this.join(ws,visitor,r);
        case 'sair':await this.leave(ws,true);return {ok:true};
        case 'sonda':return {conectado:true,instancia:ws.room?.id||null};
        case 'atividade':if(ws.room)ws.room.activity=Date.now();return {ok:true};
        case 'executar':
          if(!ws.room)fail('Entre em uma partida para executar.','encerrada');
          ws.room.world.start(ws.car,r.blocos,r.variaveis||[]);ws.room.activity=Date.now();return {ok:true};
        case 'parar':if(ws.room)ws.room.world.stop(ws.car);return {ok:true};
        default:fail('Operação de partida desconhecida.');
      }
    });
  }
  async refreshConfig(){const [[r]]=await this.pool.query('SELECT inatividade_segundos FROM configuracoes_partidas WHERE id=1');if(r)this.inactivity=Number(r.inatividade_segundos)*1000;}
}
module.exports={Partidas,RESERVA_MS};
