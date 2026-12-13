const test=require('node:test'),assert=require('node:assert/strict');
const {ProgramaVM,validaPrograma}=require('../html/programa-core.js');
const {PhysicsWorld}=require('../server/physics.cjs');
let id=0;
const n=(tipo,extra={})=>({id:++id,tipo,...extra});
const vars=[{chave:'a',nome:'contador'},{chave:'b',nome:'limite'}];
const ref=variavel=>({variavel});
const set=(destino,valor)=>n('definir',{destino,valor});
const inc=(destino,valor)=>n('incrementar',{destino,valor});
const se=(esquerda,direita,blocos)=>n('se',{esquerda,direita,blocos});
const laco=(tipo,blocos)=>n(tipo,{...(tipo==='repeticao'?{valor:3}:{}),blocos});
function run(blocos){const vm=new ProgramaVM(blocos,vars),commands=[];for(let i=0;i<1000;i++){const cmd=vm.proximo();if(!cmd)return {vm,commands};commands.push(cmd);}throw Error('Program did not finish.');}
test('equality compares numbers/variables on entry; true runs once, false skips the entire block',()=>{
 const {vm,commands}=run([set('b',2.5),se(ref('a'),0,[inc('a',1),inc('a',1)]),
  se(ref('a'),ref('b'),[n('parar'),set('a',99)]),se(2.5,ref('b'),[inc('a',3)]),se(1,1,[inc('a',4)])]);
 assert.equal(vm.valores.a,9);assert.equal(commands.some(c=>c.tipo==='parar'),false);
 assert.equal(commands.filter(c=>c.tipo==='incrementar').length,4);
});
test('a condition is evaluated again on each loop iteration, including conditions within conditions',()=>{
 const {vm}=run([laco('repeticao',[inc('a',1),se(ref('a'),2,[se(ref('b'),0,[inc('b',10)])])])]);
 assert.deepEqual(vm.valores,{a:3,b:10});
});
test('Bloco groups commands once without an operand or an extra timed instruction',()=>{
 const {vm,commands}=run([n('bloco',{blocos:[inc('a',1),n('bloco',{blocos:[inc('a',2)]}),n('bloco',{blocos:[]})]}),inc('b',1)]);
 assert.deepEqual(vm.valores,{a:3,b:1});assert.equal(commands.length,3);
 assert.deepEqual(Object.keys(validaPrograma([n('bloco',{blocos:[]})],vars).blocos[0]),['id','tipo','blocos']);
});
test('Bloco preserves the surrounding loop for break and allows immediate program stop',()=>{
 const {vm}=run([laco('repeticao',[n('bloco',{blocos:[inc('a',1),n('sair_laco'),inc('a',99)]}),inc('a',99)]),inc('b',1)]);
 assert.deepEqual(vm.valores,{a:1,b:1});
 assert.throws(()=>validaPrograma([n('bloco',{blocos:[n('sair_laco')]})],vars),/dentro de Repete/);
 assert.equal(run([n('bloco',{blocos:[inc('a',1),n('parar')]}),inc('a',99)]).vm.valores.a,1);
 const bounded=new ProgramaVM([laco('loop',[n('bloco',{blocos:[]})])],[]);assert.equal(bounded.proximo().tipo,'delay');
});
test('break skips the remaining body of Repete or Sempre and resumes after that loop',()=>{
 for(const tipo of ['repeticao','loop']){
  const {vm}=run([laco(tipo,[inc('a',1),se(ref('a'),2,[n('sair_laco')]),inc('b',1)]),inc('b',10)]);
  assert.deepEqual(vm.valores,{a:2,b:11});
  const last=run([laco(tipo,[n('sair_laco'),inc('a',99)])]);assert.equal(last.vm.proximo(),null);assert.equal(last.vm.valores.a,0);
 }
});
test('break unwinds conditional frames but only the nearest loop; outer iterations continue',()=>{
 for(const outer of ['repeticao','loop'])for(const inner of ['repeticao','loop']){
  const {vm}=run([laco(outer,[laco(inner,[se(0,0,[se(1,1,[n('sair_laco')]),inc('a',99)]),inc('a',99)]),
   inc('a',1),se(ref('a'),3,[n('sair_laco')])]),inc('b',1)]);
  assert.deepEqual(vm.valores,{a:3,b:1});
 }
 // No following sibling in the inner body still resumes the outer loop.
 assert.equal(run([laco('repeticao',[inc('a',1),laco('loop',[n('sair_laco')])])]).vm.valores.a,3);
});
test('stop exits the entire program from any nested block and does not execute later instructions',()=>{
 const stop=n('parar'),{vm,commands}=run([set('a',5),laco('loop',[se(ref('a'),5,[stop,set('a',99)]),inc('a',99)]),set('a',99)]);
 assert.equal(commands.at(-1).id,stop.id);assert.equal(vm.valores.a,5);assert.equal(vm.proximo(),null);assert.equal(vm.stack.length,0);
 assert.equal(run([n('parar'),set('a',99)]).vm.valores.a,0);
});
test('empty or false conditional loops remain bounded and yield without blocking physics',()=>{
 for(const blocks of [[se(1,2,[n('parar')])],[se(1,1,[])]]){
  const vm=new ProgramaVM([laco('loop',blocks)],vars);
  for(let i=0;i<10;i++){assert.equal(vm.proximo().tipo,'delay');assert.ok(vm.stack.length<=3);}
 }
});
test('validator rejects break outside a loop, invalid operands, undeclared variables and excess nesting',()=>{
 for(const blocks of [[n('sair_laco')],[se(1,1,[n('sair_laco')])]])assert.throws(()=>validaPrograma(blocks,vars),/dentro de Repete/);
 for(const value of [undefined,null,NaN,Infinity,1e9+1,ref('missing')])for(const side of ['esquerda','direita']){
  const condition=se(1,1,[]);condition[side]=value;assert.throws(()=>validaPrograma([condition],vars));
 }
 let deep=[];for(let i=0;i<10;i++)deep=[se(1,1,deep)];assert.throws(()=>validaPrograma(deep,vars),/8 níveis/);
 assert.deepEqual(validaPrograma([n('parar')],[]).blocos.map(b=>Object.keys(b)),[['id','tipo']]);
});
test('stop completes in the same physics tick, preserves momentum and affects only that player',()=>{
 const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
 const reports=[],world=new PhysicsWorld({pontos:[]},[{id:1,x:20,y:50,profile},{id:2,x:60,y:50,profile}],(id,m)=>reports.push({id,...m}));
 const stop=n('parar');world.actors.get(1).body.setLinearVelocity({x:2,y:0});
 world.start(1,[se(1,1,[stop,set('a',99)]),set('a',99)],vars);
 world.start(2,[laco('loop',[inc('a',1)])],vars);
 const due=world.actors.get(1).program.next;for(let i=0;i<due;i++)world.step();
 assert.equal(world.actors.get(1).program,null);assert.equal(world.actors.get(1).valores.a,0);
 assert.ok(world.actors.get(1).body.getLinearVelocity().x>0);assert.ok(world.actors.get(2).program);
 assert.ok(reports.some(r=>r.id===1&&r.bloco===stop.id&&r.motivo==='interrompido'&&!r.ativo));
});
