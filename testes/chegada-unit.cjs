const test=require('node:test'),assert=require('node:assert/strict');
const {PhysicsWorld}=require('../server/physics.cjs'),pl=require('../server/node_modules/planck');
const perfil={forma:'retangulo',largura:.2,altura:.2,massa:.5,amortecimento:0,atrito:0,elasticidade:0,rotacao:0};
function mundo(angulo=0){
    const eventos=[],w=new PhysicsWorld({pontos:[]},[
        {id:1,kind:'carrinho',x:30,y:30,profile:perfil},
        {id:-1,kind:'objeto',nome:'Chegada',x:50,y:50,angulo,aparencia:'chegada',corpo:'estatico',comportamento:'objetivo',deformacao:0,profile:{...perfil,largura:12,altura:3}},
        {id:-2,kind:'objeto',nome:'Chegada',x:80,y:50,aparencia:'chegada',corpo:'estatico',comportamento:'objetivo',profile:{...perfil,largura:2,altura:8}}
    ],()=>{},{onEvent:e=>eventos.push(e)});return {w,eventos};
}
test('finish placement dimensions and appearance survive authoritative descriptors',()=>{
    const {w}=mundo();const d=w.descriptors().filter(a=>a.kind==='objeto');
    assert.deepEqual(d.map(a=>[a.aparencia,a.perfil.largura,a.perfil.altura]),[['chegada',12,3],['chegada',2,8]]);
    for(const a of w.actors.values())if(a.kind==='objeto'){assert.equal(a.body.getType(),'static');assert.equal(a.body.getFixtureList().isSensor(),true);}
});
test('finish uses its full rectangular area and reports contact without stopping or pushing the car',()=>{
    const {w,eventos}=mundo(),car=w.actors.get(1).body;
    car.setPosition(pl.Vec2(55,52));w.step();assert.equal(eventos.length,0,'Outside the short edge.');
    car.setPosition(pl.Vec2(55,50));car.setLinearVelocity(pl.Vec2(1,0));w.step();w.step();
    assert.equal(eventos.length,1);assert.equal(eventos[0].acao,'concluir');assert.equal(eventos[0].objeto,-1);
    assert.equal(car.getLinearVelocity().x,1);assert.deepEqual(w.actors.get(-1).body.getPosition(),pl.Vec2(50,50));
    w.step();assert.equal(eventos.length,1,'Existing objective semantics report once per instance.');
});
test('rotating a finish rotates the detection area by the same angle',()=>{
    const {w,eventos}=mundo(Math.PI/2),car=w.actors.get(1).body;
    car.setPosition(pl.Vec2(55,50));w.step();assert.equal(eventos.length,0);
    car.setPosition(pl.Vec2(50,55));w.step();w.step();assert.equal(eventos.length,1);assert.equal(eventos[0].objeto,-1);
});
