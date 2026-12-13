import {elemento} from './programa_visual.js';
let aberto=null,contador=0;
export function fecharOpcoes(){if(aberto){aberto.input.setAttribute('aria-expanded','false');aberto.botao.setAttribute('aria-expanded','false');aberto.lista.remove();aberto=null;}}
document.addEventListener('pointerdown',e=>{if(aberto&&!aberto.campo.contains(e.target)&&!aberto.lista.contains(e.target))fecharOpcoes();});
document.addEventListener('scroll',e=>{if(aberto&&!aberto.lista.contains(e.target))fecharOpcoes();},true);
window.addEventListener('resize',fecharOpcoes);
export function campoValor({id,label,valor,variaveis,mudar}){
    const campo=elemento('span',undefined,{class:'campo_valor'}),listaId='opcoes_valor_'+(++contador);
    const input=elemento('input',undefined,{id,type:'text',inputmode:'decimal',class:'valor_comando',role:'combobox','aria-label':label,'aria-autocomplete':'none','aria-haspopup':'listbox','aria-expanded':'false',autocomplete:'off'});
    const botao=elemento('button','▾',{type:'button',class:'abrir_variaveis','aria-label':'Escolher variável para '+label,'aria-haspopup':'listbox','aria-expanded':'false'});
    const ajustar=()=>campo.style.setProperty('--valor-caracteres',Math.max(3,input.value.length)+'ch');
    input.value=valor?.variavel?variaveis.find(v=>v.chave===valor.variavel)?.nome||'':Number.isFinite(valor)?String(valor):'';ajustar();
    input.oninput=()=>{
        fecharOpcoes();const text=input.value.trim().replace(',','.');
        const numero=text!==''&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)?Number(text):NaN;
        valor=Number.isFinite(numero)?numero:null;
        input.setAttribute('aria-invalid',String(valor===null));mudar(valor);ajustar();
    };
    const abrir=()=>{
        if(aberto?.input===input){fecharOpcoes();input.focus({preventScroll:true});return;}
        fecharOpcoes();
        const lista=elemento('div',undefined,{id:listaId,class:'opcoes_variaveis',role:'listbox',tabindex:'-1','aria-label':'Variáveis disponíveis'});
        let indice=Math.max(0,variaveis.findIndex(v=>v.chave===valor?.variavel));
        const atualizar=()=>{for(let i=0;i<lista.children.length;i++)lista.children[i].setAttribute('aria-selected',String(i===indice));lista.setAttribute('aria-activedescendant',listaId+'_'+indice);};
        const escolher=v=>{valor={variavel:v.chave};input.value=v.nome;input.removeAttribute('aria-invalid');ajustar();mudar(valor);fecharOpcoes();input.focus({preventScroll:true});};
        for(const [i,v] of variaveis.entries()){
            const option=elemento('div',v.nome,{id:listaId+'_'+i,role:'option'});option.onclick=()=>escolher(v);lista.append(option);
        }
        if(!variaveis.length)lista.append(elemento('p','Crie uma variável no botão + Variável.'));
        lista.onkeydown=e=>{
            e.stopPropagation();
            if(['ArrowDown','ArrowUp','Home','End','Enter',' ','Escape'].includes(e.key))e.preventDefault();
            if(e.key==='Escape'){fecharOpcoes();input.focus({preventScroll:true});return;}
            if(e.key==='Tab'){fecharOpcoes();input.focus({preventScroll:true});return;}
            if(!variaveis.length)return;
            if(e.key==='ArrowDown')indice=(indice+1)%variaveis.length;
            if(e.key==='ArrowUp')indice=(indice+variaveis.length-1)%variaveis.length;
            if(e.key==='Home')indice=0;if(e.key==='End')indice=variaveis.length-1;
            if(e.key==='Enter'||e.key===' '){escolher(variaveis[indice]);return;}
            atualizar();lista.children[indice]?.scrollIntoView({block:'nearest'});
        };
        document.body.append(lista);const r=campo.getBoundingClientRect(),width=Math.min(Math.max(r.width,210),innerWidth-16);
        lista.style.width=width+'px';lista.style.left=Math.min(Math.max(8,r.left),innerWidth-width-8)+'px';
        const height=Math.min(lista.scrollHeight,220,innerHeight-16);
        lista.style.maxHeight=height+'px';lista.style.top=Math.max(8,r.bottom+height+4<=innerHeight?r.bottom+4:r.top-height-4)+'px';
        aberto={campo,input,botao,lista};input.setAttribute('aria-controls',listaId);input.setAttribute('aria-expanded','true');botao.setAttribute('aria-expanded','true');
        if(variaveis.length)atualizar();lista.focus({preventScroll:true});
    };
    botao.onclick=abrir;
    botao.onkeydown=e=>{e.stopPropagation();};
    input.addEventListener('keydown',e=>{if(e.altKey&&e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();abrir();}});
    campo.append(input,botao);return campo;
}
