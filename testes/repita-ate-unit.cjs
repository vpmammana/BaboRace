const test=require('node:test'),assert=require('node:assert/strict');
const {ProgramaVM,validaPrograma}=require('../html/programa-core.js');
const {PhysicsWorld}=require('../server/physics.cjs');
const {Biblioteca}=require('../server/biblioteca.cjs');
let id=0;
const n=(tipo,extra={})=>({id:++id,tipo,...extra}),ref=variavel=>({variavel});
const vars=[{chave:'a',nome:'contador'},{chave:'b',nome:'limite'}];
const set=(destino,valor)=>n('definir',{destino,valor}),inc=(destino,valor=1)=>n('incrementar',{destino,valor});
const until=(esquerda,operador,direita,blocos)=>n('repita_ate',{esquerda,operador,direita,blocos});
const condition=(esquerda,operador,direita,blocos)=>n('se',{esquerda,operador,direita,blocos});
function run(blocos,read){const vm=new ProgramaVM(blocos,vars,read),commands=[];for(let i=0;i<2000;i++){const c=vm.proximo();if(!c)return {vm,commands};commands.push(c);}assert.fail('Program did not finish.');}

test('Repita até checks equality/greater/less after the body, then resumes after the loop',()=>{
 for(const [initial,operador,limit,step,count,expected] of [[0,'=',3,1,3,3],[0,'>',3,1,4,4],
  [3,'<',1,-1,3,0],[-3,'>',-1.5,.5,4,-1],[0,'=',2.5,.5,5,2.5]]){
  const {vm,commands}=run([set('a',initial),until(ref('a'),operador,limit,[inc('a',step)]),inc('b',10)]);
  assert.deepEqual(vm.valores,{a:expected,b:10});assert.equal(commands.filter(c=>c.destino==='a'&&c.tipo==='incrementar').length,count);
 }
});

test('a condition initially true still runs the body; a changed condition is checked only afterward',()=>{
 assert.equal(run([until(1,'=',1,[inc('a')])]).vm.valores.a,1);
 const {vm}=run([until(ref('a'),'=',0,[inc('b'),set('a',1),condition(ref('b'),'>',1,[set('a',0)])])]);
 assert.deepEqual(vm.valores,{a:0,b:2});
});

test('both variable operands and system values are read afresh at the end of each iteration',()=>{
 assert.deepEqual(run([set('b',5),until(ref('a'),'>',ref('b'),[inc('a'),inc('b',-1)])]).vm.valores,{a:3,b:2});
 let live=0,reads=0;const vm=new ProgramaVM([until(ref('a'),'>',{sistema:'posicao_x'},[inc('a')])],vars,()=>{reads++;return live;});
 vm.proximo();assert.equal(reads,0);live=2;vm.proximo();assert.equal(vm.valores.a,2);assert.equal(reads,1);
 live=1;assert.equal(vm.proximo(),null);assert.equal(reads,2);
});

test('empty and untimed bodies yield while a condition is false, without growing the stack',()=>{
 for(const body of [[],[n('repeticao',{valor:0,blocos:[]})],[condition(1,'=',2,[n('parar')])],[n('bloco',{blocos:[]})]]){
  const vm=new ProgramaVM([until(1,'=',2,body)],vars);
  for(let i=0;i<50;i++){assert.equal(vm.proximo().tipo,'delay');assert.ok(vm.stack.length<=3);}
  assert.equal(vm.continuo,true);
 }
 assert.equal(run([until(1,'=',1,[]),inc('a')]).vm.valores.a,1);
});

test('an empty body can wait for the shared simulation clock while other cars keep running',()=>{
 const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
 const w=new PhysicsWorld({pontos:[]},[{id:1,x:20,y:50,profile},{id:2,x:60,y:50,profile}]);
 w.start(1,[until({sistema:'cronometro'},'>',1,[]),inc('a',7)],vars);
 w.start(2,[n('loop',{blocos:[inc('b')]})],vars);
 for(let i=0;i<60;i++)w.step();assert.equal(w.actors.get(1).valores.a,0);assert.ok(w.actors.get(2).valores.b>0);
 for(let i=0;i<60;i++)w.step();assert.equal(w.actors.get(1).valores.a,7);assert.equal(w.actors.get(1).program,null);
 assert.ok(w.actors.get(2).program);w.stop(2);assert.equal(w.actors.get(2).program,null);
});

