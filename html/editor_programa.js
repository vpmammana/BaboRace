const $=id=>document.getElementById(id);
export const cores={Fx:'#f99a9a',Fy:'#f99a9a',va_para_x:'#9addb0',va_para_y:'#9addb0',freio:'#8ccce4',delay:'#e8edf5',repeticao:'#f0d572',loop:'#f0d572',definir:'#d3b4ee',incrementar:'#d3b4ee',multiplicar:'#d3b4ee'};
export function elemento(tag,text,attrs={}){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;}
export class EditorPrograma {
    constructor({mudou,executar,perguntar,avisar}) {
        this.mudou=mudou;this.executar=executar;this.perguntar=perguntar;this.avisar=avisar;
        this.tipos=Object.keys(window.BaboPrograma.TIPOS);this.selecao=0;this.foco='comandos';this.cursor={pai:0,indice:0};this.valores={};
        this.revisaoConfiguracao=0;this.configurar({cor_da_instancia_do_comando:true,revisao:0});
        for(const tipo of this.tipos){const b=elemento('button',window.BaboPrograma.TIPOS[tipo],{'data-tipo':tipo,'aria-pressed':'false'});b.style.background=cores[tipo];
            b.onclick=()=>{this.selecao=this.tipos.indexOf(tipo);this.inserir(tipo);};$('comandos').append(b);}
        $('criar_variavel').onclick=()=>this.criarVariavel();
        $('titulo_programa').oninput=()=>{if(this.doc){this.doc.titulo=$('titulo_programa').value;this.mudou();}};
        $('comandos').onfocus=()=>{this.foco='comandos';this.focoVisual();};
        $('programa').onfocus=()=>{this.foco='programa';this.focoVisual();};
        document.addEventListener('keydown',e=>this.tecla(e));
    }
    configurar(config){
        if(typeof config?.cor_da_instancia_do_comando!=='boolean'||!Number.isSafeInteger(config.revisao)||config.revisao<this.revisaoConfiguracao)return false;
        this.revisaoConfiguracao=config.revisao;
        $('programa').dataset.corDaInstanciaDoComando=String(config.cor_da_instancia_do_comando);
        return true;
    }
    carregar(doc){this.doc=doc;this.cursor={pai:0,indice:0};this.valores={};$('titulo_programa').value=doc.titulo;this.renderizar();}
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
        try{window.BaboPrograma.validaPrograma(this.doc.blocos,[...this.doc.variaveis,v]);}
        catch(e){this.avisar(e.message);return;}
        this.doc.variaveis.push(v);this.mudou();this.renderizar();
    }
    inserir(tipo){
        if(!this.doc||$('painel_programa').inert)return;
        if(this.todos().length>=256){this.avisar('Use no máximo 256 comandos.');return;}
        if(['definir','incrementar','multiplicar'].includes(tipo)&&!this.doc.variaveis.length){this.avisar('Crie uma variável antes de inserir este comando.');return;}
        const n={id:Math.max(0,...this.todos().map(x=>x.id))+1,tipo};
        if(tipo!=='loop')n.valor=['repeticao','delay','incrementar'].includes(tipo)?1:tipo==='definir'?0:tipo==='multiplicar'?2:10;
        if(['repeticao','loop'].includes(tipo))n.blocos=[];
        if(['definir','incrementar','multiplicar'].includes(tipo))n.destino=this.doc.variaveis[0].chave;
        const list=this.lista();if(!list){this.cursor={pai:0,indice:0};return this.inserir(tipo);}
        list.splice(this.cursor.indice,0,n);this.cursor.indice++;this.mudou();this.renderizar();
        $('programa').querySelector('.inserir.atual')?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    apagar(id){
        const where=this.localiza(id);if(!where)return;
        this.lista(where.pai).splice(where.indice,1);
        if(!this.lista())this.cursor=where;
        else if(this.cursor.pai===where.pai)this.cursor.indice=Math.min(this.cursor.indice,this.lista().length);
        this.mudou();this.renderizar();
    }
    atualizarValores(values){this.valores=values||{};for(const out of $('chips').querySelectorAll('output'))out.textContent=String(this.valores[out.dataset.chave]??0);}
    dropdownVariavel(selected,label,change){
        const select=elemento('select',undefined,{'aria-label':label});
        for(const v of this.doc.variaveis){const option=elemento('option',v.nome,{value:v.chave});option.selected=v.chave===selected;select.append(option);}
        select.onchange=()=>change(select.value);return select;
    }
    renderizar(){
        if(!this.doc)return;
        const active=document.activeElement?.id;
        $('chips').replaceChildren();
        for(const v of this.doc.variaveis){
            const chip=elemento('span',undefined,{class:'chip'});chip.append(elemento('span',v.nome));
            chip.append(elemento('output',String(this.valores[v.chave]??0),{'data-chave':v.chave,'aria-label':`Valor de ${v.nome}`}));
            const del=elemento('button','×',{'aria-label':`Excluir variável ${v.nome}`});
            del.onclick=()=>{if(this.todos().some(n=>n.destino===v.chave||n.valor?.variavel===v.chave)){this.avisar('Esta variável está em uso. Apague ou altere os comandos que a utilizam.');return;}
                this.doc.variaveis=this.doc.variaveis.filter(x=>x.chave!==v.chave);this.mudou();this.renderizar();};
            chip.append(del);$('chips').append(chip);
        }
        const visit=(list,pai,repeticoes=0)=>{
            const ol=elemento('ol');
            for(let i=0;i<=list.length;i++){
                const marker=elemento('button',this.cursor.pai===pai&&this.cursor.indice===i?'▼ Inserir aqui':'+',{
                    class:'inserir'+(this.cursor.pai===pai&&this.cursor.indice===i?' atual':''),'aria-label':`Inserir na posição ${i+1}`});
                marker.onclick=()=>this.selecionar(pai,i);const slot=elemento('li');slot.append(marker);ol.append(slot);
                if(i===list.length)break;
                const n=list[i],li=elemento('li',undefined,{class:'bloco',id:'comando_'+n.id,'data-tipo':n.tipo}),line=elemento('div',undefined,{class:'linha_bloco'});
                let cor=cores[n.tipo];
                const repeticao=n.tipo==='repeticao'||n.tipo==='loop';
                // Repete and Loop share the same tone at each nesting level; controls retain their own colors.
                if(repeticao)cor='#'+cor.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*(.96**repeticoes)).toString(16).padStart(2,'0')).join('');
                li.style.setProperty('--cor-do-comando',cor);
                const name=elemento('span',window.BaboPrograma.TIPOS[n.tipo],{class:'nome_bloco'});name.style.background=cor;line.append(name);
                if(n.destino){const label=elemento('label','Variável');label.append(this.dropdownVariavel(n.destino,'Variável de destino',value=>{n.destino=value;this.mudou();}));line.append(label);}
                if(n.tipo==='multiplicar')line.append(elemento('span','por'));
                if(n.tipo!=='loop'){
                    const select=elemento('select',undefined,{'aria-label':'Valor ou variável',id:'origem_'+n.id});select.append(elemento('option','Número',{value:''}));
                    for(const v of this.doc.variaveis)select.append(elemento('option',v.nome,{value:v.chave}));
                    select.value=n.valor?.variavel||'';
                    select.onchange=()=>{n.valor=select.value?{variavel:select.value}:0;this.mudou();this.renderizar();};line.append(select);
                    if(!select.value){const input=elemento('input',undefined,{type:'number',step:'any',id:'valor_'+n.id,'aria-label':n.tipo==='multiplicar'?'Multiplicador':`Valor de ${window.BaboPrograma.TIPOS[n.tipo]}`});
                        input.value=Number.isFinite(n.valor)?String(n.valor):'';
                        input.oninput=()=>{n.valor=input.value===''?null:Number(input.value);this.mudou();};line.append(input);}
                }
                if(n.blocos){const enter=elemento('button','Entrar',{'aria-label':`Entrar no ${window.BaboPrograma.TIPOS[n.tipo]}`});enter.onclick=()=>this.selecionar(n.id,0,true);line.append(enter);}
                const del=elemento('button','×',{'aria-label':`Apagar ${window.BaboPrograma.TIPOS[n.tipo]}`});del.onclick=()=>this.apagar(n.id);line.append(del);
                li.append(line);if(n.blocos)li.append(visit(n.blocos,n.id,repeticoes+(repeticao?1:0)));ol.append(li);
            }return ol;
        };
        $('programa').replaceChildren(visit(this.doc.blocos,0));this.focoVisual();
        if(active&&$(active))$(active).focus({preventScroll:true});
    }
    tecla(e){
        if(!this.doc||$('painel_programa').inert||$('tela_jogo').hidden||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
        const edit=e.target.closest('input,select,textarea,[contenteditable=true]');
        if(edit){
            if(e.key==='ArrowDown'&&edit.type==='number'&&$('programa').contains(edit)){
                e.preventDefault();
                const bloco=edit.closest('.bloco'),where=bloco&&this.localiza(Number(bloco.id.slice('comando_'.length)));
                if(where)this.selecionar(where.pai,where.indice+1,true);
            }else if(e.key==='Enter'&&edit.type==='number'){e.preventDefault();if(!e.repeat)this.executar();}
            return;
        }
        const key=e.key.toLowerCase();
        if(key===' '){e.preventDefault();this.foco=this.foco==='comandos'?'programa':'comandos';$(this.foco).focus({preventScroll:true});this.focoVisual();return;}
        if(key==='enter'){
            if(e.target.closest('button')&&!e.target.closest('#comandos,#programa'))return;
            e.preventDefault();if(!e.repeat)this.executar();return;
        }
        if(['a','d','s','w'].includes(key)){
            e.preventDefault();this.foco='comandos';
            if(key==='a')this.selecao=Math.max(0,this.selecao-1);
            if(key==='d')this.selecao=Math.min(this.tipos.length-1,this.selecao+1);
            if(key==='s'&&!e.repeat)this.inserir(this.tipos[this.selecao]);
            this.focoVisual();$('comandos').children[this.selecao]?.scrollIntoView({block:'nearest',inline:'nearest'});return;
        }
        if(['arrowup','arrowdown','arrowleft','arrowright','delete'].includes(key)){
            e.preventDefault();this.foco='programa';const list=this.lista();if(!list)return;
            if(key==='arrowup')this.cursor.indice=Math.max(0,this.cursor.indice-1);
            if(key==='arrowdown')this.cursor.indice=Math.min(list.length,this.cursor.indice+1);
            if(key==='arrowleft'&&this.cursor.pai)this.cursor=this.localiza(this.cursor.pai)||{pai:0,indice:0};
            if(key==='arrowright'){
                const n=list[this.cursor.indice];
                if(n?.blocos)this.cursor={pai:n.id,indice:0};
                else if(n){$('valor_'+n.id)?.focus();return;}
            }
            if(key==='delete'&&list[this.cursor.indice]){this.apagar(list[this.cursor.indice].id);return;}
            this.selecionar(this.cursor.pai,this.cursor.indice,true);
        }
    }
}
