const test = require('node:test');
const assert = require('node:assert/strict');
const { PhysicsWorld, compileProgram, validateProfile } = require('../server/physics.cjs');
const pl = require('../server/node_modules/planck');
const profile = {forma:'retangulo',largura:4,altura:1.5,massa:.5,amortecimento:0,atrito:0,elasticidade:1,rotacao:0};
const actor = (id,x,y,extra={}) => ({id,x,y,profile:{...profile,...extra}});
const advance = (world,n) => { for (let i=0;i<n;i++) world.step(); };

test('equal masses exchange momentum in a head-on collision',()=>{
  const w=new PhysicsWorld({pontos:[]},[actor(1,15,50),actor(2,22,50)]);
  w.start(1,[{id:1,tipo:'Fx',valor:1000}]); advance(w,90);
  const [a,b]=w.states();
  assert.ok(Math.abs(a.vx)<.01); assert.ok(Math.abs(b.vx-12)<.01);
  assert.ok(a.x+4<=b.x+.05);
});
test('fast moving bodies cannot pass through one another',()=>{
  const w=new PhysicsWorld({pontos:[]},[actor(1,40,50,{largura:.2,altura:.2}),actor(2,41,50,{largura:.2,altura:.2})]);
  w.actors.get(1).body.setLinearVelocity(pl.Vec2(30,0));
  w.actors.get(2).body.setLinearVelocity(pl.Vec2(-30,0));
  advance(w,3); const [a,b]=w.states();
  assert.ok(a.x<b.x); assert.ok(a.vx<0 && b.vx>0);
});
test('walls reflect fast objects; empty teleports avoid walls and other objects',()=>{
  const map={pontos:[{left_percentual:45,right_percentual:50,top_percentual:0,bottom_percentual:100}]};
  const w=new PhysicsWorld(map,[actor(1,40,50)]);
  w.actors.get(1).body.setLinearVelocity(pl.Vec2(30,0)); advance(w,10);
  assert.ok(w.states()[0].vx<0 && w.states()[0].x<43);
  assert.equal(w.place(w.actors.get(1),47,50),true);
  assert.equal(w.fits(w.actors.get(1),w.states()[0].x,w.states()[0].y),true);
});
test('circle and polygon profiles run without image metadata',()=>{
  const w=new PhysicsWorld({pontos:[]},[actor(1,30,50,{forma:'circulo',largura:2,altura:2}),
    actor(2,35,50,{forma:'poligono',vertices:[[-.5,-.5],[.5,-.5],[0,.5]],rotacao:1})]);
  w.start(1,[{id:4,tipo:'Fx',valor:1000}]); advance(w,90);
  assert.ok(w.states().every(s=>[s.x,s.y,s.vx,s.vy,s.angulo].every(Number.isFinite)));
  assert.ok(w.states()[1].x>35);
  assert.throws(()=>validateProfile({...profile,forma:'poligono',vertices:[[0,0],[.5,0],[.2,.1],[.5,.5],[0,.5]]}));
});
test('program validation bounds recursion, repeats, operations and execution',()=>{
  assert.equal(compileProgram([{id:0,tipo:'repeticao',valor:2,blocos:[{id:1,tipo:'Fx',valor:100},{id:2,tipo:'delay',valor:2}]}]).length,6);
  for (const value of [NaN,Infinity,'100']) assert.throws(()=>compileProgram([{id:1,tipo:'Fx',valor:value}]));
  assert.throws(()=>compileProgram([{id:0,tipo:'repeticao',valor:100,blocos:[{id:1,tipo:'delay',valor:1000}]}]));
  assert.throws(()=>compileProgram([{id:1,tipo:'eval',valor:1}]));
  assert.throws(()=>compileProgram([{id:1,tipo:'delay',valor:-1}]));
});
test('program clock advances in fixed simulation ticks; stop cancels future instructions',()=>{
  const reports=[],w=new PhysicsWorld({pontos:[]},[actor(1,20,50)],(id,status)=>reports.push(status));
  w.start(1,[{id:1,tipo:'Fx',valor:1000},{id:2,tipo:'delay',valor:5},{id:3,tipo:'Fx',valor:1000}]);
  advance(w,17); assert.equal(w.states()[0].vx,0);
  advance(w,1); assert.equal(w.states()[0].vx,12);
  w.stop(1); advance(w,200); assert.ok(Math.abs(w.states()[0].vx)<=12.01);
  assert.equal(reports.at(-1).ativo,false);
});

test('loop repeats at the normal command cadence without growing its tape; stop remains immediate',()=>{
  const blocks=[],w=new PhysicsWorld({pontos:[]},[actor(1,20,50)],(id,s)=>{if(s.bloco!==null)blocks.push(s.bloco);});
  w.start(1,[{id:0,tipo:'delay',valor:1}, {id:1,tipo:'loop',blocos:[
    {id:2,tipo:'repeticao',valor:2,blocos:[{id:3,tipo:'delay',valor:1}]}, {id:4,tipo:'delay',valor:1}
  ]}, {id:5,tipo:'Fx',valor:1000}]);
  const tape=w.actors.get(1).program.steps;
  advance(w,18*301);
  assert.deepEqual(blocks.slice(0,7),[0,3,3,4,3,3,4]);
  assert.equal(blocks.filter(id=>id===4).length,100);
  assert.equal(blocks.includes(5),false,'Execution escaped the infinite loop.');
  assert.equal(w.actors.get(1).program.steps,tape);
  assert.equal(tape.length,6);
  assert.equal(w.states()[0].vx,0);
  w.stop(1); advance(w,60); assert.equal(blocks.length,301);
});

test('empty and nested loops yield while other players keep executing',()=>{
  for (const body of [[],[{id:1,tipo:'repeticao',valor:0,blocos:[]}],[{id:1,tipo:'loop',blocos:[]}]]) {
    const w=new PhysicsWorld({pontos:[]},[actor(1,20,50),actor(2,60,50)]);
    w.start(1,[{id:0,tipo:'loop',blocos:body}]);
    w.start(2,[{id:2,tipo:'Fx',valor:1000}]);
    advance(w,60);
    assert.ok(w.actors.get(1).program);
    assert.ok(w.states()[1].x>60,'An empty loop blocked another player.');
    w.stop(1,true); assert.equal(w.actors.get(1).program,null);
  }
  const w=new PhysicsWorld({pontos:[]},[actor(1,20,50)]);
  w.start(1,[{id:0,tipo:'repeticao',valor:2,blocos:[{id:1,tipo:'loop',blocos:[]}]}]);
  advance(w,60); assert.ok(w.actors.get(1).program);
  assert.equal(compileProgram([{id:0,tipo:'repeticao',valor:0,blocos:[{id:1,tipo:'loop',blocos:[]}]}]).length,0);
});

test('loop bodies keep validation and memory/depth limits; client jump instructions are rejected',()=>{
  assert.throws(()=>compileProgram([{id:0,tipo:'loop'}]));
  assert.throws(()=>compileProgram([{id:0,tipo:'loop',blocos:[{id:1,tipo:'Fx',valor:Infinity}]}]));
  assert.throws(()=>compileProgram([{id:0,tipo:'volta_loop',valor:1,salto:1}]));
  assert.throws(()=>compileProgram([{id:0,tipo:'loop',blocos:[{id:1,tipo:'repeticao',valor:100,blocos:[{id:2,tipo:'delay',valor:1000}]}]}]));
  let nested=[];
  for(let id=0;id<10;id++)nested=[{id,tipo:'loop',blocos:nested}];
  assert.throws(()=>compileProgram(nested));
});