test('break targets the nearest loop in any nesting of Repete, Loop and Repita até',()=>{
 const loop=(tipo,body)=>tipo==='repita_ate'?until(1,'=',2,body):n(tipo,{...(tipo==='repeticao'?{valor:3}:{}),blocos:body});
 for(const outer of ['repeticao','loop','repita_ate'])for(const inner of ['repeticao','loop','repita_ate']){
  const {vm}=run([loop(outer,[loop(inner,[condition(1,'=',1,[n('sair_laco')]),inc('a',99)]),
   inc('a'),condition(ref('a'),'=',3,[n('sair_laco')])]),inc('b')]);
  assert.deepEqual(vm.valores,{a:3,b:1});
 }
 let reads=0;run([until(1,'=',{sistema:'posicao_x'},[n('sair_laco')])],()=>{reads++;return 1;});assert.equal(reads,0);
});

test('Pare stops from inside Repita até, and explicit interruption stops an unending empty loop',()=>{
 const {vm,commands}=run([until(1,'=',2,[inc('a'),n('bloco',{blocos:[n('parar'),inc('a',99)]})]),inc('b',99)]);
 assert.equal(commands.at(-1).tipo,'parar');assert.deepEqual(vm.valores,{a:1,b:0});assert.equal(vm.proximo(),null);
 const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
 const w=new PhysicsWorld({pontos:[]},[{id:1,x:20,y:50,profile}]);w.start(1,[until(1,'=',2,[])],[]);
 for(let i=0;i<60;i++)w.step();assert.ok(w.actors.get(1).program);w.stop(1);assert.equal(w.actors.get(1).program,null);
});

test('body order and delays finish before evaluation; retries use a new immutable execution',()=>{
 const nodes=[until(ref('a'),'=',3,[inc('a'),n('delay',{valor:2})])],vm=new ProgramaVM(nodes,vars);
 const before=structuredClone(nodes);nodes[0].direita=99;nodes[0].blocos=[];
 const cmds=[];for(let i=0;i<20;i++){const c=vm.proximo();if(!c)break;cmds.push(c.tipo);}
 assert.deepEqual(cmds,['incrementar','delay','delay','incrementar','delay','delay','incrementar','delay','delay']);
 assert.equal(vm.valores.a,3);assert.equal(run(before).vm.valores.a,3);
 assert.equal(run([until(ref('a'),'=',150,[inc('a')])]).vm.valores.a,150,'Until loops do not inherit the 100-repeat count limit.');
});

test('validation requires two valid operands, a supported comparison, and valid nested blocks',()=>{
 const base=until(ref('a'),'=',ref('b'),[]);
 for(const side of ['esquerda','direita'])for(const value of [undefined,null,Infinity,NaN,1e9+1,ref('missing'),{sistema:'missing'}])
  assert.throws(()=>validaPrograma([{...base,[side]:value}],vars));
 for(const operador of ['<=','>=','!=','==',null,{},['=']])assert.throws(()=>validaPrograma([{...base,operador}],vars),/comparação/);
 assert.throws(()=>validaPrograma([{...base,blocos:null}],vars));
 let deep=[];for(let i=0;i<10;i++)deep=[until(1,'=',1,deep)];assert.throws(()=>validaPrograma(deep,vars),/8 níveis/);
 const implicit={...base};delete implicit.operador;assert.deepEqual(validaPrograma([base],vars).blocos,[implicit]);
 let invalid=false;const vm=new ProgramaVM([until({sistema:'posicao_x'},'=',1,[inc('a')])],vars,()=>invalid?Infinity:1);
 vm.proximo();invalid=true;assert.throws(()=>vm.proximo(),/limite numérico/);assert.equal(vm.valores.a,1);
});

test('old clients cannot open nested Repita até or mistake it for a regular Se',()=>{
 const lib=new Biblioteca(),doc={blocos:[n('bloco',{blocos:[until(1,'=',1,[])]})]};
 for(const programa_versao of [undefined,1,2,3,4,5])assert.throws(()=>lib.cliente({programa_versao},doc),{code:'atualizar_aplicativo'});
 assert.equal(lib.cliente({programa_versao:6},doc),doc);
 const old={blocos:[n('inteiro',{destino:'a',valor:2.8})]};assert.equal(lib.cliente({programa_versao:5},old),old);
});
