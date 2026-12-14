const test=require('node:test'),assert=require('node:assert/strict');
const {PhysicsWorld}=require('../server/physics.cjs');
const {validaPrograma,VARIAVEIS_SISTEMA,ProgramaVM}=require('../html/programa-core.js');
const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:0,rotacao:0};
const car=(id,x,y,p=profile)=>({id,x,y,profile:p});
const wall={left_percentual:50,right_percentual:52,top_percentual:0,bottom_percentual:100};
const advance=(w,n)=>{for(let i=0;i<n;i++)w.step();};
const count=(w,id=1)=>w.states().find(a=>a.id===id).batidas_parede;
const velocity=(w,x,y=0,id=1)=>w.actors.get(id).body.setLinearVelocity({x,y});
test('wall counter counts distinct impacts, not sustained pushing, and belongs to each car',()=>{
 const w=new PhysicsWorld({pontos:[wall]},[car(1,44,30),car(2,20,60)]);
 assert.equal(count(w),0);velocity(w,10);advance(w,60);assert.equal(count(w),1);assert.equal(count(w,2),0);
 for(let i=0;i<180;i++){velocity(w,1);w.step();}assert.equal(count(w),1);
 velocity(w,-10);advance(w,30);velocity(w,10);advance(w,60);assert.equal(count(w),2);
});
test('boundary corners count once, slow impacts count, teleport/spawn does not count',()=>{
 const w=new PhysicsWorld({pontos:[]},[car(1,3,3)]);
 velocity(w,-4,-4);advance(w,90);assert.equal(count(w),1);
 w.place(w.actors.get(1),50,50);advance(w,2);assert.equal(count(w),1);
 w.place(w.actors.get(1),1.03,50);advance(w,2);assert.equal(count(w),1);
 w.actors.get(1).body.setSleepingAllowed(false);velocity(w,-.005);advance(w,720);assert.equal(count(w),2);
});
test('objects and cars, even static objects, are excluded from the wall count',()=>{
 for(const target of [{...car(-1,48,50),kind:'objeto',corpo:'estatico'},car(2,48,50),{...car(-1,48,50),kind:'objeto',comportamento:'coleta'}]){
  const w=new PhysicsWorld({pontos:[]},[car(1,44,50),target]);velocity(w,10);advance(w,60);assert.equal(count(w),0);
 }
});
test('wall detection uses physical geometry for rectangles, circles and polygons regardless of image',()=>{
 for(const p of [profile,{...profile,forma:'circulo'},{...profile,forma:'poligono',vertices:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]}]){
  const w=new PhysicsWorld({pontos:[wall]},[{...car(1,44,50,p),imagem:'qualquer.png'}]);velocity(w,10);advance(w,60);assert.equal(count(w),1);
 }
});
test('system wall counter is live, explicitly identified and independent of program restarts',()=>{
 const ref={sistema:'batidas_parede'},variables=[{chave:'n',nome:'leitura'}];
 const nodes=[{id:1,tipo:'se',esquerda:ref,direita:1,blocos:[{id:2,tipo:'definir',destino:'n',valor:ref}]}];
 assert.deepEqual(validaPrograma(nodes,variables).blocos,nodes);
 for(const tipo of ['definir','incrementar','multiplicar'])assert.throws(()=>validaPrograma([{id:1,tipo,destino:'batidas_parede',valor:5}],[]),/destino/);
 const w=new PhysicsWorld({pontos:[wall]},[car(1,44,50)]);velocity(w,10);advance(w,60);
 for(let i=0;i<2;i++){w.start(1,nodes,variables);advance(w,54);assert.equal(w.actors.get(1).valores.n,1);assert.equal(count(w),1);}
 assert.equal(count(new PhysicsWorld({pontos:[wall]},[car(1,44,50)])),0);
});
test('Defina permits only marked system variables and validates integer nonnegative counter values',()=>{
 assert.equal(VARIAVEIS_SISTEMA.batidas_parede.definivel,true);
 assert.equal(VARIAVEIS_SISTEMA.posicao_x.definivel,false);assert.equal(VARIAVEIS_SISTEMA.posicao_y.definivel,false);
 const destino={sistema:'batidas_parede'},node={id:1,tipo:'definir',destino,valor:0};
 assert.deepEqual(validaPrograma([node],[]),{blocos:[node],variaveis:[]});
 for(const value of [-1,.5,Infinity,NaN,1e9+1])assert.throws(()=>validaPrograma([{...node,valor:value}],[]));
 for(const tipo of ['incrementar','multiplicar'])assert.throws(()=>validaPrograma([{...node,tipo}],[]),/destino/);
 for(const bad of [{sistema:'posicao_x'},{sistema:'posicao_y'},{sistema:'missing'},{sistema:'__proto__'},{sistema:'batidas_parede',variavel:'n'},['batidas_parede']])
  assert.throws(()=>validaPrograma([{...node,destino:bad}],[{chave:'n',nome:'n'}]),/destino/);
 const values={batidas_parede:8},vars=[{chave:'batidas_parede',nome:'batidas na parede'}];
 const nodes=[{...node,destino:'batidas_parede',valor:4},{...node,id:2,valor:{variavel:'batidas_parede'}},
  {id:3,tipo:'se',esquerda:destino,direita:4,blocos:[{id:4,tipo:'definir',destino:'batidas_parede',valor:9}]}];
 const vm=new ProgramaVM(nodes,vars,k=>values[k],undefined,null,(k,v)=>{values[k]=v;});
 while(vm.proximo());assert.equal(values.batidas_parede,4);assert.equal(vm.valores.batidas_parede,9);
 assert.throws(()=>new ProgramaVM([node],[]).proximo(),/definir a variável do carrinho/);
});
test('resetting the actual counter preserves contact history, future impacts increment it, and other cars are independent',()=>{
 const w=new PhysicsWorld({pontos:[wall]},[car(1,44,30),car(2,44,60)]);
 velocity(w,10);velocity(w,10,0,2);advance(w,60);assert.equal(count(w),1);assert.equal(count(w,2),1);
 w.start(1,[{id:1,tipo:'definir',destino:{sistema:'batidas_parede'},valor:0}],[]);advance(w,36);
 assert.equal(count(w),0);assert.equal(count(w,2),1);
 for(let i=0;i<60;i++){velocity(w,1);w.step();}assert.equal(count(w),0);
 velocity(w,-10);advance(w,30);velocity(w,10);advance(w,60);assert.equal(count(w),1);
 w.start(1,[{id:1,tipo:'definir',destino:{sistema:'batidas_parede'},valor:7}],[]);advance(w,36);assert.equal(count(w),7);
 velocity(w,-10);advance(w,30);velocity(w,10);advance(w,60);assert.equal(count(w),8);assert.equal(count(w,2),1);
 w.start(1,[{id:1,tipo:'definir',destino:'n',valor:{sistema:'batidas_parede'}}],[{chave:'n',nome:'leitura'}]);advance(w,36);
 assert.equal(count(w),8);assert.equal(w.actors.get(1).valores.n,8);
});
test('invalid dynamic assignment stops only the program and leaves the car counter unchanged',()=>{
 for(const value of [-2,.25]){
  const reports=[],w=new PhysicsWorld({pontos:[wall]},[car(1,44,30)],(id,msg)=>reports.push(msg));
  velocity(w,10);advance(w,60);assert.equal(count(w),1);
  w.start(1,[{id:1,tipo:'definir',destino:'n',valor:value},{id:2,tipo:'definir',destino:{sistema:'batidas_parede'},valor:{variavel:'n'}}],[{chave:'n',nome:'origem'}]);
  advance(w,54);assert.equal(count(w),1);assert.equal(w.actors.get(1).program,null);
  assert.match(reports.at(-1).motivo,/inteiro de 0/);assert.equal(reports.at(-1).ativo,false);
 }
});
