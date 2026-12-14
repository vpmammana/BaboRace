import {elemento} from './programa_visual.js';
let aberto=null,contador=0;
export function fecharOpcoes(){if(aberto){aberto.input.setAttribute('aria-expanded','false');aberto.botao.setAttribute('aria-expanded','false');aberto.lista.remove();aberto=null;}}
document.addEventListener('pointerdown',e=>{if(aberto&&!aberto.campo.contains(e.target)&&!aberto.lista.contains(e.target))fecharOpcoes();});
document.addEventListener('scroll',e=>{if(aberto&&!aberto.lista.contains(e.target))fecharOpcoes();},true);
window.addEventListener('resize',fecharOpcoes);
export function campoValor({id,label,valor,variaveis,mudar,semSinal=false}){
    // System references have their own namespace; old user variables keep their keys/names.
    const opcoes=[...Object.entries(window.BaboPrograma.VARIAVEIS_SISTEMA).map(([sistema,v])=>({sistema,
        nome:variaveis.some(local=>local.nome.toLocaleLowerCase('pt-BR')===v.nome.toLocaleLowerCase('pt-BR'))?v.nome+' (carrinho)':v.nome})),...variaveis];
    const selecionada=v=>v.sistema?v.sistema===valor?.sistema:v.chave===valor?.variavel;
    const campo=elemento('span',undefined,{class:'campo_valor'}),listaId='opcoes_valor_'+(++contador);
    const input=elemento('input',undefined,{id,type:'text',inputmode:'decimal',class:'valor_comando',role:'combobox','aria-label':label,'aria-autocomplete':'none','aria-haspopup':'listbox','aria-expanded':'false',autocomplete:'off',spellcheck:'false'});
    const botao=elemento('button','▾',{type:'button',class:'abrir_variaveis','aria-label':'Escolher variável para '+label,'aria-haspopup':'listbox','aria-expanded':'false'});
    const ajustar=()=>campo.style.setProperty('--valor-caracteres',Math.max(3,input.value.length)+'ch');
    input.value=Number.isFinite(valor)?String(valor):opcoes.find(selecionada)?.nome||'';ajustar();
    if(semSinal){
        input.title='Escolha + ou − no seletor do Incremente; digite somente o número ou escolha uma variável.';
        const noInicio=()=>!input.value.slice(0,input.selectionStart??0).trim();
        input.addEventListener('keydown',e=>{if(['+','-','−'].includes(e.key)&&noInicio()){e.preventDefault();e.stopPropagation();}});
        input.addEventListener('beforeinput',e=>{
            if(e.inputType==='insertText'&&/^[+\-−]+$/u.test(e.data||'')&&noInicio())e.preventDefault();
        });
    }
    input.oninput=()=>{
        if(semSinal){
            // Also covers paste, mobile keyboards, IME and autofill. Exponent
            // signs (1e-3) remain valid: only an operand's leading sign is ignored.
            const old=input.value,limpo=old.replace(/^[\s+\-−]+/u,prefix=>prefix.replace(/[+\-−]/gu,''));
            if(limpo!==old){const cursor=input.selectionStart??old.length;input.value=limpo;
                const removed=old.slice(0,cursor).length-old.slice(0,cursor).replace(/^[\s+\-−]+/u,prefix=>prefix.replace(/[+\-−]/gu,'')).length;
                input.setSelectionRange(Math.max(0,cursor-removed),Math.max(0,cursor-removed));}
        }
        fecharOpcoes();const text=input.value.trim().replace(',','.');
        const numero=text!==''&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)?Number(text):NaN;
        valor=Number.isFinite(numero)?numero:null;
        input.setAttribute('aria-invalid',String(valor===null));mudar(valor);ajustar();
    };
    const abrir=()=>{
        if(aberto?.input===input){fecharOpcoes();input.focus({preventScroll:true});return;}
        fecharOpcoes();
        const lista=elemento('div',undefined,{id:listaId,class:'opcoes_variaveis',role:'listbox',tabindex:'-1','aria-label':'Variáveis disponíveis'});
        let indice=Math.max(0,opcoes.findIndex(selecionada));
        const atualizar=()=>{for(let i=0;i<lista.children.length;i++)lista.children[i].setAttribute('aria-selected',String(i===indice));lista.setAttribute('aria-activedescendant',listaId+'_'+indice);};
        const escolher=v=>{valor=v.sistema?{sistema:v.sistema}:{variavel:v.chave};input.value=v.nome;input.removeAttribute('aria-invalid');ajustar();mudar(valor);fecharOpcoes();input.focus({preventScroll:true});};
        for(const [i,v] of opcoes.entries()){
            const option=elemento('div',v.nome,{id:listaId+'_'+i,role:'option'});
            if(v.sistema)option.title='Atualizada pelo carrinho · somente leitura';option.onclick=()=>escolher(v);lista.append(option);
        }
        lista.onkeydown=e=>{
            e.stopPropagation();
            if(['ArrowDown','ArrowUp','Home','End','Enter',' ','Escape'].includes(e.key))e.preventDefault();
            if(e.key==='Escape'){fecharOpcoes();input.focus({preventScroll:true});return;}
            if(e.key==='Tab'){fecharOpcoes();input.focus({preventScroll:true});return;}
            if(e.key==='ArrowDown')indice=(indice+1)%opcoes.length;
            if(e.key==='ArrowUp')indice=(indice+opcoes.length-1)%opcoes.length;
            if(e.key==='Home')indice=0;if(e.key==='End')indice=opcoes.length-1;
            if(e.key==='Enter'||e.key===' '){escolher(opcoes[indice]);return;}
            atualizar();lista.children[indice]?.scrollIntoView({block:'nearest'});
        };
        document.body.append(lista);const r=campo.getBoundingClientRect(),width=Math.min(Math.max(r.width,210),innerWidth-16);
        lista.style.width=width+'px';lista.style.left=Math.min(Math.max(8,r.left),innerWidth-width-8)+'px';
        const height=Math.min(lista.scrollHeight,220,innerHeight-16);
        lista.style.maxHeight=height+'px';lista.style.top=Math.max(8,r.bottom+height+4<=innerHeight?r.bottom+4:r.top-height-4)+'px';
        aberto={campo,input,botao,lista};input.setAttribute('aria-controls',listaId);input.setAttribute('aria-expanded','true');botao.setAttribute('aria-expanded','true');
        atualizar();lista.focus({preventScroll:true});
    };
    botao.onclick=abrir;
    botao.onkeydown=e=>{e.stopPropagation();};
    input.addEventListener('keydown',e=>{if(e.altKey&&e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();abrir();}});
    campo.append(input,botao);return campo;
}
