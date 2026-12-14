export const cores={Fx:'#f99a9a',Fy:'#f99a9a',va_para_x:'#9addb0',va_para_y:'#9addb0',freio:'#8ccce4',delay:'#e8edf5',repeticao:'#f0d572',loop:'#f0d572',repita_ate:'#f0d572',definir:'#d3b4ee',incrementar:'#d3b4ee',multiplicar:'#d3b4ee',inteiro:'#d3b4ee',se:'#ffbd82',sair_laco:'#f0d572',parar:'#f99a9a',bloco:'#f0d572',se_tocar:'#ffbd82',mostrar_texto:'#9ce2dd',limpar_eventos:'#ffbd82',distancia_parede:'#8ccce4'};
const descricoes={
    limpar_eventos:'Descarta os toques anteriores do seu carrinho. Contatos que ainda estão acontecendo continuam valendo. Use depois de reposicionar.',
    repeticao:'Use um número inteiro de 0 a 100, digitado ou vindo de uma variável. Zero pula os comandos internos.',
    repita_ate:'Executa os comandos internos pelo menos uma vez. Ao final de cada volta, verifica a condição; quando verdadeira, continua após o bloco.',
    inteiro:'Guarda na variável escolhida a parte inteira de um número ou variável, sem arredondar: 2,8 vira 2; −2,8 vira −2.',
    incrementar:'Escolha + para somar ou − para subtrair. Digite o número sem sinal ou escolha uma variável; o sinal vem do seletor.',
    distancia_parede:'Mede o espaço livre da borda física do carrinho até a parede, numa direção fixa do mapa, e guarda na variável. Usa a escala de 0 a 100 do labirinto; não mede objetos nem outros carrinhos.'
};
export function elemento(tag,text,attrs={}){
    const e=document.createElement(tag);if(text!==undefined)e.textContent=text;
    for(const [key,value] of Object.entries(attrs))e.setAttribute(key,value);return e;
}
export function criarBloco(comando,nivel=0,id=null){
    const laco=[...window.BaboPrograma.LACOS,'bloco'].includes(comando.tipo);
    let cor=cores[comando.tipo];
    if(laco)cor='#'+cor.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*(.96**nivel)).toString(16).padStart(2,'0')).join('');
    const bloco=elemento('li',undefined,{class:'bloco','data-tipo':comando.tipo});
    if(descricoes[comando.tipo])bloco.title=descricoes[comando.tipo];
    if(id)bloco.id=id;bloco.style.setProperty('--cor-do-comando',cor);
    const aba=elemento('span',window.BaboPrograma.TIPOS[comando.tipo],{class:'nome_bloco'});
    const corpo=elemento('div',undefined,{class:'corpo_bloco'}),linha=elemento('div',undefined,{class:'linha_bloco'});
    corpo.append(linha);bloco.append(aba,corpo);return {bloco,corpo,linha,nivelFilhos:nivel+(laco?1:0)};
}
export function criarTemplate(tipo){
    const button=elemento('button',undefined,{class:'bloco template_comando','data-tipo':tipo,'aria-pressed':'false',type:'button'});
    if(descricoes[tipo])button.title=descricoes[tipo];
    button.style.setProperty('--cor-do-comando',cores[tipo]);
    button.append(elemento('span',window.BaboPrograma.TIPOS[tipo],{class:'nome_bloco'}),
        elemento('span',undefined,{class:'corpo_bloco','aria-hidden':'true'}));
    return button;
}
export function mostrarPrograma(doc,container,catalogoAlvos=[]){
    container.classList.add('programa_visual');
    container.dataset.corDaInstanciaDoComando=document.getElementById('programa').dataset.corDaInstanciaDoComando||'true';
    const nomes=new Map((doc.variaveis||[]).map(v=>[v.chave,v.nome]));
    const argumento=(valor,variavel=false)=>elemento('span',valor,{class:'argumento_bloco'+(variavel?' referencia_variavel':'')});
    let quantidade=0;
    const visit=(list,nivel=0)=>{
        const ol=elemento('ol',undefined,{class:'sequencia_programa'});
        for(const n of list){
            quantidade++;const {bloco,corpo,linha,nivelFilhos}=criarBloco(n,nivel);
            if(n.tipo==='distancia_parede')linha.append(argumento(window.BaboPrograma.DIRECOES_PAREDE[n.direcao].nome),elemento('span','→'));
            if(n.destino){
                const sistema=window.BaboPrograma.VARIAVEIS_SISTEMA[n.destino?.sistema];
                linha.append(argumento(sistema?sistema.nome+' (carrinho)':nomes.get(n.destino)||'Variável indisponível',true));
            }
            if(n.tipo==='multiplicar')linha.append(elemento('span','por'));
            if(n.tipo==='inteiro')linha.append(elemento('span','de'));
            const incremento=n.tipo==='incrementar'?window.BaboPrograma.apresentacaoIncremento(n):null;
            if(incremento)linha.append(elemento('span',incremento.sinal==='-'?'−':'+'));
            if(n.tipo==='se_tocar')linha.append(argumento(window.BaboPrograma.nomeAlvoContato(n.alvo,catalogoAlvos)),elemento('span','então'));
            if(n.tipo==='mostrar_texto')linha.append(argumento(n.texto||'Apagar mensagem'));
            for(const parametro of window.BaboPrograma.PARAMETROS[n.tipo]){
                if(parametro==='direita')linha.append(elemento('span',n.operador||'='));
                const valor=incremento?incremento.valor:n[parametro];
                const sistema=window.BaboPrograma.VARIAVEIS_SISTEMA[valor?.sistema];
                const label=sistema?sistema.nome+' (carrinho)':valor?.variavel?nomes.get(valor.variavel)||'Variável indisponível':Number.isFinite(valor)?String(valor):'—';
                linha.append(argumento(label,!!sistema||!!valor?.variavel));
            }
            if(n.tipo==='se')linha.append(elemento('span','então'));
            if(n.tipo==='repeticao')linha.append(elemento('span','vezes'));
            if(n.blocos)corpo.append(n.blocos.length?visit(n.blocos,nivelFilhos):elemento('span','Sem comandos',{class:'bloco_vazio'}));
            ol.append(bloco);
        }
        return ol;
    };
    container.replaceChildren(doc.blocos?.length?visit(doc.blocos):elemento('p','Programa vazio: ainda não tem comandos.',{class:'programa_vazio'}));
    return quantidade;
}
