const test=require('node:test'),assert=require('node:assert/strict');
const {ProgramaVM,validaPrograma,apresentacaoIncremento}=require('../html/programa-core.js');
const {PhysicsWorld}=require('../server/physics.cjs');
const {Biblioteca}=require('../server/biblioteca.cjs');
const vars=[{chave:'a',nome:'resultado'},{chave:'b',nome:'origem'}];
const inc=(valor,sinal,id=1)=>({id,tipo:'incrementar',destino:'a',valor,...(sinal===undefined?{}:{sinal})});
const measure=(direcao,destino='a',id=1)=>({id,tipo:'distancia_parede',direcao,destino});
const profile={forma:'retangulo',largura:4,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:0,rotacao:0};
const wall=(x,y,w,h)=>({left_percentual:x,top_percentual:y,right_percentual:x+w,bottom_percentual:y+h});
const world=(walls=[],p={},actors=[])=>new PhysicsWorld({pontos:walls},[{id:1,x:50,y:50,profile:{...profile,...p}},...actors]);
const read=(w,d)=>w.medirParede(w.actors.get(1),d);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const run=(nodes,read)=>{const vm=new ProgramaVM(nodes,vars,read);for(let i=0;i<100;i++){if(!vm.proximo())return vm;}assert.fail('Program did not finish.');};

test('increment sign defaults to addition and preserves historical signed literals without changing the AST',()=>{
 for(const [value,sign,expected] of [[5,undefined,5],[5,'+',5],[5,'-',-5],[-5,undefined,-5],[-5,'+',-5],[-5,'-',5],[0,'-',0]]){
  const node=inc(value,sign),before=structuredClone(node);assert.equal(run([node]).valores.a,expected);assert.deepEqual(node,before);
  const view=apresentacaoIncremento(node);assert.ok(view.valor>=0);assert.equal(((view.sinal==='-'?-1:1)*view.valor)||0,expected);
  const canonical=validaPrograma([node],vars).blocos[0];assert.equal(canonical.valor,value);if(sign!== '-')assert.equal(canonical.sinal,undefined);
 }
});

test('subtraction uses the current variable/system value, including a negative variable and self-reference',()=>{
 assert.equal(run([{id:1,tipo:'definir',destino:'b',valor:-3},inc({variavel:'b'},'-',2),inc({variavel:'a'},'-',3)]).valores.a,0);
 assert.equal(run([inc({sistema:'posicao_x'},'-')],()=>12.5).valores.a,-12.5);
 const vm=new ProgramaVM([inc({variavel:'b'},'-'),inc({variavel:'b'},'-',2)],vars);vm.valores.b=2;vm.proximo();vm.valores.b=-4;vm.proximo();assert.equal(vm.valores.a,2);
});

test('sign validation and arithmetic limits apply before invalid data reaches execution',()=>{
 for(const sign of ['−','*','',null,{},[],1])assert.throws(()=>validaPrograma([inc(2,sign)],vars),/Escolha/);
 assert.throws(()=>run([{id:1,tipo:'definir',destino:'a',valor:-1e9},inc(1,'-',2)]),/limite numérico/);
 assert.throws(()=>validaPrograma([{...inc(1,'-'),destino:{sistema:'cronometro'}}],vars),/destino/);
});

test('wall sensor requires a fixed direction and declared user destination, never a system destination',()=>{
 for(const direction of [undefined,null,'frente','tras','constructor',{},['direita']])assert.throws(()=>validaPrograma([measure(direction)],vars),/direção/);
 for(const dst of ['missing',{sistema:'posicao_x'},{sistema:'batidas_parede'}])assert.throws(()=>validaPrograma([measure('direita',dst)],vars),/destino/);
 for(const direction of ['direita','esquerda','acima','abaixo'])assert.deepEqual(validaPrograma([measure(direction)],vars).blocos,[measure(direction)]);
});

test('VM samples only when the command executes; readings are not stored in the AST or carried to a new run',()=>{
 const nodes=[measure('direita'),{id:2,tipo:'delay',valor:2},measure('acima','b',3)];let calls=[],distance=8;
 const vm=new ProgramaVM(nodes,vars,undefined,undefined,null,undefined,d=>{calls.push(d);return distance;});
 assert.deepEqual(calls,[]);assert.deepEqual(vm.valores,{a:0,b:0});assert.equal(vm.proximo().valor,8);
 distance=12;vm.proximo();vm.proximo();assert.deepEqual(calls,['direita']);vm.proximo();assert.deepEqual(vm.valores,{a:8,b:12});
 assert.deepEqual(calls,['direita','acima']);assert.equal(nodes[0].valor,undefined);
 for(const value of [NaN,Infinity,-1,101])assert.throws(()=>new ProgramaVM([measure('direita')],vars,undefined,undefined,null,undefined,()=>value).proximo());
 assert.throws(()=>new ProgramaVM([measure('direita')],vars).proximo(),/indisponível/);
});

