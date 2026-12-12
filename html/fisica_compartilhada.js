// Rendering is independent of the authoritative simulation. Never resolve impacts here.
export class FisicaCompartilhada {
    constructor(controle) {
        this.controle = controle;
        this.ativa = false; this.conectada = false; this.epoca = null; this.revisao = 0;
        this.estados = []; this.relogios = []; this.perfis = new Map(); this.sequencia = 0;
        this.atraso = 100; this.execucao = -1;
        this.inicial = new Promise(resolve => { this.resolveInicial = resolve; });
    }
    async aguarda_inicial() {
        let timer;
        try { await Promise.race([this.inicial,new Promise((_,reject) => { timer=setTimeout(() => reject(new Error('O servidor não confirmou a simulação. Tente novamente.')),15000); })]); }
        finally { clearTimeout(timer); }
    }
    mensagem(text) { const status=document.getElementById('status_fisica'); if (status) status.textContent=text; }
    objetos() { return [this.controle.central,...this.controle.objetos_remotos].filter(Boolean); }
    recebe(msg, {preservarLocal=false}={}) {
        if (msg.tipo === 'fisica') {
            if (this.epoca === msg.epoca && this.revisao === msg.revisao) {
                this.conectada=true; this.mensagem(this.ativa?'Física compartilhada · conectado':'Física original');
                this.resolveInicial(); return true;
            }
            this.ativa=msg.modo==='servidor'; this.conectada=true; this.epoca=msg.epoca; this.revisao=msg.revisao;
            this.estados=[]; this.relogios=[]; this.sequencia=0; this.execucao=-1;
            this.atraso=msg.atraso_visual; this.perfis=new Map(msg.objetos.map(o=>[Number(o.id),o.perfil]));
            if (window.config && !preservarLocal) {
                clearInterval(window.config.intervalo_execucao); window.config.em_execucao=false; window.config.reset=false;
            }
            for (const object of this.objetos()) {
                if (!preservarLocal || object!==this.controle.central) object.guarda_vx=object.guarda_vy=object.guarda_ax=object.guarda_ay=0;
                object.perfil_fisico=this.ativa ? this.perfis.get(Number(object.id_usuario)) : null;
                object.aplica_medidas();
                for (const image of object.lista_de_fantasias) image.style.transform='';
            }
            this.mensagem(this.ativa?'Física compartilhada · conectado':'Física original');
            this.resolveInicial(); return true;
        }
        if (msg.tipo === 'estado_fisico') {
            if (!this.ativa || msg.epoca!==this.epoca || msg.sequencia<=this.sequencia) return true;
            this.sequencia=msg.sequencia;
            this.relogios.push(performance.now()-msg.tempo); if (this.relogios.length>40) this.relogios.shift();
            this.estados.push(msg); if (this.estados.length>48) this.estados.shift();
            for (const state of msg.objetos) {
                const user=this.controle.usuarios?.usuarios[state.id];
                if (user) user.online=state.online?'in':'out';
            }
            return true;
        }
        if (msg.tipo === 'programa_status') {
            if (!this.ativa || msg.execucao<this.execucao) return true;
            this.execucao=msg.execucao;
            if (window.config) window.config.em_execucao=msg.ativo;
            if (this.controle.central) this.controle.central.inatividade=Date.now();
            if (msg.bloco!==null) {
                const element=document.getElementById('bloco_'+msg.bloco);
                if (element?.closest('#programa')) {
                    element.classList.add('executando_servidor');
                    setTimeout(()=>element.classList.remove('executando_servidor'),250);
                }
            }
            const label=msg.motivo==='destino_ocupado'?'Destino ocupado; programa interrompido.'
                : msg.ativo?(msg.continuo?'Executando no servidor · loop':`Executando no servidor · ${msg.pc}/${msg.total}`)
                    : msg.motivo==='concluido'?'Programa concluído':'Física compartilhada · conectado';
            this.mensagem(label); return true;
        }
        if (msg.tipo === 'erro_programa') {
            if (window.config) window.config.em_execucao=!!msg.ativo;
            this.mensagem(msg.mensagem); return true;
        }
        return false;
    }
    desconectou() {
        this.conectada=false;
        this.epoca=null; this.estados=[]; this.relogios=[]; this.sequencia=0;
        if (this.ativa) {
            if (window.config) window.config.em_execucao=false;
            this.mensagem('Reconectando ao servidor… o programa será interrompido.');
        }
    }
    iniciaSolo() {
        if (this.ativa) {
            if (window.config) {
                clearInterval(window.config.intervalo_execucao);window.config.em_execucao=false;window.config.reset=false;
            }
            const car=this.controle.central;
            if (car) {
                car.guarda_vx=car.guarda_vy=car.guarda_ax=car.guarda_ay=car.freio=0;
                car.perfil_fisico=null;car.aplica_medidas();
                for (const image of car.lista_de_fantasias) image.style.transform='';
            }
        }
        this.ativa=false;this.conectada=false;this.epoca=null;this.estados=[];this.relogios=[];
        this.mensagem('Modo solo · física original · outros carrinhos sem colisões');
    }
    renderiza(now) {
        if (!this.conectada || !this.estados.length) return;
        const target=now-Math.min(...this.relogios)-this.atraso;
        while (this.estados.length>2 && this.estados[1].tempo<=target) this.estados.shift();
        const a=this.estados[0], b=this.estados[1] || a;
        const t=b.tempo>a.tempo ? Math.max(0,Math.min(1,(target-a.tempo)/(b.tempo-a.tempo))) : 1;
        const old=new Map(a.objetos.map(o=>[o.id,o])), next=new Map(b.objetos.map(o=>[o.id,o]));
        for (const object of this.objetos()) {
            const id=Number(object.id_usuario), s=old.get(id), n=next.get(id);
            if (!s || !n) continue;
            const profile=this.perfis.get(id);
            if (profile && object.perfil_fisico!==profile) { object.perfil_fisico=profile; object.aplica_medidas(); }
            // Teleports/profile changes are discontinuities, never a path through walls.
            const f=s.salto===n.salto ? t : (t>=1 ? 1 : 0);
            object.guarda_vx=n.vx; object.guarda_vy=n.vy;
            object.posiciona_percentual(s.x+(n.x-s.x)*f,s.y+(n.y-s.y)*f);
            const delta=Math.atan2(Math.sin(n.angulo-s.angulo),Math.cos(n.angulo-s.angulo));
            for (const image of object.lista_de_fantasias) image.style.transform=`rotate(${-s.angulo-delta*f}rad)`;
        }
    }
    serializa(principal) {
        let count=0;
        const visit=(node,depth)=>{
            if (depth>8) throw new Error('Use no máximo 8 níveis de repetição.');
            return node.instrucoes.filter(b=>b.tipo!=='insercao').map(b=>{
                if (++count>256) throw new Error('Use no máximo 256 blocos.');
                if (b.tipo==='loop') return {tipo:'loop',id:b.conta_id,blocos:visit(b,depth+1)};
                const field=b.edit_box;
                if (!field || field.value.trim()==='' || !Number.isFinite(Number(field.value))) throw new Error('Informe um número válido nos comandos.');
                const command={tipo:b.tipo,valor:Number(field.value),id:b.conta_id};
                if (b.tipo==='repeticao') command.blocos=visit(b,depth+1);
                return command;
            });
        };
        return visit(principal,0);
    }
    executa(principal) {
        if (this.controle.conectividade?.pausada) return;
        if (!this.conectada) { this.mensagem('Aguarde a reconexão para executar.'); return; }
        try {
            const blocos=this.serializa(principal);
            this.controle.socket.manda_mensagem(JSON.stringify({tipo:'programa',id_u:String(this.controle.central.id_usuario),blocos}));
            window.config.em_execucao=true;
        } catch (error) { this.mensagem(error.message); }
    }
    para() {
        if (!this.conectada) return;
        this.controle.socket.manda_mensagem(JSON.stringify({tipo:'parar_programa',id_u:String(this.controle.central.id_usuario)}));
    }
}
