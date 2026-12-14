const test=require('node:test'),assert=require('node:assert/strict');
const {Partidas}=require('../server/partidas.cjs');
const {randomUUID}=require('node:crypto');
const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
function fixture(){
  const queries=[],pool={async query(sql){queries.push(sql);return [[]];},async execute(sql){queries.push(sql);return [[]];}};
  const library={async maze(id){await new Promise(r=>setTimeout(r,5));return {id,mapa:{pontos:[]},carrinhos:[{id:1,x:10,y:50,profile}],objetos:[],eventos:[]};}};
  const rooms=new Partidas(pool,library);const ws=()=>({readyState:1,bufferedAmount:0,messages:[],send(s){this.messages.push(JSON.parse(s));}});
  return {rooms,ws,queries};
}
test('concurrent creation cannot bypass free seats; a full room allows exactly one new empty room',async()=>{
  const {rooms,ws}=fixture();try{
    const first=await Promise.allSettled([rooms.handle(ws(),1,{acao:'criar',labirinto_id:1}),rooms.handle(ws(),2,{acao:'criar',labirinto_id:1})]);
    assert.equal(first.filter(r=>r.status==='fulfilled').length,1);assert.equal(rooms.rooms.size,1);
    const id=first.find(r=>r.status==='fulfilled').value.id,client=ws();
    const world=rooms.rooms.get(id).world,actor=world.actors.get(1);actor.texto='Ocupação anterior';world.definirSistema(actor,'cronometro',42);
    await rooms.handle(client,1,{acao:'entrar',instancia:id,carrinho_id:1,sessao:randomUUID()});
    assert.equal(actor.texto,'');assert.equal(world.lerSistema(actor,'cronometro'),0);
    const next=await Promise.allSettled([rooms.handle(ws(),2,{acao:'criar',labirinto_id:1}),rooms.handle(ws(),3,{acao:'criar',labirinto_id:1})]);
    assert.equal(next.filter(r=>r.status==='fulfilled').length,1);assert.equal(rooms.rooms.size,2);
  }finally{clearInterval(rooms.timer);}
});
test('reservation protects a disconnected car for ten seconds, then releases and ends the empty room',async()=>{
  const {rooms,ws,queries}=fixture();try{
    const c=ws(),r=await rooms.handle(c,1,{acao:'criar',labirinto_id:1}),session=randomUUID();
    await rooms.handle(c,1,{acao:'entrar',instancia:r.id,carrinho_id:1,sessao:session});
    await rooms.leave(c,false);const room=rooms.rooms.get(r.id),seat=room.seats.get(1);
    assert.ok(seat.until-Date.now()>9900&&seat.until-Date.now()<=10000);
    room.activity=Date.now()-2000000;await rooms.expire();assert.equal(rooms.rooms.size,1,'Valid reservation was lost to inactivity.');
    await assert.rejects(()=>rooms.handle(ws(),2,{acao:'entrar',instancia:r.id,carrinho_id:1,sessao:randomUUID()}),/reservado/);
    // A reload has a new page session but the same anonymous visitor can reclaim its reservation.
    room.world.actors.get(1).batidas_parede=3;
    const actor=room.world.actors.get(1);actor.texto='Continuo aqui';room.world.definirSistema(actor,'cronometro',42);const baseline=actor.cronometroTick;
    const resumed=ws();await rooms.handle(resumed,1,{acao:'entrar',instancia:r.id,carrinho_id:1,sessao:randomUUID()});
    assert.equal(room.world.actors.get(1).batidas_parede,3,'Reconnection must preserve the counter.');
    assert.equal(actor.texto,'Continuo aqui');assert.equal(actor.cronometroBase,42);assert.equal(actor.cronometroTick,baseline);
    assert.equal(room.seats.get(1).ws,resumed);await rooms.leave(resumed,false);
    room.seats.get(1).until=Date.now()-1;await rooms.expire();assert.equal(rooms.rooms.size,0);
    assert.ok(queries.every(q=>!q.includes('versoes_programa')&&!q.includes('programas ')));
  }finally{clearInterval(rooms.timer);}
});
test('activity timeout ends an occupied idle room, while executing a program keeps it active',async()=>{
  const {rooms,ws}=fixture();try{
    rooms.inactivity=60000;const c=ws(),r=await rooms.handle(c,1,{acao:'criar',labirinto_id:1});
    await rooms.handle(c,1,{acao:'entrar',instancia:r.id,carrinho_id:1,sessao:randomUUID()});
    await rooms.handle(c,1,{acao:'executar',blocos:[{id:1,tipo:'loop',blocos:[]}],variaveis:[]});
    const room=rooms.rooms.get(r.id);room.activity=Date.now()-61000;rooms.advance();await rooms.expire();assert.equal(rooms.rooms.size,1);
    room.world.stop(1);room.activity=Date.now()-61000;await rooms.expire();assert.equal(rooms.rooms.size,0);
    assert.ok(c.messages.some(m=>m.tipo==='sala_encerrada'&&m.motivo.includes('inatividade')));
  }finally{clearInterval(rooms.timer);}
});
test('two worlds have isolated bodies and only their members receive snapshots',async()=>{
  const {rooms,ws}=fixture();try{
    const a=ws(),first=await rooms.handle(a,1,{acao:'criar',labirinto_id:1});await rooms.handle(a,1,{acao:'entrar',instancia:first.id,carrinho_id:1,sessao:randomUUID()});
    const b=ws(),second=await rooms.handle(b,2,{acao:'criar',labirinto_id:1});await rooms.handle(b,2,{acao:'entrar',instancia:second.id,carrinho_id:1,sessao:randomUUID()});
    await rooms.handle(a,1,{acao:'executar',blocos:[{id:1,tipo:'Fx',valor:1000}],variaveis:[]});
    for(let i=0;i<60;i++)for(const r of rooms.rooms.values())r.world.step();
    const ra=rooms.rooms.get(first.id),rb=rooms.rooms.get(second.id);assert.ok(ra.world.states()[0].x>10);assert.equal(rb.world.states()[0].x,10);
    rooms.broadcast(ra,rooms.packet(ra));rooms.broadcast(rb,rooms.packet(rb));
    assert.ok(a.messages.filter(m=>m.tipo==='sala_estado').every(m=>m.instancia===first.id));
    assert.ok(b.messages.filter(m=>m.tipo==='sala_estado').every(m=>m.instancia===second.id));
    await rooms.leave(a,true);assert.equal(rooms.rooms.has(first.id),false);assert.equal(rooms.rooms.has(second.id),true);
  }finally{clearInterval(rooms.timer);}
});
