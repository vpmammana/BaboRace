const test=require('node:test'),assert=require('node:assert/strict');
const {ProgramaVM,validaPrograma,catalogoAlvosContato,nomeAlvoContato,validaAlvosContato}=require('../html/programa-core.js');
const {PhysicsWorld}=require('../server/physics.cjs');
const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
const car=(id,x=20,y=50)=>({id,x,y,profile:{...profile}});
const object=(id=-1,x=24,extra={})=>({...car(id,x),kind:'objeto',corpo:'estatico',...extra});
const vars=[{chave:'a',nome:'toques'},{chave:'b',nome:'outros'}];
const inc=(id,destino='a')=>({id,tipo:'incrementar',destino,valor:1});
const touch=(id,alvo={tipo:'qualquer'},blocos=[inc(id+1)])=>({id,tipo:'se_tocar',alvo,blocos});
const step=(w,n)=>{for(let i=0;i<n;i++)w.step();};
const value=(w,id=1,key='a')=>w.actors.get(id).valores[key];
const launch=(w,nodes,id=1)=>w.start(id,nodes,vars);

test('Se tocar validates typed targets and only enters its branch on a true contact test',()=>{
 for(const alvo of [{tipo:'qualquer'},{tipo:'objeto'},{tipo:'carrinho'},{tipo:'objeto',id:1},{tipo:'carrinho',id:2}]){
  assert.deepEqual(validaPrograma([touch(1,alvo)],vars).blocos[0].alvo,alvo);
  for(const result of [true,false]){
   const calls=[],vm=new ProgramaVM([touch(1,alvo),inc(3,'b')],vars,undefined,(target,id)=>{calls.push([target,id]);return result;});
   while(vm.proximo());assert.deepEqual(vm.valores,{a:result?1:0,b:1});assert.deepEqual(calls,[[alvo,1]]);
  }
 }
 for(const alvo of [null,undefined,[],{},'objeto',{tipo:'parede'},{tipo:'qualquer',id:1},{tipo:'objeto',id:0},
  {tipo:'objeto',id:-1},{tipo:'carrinho',id:1.1},{tipo:'carrinho',id:'2'},{tipo:'objeto',id:2147483648}])assert.throws(()=>validaPrograma([{...touch(1),alvo}],vars),/alvo/i);
});
test('brief physical impacts are remembered until the branch checks, then consumed per branch',()=>{
 const w=new PhysicsWorld({pontos:[]},[car(1),object()]);
 launch(w,[{id:10,tipo:'loop',blocos:[touch(1,{tipo:'objeto'})]}]);
 w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,18);
 assert.equal(value(w),1);
 for(let edge=w.actors.get(1).body.getContactList();edge;edge=edge.next)assert.equal(edge.contact.isTouching(),false,'Impact must end before the first program step.');
 step(w,36);assert.equal(value(w),1,'An ended contact must not be replayed on every loop iteration.');
});
test('each Se tocar observes the same fast hit independently; restarting discards old ended contacts',()=>{
 const w=new PhysicsWorld({pontos:[]},[car(1),object()]);
 const nodes=[touch(1,{tipo:'objeto'}),touch(3,{tipo:'qualquer'},[inc(4,'b')])];
 launch(w,nodes);w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,40);
 assert.deepEqual(w.actors.get(1).valores,{a:1,b:1});
 w.actors.get(1).body.setLinearVelocity({x:0,y:0});launch(w,nodes);step(w,40);
 assert.deepEqual(w.actors.get(1).valores,{a:0,b:0});
});
test('collected sensors still reach the next branch; objective sensors work without collision impulse',()=>{
 for(const comportamento of ['coleta','objetivo','gatilho']){
  const impacts=[],w=new PhysicsWorld({pontos:[]},[car(1),object(-1,23,{comportamento})],()=>{},{onImpact:e=>impacts.push(e)});
  launch(w,[touch(1,{tipo:'objeto'})]);w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,18);
  assert.equal(value(w),1);assert.equal(impacts.length,0);
  assert.equal(w.actors.get(-1).ativo,comportamento!=='coleta');
 }
});
test('target categories distinguish objects and cars, ignore self and do not count walls',()=>{
 for(const [other,expected] of [[object(),{a:1,b:0}],[car(2,24),{a:0,b:1}]]){
  const w=new PhysicsWorld({pontos:[]},[car(1),other]);
  launch(w,[touch(1,{tipo:'objeto'}),touch(3,{tipo:'carrinho'},[inc(4,'b')])]);
  w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,54);assert.deepEqual(w.actors.get(1).valores,expected);
 }
 const w=new PhysicsWorld({pontos:[{left_percentual:24,top_percentual:40,right_percentual:25,bottom_percentual:60}]},[car(1)]);
 launch(w,[touch(1)]);w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,30);assert.equal(value(w),0);
});
test('parked contact remains true, but touch history is isolated by player and world',()=>{
 const stopped={...profile,elasticidade:0};
 const make=()=>new PhysicsWorld({pontos:[]},[{...car(1),profile:stopped},car(2,60),object(-1,24,{profile:stopped}),object(-2,80)]);
 const w=make(),otherWorld=make();
 const nodes=[{id:10,tipo:'loop',blocos:[touch(1,{tipo:'objeto'})]}];
 launch(w,nodes);launch(w,nodes,2);launch(otherWorld,nodes);
 w.actors.get(1).body.setLinearVelocity({x:5,y:0});step(w,90);step(otherWorld,90);
 assert.ok(value(w)>1);assert.equal(value(w,2),0);assert.equal(value(otherWorld),0);
 launch(w,[touch(1,{tipo:'carrinho'})]);step(w,20);assert.equal(value(w),0);
 const alone=new PhysicsWorld({pontos:[]},[car(1)]);launch(alone,[touch(1,{tipo:'carrinho'})]);step(alone,20);assert.equal(value(alone),0);
});
test('Se tocar accepts arbitrary physical shapes and nested Bloco/break/stop preserve control flow',()=>{
 for(const forma of ['retangulo','circulo','poligono']){
  const shaped={...profile,forma,vertices:forma==='poligono'?[[-.5,-.5],[.5,-.5],[0,.5]]:null};
  const w=new PhysicsWorld({pontos:[]},[car(1),object(-1,24,{profile:shaped})]);
  launch(w,[{id:10,tipo:'loop',blocos:[touch(1,{tipo:'objeto'},[{id:2,tipo:'bloco',blocos:[inc(3),{id:4,tipo:'sair_laco'}]}])]},inc(5,'b'),{id:6,tipo:'parar'},inc(7)]);
  w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,72);
  assert.deepEqual(w.actors.get(1).valores,{a:1,b:1});assert.equal(w.actors.get(1).program,null);
 }
 assert.throws(()=>validaPrograma([touch(1,{tipo:'qualquer'},[{id:2,tipo:'sair_laco'}])],[]),/dentro de Repete/);
});
test('individual targets distinguish two placements of the same model, retaining both short sensor touches',()=>{
 const w=new PhysicsWorld({pontos:[]},[car(1),object(-1,23,{comportamento:'coleta'}),object(-2,26,{comportamento:'coleta'})]);
 launch(w,[touch(1,{tipo:'objeto',id:1}),touch(3,{tipo:'objeto',id:2},[inc(4,'b')])]);
 w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,45);
 assert.deepEqual(w.actors.get(1).valores,{a:1,b:1});
 assert.equal(w.actors.get(-1).ativo,false);assert.equal(w.actors.get(-2).ativo,false);
 assert.equal(w.actors.get(1).contactsById.size,0);
});
test('specific targets never match a different actor, another kind, self, or a visual-only remote car',()=>{
 for(const [other,target,expected] of [
  [object(),{tipo:'objeto',id:1},1],[object(),{tipo:'objeto',id:2},0],
  [object(),{tipo:'carrinho',id:1},0],[car(2,24),{tipo:'carrinho',id:2},1],
  [car(2,24),{tipo:'carrinho',id:3},0],[car(2,24),{tipo:'objeto',id:2},0]
 ]){
  const w=new PhysicsWorld({pontos:[]},[car(1),other]);launch(w,[touch(1,target)]);
  w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,25);assert.equal(value(w),expected);
 }
 const w=new PhysicsWorld({pontos:[]},[car(1)],()=>{},{labirinto:{carrinhos:[car(1),car(2)]}});
 launch(w,[touch(1,{tipo:'carrinho',id:2})]);step(w,25);assert.equal(value(w),0);
 assert.throws(()=>launch(w,[touch(1,{tipo:'carrinho',id:3})]),/não pertence/);
});
test('category and specific branches observe the same impact independently; restarting clears ended touch history',()=>{
 const w=new PhysicsWorld({pontos:[]},[car(1),object()]);
 const nodes=[touch(1,{tipo:'objeto'}),touch(3,{tipo:'objeto',id:1},[inc(4,'b')])];
 launch(w,nodes);w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,40);
 assert.deepEqual(w.actors.get(1).valores,{a:1,b:1});
 w.actors.get(1).body.setLinearVelocity({x:0,y:0});launch(w,nodes);step(w,40);
 assert.deepEqual(w.actors.get(1).valores,{a:0,b:0});
});
test('contact target catalog names repeated placements distinctly and rejects targets from other mazes',()=>{
 const maze={objetos:[{id:-4,nome:'Caixa',x:20,y:50},{id:-8,nome:'Caixa',x:60,y:50},{id:-9,nome:'Chegada'}],carrinhos:[{id:1,nome:'Amarelo'}]};
 const catalog=catalogoAlvosContato(maze);
 assert.deepEqual(catalog.map(a=>a.nome),['Caixa 1','Caixa 2','Chegada','Amarelo']);
 assert.equal(nomeAlvoContato({tipo:'objeto',id:8},catalog),'Caixa 2');
 assert.equal(nomeAlvoContato({tipo:'carrinho'},catalog),'Qualquer carrinho');
 assert.equal(nomeAlvoContato({tipo:'objeto',id:1},catalog),'Alvo indisponível');
 validaAlvosContato([touch(1,{tipo:'objeto',id:8})],maze);
 assert.throws(()=>validaAlvosContato([touch(1,{tipo:'objeto',id:1})],maze),/não pertence/);
});
