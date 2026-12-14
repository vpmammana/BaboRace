import {normaliza_camera} from './configuracao_camera.js';
import {elemento} from './editor_programa.js';
import {desenhoChegada} from './chegada.js';
const $=id=>document.getElementById(id);
export class MundoVisual {
    constructor({status,evento,posicao}){
        this.status=status;this.evento=evento;this.posicao=posicao;this.config=normaliza_camera({});this.zoom=1;this.x=0;this.y=0;
        this.frames=[];this.offsets=[];this.views=new Map();this.lastStates=new Map();this.effects=new Map();this.events=[];
        this.sequence=0;this.impactSeen=new Set();this.eventSeen=new Set();this.last=performance.now();this.acc=0;this.pausado=false;
        this.audioAt=0;this.vozes=0;this.som=localStorage.getItem('baborace.som')==='1';$('som').checked=this.som;
        const volume=localStorage.getItem('baborace.volume');
        this.volume=volume===null||!Number.isFinite(Number(volume))?75:Math.round(Math.max(0,Math.min(100,Number(volume))));
        $('volume_som').value=this.volume;this.atualizaVolume();
        $('som').onchange=()=>{this.som=$('som').checked;localStorage.setItem('baborace.som',this.som?'1':'0');if(this.som)this.audio();this.atualizaVolume();};
        $('volume_som').oninput=()=>{this.volume=Number($('volume_som').value);localStorage.setItem('baborace.volume',String(this.volume));if(this.som)this.audio();this.atualizaVolume();};
        $('zoom_menos').onclick=()=>this.alteraZoom(1/1.2);$('zoom_mais').onclick=()=>this.alteraZoom(1.2);
        $('zoom_reset').onclick=()=>{this.zoom=1;this.manual=0;this.camera(true);};
        $('area_jogo').addEventListener('wheel',e=>{e.preventDefault();this.x-=e.deltaX||(e.shiftKey?e.deltaY:0);this.y-=e.shiftKey?0:e.deltaY;this.manual=performance.now()+2500;this.camera(false,true);},{passive:false});
        let drag;
        $('area_jogo').addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};$('area_jogo').setPointerCapture(e.pointerId);});
        $('area_jogo').addEventListener('pointermove',e=>{if(!drag)return;this.x+=e.clientX-drag.x;this.y+=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY};this.manual=performance.now()+2500;this.camera(false,true);});
        $('area_jogo').addEventListener('pointerup',()=>drag=null);$('area_jogo').addEventListener('pointercancel',()=>drag=null);
        new ResizeObserver(()=>this.camera(true)).observe($('area_jogo'));
        new ResizeObserver(()=>$('jogo').style.setProperty('--altura-rodape-jogo',$('rodape_jogo').offsetHeight+'px')).observe($('rodape_jogo'));
        const render=now=>{this.frame(now);requestAnimationFrame(render);};requestAnimationFrame(render);
    }
    carregar(pkg,carId,descriptors){
        this.posicao?.(null);
        this.pkg=pkg;this.carId=carId;this.world=null;this.frozen=[];this.frames=[];this.offsets=[];this.sequence=0;this.room=null;
        this.lastStates.clear();this.effects.clear();this.events=[];this.impactSeen.clear();this.eventSeen.clear();this.views.clear();$('cena').replaceChildren();
        $('falas_carrinhos')?.remove();this.falas=elemento('div',undefined,{id:'falas_carrinhos'});$('area_jogo').append(this.falas);
        for(const wall of pkg.mapa.pontos){const e=elemento('div',undefined,{class:'parede'});
            Object.assign(e.style,{left:wall.left_percentual*10+'px',top:(100-wall.bottom_percentual)*10+'px',
                width:(wall.right_percentual-wall.left_percentual)*10+'px',height:(wall.bottom_percentual-wall.top_percentual)*10+'px'});$('cena').append(e);}
        const actors=[...pkg.carrinhos,...pkg.objetos];
        this.descriptors=new Map((descriptors||actors.map(a=>({...a,perfil:a.profile}))).map(d=>[d.id,d]));
        for(const d of this.descriptors.values()){
            const p=d.perfil,body=elemento('div',undefined,{class:'corpo'+(d.id===carId?' local':''),'data-corpo':d.id,
                'data-comportamento':d.comportamento||'solido','data-aparencia':d.aparencia||'padrao',title:d.nome||''});
            Object.assign(body.style,{width:p.largura*10+'px',height:p.altura*10+'px'});
            const v=elemento('div',undefined,{class:'visual'+(d.imagem||d.aparencia==='chegada'?'':' sem-imagem')});
            if(d.aparencia==='chegada')v.append(desenhoChegada(p.largura,p.altura));
            else if(d.imagem){const img=elemento('img',undefined,{src:d.imagem,alt:d.nome||'Carrinho',draggable:'false'});img.onerror=()=>{img.remove();v.classList.add('sem-imagem');v.textContent='●';};v.append(img);}
            else if(d.comportamento==='coleta')v.textContent='◆';else if(d.comportamento==='objetivo')v.textContent='✓';
            let fala;
            if(d.kind==='carrinho'){
                fala=elemento('div',undefined,{class:'fala_carrinho','data-fala':d.id,'aria-label':'Mensagem de '+(d.nome||'carrinho')});
                fala.hidden=true;this.falas.append(fala);
            }
            body.append(v);$('cena').append(body);this.views.set(d.id,{body,visual:v,descriptor:d,fala});
        }
        this.manual=0;
    }
    compartilhada(join){this.world=null;this.frozen=[];this.room=join.instancia;this.frames=[];this.offsets=[];this.events=[];this.sequence=0;this.eventFloor=join.estado.tempo;
        for(const view of this.views.values())view.body.style.opacity='';this.receber(join.estado);}
    local({solo=false}={}){
        const previous=new Map(this.lastStates),all=[...this.pkg.carrinhos.filter(c=>c.id===this.carId),...this.pkg.objetos];
        const actors=all.map(a=>({...a,profile:this.descriptors.get(a.id)?.perfil||a.profile,
            ...(solo&&previous.has(a.id)?{x:previous.get(a.id).x,y:previous.get(a.id).y,angulo:previous.get(a.id).angulo}:{})}));
        this.world=new window.BaboFisica.PhysicsWorld(this.pkg.mapa,actors,(_id,msg)=>this.status(msg),{
            events:this.pkg.eventos,labirinto:this.pkg,onImpact:m=>this.impacto({...m,tempo:performance.now()},performance.now()),onEvent:m=>this.evento(m),canInteract:id=>id===this.carId});
        if(solo)for(const a of this.world.actors.values()){
            const s=previous.get(a.id);if(!s)continue;
            a.body.setTransform(window.planck.Vec2(s.x,s.y),s.angulo);a.ativo=s.ativo!==false;a.acionado=!!s.acionado;a.body.setActive(a.ativo);
            if(a.kind==='carrinho'){
                a.batidas_parede=Number.isSafeInteger(s.batidas_parede)&&s.batidas_parede>=0?s.batidas_parede:0;
                a.texto=typeof s.texto==='string'?s.texto:'';
                this.world.definirSistema(a,'cronometro',Number.isFinite(s.cronometro)&&s.cronometro>=0?s.cronometro:0);
            }
        }
        this.frozen=solo?[...previous.values()].filter(s=>s.id>0&&s.id!==this.carId):[];
        for(const [id,v] of this.views)if(id>0&&id!==this.carId){v.body.hidden=!solo;v.body.style.opacity=solo?'.6':'';if(v.fala)v.fala.hidden=true;}
        this.frames=[];this.offsets=[];this.room=null;this.acc=0;this.last=performance.now();
        this.pintar([...this.world.states(),...this.frozen],performance.now());this.camera(true);
    }
    congelar(){this.frames=[];this.events=[];this.offsets=[];this.world=null;}
    receber(m){
        if(m.tipo!=='sala_estado'||(this.room&&m.instancia!==this.room)||m.sequencia<=this.sequence)return;
        this.sequence=m.sequencia;this.frames.push(m);if(this.frames.length>48)this.frames.shift();
        this.offsets.push(performance.now()-m.tempo);if(this.offsets.length>40)this.offsets.shift();
        for(const e of m.impactos||[])if(e.tempo>this.eventFloor&&!this.impactSeen.has(e.id)){this.impactSeen.add(e.id);this.events.push(e);}
        for(const e of m.eventos||[])if(e.tempo>this.eventFloor&&!this.eventSeen.has(e.id)){this.eventSeen.add(e.id);this.events.push(e);}
        // Deduplication only needs the recent sequence window, not an unbounded history.
        for(const seen of [this.impactSeen,this.eventSeen])while(seen.size>512)seen.delete(seen.values().next().value);
    }
    frame(now){
        const elapsed=Math.min(.1,(now-this.last)/1000);this.last=now;
        if(!this.pkg||$('tela_jogo').hidden)return;
        if(this.world){
            if(!this.pausado&&!document.querySelector('dialog[open]:not(#variaveis)')){this.acc+=elapsed;for(let i=0;this.acc>=window.BaboFisica.STEP&&i<6;i++){this.world.step();this.acc-=window.BaboFisica.STEP;}}
            this.pintar([...this.world.states(),...this.frozen],now);
        }else if(this.frames.length){
            const target=now-Math.min(...this.offsets)-100;
            while(this.frames.length>2&&this.frames[1].tempo<=target)this.frames.shift();
            const a=this.frames[0],b=this.frames[1]||a,t=b.tempo>a.tempo?Math.max(0,Math.min(1,(target-a.tempo)/(b.tempo-a.tempo))):1;
            const old=new Map(a.objetos.map(s=>[s.id,s]));
            const states=b.objetos.map(n=>{const s=old.get(n.id)||n,f=n.salto===s.salto?t:t>=1?1:0;
                const angle=Math.atan2(Math.sin(n.angulo-s.angulo),Math.cos(n.angulo-s.angulo));
                // Interpolate only confirmed simulation time, never across a reset
                // or past the latest snapshot (network loss must freeze the clock).
                const cronometro=n.cronometro_revisao===s.cronometro_revisao&&Number.isFinite(s.cronometro)&&Number.isFinite(n.cronometro)?
                    s.cronometro+(n.cronometro-s.cronometro)*t:(t<1?s:n).cronometro;
                return {...(f<1?s:n),cronometro,x:s.x+(n.x-s.x)*f,y:s.y+(n.y-s.y)*f,angulo:s.angulo+angle*f};});
            for(const e of this.events.filter(e=>e.tempo<=target)){if(e.tipo==='impacto')this.impacto(e,now);else this.evento(e);}
            this.events=this.events.filter(e=>e.tempo>target);this.pintar(states,now);
        }else this.pintar([...this.lastStates.values()],now);
        this.camera();
    }
    pintar(states,now){
        for(const s of states){
            if(s.id===this.carId)this.posicao?.(s);
            this.lastStates.set(s.id,s);const v=this.views.get(s.id);if(!v)continue;
            if(v.fala&&v.fala.textContent!==(s.texto||''))v.fala.textContent=s.texto||'';
            v.body.hidden=s.ativo===false;v.body.style.left=s.x*10+'px';v.body.style.top=(100-s.y)*10+'px';
            v.body.style.transform=`translate(-50%,-50%) rotate(${-s.angulo}rad)`;
            const effect=this.effects.get(s.id),t=effect?(now-effect.time)/300:2;
            if(t>=1){v.visual.style.transform='';this.effects.delete(s.id);}
            else {const amount=effect.amount*Math.sin(Math.PI*t)*Math.exp(-2*t),axis=s.angulo-Math.atan2(effect.normal.y,effect.normal.x);
                v.visual.style.transform=`rotate(${axis}rad) scale(${1-amount},${1+amount*.45}) rotate(${-axis}rad)`;}
        }
    }
    impacto(e,now){
        for(const id of e.objetos){const d=this.descriptors.get(id);if(!d)continue;
            const amount=Math.min(.28,(d.deformacao??.12)*Math.min(2,e.forca/Math.max(.1,Number(d.perfil.massa))));
            if(amount>0)this.effects.set(id,{time:now,normal:e.normal,amount});}
        if(this.som&&now-this.audioAt>45){this.audioAt=now;this.batida(Math.min(1,e.forca/5));}
    }
    audio(){
        if(!this.contexto){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;this.contexto=new Audio();
            this.ganhoSom=this.contexto.createGain();this.ganhoSom.gain.value=this.som?this.volume/25:0;this.ganhoSom.connect(this.contexto.destination);}
        if(this.contexto.state==='suspended')this.contexto.resume().catch(()=>{});return this.contexto;
    }
    atualizaVolume(){
        $('nivel_volume').textContent=this.volume+'%';$('volume_som').setAttribute('aria-valuetext',this.volume+'%');
        if(this.ganhoSom){const t=this.contexto.currentTime;this.ganhoSom.gain.cancelScheduledValues(t);
            const gain=this.som?this.volume/25:0;
            if(this.vozes)this.ganhoSom.gain.setTargetAtTime(gain,t,.01);
            else this.ganhoSom.gain.setValueAtTime(gain,t);}
    }
    batida(strength){
        const a=this.contexto;if(!this.som||this.volume===0||!a||a.state!=='running')return;
        const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
        o.type='triangle';o.frequency.setValueAtTime(140+120*strength,t);o.frequency.exponentialRampToValueAtTime(35,t+.12);
        g.gain.setValueAtTime(.025+.12*strength,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(g);g.connect(this.ganhoSom);
        this.vozes++;o.onended=()=>{this.vozes--;o.disconnect();g.disconnect();};o.start(t);o.stop(t+.14);
    }
    alteraZoom(f){this.zoom=Math.max(.25,Math.min(6,this.zoom*f));this.manual=0;this.camera(true);}
    configurar(config){this.config=normaliza_camera(config);this.manual=0;this.camera(true);}
    camera(force=false,manual=false){
        if(!this.pkg||$('tela_jogo').hidden)return;
        const area=$('area_jogo'),w=area.clientWidth,h=area.clientHeight;if(!w||!h)return;
        const size=Math.max(640,Math.min(w,h))*this.zoom,s=this.lastStates.get(this.carId)||this.pkg.carrinhos.find(c=>c.id===this.carId);
        if(!s)return;
        const px=s.x*size/100,py=(100-s.y)*size/100;
        const limit=(offset,viewport)=>this.config.limite==='carrinho'?offset:size<=viewport?(this.config.limite==='adaptativo'?(viewport-size)/2:0):Math.max(viewport-size,Math.min(0,offset));
        if(!manual&&(force||performance.now()>this.manual)){
            if(force||this.config.movimento==='acompanhar'){this.x=w/2-px;this.y=h/2-py;}
            else {const mx=w*this.config.margem_x/100,my=h*this.config.margem_y/100;
                if(px+this.x<mx)this.x=mx-px;else if(px+this.x>w-mx)this.x=w-mx-px;
                if(py+this.y<my)this.y=my-py;else if(py+this.y>h-my)this.y=h-my-py;}
        }
        this.x=limit(this.x,w);this.y=limit(this.y,h);$('cena').style.transform=`translate(${this.x}px,${this.y}px) scale(${size/1000})`;
        for(const [id,v] of this.views){
            if(!v.fala)continue;
            const state=this.lastStates.get(id),cx=state?this.x+state.x*size/100:0,cy=state?this.y+(100-state.y)*size/100:0;
            v.fala.hidden=!state||v.body.hidden||!state.texto||cx<0||cx>w||cy<0||cy>h;
            if(v.fala.hidden)continue;
            // Screen-space labels stay upright and legible at every maze zoom.
            v.fala.style.maxWidth=Math.max(1,Math.min(240,w-16))+'px';
            const fw=v.fala.offsetWidth,fh=v.fala.offsetHeight,p=v.descriptor.perfil;
            const halfHeight=(Math.abs(Math.cos(state.angulo))*p.altura+Math.abs(Math.sin(state.angulo))*p.largura)*size/200;
            v.fala.style.left=Math.max(8,Math.min(w-fw-8,cx-fw/2))+'px';
            v.fala.style.top=Math.max(8,Math.min(h-fh-8,cy-halfHeight-fh-8))+'px';
        }
        $('nivel_zoom').textContent=Math.round(this.zoom*100)+'%';
    }
}
