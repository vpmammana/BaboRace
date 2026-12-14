import {elemento,mostrarPrograma} from './programa_visual.js';
const $=id=>document.getElementById(id);
export class BibliotecaProgramas {
    constructor({rpc,repo,carregar,avisar}){
        Object.assign(this,{rpc,repo,carregar,avisar});this.geracao=0;this.ativos=0;this.fila=[];
        $('fechar_biblioteca').onclick=()=>$('biblioteca').close();
        $('mais_programas').onclick=()=>this.abrir(this.maze,false);
        $('biblioteca').addEventListener('close',()=>{if(!$('biblioteca').open){this.geracao++;this.fila=[];}});
    }
    vigente(g){return g===this.geracao&&$('biblioteca').open;}
    async abrir(maze,reset=true){
        if(!maze)return;
        if(!reset&&this.listando===this.geracao)return;
        if(reset){this.geracao++;this.maze={id:maze.id,nome:maze.nome};this.offset=0;this.vistos=new Set();this.locaisNoServidor=new Set();this.fila=[];this.pendentes=0;this.mais=false;
            this.catalogoAlvos=window.BaboPrograma.catalogoAlvosContato(maze);
            this.mensagem=elemento('p','Carregando programas…',{class:'estado_biblioteca'});$('lista_programas').replaceChildren(this.mensagem);}
        const g=this.geracao;this.listando=g;$('mais_programas').disabled=true;$('mais_programas').hidden=true;
        $('biblioteca_labirinto').textContent=this.maze.nome;
        if(!$('biblioteca').open)$('biblioteca').showModal();
        try{
            if(reset){
                const locais=await this.repo.locais(this.maze.id);if(!this.vigente(g))return;
                const sincronizados=new Set();
                for(const d of locais){
                    if(this.rpc.aberto&&!d.dirty&&!d.pending&&!d.conflict)continue;
                    if(!d.dirty&&!d.pending&&!d.conflict&&d.id){if(sincronizados.has(d.id))continue;sincronizados.add(d.id);}
                    if(d.id&&!d.conflict)this.locaisNoServidor.add(Number(d.id));
                    this.cartao(d,g,true);
                }
            }
            if(!this.rpc.aberto){$('lista_programas').append(elemento('p','Sem conexão: mostrando os programas guardados neste navegador.'));return;}
            const rows=await this.rpc.pedir('biblioteca','listar',{labirinto_id:this.maze.id,offset:this.offset});
            if(!this.vigente(g))return;
            this.offset+=rows.length;this.mais=rows.length===50;$('mais_programas').hidden=!this.mais;
            for(const row of rows)if(!this.locaisNoServidor.has(Number(row.id)))this.cartao(row,g);
        }catch(e){if(this.vigente(g))this.avisar(e.message);}
        finally{if(this.vigente(g)){this.listando=null;$('mais_programas').disabled=false;this.atualizarMensagem();}}
    }
    atualizarMensagem(){
        this.mensagem.hidden=!!$('lista_programas').querySelector('.publicacao:not([hidden])');
        this.mensagem.textContent=this.listando===this.geracao||this.pendentes?'Carregando programas…':this.mais?'Nenhum programa com comandos neste lote. Use Mais programas para continuar.':'Nenhum programa com comandos disponível. Monte seu programa no jogo; os rascunhos vazios não aparecem aqui.';
    }
    cartao(row,g,local=false){
        if(local&&row.estado==='rascunho'&&!row.blocos?.length)return;
        const key=local?'local:'+row.localId:'servidor:'+row.id;if(this.vistos.has(key))return;this.vistos.add(key);
        const article=elemento('article',undefined,{class:'publicacao','data-programa':key});
        if(!local){article.dataset.versao=row.id;article.hidden=row.estado==='rascunho';}
        const identidade=local?(row.conflict?'Edição local com conflito':'Rascunho neste navegador')+(row.id?' · #'+row.id:''):
            row.estado==='publicado'?`Publicação #${row.id} · versão ${row.numero}${row.origem_id?' · derivada de #'+row.origem_id:''}`:`Seu rascunho privado · #${row.id}`;
        article.append(elemento('h3',row.titulo),elemento('p',identidade,{class:'identidade_programa'}));
        const comentario=elemento('p',row.comentario||'',{class:'comentario_programa'});
        comentario.hidden=!row.comentario;article.append(comentario);
        if(local&&row.atualizado)article.append(elemento('p','Guardado em '+new Date(row.atualizado).toLocaleString('pt-BR'),{class:'resumo_programa'}));
        const resumo=elemento('p','Carregando prévia…',{class:'resumo_programa'}),preview=elemento('div',undefined,{class:'previa_programa programa_visual','aria-label':'Prévia de '+row.titulo});
        article.append(resumo,preview);
        const render=doc=>{
            if(doc.estado==='rascunho'&&!doc.blocos?.length){article.remove();return;}
            article.querySelector('h3').textContent=doc.titulo;
            comentario.textContent=doc.comentario||'';comentario.hidden=!doc.comentario;
            const n=mostrarPrograma(doc,preview,this.catalogoAlvos),automaticas=Object.keys(window.BaboPrograma.VARIAVEIS_SISTEMA).length,v=doc.variaveis.length+automaticas;
            resumo.textContent=`${n} ${n===1?'comando':'comandos'} · ${v} variáveis (${automaticas} do carrinho)`;preview.dataset.pronto='true';article.hidden=false;
        };
        if(local)render(row);
        else {this.pendentes++;this.fila.push(async()=>{
            try{const doc=await this.rpc.pedir('biblioteca','ler',{id:Number(row.id)});if(this.vigente(g)&&article.isConnected)render(doc);}
            catch{if(this.vigente(g)&&article.isConnected){article.hidden=false;resumo.textContent='Prévia indisponível. Você ainda pode tentar abrir o programa.';}}
            finally{if(this.vigente(g)){this.pendentes--;this.atualizarMensagem();}}
        });}
        if(row.estado==='publicado'&&!local)article.append(this.opinioes(row));
        const load=elemento('button',local?'Recuperar edição local':row.estado==='publicado'?'Carregar uma cópia':'Abrir rascunho',{class:'carregar_programa'});
        load.onclick=async()=>{
            if(this.carregando)return;this.carregando=true;load.disabled=true;
            try{
                const source=local?row:await this.rpc.pedir('biblioteca','ler',{id:Number(row.id)});
                if(this.vigente(g))await this.carregar(source,local,this.maze);
            }catch(e){this.avisar(e.message);}finally{this.carregando=false;load.disabled=false;}
        };
        article.append(load);$('lista_programas').append(article);this.atualizarMensagem();this.processarPrevias();
    }
    processarPrevias(){
        while(this.ativos<3&&this.fila.length){const task=this.fila.shift();this.ativos++;
            task().finally(()=>{this.ativos--;this.processarPrevias();});}
    }
    opinioes(row){
        const votes=elemento('div',undefined,{class:'opinioes','aria-label':'Opinar sobre o programa'});
        for(const [id,label,key] of [[1,'Funciona','funciona'],[2,'Não funciona','nao_funciona'],[3,'Funciona em parte','funciona_em_parte']]){
            const button=elemento('button',`${label} · ${row[key]}`,{'aria-pressed':String(Number(row.opiniao)===id),'data-opiniao':id});
            button.onclick=async()=>{try{
                const result=await this.rpc.pedir('biblioteca','opinar',{id:Number(row.id),opiniao:id});
                const counts=new Map(result.contagens.map(c=>[Number(c.tipo_id),Number(c.quantidade)]));
                for(const b of votes.children){const type=Number(b.dataset.opiniao);b.textContent=['','Funciona','Não funciona','Funciona em parte'][type]+' · '+(counts.get(type)||0);b.setAttribute('aria-pressed',String(type===id));}
            }catch(e){this.avisar(e.message);}};votes.append(button);
        }
        return votes;
    }
}
