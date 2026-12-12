const test=require('node:test'),assert=require('node:assert/strict');
const {PhysicsWorld}=require('../server/physics.cjs');
const {ProgramaVM,validaPrograma}=require('../html/programa-core.js');
const pl=require('../server/node_modules/planck');
const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
const actor=(id,x,y,extra={})=>({id,x,y,profile:{...profile,...extra}});
const step=(w,n)=>{for(let i=0;i<n;i++)w.step();};
test('unequal masses conserve linear momentum and dissipative contacts lose energy',()=>{
  const w=new PhysicsWorld({pontos:[]},[actor(1,20,50,{massa:1,elasticidade:.3}),actor(2,25,50,{massa:3,elasticidade:.3})]);
  w.actors.get(1).body.setLinearVelocity(pl.Vec2(8,0));step(w,50);
  const [a,b]=w.states();assert.ok(Math.abs(a.vx+3*b.vx-8)<.001);
  assert.ok(.5*a.vx*a.vx+1.5*b.vx*b.vx<32);assert.ok(b.vx>0);
});
test('static objects remain fixed with finite state and impacts report the contact axis',()=>{
  const impacts=[],wall={...actor(-1,25,50),kind:'objeto',corpo:'estatico'};
  const w=new PhysicsWorld({pontos:[]},[actor(1,20,50),wall],()=>{},{onImpact:e=>impacts.push(e)});
  w.actors.get(1).body.setLinearVelocity(pl.Vec2(8,0));step(w,60);
  const fixed=w.states().find(s=>s.id===-1);assert.equal(fixed.x,25);assert.equal(fixed.y,50);
  assert.equal(w.actors.get(-1).body.getMass(),0);assert.ok(impacts.length>0);
  assert.ok(Math.abs(impacts[0].normal.x)>.99);assert.ok(impacts[0].forca>0);
  assert.ok(w.states().every(s=>[s.x,s.y,s.vx,s.vy,s.angulo].every(Number.isFinite)));
});
test('collecting once opens a door only in that world and only with an active player',()=>{
  const actors=[actor(1,20,50),{...actor(-1,23,50),kind:'objeto',corpo:'estatico',comportamento:'coleta'},
    {...actor(-2,40,50),kind:'objeto',corpo:'estatico',comportamento:'porta'}];
  const events=[],options={events:[{origem_objeto_id:1,destino_objeto_id:2,tipo_codigo:'abrir'}],onEvent:e=>events.push(e),canInteract:id=>id===1};
  const first=new PhysicsWorld({pontos:[]},actors,()=>{},options),second=new PhysicsWorld({pontos:[]},actors);
  first.actors.get(1).body.setLinearVelocity(pl.Vec2(8,0));step(first,60);
  assert.equal(first.actors.get(-1).ativo,false);assert.equal(first.actors.get(-2).ativo,false);
  assert.equal(second.actors.get(-1).ativo,true);assert.equal(second.actors.get(-2).ativo,true);assert.equal(events.length,1);
  const spectator=new PhysicsWorld({pontos:[]},actors,()=>{},{...options,canInteract:()=>false});
  spectator.actors.get(1).body.setLinearVelocity(pl.Vec2(8,0));step(spectator,60);assert.equal(spectator.actors.get(-1).ativo,true);
});
test('variable references evaluate at runtime; repeat count is captured on entry; every run starts at zero',()=>{
  const vars=[{chave:'n',nome:'contador'}],nodes=[{id:1,tipo:'definir',destino:'n',valor:3},
    {id:2,tipo:'repeticao',valor:{variavel:'n'},blocos:[{id:3,tipo:'incrementar',destino:'n',valor:-1}]},
    {id:4,tipo:'Fx',valor:{variavel:'n'}}];
  const vm=new ProgramaVM(nodes,vars);assert.equal(vm.valores.n,0);
  const done=[];for(let i=0;i<20;i++){const cmd=vm.proximo();if(!cmd)break;done.push(cmd);}
  assert.equal(done.filter(c=>c.tipo==='incrementar').length,3);assert.equal(done.at(-1).valor,0);
  assert.equal(vm.valores.n,0);assert.equal(new ProgramaVM(nodes,vars).valores.n,0);
  assert.throws(()=>validaPrograma([{id:1,tipo:'Fx',valor:{variavel:'missing'}}],vars));
});
test('empty nested loops are bounded; runtime errors stop one car without stopping the world',()=>{
  const vm=new ProgramaVM([{id:1,tipo:'loop',blocos:[{id:2,tipo:'repeticao',valor:0,blocos:[]}]}],[]);
  for(let i=0;i<100;i++)assert.equal(vm.proximo().tipo,'delay');assert.ok(vm.stack.length<=2);
  const reports=[],w=new PhysicsWorld({pontos:[]},[actor(1,20,50),actor(2,60,50)],(id,m)=>reports.push({id,...m}));
  w.start(1,[{id:1,tipo:'definir',destino:'n',valor:101},{id:2,tipo:'repeticao',valor:{variavel:'n'},blocos:[]}],[{chave:'n',nome:'n'}]);
  w.start(2,[{id:1,tipo:'Fx',valor:500}],[]);step(w,60);
  assert.equal(w.actors.get(1).program,null);assert.ok(w.states().find(s=>s.id===2).x>60);
  assert.ok(reports.some(r=>r.id===1&&r.motivo.includes('Repetições')));
});
test('editing an AST after execution starts does not change the running program',()=>{
  const w=new PhysicsWorld({pontos:[]},[actor(1,20,50)]),nodes=[{id:1,tipo:'definir',destino:'n',valor:2},{id:2,tipo:'incrementar',destino:'n',valor:-1}];
  w.start(1,nodes,[{chave:'n',nome:'n'}]);nodes[0].valor=999;nodes.splice(1);step(w,54);
  assert.equal(w.actors.get(1).valores.n,1);assert.equal(w.actors.get(1).program,null);
});
test('multiplication accepts integers, fractions, negatives, zero and the numeric boundary',()=>{
  const vars=[{chave:'n',nome:'n'}];
  for(const [initial,factor,expected] of [[8,3,24],[8,-.5,-4],[8,0,0],[8,1,8],[0,9,0],[1e9,1,1e9]]) {
    const vm=new ProgramaVM([{id:1,tipo:'definir',destino:'n',valor:initial},{id:2,tipo:'multiplicar',destino:'n',valor:factor}],vars);
    vm.proximo();vm.proximo();assert.equal(vm.valores.n,expected);assert.equal(vm.proximo(),null);
  }
});
test('multiplication evaluates variable operands before assignment and supports repetition',()=>{
  const vars=[{chave:'n',nome:'n'},{chave:'f',nome:'fator'}];
  const vm=new ProgramaVM([{id:1,tipo:'definir',destino:'n',valor:2},{id:2,tipo:'definir',destino:'f',valor:3},
    {id:3,tipo:'multiplicar',destino:'n',valor:{variavel:'f'}},{id:4,tipo:'multiplicar',destino:'n',valor:{variavel:'n'}},
    {id:5,tipo:'repeticao',valor:2,blocos:[{id:6,tipo:'multiplicar',destino:'n',valor:.5}]}],vars);
  for(let i=0;i<8&&vm.proximo();i++);
  assert.deepEqual(vm.valores,{n:9,f:3});
});
test('multiplication rejects missing variables and invalid numeric inputs',()=>{
  const vars=[{chave:'n',nome:'n'}];
  for(const bad of [{valor:2},{destino:'missing',valor:2},{destino:'n',valor:Infinity},{destino:'n',valor:NaN},
    {destino:'n',valor:1e9+1},{destino:'n',valor:{variavel:'missing'}}]) {
    assert.throws(()=>validaPrograma([{id:1,tipo:'multiplicar',...bad}],vars));
  }
});
test('multiplication overflow preserves the previous value and stops only the affected car',()=>{
  const reports=[],w=new PhysicsWorld({pontos:[]},[actor(1,20,50),actor(2,60,50)],(id,m)=>reports.push({id,...m}));
  w.start(1,[{id:1,tipo:'definir',destino:'n',valor:1e9},{id:2,tipo:'multiplicar',destino:'n',valor:2}],[{chave:'n',nome:'n'}]);
  w.start(2,[{id:1,tipo:'definir',destino:'n',valor:7},{id:2,tipo:'multiplicar',destino:'n',valor:3}],[{chave:'n',nome:'n'}]);
  step(w,54);
  assert.equal(w.actors.get(1).valores.n,1e9);assert.equal(w.actors.get(1).program,null);
  assert.equal(w.actors.get(2).valores.n,21);assert.ok(reports.some(r=>r.id===1&&r.motivo.includes('limite numérico')));
});
