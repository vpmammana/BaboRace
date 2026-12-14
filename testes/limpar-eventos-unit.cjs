const test=require('node:test'),assert=require('node:assert/strict');
const {ProgramaVM,validaPrograma,PARAMETROS}=require('../html/programa-core.js');
const {Biblioteca}=require('../server/biblioteca.cjs');
const {PhysicsWorld}=require('../server/physics.cjs');
const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
const car=(id,x=20,y=50)=>({id,x,y,profile:{...profile}});
const object=(id=-1,x=24,extra={})=>({...car(id,x),kind:'objeto',corpo:'estatico',...extra});
const vars=[{chave:'n',nome:'contatos'}];
const clear=id=>({id,tipo:'limpar_eventos'});
const hit=(id,alvo,blocos=[{id:id+1,tipo:'incrementar',destino:'n',valor:1}])=>({id,tipo:'se_tocar',alvo,blocos});
const step=(w,n)=>{for(let i=0;i<n;i++)w.step();};
const finish=(w,id=1)=>{for(let i=0;i<1200&&w.actors.get(id).program;i++)w.step();assert.equal(w.actors.get(id).program,null);};

test('Limpar eventos is a timed instruction without operands, valid inside blocks and loops',()=>{
 const nodes=[{id:1,tipo:'repeticao',valor:2,blocos:[{id:2,tipo:'bloco',blocos:[clear(3)]}]}];
 assert.deepEqual(validaPrograma(nodes,[]).blocos,nodes);assert.deepEqual(PARAMETROS.limpar_eventos,[]);
 const vm=new ProgramaVM(nodes,[]);assert.deepEqual(vm.proximo(),clear(3));assert.deepEqual(vm.proximo(),clear(3));assert.equal(vm.proximo(),null);
 assert.throws(()=>validaPrograma([{...clear(1),blocos:[clear(2)]}],[]),/não recebe blocos/);
});

test('clears brief object and car contacts for categories and individual targets',()=>{
 for(const kind of ['objeto','carrinho'])for(const clean of [false,true]){
  const other=kind==='objeto'?object():car(2,24),w=new PhysicsWorld({pontos:[]},[car(1),other]);
  w.start(1,[...(clean?[clear(1)]:[{id:1,tipo:'delay',valor:1}]),hit(2,{tipo:kind}),hit(4,{tipo:kind,id:Math.abs(other.id)}),hit(6,{tipo:'qualquer'})],vars);
  w.actors.get(1).body.setLinearVelocity({x:30,y:0});finish(w);
  assert.equal(w.actors.get(1).valores.n,clean?0:3,kind);
 }
});

test('clears every branch, including already checked branches; new hits remain observable',()=>{
 const w=new PhysicsWorld({pontos:[]},[car(1),object(-1,23,{comportamento:'objetivo'})]);
 w.start(1,[{id:1,tipo:'repeticao',valor:3,blocos:[
  {id:2,tipo:'va_para_x',valor:23},{id:3,tipo:'va_para_x',valor:40},
  hit(4,{tipo:'objeto'}),clear(6),hit(7,{tipo:'objeto',id:1}),
  {id:9,tipo:'va_para_x',valor:23},{id:10,tipo:'va_para_x',valor:40},
  hit(11,{tipo:'objeto',id:1})
 ]}],vars);
 finish(w);assert.equal(w.actors.get(1).valores.n,6);
});

test('live sensor and solid contacts remain true after clearing their history',()=>{
 for(const sensor of [false,true]){
  const p={...profile,elasticidade:0};
  const w=new PhysicsWorld({pontos:[]},[{...car(1),profile:p},object(-1,24,{profile:p,...(sensor?{comportamento:'objetivo'}:{})})]);
  if(sensor){w.place(w.actors.get(1),24,50);step(w,2);}
  else{w.actors.get(1).body.setLinearVelocity({x:5,y:0});step(w,50);}
  assert.ok(w.actors.get(1).contactsById.get(-1)>0);
  w.start(1,[clear(1),hit(2,{tipo:'objeto'}),hit(4,{tipo:'objeto',id:1})],vars);finish(w);
  assert.equal(w.actors.get(1).valores.n,2);
 }
});

