const test=require('node:test'),assert=require('node:assert/strict');
const {PhysicsWorld,STEP}=require('../server/physics.cjs');
const {validaPrograma,ProgramaVM}=require('../html/programa-core.js');
const {Biblioteca}=require('../server/biblioteca.cjs');
const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:0,rotacao:0};
const car=(id,x)=>({id,x,y:50,profile});
const create=()=>new PhysicsWorld({pontos:[]},[car(1,20),car(2,60)]);
const step=(w,n)=>{for(let i=0;i<n;i++)w.step();};
const timer={sistema:'cronometro'};
test('text is a bounded Unicode literal, not a numeric operand, and empty text is valid',()=>{
 for(const texto of ['', 'Cheguei! 🏁', '<script>alert(1)</script>', 'a'.repeat(120), '🏁'.repeat(120)]){
  const n={id:1,tipo:'mostrar_texto',texto};assert.deepEqual(validaPrograma([n],[]).blocos,[n]);
  const vm=new ProgramaVM([n],[]);assert.deepEqual(vm.proximo(),n);assert.equal(vm.proximo(),null);
 }
 for(const texto of [null,undefined,4,{variavel:'n'},'a'.repeat(121),'\n','\0'])
  assert.throws(()=>validaPrograma([{id:1,tipo:'mostrar_texto',texto}],[]),/120 caracteres/);
});
test('text executes in order, changes only its car, persists after stop, and is cleared by an empty command',()=>{
 const w=create(),n={id:1,tipo:'mostrar_texto',texto:'Olá!'};
 w.start(1,[n,{id:2,tipo:'delay',valor:2},{id:3,tipo:'mostrar_texto',texto:''}],[]);n.texto='Changed editor';
 step(w,17);assert.equal(w.states()[0].texto,'');w.step();assert.equal(w.states()[0].texto,'Olá!');
 assert.equal(w.states()[1].texto,'');step(w,54);assert.equal(w.states()[0].texto,'');
 w.start(1,[{id:1,tipo:'mostrar_texto',texto:'Persistente'}],[]);step(w,36);w.stop(1,true);assert.equal(w.states()[0].texto,'Persistente');
});
test('every car uses exactly the same simulation ticks, independent of speed, sleeping bodies, programs or wall-clock time',()=>{
 const w=create();w.actors.get(2).body.setLinearVelocity({x:1,y:0});
 assert.equal(w.states()[0].cronometro,0);step(w,600);
 assert.equal(w.states()[0].cronometro,10);assert.equal(w.states()[1].cronometro,10);
 const unchanged=w.states();for(let i=0;i<100;i++)assert.deepEqual(w.states(),unchanged);
 w.start(1,[{id:1,tipo:'delay',valor:1}],[]);w.stop(1,true);assert.equal(w.states()[0].cronometro,10);
 step(w,60);assert.equal(w.states()[0].cronometro,11);assert.equal(w.states()[1].cronometro,11);
});
test('Defina resets only the owning timer; live reads/conditions use seconds, not persisted or spoofed values',()=>{
 const w=create();step(w,60);
 w.start(1,[{id:1,tipo:'definir',destino:timer,valor:0},{id:2,tipo:'delay',valor:2},
  {id:3,tipo:'se',esquerda:timer,operador:'>',direita:.8,blocos:[{id:4,tipo:'definir',destino:'t',valor:timer}]}],[{chave:'t',nome:'medição'}]);
 step(w,18);assert.equal(w.states()[0].cronometro,0);assert.equal(w.states()[1].cronometro,78*STEP);
 const revision=w.states()[0].cronometro_revisao;step(w,54);
 assert.equal(w.actors.get(1).valores.t,.9);assert.equal(w.states()[0].cronometro_revisao,revision);
 assert.equal(w.states()[1].cronometro,132*STEP);
 // Per-car baselines can also restore the last confirmed value when entering solo.
 w.definirSistema(w.actors.get(1),'cronometro',12.5);step(w,30);assert.equal(w.states()[0].cronometro,13);
 assert.equal(w.states()[0].cronometro_revisao,revision+1);
});
test('invalid timer assignments preserve its baseline and stop only that program',()=>{
 for(const valor of [-1,Infinity,NaN,1e9+1])assert.throws(()=>validaPrograma([{id:1,tipo:'definir',destino:timer,valor}],[]));
 for(const tipo of ['incrementar','multiplicar'])assert.throws(()=>validaPrograma([{id:1,tipo,destino:timer,valor:1}],[]),/destino/);
 const w=create();w.start(1,[{id:1,tipo:'definir',destino:'t',valor:-2},{id:2,tipo:'definir',destino:timer,valor:{variavel:'t'}}],[{chave:'t',nome:'t'}]);
 step(w,60);assert.equal(w.actors.get(1).program,null);assert.equal(w.states()[0].cronometro,1);assert.equal(w.states()[1].cronometro,1);
});
test('old cached clients cannot open new text/timer syntax, while earlier programs retain their compatibility',()=>{
 const lib=new Biblioteca(null);
 for(const blocos of [[{id:1,tipo:'mostrar_texto',texto:''}],[{id:1,tipo:'definir',destino:timer,valor:0}],
  [{id:1,tipo:'se',esquerda:timer,direita:0,blocos:[]}]]){
  const doc={blocos:[{id:20,tipo:'bloco',blocos}]};
  for(const programa_versao of [undefined,1,2])assert.throws(()=>lib.cliente({programa_versao},doc),e=>e.code==='atualizar_aplicativo');
  assert.equal(lib.cliente({programa_versao:3},doc),doc);
 }
 const v2={blocos:[{id:1,tipo:'se',esquerda:1,operador:'>',direita:0,blocos:[]}]};
 assert.equal(lib.cliente({programa_versao:2},v2),v2);assert.throws(()=>lib.cliente({},v2));
 const v1={blocos:[{id:1,tipo:'delay',valor:1}]};assert.equal(lib.cliente({},v1),v1);
});
