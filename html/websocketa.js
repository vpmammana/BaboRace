export class websocketa {
    constructor() {
        this.websocket_aberto=false; this.controle=null; this.encerrado=false; this.tentativas=0;
        this.entrada_pendente=new Map(); this.versoes_posicao=new Map(); this.ordem=0; this.sondas=new Set();
        // Separate tabs also need separate identities when they share the login cookie.
        this.sessao=Array.from(crypto.getRandomValues(new Uint8Array(18)),byte=>byte.toString(16).padStart(2,'0')).join('');
        this.offline=()=>this.falhou(this.conn_websocket);
        this.online=()=>{if(!this.websocket_aberto && !this.encerrado){clearTimeout(this.reconexao);this.conecta();}};
        this.visivel=()=>{if(!document.hidden && this.websocket_aberto){this.ultimoSinal=performance.now();this.sonda();}};
        window.addEventListener('offline',this.offline);window.addEventListener('online',this.online);
        document.addEventListener('visibilitychange',this.visivel);
        this.monitor=setInterval(()=>{
            if (!this.websocket_aberto) return;
            if (performance.now()-this.ultimoSinal>=5000) this.falhou(this.conn_websocket);
            else if (performance.now()-this.ultimaSonda>=2000) this.sonda();
        },250);
        this.conecta();
    }
    conecta() {
        if(this.encerrado) return;
        const ws=new WebSocket(new URL('../ws',location.href).href.replace(/^http/,'ws'));
        const anterior=this.conn_websocket;
        this.conn_websocket=ws;
        anterior?.close();
        ws.onopen=()=>{
            if (this.conn_websocket!==ws || this.encerrado) {ws.close();return;}
            this.websocket_aberto=true; this.tentativas=0; this.ultimoSinal=performance.now();this.sonda();
            if(this.loginInicial && this.controle.conectividade.estado==='inicial') this.envia_controle(this.loginInicial);
            this.controle?.conectividade?.aberta();
        };
        ws.onclose=()=>this.falhou(ws);
        ws.onerror=()=>{}; // The close event or heartbeat handles transport errors.
        ws.onmessage=event=>{if(this.conn_websocket===ws && !this.encerrado)this.trata_mensagem(event.data);};
    }
    falhou(ws) {
        if(this.encerrado || this.conn_websocket!==ws) return;
        this.conn_websocket=null; this.websocket_aberto=false;
        this.entrada_pendente.clear();this.versoes_posicao.clear();this.sondas.clear();
        clearTimeout(this.espera_entrada);this.espera_entrada=null;
        this.controle?.conectividade?.perdeu();
        ws?.close();clearTimeout(this.reconexao);
        this.reconexao=setTimeout(()=>this.conecta(),Math.min(10000,500*2**Math.min(5,this.tentativas++)));
    }
    sonda() {
        this.ultimaSonda=performance.now();
        this.sondas.add(++this.ordem);
        if(!this.envia_controle({tipo:'sonda',ordem:this.ordem})) this.sondas.delete(this.ordem);
    }
    envia_controle(message) {
        if(this.encerrado || this.conn_websocket?.readyState!==WebSocket.OPEN) return false;
        if(this.conn_websocket.bufferedAmount>65536) {this.falhou(this.conn_websocket);return false;}
        this.conn_websocket.send(JSON.stringify(message));return true;
    }
    fecha() {
        this.encerrado=true;clearTimeout(this.reconexao);clearTimeout(this.espera_entrada);clearInterval(this.monitor);
        window.removeEventListener('offline',this.offline);window.removeEventListener('online',this.online);
        document.removeEventListener('visibilitychange',this.visivel);
        this.controle?.conectividade?.fecha();this.conn_websocket?.close();this.websocket_aberto=false;
    }
    posiciona(id,x,y) {
        for(const object of this.controle.objetos_remotos) if(object.id_usuario==id){object.posicao_percentual_x=x;object.posicao_percentual_y=y;}
    }
    trata_mensagem(data) {
        let msg;try{msg=JSON.parse(data);}catch{return;}
        if(!msg || typeof msg!=='object')return;
        const conexao=this.controle?.conectividade;
        if(msg.tipo==='sonda') {
            if(!this.sondas.has(msg.ordem))return;
            for(const ordem of this.sondas)if(ordem<=msg.ordem)this.sondas.delete(ordem);
            this.ultimoSinal=performance.now();
            conexao?.recebe(msg);return;
        }
        if(['disponibilidade','entrada_confirmada','entrada_recusada'].includes(msg.tipo)){conexao?.recebe(msg);return;}
        if(!conexao?.aceitaMundo)return;
        if(msg.tipo==='fisica'){conexao.aplicaFisica(msg);return;}
        if(this.controle.fisica.recebe(msg))return;
        if(msg.tipo==='configuracao_camera'){this.controle.palco.recebe_configuracao_camera(msg.configuracao);return;}
        if(!this.controle.central || !this.controle.usuarios) {
            if(this.entrada_pendente.size<128)this.entrada_pendente.set(msg.tipo+':'+msg.id_u,data);
            if(!this.espera_entrada)this.espera_entrada=setTimeout(()=>{
                this.espera_entrada=null;const batch=[...this.entrada_pendente.values()];this.entrada_pendente.clear();
                for(const value of batch)this.trata_mensagem(value);
            },100);
            return;
        }
        const user=this.controle.usuarios.usuarios[msg.id_u];if(!user)return;
        if(['pos','outro'].includes(msg.tipo)) {
            if(this.controle.fisica.ativa)return;
            const version=(this.versoes_posicao.get(msg.id_u)||0)+1;
            const socket=this.conn_websocket;
            this.versoes_posicao.set(msg.id_u,version);
            const apply=()=>{if(socket===this.conn_websocket && conexao.emGrupo && !this.controle.fisica.ativa && this.versoes_posicao.get(msg.id_u)===version)this.posiciona(msg.id_u,msg.x,msg.y);};
            if(msg.tipo==='outro')setTimeout(apply,500);else apply();
        }
        if(msg.tipo==='in') {
            const car=this.controle.central;
            this.msg_outro_carro(car.apelido,car.id_usuario,car.id_fantasia,car.posicao_percentual_x,car.posicao_percentual_y);user.online='in';
        }
        if(msg.tipo==='out')user.online='out';
    }
    manda_mensagem(mensagem) {
        // Never queue positions or programs: an offline path cannot be replayed in the group.
        if(!this.controle?.conectividade?.emGrupo)return false;
        return this.envia_controle(JSON.parse(mensagem));
    }
    msg_outro_carro(usuario,id_usuario,id_fantasia,x,y) {
        if(this.controle?.fisica?.ativa)return;
        this.manda_mensagem(JSON.stringify({tipo:'outro',id_u:String(id_usuario),id_f:String(id_fantasia),x,y}));
    }
    msg_posicao(usuario,id_usuario,id_fantasia,x,y) {
        if(this.controle?.fisica?.ativa)return;
        this.manda_mensagem(JSON.stringify({tipo:'pos',id_u:String(id_usuario),id_f:String(id_fantasia),x,y}));
    }
    msg_login(usuario,id_usuario) {
        this.loginInicial={tipo:'in',user:usuario,id_u:String(id_usuario),sessao:this.sessao};
        this.envia_controle(this.loginInicial);
    }
    msg_logout(usuario,id_usuario) {
        if(this.controle?.conectividade?.emGrupo)this.envia_controle({tipo:'out',user:usuario,id_u:String(id_usuario)});
        this.fecha();
    }
}
