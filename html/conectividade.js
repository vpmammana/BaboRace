// A local Solo session is not the administrator's global physics mode.
export class Conectividade {
    constructor(controle) {
        this.controle=controle; this.estado='inicial'; this.fimEspera=0;
        this.disponivel=null; this.preferiuSolo=false; this.solicitacao=0;
        this.entrando=false; this.confirmada=null; this.ofereceuSolo=false;
        this.painel=document.getElementById('status_conexao');
        this.texto=document.getElementById('texto_conexao');
        this.acao=document.getElementById('acao_conexao');
        this.dialogo=document.getElementById('dialogo_conexao');
        this.dialogo.addEventListener('cancel',event=>{event.preventDefault(); this.cancelar?.();});
        this.acao.addEventListener('click',()=>{
            if (this.estado==='espera') this.ofereceSolo();
            else {
                this.preferiuSolo=false;
                this.controle.socket.envia_controle({tipo:'consulta_jogo'});
                this.avaliaRetorno(true);
            }
        });
        this.timer=setInterval(()=>this.atualiza(),200);
    }
    get pausada() { return this.estado==='espera' || this.entrando || this.dialogo.open; }
    get emGrupo() { return this.estado==='grupo' && !this.entrando; }
    get aceitaMundo() { return this.estado==='grupo' || this.estado==='inicial' || !!this.confirmada; }
    aberta() {
        if (this.estado!=='inicial') this.controle.socket.envia_controle({tipo:'consulta_jogo'});
    }
    perdeu() {
        this.disponivel=null; this.entrando=false; this.confirmada=null; this.solicitacao++;
        this.controle.fisica.desconectou();
        if (this.estado==='inicial') {this.solicitacao=0;return;}
        if (this.estado==='grupo') {
            this.estado='espera'; this.modoAnterior=this.controle.fisica.ativa?'servidor':'local';
            this.fimEspera=Date.now()+10000; this.ofereceuSolo=false; this.preferiuSolo=false;
            this.fechaDialogo();
        } else if (this.tipoDialogo==='retorno') this.fechaDialogo();
        this.atualiza();
    }
    recebe(msg) {
        if (msg.tipo==='disponibilidade' || msg.tipo==='sonda') {
            if (!['local','servidor'].includes(msg.modo) || !Number.isSafeInteger(msg.revisao) || msg.revisao<1) return;
            const mudou=this.disponivel && (this.disponivel.epoca!==msg.epoca || this.disponivel.revisao!==msg.revisao);
            this.disponivel={modo:msg.modo,revisao:msg.revisao,epoca:msg.epoca};
            if (mudou && this.tipoDialogo==='retorno' && !this.entrando) this.fechaDialogo();
            this.avaliaRetorno(); this.atualiza(); return;
        }
        if (msg.solicitacao!==this.solicitacao) return;
        if (msg.tipo==='entrada_confirmada') {
            this.confirmada=msg;
            this.preservarLocal=this.estado!=='inicial' && !this.controle.fisica.ativa && msg.modo==='local';
            this.entrando=true; this.fechaDialogo();
        } else if (msg.tipo==='entrada_recusada') {
            this.entrando=false; this.confirmada=null;
            this.disponivel={modo:msg.modo,revisao:msg.revisao,epoca:msg.epoca};
            if (msg.motivo==='modo_alterado') {
                this.fechaDialogo(); this.avaliaRetorno();
            } else {
                // No retries that could take a car from another browser.
                this.preferiuSolo=true;
                if (this.estado==='inicial') {
                    this.modal('ocupado','Carrinho indisponível','Este carrinho já está sendo usado em outra tela.',
                        [['Escolher outro carrinho',()=>location.assign('./index.html')]]);
                } else if (this.estado==='solo' || Date.now()>=this.fimEspera) this.ofereceOcupado();
                else this.ocupado=true;
            }
            this.atualiza();
        }
    }
    aplicaFisica(msg) {
        if (!this.aceitaMundo) return;
        if (this.confirmada && (msg.epoca!==this.confirmada.epoca || msg.revisao!==this.confirmada.revisao)) return;
        this.controle.fisica.recebe(msg,{preservarLocal:!!this.preservarLocal});
        this.preservarLocal=false; this.confirmada=null; this.entrando=false;
        this.estado='grupo'; this.preferiuSolo=false; this.ocupado=false; this.fimEspera=0;
        this.fechaDialogo();
        if (!this.controle.fisica.ativa) this.publicaPosicao();
        this.atualiza();
    }
    publicaPosicao() {
        const car=this.controle.central;
        if (car) this.controle.socket.msg_posicao(car.apelido,car.id_usuario,car.id_fantasia,car.posicao_percentual_x,car.posicao_percentual_y);
    }
    avaliaRetorno(manual=false) {
        if (!this.disponivel || this.entrando || !['espera','solo'].includes(this.estado) || (this.preferiuSolo && !manual)) return;
        if (this.disponivel.modo==='local' || (this.estado==='espera' && this.modoAnterior==='servidor')) {
            this.entra(this.disponivel.modo==='servidor'); return;
        }
        // Original -> Shared also needs consent, even if the outage was brief.
        if (this.estado==='espera' && Date.now()<this.fimEspera) return;
        if (this.tipoDialogo==='retorno') return;
        this.modal('retorno','Voltar ao jogo em grupo?',
            'A conexão voltou e o servidor está no modo compartilhado. Quer retornar ao jogo em grupo? Você voltará à posição do servidor; o percurso feito sozinho será descartado. Sua programação será mantida, mas ficará parada até você pressionar Enter.',
            [['Voltar ao grupo',()=>this.entra(true)],['Continuar sozinho',()=>{this.preferiuSolo=true;this.iniciaSolo();}]]);
    }
    entra(aceitaCompartilhada) {
        if (!this.disponivel || !this.controle.socket.websocket_aberto) return;
        this.entrando=true; this.fechaDialogo();
        const id=this.controle.usuarios.usuario_local.id;
        const enviado=this.controle.socket.envia_controle({tipo:'retomar',id_u:String(id),solicitacao:++this.solicitacao,
            sessao:this.controle.socket.sessao,revisao:this.disponivel.revisao,epoca:this.disponivel.epoca,aceita_compartilhada:aceitaCompartilhada});
        if (!enviado) this.entrando=false;
        this.atualiza();
    }
    iniciaSolo() {
        if (this.estado==='espera' && Date.now()<this.fimEspera) return;
        this.fechaDialogo(); this.estado='solo'; this.entrando=false; this.confirmada=null;
        this.controle.fisica.iniciaSolo();
        this.atualiza();
    }
    ofereceSolo() {
        if (this.estado!=='espera' || this.entrando || Date.now()<this.fimEspera) return;
        if (this.ocupado) {this.ofereceOcupado();return;}
        this.ofereceuSolo=true;
        this.modal('solo','Conexão interrompida',
            'O BaboRace perdeu a conexão com o servidor. Você pode continuar jogando sozinho enquanto tentamos reconectar. Os outros carrinhos ficarão parados nesta tela, sem colisões com o seu.'+
            (this.modoAnterior==='servidor'?' Seu programa foi interrompido. No modo solo, pressione Enter para executá-lo no navegador.':''),
            [['Jogar sozinho',()=>{this.iniciaSolo();this.avaliaRetorno();}],['Continuar tentando',()=>this.fechaDialogo()]]);
    }
    ofereceOcupado() {
        this.ocupado=false; this.ofereceuSolo=true;
        this.modal('ocupado','Carrinho ocupado',
            'Seu carrinho está sendo usado em outra tela. Você pode continuar sozinho aqui ou escolher outro carrinho em uma nova aba. Sua programação nesta tela será preservada.',
            [['Continuar sozinho',()=>{this.preferiuSolo=true;this.iniciaSolo();}],
             ['Escolher outro carrinho',()=>{this.preferiuSolo=true;this.iniciaSolo();window.open('./index.html','_blank','noopener');}]]);
    }
    atualiza() {
        if (this.estado==='encerrado') return;
        this.painel.hidden=!['espera','solo'].includes(this.estado) && !this.entrando;
        this.acao.hidden=true;
        let text='';
        if (this.entrando) text='Confirmando retorno ao jogo…';
        else if (this.estado==='espera') {
            const segundos=Math.max(0,Math.ceil((this.fimEspera-Date.now())/1000));
            text=segundos ? `Conexão interrompida. Tentando reconectar… ${segundos} s` : 'Ainda sem acesso ao grupo. Tentando reconectar…';
            if (!segundos) {
                this.avaliaRetorno();
                if (this.entrando) return;
                this.acao.textContent='Jogar sozinho';this.acao.hidden=false;
                if (!this.ofereceuSolo && !this.dialogo.open && !this.entrando) this.ofereceSolo();
            }
        } else if (this.estado==='solo') {
            text=this.disponivel?'Jogando sozinho · servidor disponível':'Jogando sozinho · tentando reconectar…';
            this.acao.textContent='Voltar ao grupo';this.acao.hidden=!this.disponivel;
        }
        if (this.texto.textContent!==text) this.texto.textContent=text;
    }
    modal(tipo,titulo,texto,acoes) {
        this.fechaDialogo(); this.tipoDialogo=tipo; this.focoAnterior=document.activeElement;
        document.getElementById('titulo_conexao').textContent=titulo;
        document.getElementById('mensagem_conexao').textContent=texto;
        const botoes=document.getElementById('botoes_conexao');botoes.replaceChildren();
        for (const [nome,acao] of acoes) {
            const button=document.createElement('button');button.type='button';button.textContent=nome;
            button.addEventListener('click',acao);botoes.append(button);
        }
        this.cancelar=acoes.at(-1)[1];
        this.dialogo.showModal(); botoes.firstElementChild.focus();
    }
    fechaDialogo() {
        if (this.dialogo.open) {this.dialogo.close();this.focoAnterior?.focus({preventScroll:true});}
        this.tipoDialogo=null;this.cancelar=null;
    }
    fecha() {
        clearInterval(this.timer);this.fechaDialogo();this.estado='encerrado';this.painel.hidden=true;
    }
}