test('stationary rectangle reads all four outer borders from its edge in map units',()=>{
 const w=world();for(const [d,expected] of [['direita',48],['esquerda',48],['acima',49],['abaixo',49]])close(read(w,d),expected);
 assert.throws(()=>read(w,'frente'),/Direção/);
});

test('nearest wall wins, including off-center and very thin walls within the car width',()=>{
 const w=world([wall(60,49,1,2),wall(70,49,1,2),wall(40,49,2,2),wall(49,65,2,1),wall(49,30,2,1)]);
 for(const [d,expected] of [['direita',8],['esquerda',6],['acima',14],['abaixo',18]])close(read(w,d),expected);
 close(read(world([wall(60,50.5,1,1)]),'direita'),8);
 close(read(world([wall(60,50,1,.001)]),'direita'),8);
 close(read(world([wall(60,51.1,1,1)]),'direita'),48);
});

test('circles use their curved edge; rotated rectangles and polygons use the real transformed outline',()=>{
 const circle=world([],{forma:'circulo'});close(read(circle,'acima'),48);
 close(read(world([wall(60,51,1,1)],{forma:'circulo'}),'direita'),10-Math.sqrt(3));
 const rect=world([],{rotacao:1});rect.actors.get(1).body.setAngle(Math.PI/4);
 close(read(rect,'direita'),50-3/Math.sqrt(2));close(read(rect,'acima'),50-3/Math.sqrt(2));
 const polygon={forma:'poligono',altura:4,vertices:[[-.5,-.5],[.5,-.5],[0,.5]]};
 close(read(world([wall(60,51,1,.5)],polygon),'direita'),9.5);
 const triangle=world([],polygon);close(read(triangle,'abaixo'),48);triangle.actors.get(1).body.setAngle(Math.PI/2);close(read(triangle,'esquerda'),48);
});

test('touching a wall yields zero toward it, and side contact or tiny solver penetration does not block a parallel reading',()=>{
 const w=world([wall(40,47,20,2)]),a=w.actors.get(1);
 for(const y of [50,49.995]){a.body.setPosition({x:50,y});close(read(w,'abaixo'),0);close(read(w,'direita'),48);close(read(w,'acima'),100-y-1);}
 const boundary=world();boundary.actors.get(1).body.setPosition({x:98,y:50});close(read(boundary,'direita'),0);close(read(boundary,'esquerda'),96);
});

test('objects, finish sensors and other cars do not change wall readings, and measurement changes no physics state',()=>{
 const actors=[{id:2,x:60,y:50,profile},{id:-1,x:70,y:50,profile,kind:'objeto',corpo:'estatico'},
  {id:-2,x:80,y:50,profile,kind:'objeto',comportamento:'objetivo'}],w=world([],{},actors),a=w.actors.get(1);
 const before={pos:{...a.body.getPosition()},velocity:{...a.body.getLinearVelocity()},tick:w.tick,contacts:{...a.contacts},hits:a.batidas_parede};
 for(let i=0;i<100;i++)for(const d of ['direita','esquerda','acima','abaixo'])assert.ok(read(w,d)>=0);
 close(read(w,'direita'),48);assert.deepEqual({pos:{...a.body.getPosition()},velocity:{...a.body.getLinearVelocity()},tick:w.tick,contacts:{...a.contacts},hits:a.batidas_parede},before);
});

test('simulation measures each car on its command tick, at its live position, and supports repeated readings in loops',()=>{
 const w=world([],{},[{id:2,x:70,y:50,profile}]),a=w.actors.get(1),nodes=[{id:1,tipo:'repeticao',valor:2,blocos:[measure('direita','a',2),inc({variavel:'a'},'-',3)]}];
 w.start(1,nodes,vars);w.start(2,[measure('esquerda')],vars);
 for(let i=0;i<17;i++)w.step();assert.equal(a.valores.a,0);a.body.setPosition({x:40,y:50});w.step();close(a.valores.a,58);
 assert.equal(w.actors.get(2).valores.a,68);
 for(let i=0;i<18;i++)w.step();assert.equal(a.valores.a,0);a.body.setPosition({x:45,y:50});
 for(let i=0;i<18;i++)w.step();close(a.valores.a,53);for(let i=0;i<36;i++)w.step();assert.equal(a.valores.a,0);assert.equal(a.program,null);
});

test('stale clients cannot open new features nested in blocks but can still read old negative literals',()=>{
 const lib=new Biblioteca();for(const node of [measure('direita'),inc({variavel:'b'},'-')]){
  const doc={blocos:[{id:2,tipo:'bloco',blocos:[node]}]};
  for(const version of [undefined,1,2,3,4,5,6])assert.throws(()=>lib.cliente({programa_versao:version},doc),{code:'atualizar_aplicativo'});
  assert.equal(lib.cliente({programa_versao:7},doc),doc);
 }
 const legacy={blocos:[inc(-5)]};assert.equal(lib.cliente({programa_versao:1},legacy),legacy);
});
