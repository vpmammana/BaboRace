export class ClienteRPC extends EventTarget {
    constructor(){super();this.pendentes=new Map();this.ordem=0;this.tentativas=0;this.fechado=false;this.ultimaResposta=performance.now();}
    get aberto(){return this.ws?.readyState===WebSocket.OPEN;}
    async iniciar(){
        try{const r=await fetch('./identidade.php',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Identidade indisponível.');
            this.visitante=(await r.json()).visitante;localStorage.setItem('baborace.visitante',String(this.visitante));
        }catch{this.visitante=Number(localStorage.getItem('baborace.visitante'))||'offline';}
        this.conectar();
        this.online=()=>{if(!this.aberto){clearTimeout(this.timer);this.conectar();}};
        this.offline=()=>this.falhou(this.ws);
        window.addEventListener('online',this.online);window.addEventListener('offline',this.offline);
        this.monitor=setInterval(()=>{
            if(!this.aberto)return;
            if(performance.now()-this.ultimaResposta>5500){this.falhou(this.ws);return;}
            this.pedir('sala','sonda',{},4000).catch(()=>{});
        },2000);
        return this.visitante;
    }
    conectar(){
        if(this.fechado||this.ws?.readyState===WebSocket.CONNECTING||this.aberto)return;
        const ws=new WebSocket(new URL('../ws',location.href).href.replace(/^http/,'ws'));this.ws=ws;
        ws.onopen=()=>{if(this.ws!==ws)return;this.tentativas=0;this.ultimaResposta=performance.now();this.dispatchEvent(new CustomEvent('conexao',{detail:true}));};
        ws.onclose=()=>this.falhou(ws);ws.onerror=()=>{};
        ws.onmessage=e=>{
            if(this.ws!==ws)return;let m;try{m=JSON.parse(e.data);}catch{return;}
            this.ultimaResposta=performance.now();
            if(m.tipo==='rpc_resposta'){
                const p=this.pendentes.get(m.pedido);if(!p)return;clearTimeout(p.timer);this.pendentes.delete(m.pedido);
                if(m.erro){const error=Error(m.erro);error.codigo=m.codigo;p.reject(error);}else p.resolve(m.resultado);
            }else this.dispatchEvent(new CustomEvent('mensagem',{detail:m}));
        };
    }
    falhou(ws){
        if(this.ws!==ws)return;this.ws=null;ws?.close();
        for(const p of this.pendentes.values()){clearTimeout(p.timer);const e=Error('Sem conexão com o servidor.');e.codigo='offline';p.reject(e);}
        this.pendentes.clear();this.dispatchEvent(new CustomEvent('conexao',{detail:false}));
        if(!this.fechado){clearTimeout(this.timer);this.timer=setTimeout(()=>this.conectar(),Math.min(2000,300*2**this.tentativas++));}
    }
    pedir(area,acao,data={},timeout=12000){
        if(!this.aberto)return Promise.reject(Object.assign(Error('Sem conexão com o servidor.'),{codigo:'offline'}));
        const pedido=String(++this.ordem);
        return new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>{this.pendentes.delete(pedido);reject(Object.assign(Error('O servidor ainda não confirmou. A edição está guardada neste navegador.'),{codigo:'offline'}));},timeout);
            this.pendentes.set(pedido,{resolve,reject,timer});
            this.ws.send(JSON.stringify({...data,tipo:area+'_rpc',acao,pedido,programa_versao:window.BaboPrograma?.VERSAO_LINGUAGEM||1}));
        });
    }
}

let db;
function abreBanco(){
    if(!db)db=new Promise((resolve,reject)=>{
        const r=indexedDB.open('baborace-biblioteca',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('dados');
        r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });return db;
}
export async function localLer(key){const b=await abreBanco();return new Promise((resolve,reject)=>{const r=b.transaction('dados').objectStore('dados').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function localGravar(key,value){const b=await abreBanco();return new Promise((resolve,reject)=>{const t=b.transaction('dados','readwrite');t.objectStore('dados').put(value,key);t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);});}
export async function localAtualizar(key,fn){const b=await abreBanco();return new Promise((resolve,reject)=>{const t=b.transaction('dados','readwrite'),s=t.objectStore('dados'),r=s.get(key);r.onsuccess=()=>s.put(fn(r.result),key);t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);});}
