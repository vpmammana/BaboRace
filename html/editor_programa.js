import {elemento,criarBloco,criarTemplate} from './programa_visual.js';
import {campoValor,fecharOpcoes} from './campo_valor.js';
import {DebugCabecalho} from './debug_cabecalho.js';
export {cores,elemento} from './programa_visual.js';
const $=id=>document.getElementById(id);
const {BLOCOS,LACOS,CONDICIONAIS,PARAMETROS,VARIAVEIS_SISTEMA,ALVOS_CONTATO,catalogoAlvosContato,nomeAlvoContato}=window.BaboPrograma;
const decimaisDebug=new Intl.NumberFormat('pt-BR',{useGrouping:false,minimumFractionDigits:2,maximumFractionDigits:2});
const inteiroDebug=new Intl.NumberFormat('pt-BR',{useGrouping:false,maximumFractionDigits:0});
function mostrarValorDebug(out,value,inteiro=false){
    let text=Number.isFinite(value)?(inteiro?inteiroDebug:decimaisDebug).format(value):'—';
    if(text==='-0,00')text='0,00';
    if(out.textContent!==text)out.textContent=text;
    const title=Number.isFinite(value)?String(value):'Aguardando dados do carrinho';if(out.title!==title)out.title=title;
}
export class EditorPrograma {
    constructor({mudou,executar,perguntar,avisar}) {
        this.mudou=mudou;this.executar=executar;this.perguntar=perguntar;this.avisar=avisar;
        this.tipos=Object.keys(window.BaboPrograma.TIPOS);this.selecao=0;this.foco='comandos';this.cursor={pai:0,indice:0};this.valores={};this.catalogoAlvos=[];
        this.revisaoConfiguracao=0;this.configurar({cor_da_instancia_do_comando:true,revisao:0});
        for(const tipo of this.tipos){const b=criarTemplate(tipo);
            b.onclick=()=>{this.selecao=this.tipos.indexOf(tipo);this.inserir(tipo);};$('comandos').append(b);}
        this.barra=new DebugCabecalho(()=>{
            const tinhaFoco=$('comandos').contains(document.activeElement);
            if(this.foco==='comandos'){this.foco='programa';this.focoVisual();}
            if(tinhaFoco)$('programa').focus({preventScroll:true});
        });
        $('mostrar_variaveis').onclick=()=>{
            if(!this.doc||$('painel_programa').inert)return;
            fecharOpcoes();$('aviso_variaveis').hidden=true;$('variaveis').showModal();$('mostrar_variaveis').setAttribute('aria-expanded','true');
        };
        $('fechar_variaveis').onclick=()=>$('variaveis').close();
        $('variaveis').addEventListener('close',()=>{$('mostrar_variaveis').setAttribute('aria-expanded','false');$('mostrar_variaveis').focus({preventScroll:true});});
        $('criar_variavel').onclick=()=>this.criarVariavel();
        $('titulo_programa').oninput=()=>{if(this.doc){this.doc.titulo=$('titulo_programa').value;this.mudou();}};
        $('comandos').onfocus=()=>{this.foco='comandos';this.focoVisual();};
        $('programa').onfocus=()=>{this.foco='programa';this.focoVisual();};
        for(const type of ['wheel','touchstart','pointerdown','keydown'])
            $('painel_programa').addEventListener(type,()=>this.cancelarRolagem(),{passive:true});
        document.addEventListener('keydown',e=>this.tecla(e));
    }
    configurar(config){
        if(typeof config?.cor_da_instancia_do_comando!=='boolean'||!Number.isSafeInteger(config.revisao)||config.revisao<this.revisaoConfiguracao)return false;
        this.revisaoConfiguracao=config.revisao;
        for(const root of document.querySelectorAll('.programa_visual'))root.dataset.corDaInstanciaDoComando=String(config.cor_da_instancia_do_comando);
        return true;
    }
    carregar(doc){this.doc=doc;this.cursor={pai:0,indice:0};this.valores={};$('titulo_programa').value=doc.titulo;this.renderizar();}
    contextoLabirinto(labirinto,carro){this.catalogoAlvos=catalogoAlvosContato(labirinto);this.carro=carro;if(this.doc)this.renderizar();}
    todos(list=this.doc?.blocos||[]){return list.flatMap(n=>[n,...this.todos(n.blocos||[])]);}
    lista(id=this.cursor.pai){return id?this.todos().find(n=>n.id===id)?.blocos:this.doc.blocos;}
    localiza(id,list=this.doc.blocos,pai=0){for(let indice=0;indice<list.length;indice++){if(list[indice].id===id)return {pai,indice};if(list[indice].blocos){const f=this.localiza(id,list[indice].blocos,list[indice].id);if(f)return f;}}return null;}
    focoVisual(){
        $('comandos').dataset.foco=String(this.foco==='comandos');$('programa').dataset.foco=String(this.foco==='programa');
        for(const b of $('comandos').children)b.setAttribute('aria-pressed',String(b.dataset.tipo===this.tipos[this.selecao]));
    }
    selecionar(pai,indice,focus=false){this.cursor={pai,indice};this.foco='programa';this.renderizar();if(focus)$('programa').focus({preventScroll:true});$('programa').querySelector('.inserir.atual')?.scrollIntoView({block:'nearest',inline:'nearest'});}
    async criarVariavel(){
        if(!this.doc)return;
        const nome=await this.perguntar('Criar variável','Escolha um nome. O chip mostrará o valor durante a execução, sem permitir editá-lo.',{entrada:'Nome da variável'});
        if(typeof nome!=='string')return;
        const v={chave:crypto.randomUUID(),nome:nome.trim()};
        // A declaration must be creatable while a command is still incomplete:
        // the new variable may be exactly what the user needs to fill that field.
        try{window.BaboPrograma.validaPrograma([],[...this.doc.variaveis,v]);}
        catch(e){this.avisar(e.message);return;}
        this.doc.variaveis.push(v);this.mudou();this.renderizar();$('aviso_variaveis').hidden=true;
    }
    inserir(tipo){
        if(!this.doc||$('painel_programa').inert)return;
        if(this.todos().length>=256){this.avisar('Use no máximo 256 comandos.');return;}
        if(['definir','incrementar','multiplicar','inteiro','distancia_parede'].includes(tipo)&&!this.doc.variaveis.length&&
            !(tipo==='definir'&&Object.values(VARIAVEIS_SISTEMA).some(v=>v.definivel))){this.avisar('Crie uma variável antes de inserir este comando.');return;}
        if(tipo==='sair_laco'){
            let pai=this.cursor.pai;
            while(pai&&!LACOS.includes(this.todos().find(n=>n.id===pai)?.tipo))pai=this.localiza(pai)?.pai;
            if(!pai){this.avisar('Insira Saia do laço dentro de Repete, Loop (Sempre) ou Repita até, inclusive dentro de outros blocos desse laço.');return;}
        }
        const n={id:Math.max(0,...this.todos().map(x=>x.id))+1,tipo};
        if(PARAMETROS[tipo].includes('valor'))n.valor=['repeticao','delay','incrementar'].includes(tipo)?1:['definir','inteiro'].includes(tipo)?0:tipo==='multiplicar'?2:10;
        if(CONDICIONAIS.includes(tipo)){n.esquerda=this.doc.variaveis.length?{variavel:this.doc.variaveis[0].chave}:0;n.direita=0;}
        if(tipo==='se_tocar')n.alvo={tipo:'qualquer'};
        if(tipo==='mostrar_texto')n.texto='';
        if(tipo==='distancia_parede')n.direcao='direita';
        if(BLOCOS.includes(tipo))n.blocos=[];
        if(['definir','incrementar','multiplicar','inteiro','distancia_parede'].includes(tipo))n.destino=this.doc.variaveis[0]?.chave||
            {sistema:Object.keys(VARIAVEIS_SISTEMA).find(codigo=>VARIAVEIS_SISTEMA[codigo].definivel)};
        const list=this.lista();if(!list){this.cursor={pai:0,indice:0};return this.inserir(tipo);}
        list.splice(this.cursor.indice,0,n);this.cursor.indice++;this.mudou();this.renderizar();
        $('programa').querySelector('.inserir.atual')?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    async confirmarExclusao(doc,texto,existe){
        if(this.confirmandoExclusao||this.doc!==doc||$('painel_programa').inert)return false;
        this.confirmandoExclusao=true;fecharOpcoes();
        const valido=()=>this.doc===doc&&!$('painel_programa').inert&&existe();
        try{return !!await this.perguntar('Quer mesmo apagar?',texto,{
            botoes:[{rotulo:'Cancelar',valor:false},{rotulo:'Apagar',valor:true}],valido
        })&&valido();}finally{this.confirmandoExclusao=false;}
    }
    async apagar(id){
        const doc=this.doc,n=this.todos().find(x=>x.id===id);if(!doc||!n)return;
        const texto=`O comando “${window.BaboPrograma.TIPOS[n.tipo]}” será apagado.`+(n.blocos?.length?' Todos os comandos dentro dele também serão apagados.':'');
        if(!await this.confirmarExclusao(doc,texto,()=>this.todos().includes(n)))return;
        const where=this.localiza(id);if(!where)return;
        this.lista(where.pai).splice(where.indice,1);
        if(!this.lista())this.cursor=where;
        else if(this.cursor.pai===where.pai&&this.cursor.indice>where.indice)this.cursor.indice--;
        this.foco='programa';this.mudou();this.renderizar();$('programa').focus({preventScroll:true});
    }
    async apagarVariavel(chave){
        const doc=this.doc,v=doc?.variaveis.find(x=>x.chave===chave);if(!v)return;
        const emUso=()=>this.todos().some(n=>n.destino===chave||PARAMETROS[n.tipo].some(p=>n[p]?.variavel===chave));
        const avisarUso=()=>this.avisar('Esta variável está em uso. Apague ou altere os comandos que a utilizam.');
        if(emUso()){avisarUso();return;}
        if(!await this.confirmarExclusao(doc,`A variável “${v.nome}” será apagada.`,()=>doc.variaveis.includes(v)))return;
        if(emUso()){avisarUso();return;}
        doc.variaveis=doc.variaveis.filter(x=>x!==v);this.mudou();this.renderizar();$('criar_variavel').focus({preventScroll:true});
    }
    atualizarExecucao(ativo){if(!ativo)this.cancelarRolagem();this.barra.executar(ativo);}
    cancelarRolagem(){cancelAnimationFrame(this.rolagemQuadro);this.rolagemQuadro=null;}
    acompanharExecucao(id){
        const comando=$('comando_'+id),painel=$('painel_programa');
        if(!comando||$('tela_jogo').hidden)return;
        this.cancelarRolagem();
        // Follow the tab and its own fields, never the entire contents of a loop.
        const area=painel.getBoundingClientRect(),linha=comando.querySelector(':scope > .corpo_bloco > .linha_bloco');
        const topo=Math.max(0,area.top+painel.clientTop),baixo=Math.min(innerHeight,area.top+painel.clientTop+painel.clientHeight);
        const inicio=comando.getBoundingClientRect().top,margem=8;
        const fim=Math.min((linha||comando).getBoundingClientRect().bottom+8,inicio+Math.max(1,baixo-topo-2*margem));
        const delta=inicio<topo?inicio-topo-margem:fim>baixo?fim-baixo+margem:0;
        if(!delta)return;
        const de=painel.scrollTop,para=Math.max(0,Math.min(painel.scrollHeight-painel.clientHeight,de+delta));
        if(Math.abs(para-de)<1)return;
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){painel.scrollTop=para;return;}
        // Finish before the next 300 ms instruction, including long loop returns.
        const inicioAnimacao=performance.now(),doc=this.doc;
        const animar=agora=>{
            if(this.doc!==doc||!comando.isConnected||$('tela_jogo').hidden){this.rolagemQuadro=null;return;}
            const t=Math.max(0,Math.min(1,(agora-inicioAnimacao)/220));
            painel.scrollTop=de+(para-de)*(1-(1-t)**3);
            this.rolagemQuadro=t<1?requestAnimationFrame(animar):null;
        };
        this.rolagemQuadro=requestAnimationFrame(animar);
    }
    atualizarValores(values){
        this.valores=values||{};
        for(const out of document.querySelectorAll('#chips output[data-chave],#chips_execucao output[data-chave]')){
            mostrarValorDebug(out,this.valores[out.dataset.chave]??0);
        }
    }
    atualizarPosicao(posicao){
        this.posicao=posicao;
        for(const out of document.querySelectorAll('#chips output[data-sistema],#chips_execucao output[data-sistema]')){
            const sistema=VARIAVEIS_SISTEMA[out.dataset.sistema],value=posicao?.[sistema.campo];
            mostrarValorDebug(out,value,!!sistema.inteira);
        }
    }
    dropdownVariavel(selected,label,change,tipo){
        const select=elemento('select',undefined,{'aria-label':label});
        for(const v of this.doc.variaveis){const option=elemento('option',v.nome,{value:v.chave});option.selected=v.chave===selected;select.append(option);}
        if(tipo==='definir'){
            const group=elemento('optgroup',undefined,{label:'Variáveis do carrinho'});
            for(const [codigo,v] of Object.entries(VARIAVEIS_SISTEMA).filter(([,v])=>v.definivel)){
                const option=elemento('option',v.nome+' (carrinho)',{value:'sistema:'+codigo,title:v.descricao});option.selected=codigo===selected?.sistema;group.append(option);
            }
            if(group.children.length)select.append(group);
        }
        select.onchange=()=>change(select.value.startsWith('sistema:')?{sistema:select.value.slice(8)}:select.value);return select;
    }
    dropdownContato(n){
        const select=elemento('select',undefined,{class:'alvo_contato','aria-label':'Alvo de Se tocar',
            title:'Verifica os contatos do seu carrinho ao chegar a este bloco, incluindo toques rápidos desde a última verificação.'});
        const selected=n.alvo.tipo+(n.alvo.id!==undefined?':'+n.alvo.id:'');
        const categorias=elemento('optgroup',undefined,{label:'Categorias'});
        for(const [tipo,nome] of Object.entries(ALVOS_CONTATO)){
            const option=elemento('option',nome,{value:tipo});option.selected=tipo===selected;categorias.append(option);
        }
        select.append(categorias);
        for(const [tipo,label] of [['objeto','Objetos deste labirinto'],['carrinho','Carrinhos deste labirinto']]){
            const group=elemento('optgroup',undefined,{label});
            for(const alvo of this.catalogoAlvos.filter(a=>a.tipo===tipo)){
                const proprio=tipo==='carrinho'&&alvo.id===this.carro,value=tipo+':'+alvo.id;
                const option=elemento('option',alvo.nome+(proprio?' (seu carrinho)':''),{value,
                    title:proprio?'Seu carrinho não toca em si mesmo.':`Posição inicial: X ${alvo.x}, Y ${alvo.y}`});
                option.selected=value===selected;group.append(option);
            }
            if(group.children.length)select.append(group);
        }
        if(![...select.options].some(o=>o.value===selected)){
            const missing=elemento('option',nomeAlvoContato(n.alvo),{value:selected});missing.disabled=true;missing.selected=true;select.append(missing);
        }
        select.onchange=()=>{const [tipo,id]=select.value.split(':');n.alvo=id?{tipo,id:Number(id)}:{tipo};this.mudou();};
        return select;
    }
    dropdownComparacao(n){
        const select=elemento('select',undefined,{id:'comparacao_'+n.id,'aria-label':'Tipo de comparação'});
        for(const [operador,nome] of Object.entries(window.BaboPrograma.COMPARACOES)){
            const option=elemento('option',operador,{value:operador,title:nome,'aria-label':nome});option.selected=operador===(n.operador||'=');select.append(option);
        }
        select.onchange=()=>{if(select.value==='=')delete n.operador;else n.operador=select.value;this.mudou();};return select;
    }
    dropdownSinal(n){
        const select=elemento('select',undefined,{id:'sinal_'+n.id,'aria-label':'Sinal do incremento'});
        const mostrar=window.BaboPrograma.apresentacaoIncremento(n);
        for(const [sinal,nome] of Object.entries(window.BaboPrograma.SINAIS_INCREMENTO)){
            const option=elemento('option',sinal==='-'?'−':'+',{value:sinal,title:nome,'aria-label':nome});option.selected=sinal===mostrar.sinal;select.append(option);
        }
        select.onchange=()=>{
            if(typeof n.valor==='number')n.valor=Math.abs(n.valor);
            if(select.value==='-')n.sinal='-';else delete n.sinal;
            this.mudou();
        };return select;
    }
    dropdownDirecao(n){
        const select=elemento('select',undefined,{id:'direcao_'+n.id,'aria-label':'Direção da parede',title:'Direções fixas do mapa; distância a partir da borda física do carrinho.'});
        for(const [codigo,d] of Object.entries(window.BaboPrograma.DIRECOES_PAREDE)){
            const option=elemento('option',d.nome,{value:codigo});option.selected=codigo===n.direcao;select.append(option);
        }
        select.onchange=()=>{n.direcao=select.value;this.mudou();};return select;
    }
    renderizar(){
        this.cancelarRolagem();
        if(!this.doc)return;
        fecharOpcoes();
        const active=document.activeElement?.id;
        for(const id of ['chips','chips_execucao']){
            const root=$(id);root.replaceChildren();
            for(const [codigo,v] of Object.entries(VARIAVEIS_SISTEMA)){
                const chip=elemento('span',undefined,{class:'chip chip_sistema',title:v.descricao});
                chip.append(elemento('span',v.nome),elemento('output','—',{'data-sistema':codigo,'aria-label':`Valor de ${v.nome}`,'aria-live':'off'}));root.append(chip);
            }
            for(const v of this.doc.variaveis){
                const chip=elemento('span',undefined,{class:'chip'});chip.append(elemento('span',v.nome));
                chip.append(elemento('output','—',{'data-chave':v.chave,'aria-label':`Valor de ${v.nome}`,'aria-live':'off'}));
                if(id==='chips'){
                    const del=elemento('button','×',{'aria-label':`Excluir variável ${v.nome}`});
                    del.onclick=()=>this.apagarVariavel(v.chave);chip.append(del);
                }
                root.append(chip);
            }
        }
        this.atualizarValores(this.valores);this.atualizarPosicao(this.posicao);this.barra.observarChips();
        const visit=(list,pai,repeticoes=0)=>{
            const ol=elemento('ol',undefined,{class:'sequencia_programa'});
            for(let i=0;i<=list.length;i++){
                const atual=this.cursor.pai===pai&&this.cursor.indice===i;
                const marker=elemento('button','+',{
                    class:'inserir'+(atual?' atual':''),'aria-label':`${atual?'Inserir aqui':'Inserir'} na posição ${i+1}`,'aria-pressed':String(atual),title:'Inserir aqui','data-pai':pai,'data-indice':i});
                marker.onclick=()=>this.selecionar(pai,i,true);const slot=elemento('li',undefined,{class:'ponto_insercao'});slot.append(marker);ol.append(slot);
                if(i===list.length)break;
                const n=list[i],{bloco:li,corpo,linha:line,nivelFilhos}=criarBloco(n,repeticoes,'comando_'+n.id);
                if(n.tipo==='distancia_parede')line.append(this.dropdownDirecao(n),elemento('span','→'));
                if(n.destino)line.append(this.dropdownVariavel(n.destino,'Variável de destino',value=>{n.destino=value;this.mudou();},n.tipo));
                if(n.tipo==='multiplicar')line.append(elemento('span','por'));
                if(n.tipo==='inteiro')line.append(elemento('span','de'));
                const sinal=n.tipo==='incrementar'?this.dropdownSinal(n):null;
                if(sinal)line.append(sinal);
                if(n.tipo==='se_tocar')line.append(this.dropdownContato(n),elemento('span','então'));
                if(n.tipo==='mostrar_texto'){
                    const input=elemento('input',undefined,{type:'text',class:'texto_comando',id:'texto_'+n.id,
                        maxlength:'120',size:'20','aria-label':'Texto acima do carrinho',placeholder:'Digite a mensagem',
                        title:'Até 120 caracteres. Deixe vazio para apagar a mensagem.'});
                    input.value=n.texto;
                    input.oninput=()=>{n.texto=input.value;this.mudou();};line.append(input);
                }
                for(const parametro of PARAMETROS[n.tipo]){
                    if(parametro==='direita')line.append(this.dropdownComparacao(n));
                    const label=CONDICIONAIS.includes(n.tipo)?(parametro==='esquerda'?'Lado esquerdo da condição':'Lado direito da condição'):n.tipo==='multiplicar'?'Multiplicador':`Valor de ${window.BaboPrograma.TIPOS[n.tipo]}`;
                    line.append(campoValor({id:parametro+'_'+n.id,label,valor:sinal?window.BaboPrograma.apresentacaoIncremento(n).valor:n[parametro],
                        semSinal:!!sinal,variaveis:this.doc.variaveis,mudar:value=>{
                            n[parametro]=value;
                            if(sinal){if(sinal.value==='-')n.sinal='-';else delete n.sinal;}
                            this.mudou();
                        }}));
                }
                if(n.tipo==='se')line.append(elemento('span','então'));
                if(n.tipo==='repeticao')line.append(elemento('span','vezes'));
                const del=elemento('button','×',{'aria-label':`Apagar ${window.BaboPrograma.TIPOS[n.tipo]}`});del.onclick=()=>this.apagar(n.id);line.append(del);
                if(n.blocos)corpo.append(visit(n.blocos,n.id,nivelFilhos));ol.append(li);
            }return ol;
        };
        $('programa').replaceChildren(visit(this.doc.blocos,0));this.focoVisual();
        if(active&&$(active))$(active).focus({preventScroll:true});
    }
    tecla(e){
        if(!this.doc||$('painel_programa').inert||$('tela_jogo').hidden||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
        const edit=e.target.closest('input,select,textarea,[contenteditable=true]');
        if(edit){
            if(e.key==='ArrowDown'&&edit.classList.contains('valor_comando')&&$('programa').contains(edit)){
                e.preventDefault();
                const bloco=edit.closest('.bloco'),where=bloco&&this.localiza(Number(bloco.id.slice('comando_'.length)));
                if(where)this.selecionar(where.pai,where.indice+1,true);
            }else if(e.key==='Enter'&&edit.classList.contains('valor_comando')){e.preventDefault();if(!e.repeat)this.executar();}
            return;
        }
        if(e.target.closest('#programa button,#chips button,#acoes_jogo button')&&['Enter',' '].includes(e.key))return;
        const key=e.key.toLowerCase();
        if(key===' '){e.preventDefault();this.foco=this.foco==='comandos'||!this.barra.comandosVisiveis?'programa':'comandos';$(this.foco).focus({preventScroll:true});this.focoVisual();return;}
        if(key==='enter'){
            if(e.target.closest('button')&&!e.target.closest('#comandos,#programa'))return;
            e.preventDefault();if(!e.repeat)this.executar();return;
        }
        if(['a','d','s','w'].includes(key)){
            e.preventDefault();if(!this.barra.comandosVisiveis)return;this.foco='comandos';
            if(key==='a')this.selecao=Math.max(0,this.selecao-1);
            if(key==='d')this.selecao=Math.min(this.tipos.length-1,this.selecao+1);
            if(key==='s'&&!e.repeat)this.inserir(this.tipos[this.selecao]);
            this.focoVisual();$('comandos').children[this.selecao]?.scrollIntoView({block:'nearest',inline:'nearest'});return;
        }
        if(['arrowup','arrowdown','arrowleft','arrowright','delete'].includes(key)){
            if(e.target.closest('#chips_execucao')&&['arrowleft','arrowright'].includes(key))return;
            e.preventDefault();this.foco='programa';const list=this.lista();if(!list)return;
            if(key==='arrowup')this.cursor.indice=Math.max(0,this.cursor.indice-1);
            if(key==='arrowdown')this.cursor.indice=Math.min(list.length,this.cursor.indice+1);
            if(key==='arrowleft'&&this.cursor.pai)this.cursor=this.localiza(this.cursor.pai)||{pai:0,indice:0};
            if(key==='arrowright'){
                const n=list[this.cursor.indice];
                if(n?.blocos)this.cursor={pai:n.id,indice:0};
                else if(n){($('valor_'+n.id)||$('texto_'+n.id))?.focus();return;}
            }
            if(key==='delete'&&list[this.cursor.indice]){this.apagar(list[this.cursor.indice].id);return;}
            this.selecionar(this.cursor.pai,this.cursor.indice,true);
        }
    }
}
