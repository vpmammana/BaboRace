const test=require('node:test'),assert=require('node:assert/strict');
const {PhysicsWorld}=require('../server/physics.cjs');
const mapa=require('../html/mapa_bi_axial.json');
const walls=mapa.pontos.map(p=>[p.left_percentual,p.top_percentual,p.right_percentual,p.bottom_percentual]);
const profile={forma:'retangulo',largura:4,altura:1.5,massa:.5,amortecimento:0,atrito:0,elasticidade:0,rotacao:0};
const car=(s,i)=>({id:i+1,kind:'carrinho',...s,profile});
const route=s=>[[s.x,s.y],[43,s.y],[43,73],[7,73],[7,57.5],[25,57.5],[25,42.5],[7,42.5],[7,27],[43,27],[43,9.5],[57,9.5],[57,27],[93,27],[93,42.5],[75,42.5],[75,57.5],[93,57.5],[93,73],[57,73],[57,92.5]];
const free=(x,y,extra=[])=>!walls.concat(extra).some(([l,t,r,b])=>x+2.025>l&&x-2.025<r&&y+.775>t&&y-.775<b);
// Independent half-unit grid. Paths account for the full car body, not a point.
function shortest(start,extra=[]){
    const size=201,total=size*size,dist=new Int32Array(total).fill(-1),queue=new Int32Array(total);
    const turns=new Int16Array(total*4).fill(30000),sx=Math.round(start.x*2),sy=Math.round(start.y*2),first=sy*size+sx;
    let head=0,tail=0;queue[tail++]=first;dist[first]=0;turns[first*4]=0;
    const moves=[[1,0],[0,-1],[-1,0],[0,1]];
    while(head<tail){
        const n=queue[head++],x=n%size,y=Math.floor(n/size);
        for(let d=0;d<4;d++){
            const nx=x+moves[d][0],ny=y+moves[d][1];
            if(nx<1||ny<1||nx>=size-1||ny>=size-1||!free(nx/2,ny/2,extra))continue;
            const q=ny*size+nx;
            if(dist[q]===-1){dist[q]=dist[n]+1;queue[tail++]=q;}
            if(dist[q]!==dist[n]+1)continue;
            for(let prev=0;prev<4;prev++)turns[q*4+d]=Math.min(turns[q*4+d],turns[n*4+prev]+Number(d!==prev));
        }
    }
    // First row intersecting the finish sensor; any horizontal position across it.
    let best={distance:Infinity,turns:Infinity};
    for(let x=103;x<=125;x++){
        const id=185*size+x;if(dist[id]<0)continue;
        const distance=dist[id]/2,t=Math.min(...turns.subarray(id*4,id*4+4));
        if(distance<best.distance||(distance===best.distance&&t<best.turns))best={distance,turns:t};
    }
    return best;
}
test('repeated quadrants, no wall overlaps, only three inter-quadrant passages',()=>{
    assert.equal(walls.length,18);
    for(const [x,y,r,b] of walls)assert.ok([x,y,r,b].every(Number.isFinite)&&x>=0&&y>=0&&r<=100&&b<=100&&x<r&&y<b);
    for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++){
        const a=walls[i],b=walls[j];assert.ok(a[2]<=b[0]||b[2]<=a[0]||a[3]<=b[1]||b[3]<=a[1]);
    }
    const set=a=>new Set(a.map(w=>JSON.stringify(w))),motif=walls.slice(10);
    assert.deepEqual(set(motif),set(motif.map(([x,y,r,b])=>[100-r,y,100-x,b])));
    assert.deepEqual(set(motif),set(motif.map(([x,y,r,b])=>[x,100-b,r,100-y])));
    for(let y=16;y<99;y+=.5)assert.equal(free(50,y),false,'No direct upper or middle crossing.');
    for(const gate of [[25,50],[50,9.5],[75,50]])assert.ok(free(...gate));
    for(const gate of [[19,49,31,51],[49,3.5,51,15.5],[69,49,81,51]])
        assert.equal(shortest(mapa.largadas[0],[gate]).distance,Infinity,'Every race must pass all three gates.');
});
test('eight starts remain exactly positioned and have a clear eastbound runway',()=>{
    assert.equal(mapa.largadas.length,8);
    const world=new PhysicsWorld(mapa,mapa.largadas.map(car));
    for(let t=0;t<120;t++)world.step();
    for(const [i,s] of mapa.largadas.entries()){
        const p=world.actors.get(i+1).body.getPosition();assert.equal(p.x,s.x);assert.equal(p.y,s.y);
        assert.ok(43-s.x>=15.5);
    }
    // Simultaneous straight launches must not cause automatic relocation or wall contact.
    for(const actor of world.actors.values())actor.body.setLinearVelocity({x:10,y:0});
    for(let t=0;t<60;t++)world.step();
    for(const actor of world.actors.values())assert.equal(actor.batidas_parede,0);
});
test('all eight courses have equal orthogonal distance and corner count; shortest paths agree',()=>{
    const metrics=[];
    for(const s of mapa.largadas){
        const path=route(s),world=new PhysicsWorld(mapa,[car(s,0)]),probe=world.actors.get(1);
        let distance=0;
        for(let i=1;i<path.length;i++){
            const [x,y]=path[i-1],[xx,yy]=path[i],dx=xx-x,dy=yy-y,len=Math.hypot(dx,dy);
            assert.ok(!dx||!dy);distance+=len;
            for(let n=0;n<=Math.ceil(len*4);n++)assert.ok(world.fits(probe,x+dx*n/Math.ceil(len*4),y+dy*n/Math.ceil(len*4)),`Blocked route from ${s.x},${s.y}, segment ${i}`);
        }
        metrics.push({distance,turns:path.length-2,shortest:shortest(s)});
    }
    for(const m of metrics){assert.equal(m.distance,metrics[0].distance);assert.equal(m.turns,19);assert.deepEqual(m.shortest,metrics[0].shortest);assert.ok(Number.isFinite(m.shortest.distance));}
    console.log('Eight starts:',JSON.stringify(metrics[0]));
});
test('diagonal shortcuts differ by less than 2.7 percent across starting slots',()=>{
    // Visibility graph of obstacles expanded by half a car plus 0.05 clearance.
    // The finish is a target segment, so each car can choose its closest point.
    const obstacles=walls.map(([l,t,r,b])=>[l-2.05,t-.8,r+2.05,b+.8]),eps=1e-8;
    const corners=[];
    for(const [l,t,r,b] of obstacles)for(const x of [l,r])for(const y of [t,b])
        if(x>0&&x<100&&y>0&&y<100&&!obstacles.some(([ll,tt,rr,bb])=>x>ll+eps&&x<rr-eps&&y>tt+eps&&y<bb-eps))corners.push([x,y]);
    const goals=corners.map(([x])=>[Math.min(60.95,Math.max(53.05,x)),92.25]);goals.push([53.05,92.25],[60.95,92.25]);
    const points=[...mapa.largadas.map(s=>[s.x,s.y]),...corners,...goals],graph=points.map(()=>[]);
    function visible(a,b){
        return !obstacles.some(([l,t,r,z])=>{
            let lo=0,hi=1;
            for(const [v,d,min,max] of [[a[0],b[0]-a[0],l+eps,r-eps],[a[1],b[1]-a[1],t+eps,z-eps]]){
                if(Math.abs(d)<eps){if(!(v>min&&v<max))return false;}
                else {const one=(min-v)/d,two=(max-v)/d;lo=Math.max(lo,Math.min(one,two));hi=Math.min(hi,Math.max(one,two));}
            }
            return lo<hi;
        });
    }
    for(let i=0;i<points.length;i++)for(let j=0;j<i;j++)if(visible(points[i],points[j])){
        const d=Math.hypot(points[i][0]-points[j][0],points[i][1]-points[j][1]);graph[i].push([j,d]);graph[j].push([i,d]);
    }
    const results=mapa.largadas.map((_,start)=>{
        const distances=points.map(()=>Infinity),visited=new Set();distances[start]=0;
        for(let n=0;n<points.length;n++){
            let u=-1;for(let j=0;j<points.length;j++)if(!visited.has(j)&&(u===-1||distances[j]<distances[u]))u=j;
            if(u===-1||!Number.isFinite(distances[u]))break;visited.add(u);
            for(const [v,d] of graph[u])distances[v]=Math.min(distances[v],distances[u]+d);
        }
        return Math.min(...distances.slice(mapa.largadas.length+corners.length));
    });
    assert.ok(results.every(Number.isFinite));
    const spread=(Math.max(...results)/Math.min(...results)-1)*100;assert.ok(spread<2.7,`Diagonal distance spread: ${spread}%`);
    console.log('Diagonal paths:',JSON.stringify({min:Math.min(...results),max:Math.max(...results),spread_percent:spread}));
});
test('two passing lanes fit along the repeated course and the finish triggers on contact',()=>{
    const s=mapa.largadas[0],world=new PhysicsWorld(mapa,[car(s,0)]),probe=world.actors.get(1),path=route(s);
    // Start rows have individual runways; the common course has two lanes 5 units apart.
    for(let i=3;i<path.length;i++){
        const [x,y]=path[i-1],[xx,yy]=path[i],dx=xx-x,dy=yy-y,len=Math.hypot(dx,dy);
        for(const offset of [-2.5,2.5])for(let n=0;n<=Math.ceil(len*2);n++)assert.ok(world.fits(probe,x+dx*n/Math.ceil(len*2)-dy/len*offset,y+dy*n/Math.ceil(len*2)+dx/len*offset),`Blocked lane at segment ${i}`);
    }
    const events=[],finish={id:-1,kind:'objeto',...mapa.chegada,corpo:'estatico',comportamento:'objetivo',aparencia:'chegada',profile:{...profile,largura:mapa.chegada.largura,altura:mapa.chegada.altura}};
    const race=new PhysicsWorld(mapa,[car({x:57,y:90},0),finish],()=>{},{onEvent:e=>events.push(e)});
    const body=race.actors.get(1).body;race.step();assert.equal(events.length,0);
    body.setPosition({x:57,y:92.5});race.step();race.step();assert.equal(events.length,1);assert.equal(events[0].acao,'concluir');
});
