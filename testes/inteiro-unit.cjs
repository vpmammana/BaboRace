const test=require('node:test'),assert=require('node:assert/strict');
const {ProgramaVM,validaPrograma}=require('../html/programa-core.js');
const {PhysicsWorld,compileProgram}=require('../server/physics.cjs');
const {Biblioteca}=require('../server/biblioteca.cjs');
const vars=[{chave:'n',nome:'vezes'},{chave:'s',nome:'soma'}];
const inteiro=(valor,destino='n',id=1)=>({id,tipo:'inteiro',destino,valor});
const repeat=valor=>({id:2,tipo:'repeticao',valor,blocos:[{id:3,tipo:'incrementar',destino:'s',valor:1}]});
const finish=vm=>{for(let i=0;i<500;i++)if(!vm.proximo())return;assert.fail('Program did not finish.');};

test('Inteiro truncates toward zero, including negatives, tiny fractions and numeric limits',()=>{
 for(const [input,expected] of [[2.8,2],[-2.8,-2],[.999,0],[-.999,0],[-0,0],[0,0],
  [3,3],[-3,-3],[1e-9,0],[-1e-9,0],[999999999.9,999999999],[1e9,1e9],[-1e9,-1e9]]){
  const vm=new ProgramaVM([inteiro(input)],vars);vm.proximo();
  assert.equal(vm.valores.n,expected);assert.equal(Object.is(vm.valores.n,-0),false);assert.equal(vm.proximo(),null);
 }
});

test('Inteiro reads values at execution time and permits the same source and destination',()=>{
 const vm=new ProgramaVM([{id:1,tipo:'definir',destino:'n',valor:-2.8},inteiro({variavel:'n'},'s',2),
  {id:3,tipo:'incrementar',destino:'n',valor:6.5},inteiro({variavel:'n'},'n',4)],vars);
 vm.proximo();vm.proximo();assert.deepEqual(vm.valores,{n:-2.8,s:-2});finish(vm);assert.deepEqual(vm.valores,{n:3,s:-2});
 let live=5.9;
 const fromCar=new ProgramaVM([inteiro({sistema:'cronometro'})],vars,code=>{assert.equal(code,'cronometro');return live;});
 live=9.8;finish(fromCar);assert.equal(fromCar.valores.n,9);
});

test('Repete explicitly requires an integer; converting first works without changing the 0–100 range',()=>{
 for(const value of [2.8,-.8,-1,101]){
  assert.throws(()=>validaPrograma([repeat(value)],vars),/Repetições: use um número inteiro de 0 a 100/);
  assert.throws(()=>compileProgram([repeat(value)]),/Repetições: use um número inteiro de 0 a 100/);
  const vm=new ProgramaVM([{id:1,tipo:'definir',destino:'n',valor:value},repeat({variavel:'n'})],vars);
  vm.proximo();assert.throws(()=>vm.proximo(),/Repetições: use um número inteiro de 0 a 100/);
 }
 for(const [value,count] of [[2.8,2],[.8,0],[-.8,0],[100.9,100]]){
  const vm=new ProgramaVM([inteiro(value),repeat({variavel:'n'})],vars);finish(vm);assert.equal(vm.valores.s,count);
 }
 for(const value of [-1.8,101.8]){
  const vm=new ProgramaVM([inteiro(value),repeat({variavel:'n'})],vars);vm.proximo();assert.throws(()=>vm.proximo(),/inteiro de 0 a 100/);
 }
});

test('Inteiro requires a declared destination and a finite, bounded literal or declared source',()=>{
 for(const valor of [NaN,Infinity,-Infinity,1e9+1,'2.8',null,{variavel:'missing'},{sistema:'unknown'}])
  assert.throws(()=>validaPrograma([inteiro(valor)],vars));
 for(const destino of [null,'missing',{variavel:'n'},{sistema:'posicao_x'},{sistema:'batidas_parede'},{sistema:'cronometro'}])
  assert.throws(()=>validaPrograma([inteiro(2.8,destino)],vars),/variável de destino/);
 const vm=new ProgramaVM([inteiro({sistema:'posicao_x'})],vars,()=>Infinity);
 assert.throws(()=>vm.proximo(),/limite numérico/);assert.equal(vm.valores.n,0);
 assert.throws(()=>validaPrograma([{...inteiro(1),blocos:[inteiro(2,'n',2)]}],vars),/não recebe blocos/);
});

test('shared physics runs conversion before Repete and reports results without affecting another car',()=>{
 const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
 const reports=[],w=new PhysicsWorld({pontos:[]},[{id:1,x:20,y:50,profile},{id:2,x:60,y:50,profile}],(id,r)=>reports.push({id,...r}));
 w.start(1,[inteiro(2.8),repeat({variavel:'n'})],vars);
 w.start(2,[inteiro(-2.8)],vars);
 for(let i=0;i<120;i++)w.step();
 assert.deepEqual(w.actors.get(1).valores,{n:2,s:2});assert.deepEqual(w.actors.get(2).valores,{n:-2,s:0});
 assert.ok(reports.some(r=>r.id===1&&r.bloco===1&&r.variaveis.n===2));
 assert.ok(w.states().every(s=>s.y===50));assert.equal(w.actors.get(1).program,null);
});

test('old clients keep access to old programs but cannot open nested Inteiro',()=>{
 const lib=new Biblioteca(),doc={blocos:[{id:2,tipo:'bloco',blocos:[inteiro(2.8)]}]};
 for(const programa_versao of [undefined,1,2,3,4])assert.throws(()=>lib.cliente({programa_versao},doc),{code:'atualizar_aplicativo'});
 assert.equal(lib.cliente({programa_versao:5},doc),doc);
 const old={blocos:[{id:1,tipo:'limpar_eventos'}]};assert.equal(lib.cliente({programa_versao:4},old),old);
});