test('one player clearing a car collision does not consume the other player’s contact',()=>{
 const w=new PhysicsWorld({pontos:[]},[car(1),car(2,24)]);
 w.start(1,[clear(1),hit(2,{tipo:'carrinho'})],vars);
 w.start(2,[{id:1,tipo:'delay',valor:1},hit(2,{tipo:'carrinho',id:1})],vars);
 w.actors.get(1).body.setLinearVelocity({x:30,y:0});step(w,60);
 assert.equal(w.actors.get(1).valores.n,0);assert.equal(w.actors.get(2).valores.n,1);
});

test('clearing preserves variables, wall count, text, clock, movement and collected/opened objects',()=>{
 const events=[],w=new PhysicsWorld({pontos:[]},[car(1),object(-1,23,{comportamento:'coleta'}),object(-2,80)],()=>{},
  {events:[{origem_objeto_id:1,destino_objeto_id:2,tipo_codigo:'abrir'}],onEvent:e=>events.push(e)});
 w.start(1,[{id:1,tipo:'definir',destino:'n',valor:9},{id:2,tipo:'definir',destino:{sistema:'batidas_parede'},valor:7},
  {id:3,tipo:'definir',destino:{sistema:'cronometro'},valor:50},{id:4,tipo:'mostrar_texto',texto:'Manter'},
  {id:5,tipo:'Fx',valor:5000},clear(6),hit(7,{tipo:'objeto',id:1})],vars);
 finish(w);const a=w.actors.get(1);
 assert.equal(a.valores.n,9);assert.equal(a.batidas_parede,7);assert.equal(a.texto,'Manter');
 assert.equal(w.lerSistema(a,'cronometro'),50+(w.tick-54)/60);assert.equal(a.cronometroRevisao,1);
 assert.equal(a.body.getLinearVelocity().x,30);assert.equal(events.length,1);
 for(const id of [-1,-2])assert.equal(w.actors.get(id).ativo,false);
});

test('two-axis initialization creates a fresh goal touch on replay; clearing after both axes discards it',()=>{
 for(const clean of [false,true])for(const wait of [0,3600]){
  const w=new PhysicsWorld({pontos:[]},[car(1,20,90),{...object(-1,10,{comportamento:'objetivo'}),y:7}]);
  const nodes=[{id:1,tipo:'va_para_x',valor:10},{id:2,tipo:'va_para_y',valor:90},...(clean?[clear(3)]:[]),
   hit(4,{tipo:'objeto',id:1},[{id:5,tipo:'mostrar_texto',texto:'Chegada prematura'},{id:6,tipo:'parar'}]),
   {id:7,tipo:'va_para_y',valor:7},{id:8,tipo:'va_para_x',valor:20},
   hit(9,{tipo:'objeto',id:1},[{id:10,tipo:'mostrar_texto',texto:'Chegou!'},{id:11,tipo:'parar'}])];
  w.start(1,nodes,[]);finish(w);assert.equal(w.actors.get(1).texto,'Chegou!');step(w,wait);
  w.start(1,nodes,[]);finish(w);
  assert.equal(w.actors.get(1).texto,clean?'Chegou!':'Chegada prematura');
  assert.equal(w.actors.get(1).body.getPosition().y,clean?7:90);
 }
});

test('older clients can still read old programs but must update for nested Limpar eventos',()=>{
 const lib=new Biblioteca(),doc={blocos:[{id:1,tipo:'bloco',blocos:[clear(2)]}]};
 for(const programa_versao of [undefined,1,2,3])assert.throws(()=>lib.cliente({programa_versao},doc),{code:'atualizar_aplicativo'});
 assert.equal(lib.cliente({programa_versao:4},doc),doc);
 const old={blocos:[{id:1,tipo:'mostrar_texto',texto:'Olá'}]};assert.equal(lib.cliente({programa_versao:3},old),old);
});
