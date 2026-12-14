const test=require('node:test'),assert=require('node:assert/strict');
const {ProgramaVM,validaPrograma,VARIAVEIS_SISTEMA}=require('../html/programa-core.js');
const {PhysicsWorld}=require('../server/physics.cjs');
const profile={forma:'retangulo',largura:2,altura:2,massa:1,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
const actor=(id,x,y)=>({id,x,y,profile});
const vars=[{chave:'a',nome:'leitura X'},{chave:'b',nome:'leitura Y'}];
const pos=eixo=>({sistema:'posicao_'+eixo});
const leitura=[{id:1,tipo:'definir',destino:'a',valor:pos('x')},{id:2,tipo:'definir',destino:'b',valor:pos('y')}];
const advance=(world,n)=>{for(let i=0;i<n;i++)world.step();};
test('position variables are available without declarations, consume no user variable slots and normalize as system references',()=>{
 assert.deepEqual(Object.keys(VARIAVEIS_SISTEMA),['posicao_x','posicao_y','batidas_parede','cronometro']);
 const ast=validaPrograma([{id:1,tipo:'se',esquerda:pos('x'),direita:pos('y'),blocos:[]}],[]);
 assert.deepEqual(ast.variaveis,[]);assert.deepEqual(ast.blocos[0].esquerda,pos('x'));
 const max=Array.from({length:32},(_,i)=>({chave:'v'+i,nome:'v'+i}));assert.equal(validaPrograma(ast.blocos,max).variaveis.length,32);
});
test('system values are resolved at each instruction, remain separate from user variables and require car context',()=>{
 const current={posicao_x:12.25,posicao_y:81.5},vm=new ProgramaVM(leitura,vars,key=>current[key]);
 vm.proximo();current.posicao_y=22.75;vm.proximo();assert.deepEqual(vm.valores,{a:12.25,b:22.75});
 assert.throws(()=>new ProgramaVM(leitura,vars).proximo(),/Posição do carrinho indisponível/);
 const same=[{chave:'posicao_x',nome:'posição X'},...vars],doc=[{id:3,tipo:'definir',destino:'posicao_x',valor:99},...leitura];
 const independent=new ProgramaVM(doc,same,key=>current[key]);for(let i=0;i<3;i++)independent.proximo();
 assert.equal(independent.valores.posicao_x,99);assert.equal(independent.valores.a,12.25);
});
test('unknown or ambiguous references and attempts to write system positions are rejected',()=>{
 for(const value of [{sistema:'missing'},{sistema:'__proto__'},{sistema:'posicao_x',variavel:'a'}])assert.throws(()=>validaPrograma([{id:1,tipo:'Fx',valor:value}],vars));
 for(const tipo of ['definir','incrementar','multiplicar'])for(const destino of ['posicao_x','posicao_y',{sistema:'posicao_x'}]){
  assert.throws(()=>validaPrograma([{id:1,tipo,destino,valor:20}],vars),/variável de destino/);
 }
});
test('each car reads its own live center coordinates, independent of other actors and previous executions',()=>{
 const world=new PhysicsWorld({pontos:[]},[actor(1,20,30),actor(2,70,80)]);
 world.start(1,leitura,vars);world.start(2,leitura,vars);advance(world,54);
 assert.deepEqual(world.actors.get(1).valores,{a:20,b:30});assert.deepEqual(world.actors.get(2).valores,{a:70,b:80});
 world.start(1,leitura,vars);assert.deepEqual(world.actors.get(1).valores,{a:0,b:0});
 world.actors.get(1).body.setTransform({x:35.5,y:45.25},0);advance(world,54);
 assert.deepEqual(world.actors.get(1).valores,{a:35.5,b:45.25});assert.deepEqual(world.actors.get(2).valores,{a:70,b:80});
});
test('teleport commands and subsequent motion are visible to the next condition without browser input',()=>{
 const world=new PhysicsWorld({pontos:[]},[actor(1,20,30)]);
 world.start(1,[{id:1,tipo:'va_para_x',valor:45},{id:2,tipo:'se',esquerda:pos('x'),direita:45,blocos:[{id:3,tipo:'definir',destino:'a',valor:pos('x')}]},
  {id:4,tipo:'Fx',valor:100},{id:5,tipo:'definir',destino:'b',valor:pos('x')}],vars);
 advance(world,90);assert.equal(world.actors.get(1).valores.a,45);assert.ok(world.actors.get(1).valores.b>45);
 assert.equal(world.actors.get(1).program,null);
});
