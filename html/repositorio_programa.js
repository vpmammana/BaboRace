import {localLer,localGravar,localAtualizar} from './cliente_rpc.js';
export class RepositorioPrograma {
    constructor(rpc,status){this.rpc=rpc;this.status=status;this.doc=null;this.busy=null;this.timer=null;}
    chave(maze){return `rascunhos:${this.rpc.visitante}:${maze}`;}
    async guardar(doc=this.doc){
        if(!doc)return;
        doc.localId ||= crypto.randomUUID();doc.geracao ||= 0;doc.atualizado=Date.now();
        const key=this.chave(doc.labirinto_id);
        await localGravar('doc:'+doc.localId,structuredClone(doc));await localAtualizar(key,old=>[...new Set([...(old||[]),doc.localId])]);
        if(this.doc===doc){await localGravar('atual:'+this.rpc.visitante+':'+doc.labirinto_id,doc.localId);
            sessionStorage.setItem('baborace.doc:'+doc.labirinto_id,doc.localId);}
    }
    async locais(maze){const ids=await localLer(this.chave(maze))||[];return (await Promise.all(ids.map(id=>localLer('doc:'+id)))).filter(Boolean).sort((a,b)=>b.atualizado-a.atualizado);}
    async carregar(maze){
        if(this.doc)await this.guardar();
        const session=sessionStorage.getItem('baborace.doc:'+maze);
        const current=session||await localLer('atual:'+this.rpc.visitante+':'+maze);
        let doc=current?await localLer('doc:'+current):null;
        if(!doc?.dirty&&!doc?.pending&&!doc?.conflict&&this.rpc.aberto){
            const server=await this.rpc.pedir('biblioteca','atual',{labirinto_id:maze});
            if(server)doc={...server,localId:doc?.localId||crypto.randomUUID(),dirty:false,geracao:0};
        }
        if(!doc)doc=this.vazio(maze);
        // Distinct tabs keep distinct local recovery records, even when editing the same SQL draft.
        if(!session)doc={...doc,localId:crypto.randomUUID()};
        this.doc=doc;await this.guardar();this.situacao();this.agendar();return doc;
    }
    vazio(maze){return {id:null,labirinto_id:maze,titulo:'Meu programa',comentario:'',estado:'rascunho',revisao:1,blocos:[],variaveis:[],dirty:true,geracao:0,localId:crypto.randomUUID(),criarOperacao:crypto.randomUUID()};}
    async novo(maze,source=null){
        if(this.doc)await this.guardar();
        const doc=this.vazio(maze);
        if(source)Object.assign(doc,{titulo:source.titulo,comentario:source.comentario||'',blocos:structuredClone(source.blocos),variaveis:structuredClone(source.variaveis),origem_id:source.id});
        this.doc=doc;await this.guardar();this.situacao();this.agendar();return doc;
    }
    async recuperar(local){
        if(this.doc)await this.guardar();this.doc=structuredClone(local);await this.guardar();this.situacao();this.agendar();return this.doc;
    }
    async resolverConflito(){
        const old=this.doc;await this.guardar(old);
        this.doc={...structuredClone(old),id:null,revisao:1,estado:'rascunho',numero:null,origem_id:old.origem_id||null,
            localId:crypto.randomUUID(),criarOperacao:crypto.randomUUID(),dirty:true,pending:null,conflict:false,pubOperacao:null};
        await this.guardar();this.situacao();this.agendar();return this.doc;
    }
    mudou(){
        if(!this.doc)return;
        if(this.doc.estado==='publicado'){
            this.doc.origem_id=this.doc.id;this.doc.id=null;this.doc.estado='rascunho';this.doc.numero=null;this.doc.revisao=1;
            this.doc.criarOperacao=crypto.randomUUID();this.doc.pubOperacao=null;this.doc.localId=crypto.randomUUID();
        }
        this.doc.dirty=true;this.doc.geracao=(this.doc.geracao||0)+1;
        this.guardar().catch(()=>this.status('Não foi possível guardar no navegador. Mantenha a página aberta.'));
        this.situacao();this.agendar();
    }
    agendar(){clearTimeout(this.timer);this.timer=setTimeout(()=>this.salvar().catch(e=>this.situacao(e.message)),650);}
    situacao(message){
        if(!this.doc)return;
        const d=this.doc;
        this.status(message||(d.conflict?'Conflito com outra aba. Sua edição está guardada aqui.':d.pubOperacao?'Aguardando confirmação da publicação. Seu programa está guardado neste navegador.':d.estado==='publicado'?`Versão ${d.numero} publicada. Edições criarão outro rascunho.`:
            d.dirty||d.pending?(this.rpc.aberto?'Salvando alterações…':'Salvo neste navegador · aguardando conexão'):'Rascunho salvo no servidor'),!!d.conflict);
    }
    async salvar(){
        if(this.busy){await this.busy;if(this.doc?.dirty&&!this.doc.conflict&&this.rpc.aberto)return this.salvar();return;}
        const d=this.doc;if(!d||d.conflict||!this.rpc.aberto||d.estado==='publicado')return;
        this.busy=this.enviar(d);
        try{await this.busy;}finally{this.busy=null;this.situacao();}
    }
    async enviar(d){
        try{
            if(d.pubOperacao){await this.confirmarPublicacao(d);if(d.estado==='publicado')return;}
            if(!d.id){
                d.criarOperacao ||= crypto.randomUUID();await this.guardar(d);
                const created=await this.rpc.pedir('biblioteca','criar',{labirinto_id:d.labirinto_id,operacao:d.criarOperacao,origem_id:d.origem_id||null});
                d.id=created.id;d.programa_id=created.programa_id;d.revisao=created.revisao;await this.guardar(d);
            }
            for(let count=0;count<4&&(d.dirty||d.pending);count++){
                if(!d.pending){
                    const ast=window.BaboPrograma.validaPrograma(d.blocos,d.variaveis);
                    d.pending={id:d.id,revisao:d.revisao,operacao:crypto.randomUUID(),titulo:d.titulo,
                        ...(Object.hasOwn(d,'comentario')?{comentario:d.comentario}:{}),...ast,geracao:d.geracao};
                    await this.guardar(d);
                }
                const pending=d.pending,ack=await this.rpc.pedir('biblioteca','salvar',pending);
                d.revisao=ack.revisao;d.comentario??=ack.comentario||'';d.pending=null;d.dirty=d.geracao!==pending.geracao;await this.guardar(d);
            }
            if(d.dirty&&this.doc===d)this.agendar();
        }catch(e){
            if(e.codigo==='conflito'){d.conflict=true;await this.guardar(d);}
            else if(e.codigo==='invalido'&&d.pending){d.pending=null;await this.guardar(d);}
            throw e;
        }
    }
    async publicar(){
        // Confirmed metadata must survive an immediate reload even when the
        // network is already unavailable and publishing cannot begin.
        await this.guardar();
        if(!this.rpc.aberto)throw Error('Conecte-se para gravar e publicar. Seu rascunho continua disponível offline.');
        await this.salvar();const d=this.doc;
        if(d.conflict||d.dirty||d.pending)throw Error('Resolva a gravação do rascunho antes de publicar.');
        if(d.estado==='publicado')return d;
        d.pubOperacao ||= crypto.randomUUID();d.pubRevisao=d.revisao;d.pubGeracao=d.geracao;await this.guardar();
        await this.confirmarPublicacao(d);this.situacao();return d;
    }
    async confirmarPublicacao(d){
        try{
            const result=await this.rpc.pedir('biblioteca','publicar',{id:d.id,revisao:d.pubRevisao,operacao:d.pubOperacao});
            if(d.geracao!==d.pubGeracao){
                // Publication succeeded while its acknowledgement was lost. Later edits belong to a fresh draft.
                Object.assign(d,{origem_id:result.id,id:null,estado:'rascunho',numero:null,revisao:1,criarOperacao:crypto.randomUUID(),dirty:true,pending:null});
            }else Object.assign(d,{estado:result.estado,numero:result.numero,revisao:result.revisao,dirty:false});
            d.pubOperacao=null;d.pubRevisao=null;d.pubGeracao=null;await this.guardar(d);
        }catch(e){
            if(e.codigo==='conflito'||e.codigo==='invalido'){d.pubOperacao=null;d.conflict=true;await this.guardar(d);}
            throw e;
        }
    }
}
