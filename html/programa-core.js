/* Shared interpreter: the browser and server execute the same immutable AST. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.BaboPrograma = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';
    const VERSAO_LINGUAGEM=7;
    const TIPOS = Object.freeze({Fx:'Força X', Fy:'Força Y', va_para_x:'Vá para X', va_para_y:'Vá para Y',
        freio:'Freio', delay:'Espera', repeticao:'Repete', loop:'Loop', definir:'Defina', incrementar:'Incremente', multiplicar:'Multiplique', inteiro:'Inteiro',
        se:'Se', repita_ate:'Repita até', sair_laco:'Saia do laço', parar:'Pare o programa', bloco:'Bloco', se_tocar:'Se tocar', mostrar_texto:'Mostre texto', limpar_eventos:'Limpar eventos', distancia_parede:'Distância da parede'});
    const LACOS=Object.freeze(['repeticao','loop','repita_ate']), BLOCOS=Object.freeze([...LACOS,'se','bloco','se_tocar']);
    const CONDICIONAIS=Object.freeze(['se','repita_ate']);
    const PARAMETROS=Object.freeze(Object.fromEntries(Object.keys(TIPOS).map(tipo=>[tipo,Object.freeze(
        CONDICIONAIS.includes(tipo)?['esquerda','direita']:['loop','sair_laco','parar','bloco','se_tocar','mostrar_texto','limpar_eventos','distancia_parede'].includes(tipo)?[]:['valor'])])));
    const VARIAVEIS_SISTEMA=Object.freeze({
        posicao_x:Object.freeze({nome:'posição X',eixo:'x',campo:'x',definivel:false,descricao:'Coordenada do centro do seu carrinho · altere com Vá para X'}),
        posicao_y:Object.freeze({nome:'posição Y',eixo:'y',campo:'y',definivel:false,descricao:'Coordenada do centro do seu carrinho · altere com Vá para Y'}),
        batidas_parede:Object.freeze({nome:'batidas na parede',campo:'batidas_parede',definivel:true,inteira:true,minimo:0,
            descricao:'Contador de batidas do seu carrinho · use Defina para zerar ou escolher outro inteiro não negativo; executar novamente não zera'}),
        cronometro:Object.freeze({nome:'cronômetro (s)',campo:'cronometro',definivel:true,minimo:0,
            descricao:'Segundos de simulação do seu carrinho · começa ao entrar e continua entre execuções; use Defina com 0 para zerar só o seu cronômetro'})
    });
    const ALVOS_CONTATO=Object.freeze({objeto:'Qualquer objeto',carrinho:'Qualquer carrinho',qualquer:'Qualquer um'});
    const COMPARACOES=Object.freeze({'=':'igual a','>':'maior que','<':'menor que'});
    const SINAIS_INCREMENTO=Object.freeze({'+':'Somar','-':'Subtrair'});
    const DIRECOES_PAREDE=Object.freeze({
        direita:Object.freeze({nome:'Direita',x:1,y:0}),esquerda:Object.freeze({nome:'Esquerda',x:-1,y:0}),
        acima:Object.freeze({nome:'Acima',x:0,y:1}),abaixo:Object.freeze({nome:'Abaixo',x:0,y:-1})
    });
    function apresentacaoIncremento(n){
        const negativo=typeof n.valor==='number'&&n.valor<0;
        return {sinal:negativo?(n.sinal==='-'?'+':'-'):(n.sinal||'+'),valor:negativo?-n.valor:n.valor};
    }
    function validaTexto(texto){
        if(typeof texto!=='string'||[...texto].length>120||/[\u0000-\u001f\u007f-\u009f]/u.test(texto))
            throw new Error('Mostre texto: use uma linha de até 120 caracteres. Deixe vazia para apagar.');
        return texto;
    }
    function validaAlvoContato(alvo) {
        if(!alvo||typeof alvo!=='object'||Array.isArray(alvo)||!Object.hasOwn(ALVOS_CONTATO,alvo.tipo))throw new Error('Escolha o alvo de Se tocar.');
        if(Object.hasOwn(alvo,'id')){
            if(alvo.tipo==='qualquer'||!Number.isSafeInteger(alvo.id)||alvo.id<1||alvo.id>2147483647)throw new Error('Alvo específico de Se tocar inválido.');
            return {tipo:alvo.tipo,id:alvo.id};
        }
        return {tipo:alvo.tipo};
    }
    function catalogoAlvosContato(labirinto) {
        const entries=[];
        for(const [tipo,atores] of [['objeto',labirinto?.objetos||[]],['carrinho',labirinto?.carrinhos||[]]]){
            const nomes=new Map(),vistos=new Map();
            for(const a of atores)nomes.set(a.nome,(nomes.get(a.nome)||0)+1);
            for(const a of atores){
                const ordem=(vistos.get(a.nome)||0)+1;vistos.set(a.nome,ordem);
                entries.push({tipo,id:Math.abs(a.id),nome:(a.nome||(tipo==='objeto'?'Objeto':'Carrinho'))+(nomes.get(a.nome)>1?' '+ordem:''),x:a.x,y:a.y});
            }
        }
        return entries;
    }
    function nomeAlvoContato(alvo,catalogo=[]) {
        if(alvo?.id!==undefined)return catalogo.find(a=>a.tipo===alvo.tipo&&a.id===alvo.id)?.nome||'Alvo indisponível';
        return ALVOS_CONTATO[alvo?.tipo]||'Alvo não definido';
    }
    function validaAlvosContato(blocos,labirinto) {
        const ids=new Set(catalogoAlvosContato(labirinto).map(a=>a.tipo+':'+a.id));
        const visit=nodes=>{for(const n of nodes){
            if(n.tipo==='se_tocar'&&n.alvo.id!==undefined&&!ids.has(n.alvo.tipo+':'+n.alvo.id))throw new Error('O alvo de Se tocar não pertence a este labirinto.');
            if(BLOCOS.includes(n.tipo))visit(n.blocos);
        }};visit(blocos);
    }
    function validaPrograma(blocos, variaveis = []) {
        if (!Array.isArray(variaveis) || variaveis.length > 32) throw new Error('Use no máximo 32 variáveis.');
        const keys = new Set(), names = new Set(), ids = new Set();
        const variables = variaveis.map(v => {
            if (!v || typeof v.chave !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(v.chave) || keys.has(v.chave) ||
                typeof v.nome !== 'string' || !/^[\p{L}_][\p{L}\p{N}_ ]{0,29}$/u.test(v.nome.trim())) throw new Error('Nome ou identificador de variável inválido.');
            const nome = v.nome.trim(), normalized = nome.toLocaleLowerCase('pt-BR');
            if (names.has(normalized)) throw new Error('Os nomes das variáveis devem ser diferentes.');
            keys.add(v.chave); names.add(normalized); return {chave:v.chave,nome};
        });
        function visit(nodes, depth, lacos=0) {
            if (!Array.isArray(nodes) || depth > 8 || nodes.length > 256) throw new Error('Use no máximo 256 comandos e 8 níveis.');
            return nodes.map(n => {
                if (!n || !Number.isSafeInteger(n.id) || n.id < 1 || n.id > 2147483647 || ids.has(n.id) || ids.size >= 256 || !Object.hasOwn(TIPOS,n.tipo)) throw new Error('Comando inválido ou duplicado.');
                ids.add(n.id);
                const out = {id:n.id,tipo:n.tipo};
                if(n.tipo==='incrementar'&&Object.hasOwn(n,'sinal')){
                    if(typeof n.sinal!=='string'||!Object.hasOwn(SINAIS_INCREMENTO,n.sinal))throw new Error('Escolha + ou − no Incremente.');
                    // Missing/+ keeps historical signed operands unchanged, including publications.
                    if(n.sinal==='-')out.sinal='-';
                }
                if(n.tipo==='mostrar_texto')out.texto=validaTexto(n.texto);
                if(CONDICIONAIS.includes(n.tipo)){
                    const operador=Object.hasOwn(n,'operador')?n.operador:'=';
                    if(typeof operador!=='string'||!Object.hasOwn(COMPARACOES,operador))throw new Error('Escolha a comparação: =, > ou <.');
                    // Equality is the historical default; preserve old ASTs/publications.
                    if(operador!=='=')out.operador=operador;
                }
                if(n.tipo==='se_tocar')out.alvo=validaAlvoContato(n.alvo);
                if(n.tipo==='distancia_parede'){
                    if(typeof n.direcao!=='string'||!Object.hasOwn(DIRECOES_PAREDE,n.direcao))throw new Error('Escolha a direção: direita, esquerda, acima ou abaixo.');
                    out.direcao=n.direcao;
                }
                for (const parametro of PARAMETROS[n.tipo]) {
                    const valor=n[parametro];
                    if (typeof valor === 'number' && Number.isFinite(valor)) {
                        limite(n.tipo,valor); out[parametro]=valor;
                    } else if (valor && typeof valor === 'object' && keys.has(valor.variavel) && !Object.hasOwn(valor,'sistema')) {
                        out[parametro]={variavel:valor.variavel};
                    } else if (valor && typeof valor === 'object' && Object.hasOwn(VARIAVEIS_SISTEMA,valor.sistema) && !Object.hasOwn(valor,'variavel')) {
                        out[parametro]={sistema:valor.sistema};
                    } else throw new Error('Escolha um número válido ou uma variável declarada.');
                }
                if (['definir','incrementar','multiplicar','inteiro','distancia_parede'].includes(n.tipo)) {
                    if(typeof n.destino==='string'&&keys.has(n.destino))out.destino=n.destino;
                    else if(n.tipo==='definir'&&n.destino&&typeof n.destino==='object'&&!Array.isArray(n.destino)&&
                        Object.keys(n.destino).length===1&&Object.hasOwn(VARIAVEIS_SISTEMA,n.destino.sistema)&&VARIAVEIS_SISTEMA[n.destino.sistema].definivel){
                        out.destino={sistema:n.destino.sistema};
                        if(typeof out.valor==='number')validaEscritaSistema(out.destino.sistema,out.valor);
                    }else throw new Error('Escolha a variável de destino.');
                }
                if(n.tipo==='sair_laco'&&!lacos)throw new Error('Saia do laço precisa estar dentro de Repete, Loop (Sempre) ou Repita até.');
                if (BLOCOS.includes(n.tipo)) out.blocos=visit(n.blocos,depth+1,lacos+(LACOS.includes(n.tipo)?1:0));
                else if (n.blocos?.length) throw new Error('Este comando não recebe blocos internos.');
                return out;
            });
        }
        return {blocos:visit(blocos,0),variaveis:variables};
    }
    function limite(tipo, value) {
        if (!Number.isFinite(value) || Math.abs(value)>1e9) throw new Error('Valor de variável fora do limite numérico.');
        if (['Fx','Fy'].includes(tipo) && Math.abs(value)>10000) throw new Error('Força: de -10000 a 10000.');
        if (['va_para_x','va_para_y','freio'].includes(tipo) && (value<0 || value>100)) throw new Error('Posição e freio: de 0 a 100.');
        if (tipo==='repeticao' && (!Number.isInteger(value) || value<0 || value>100)) throw new Error('Repetições: use um número inteiro de 0 a 100.');
        if (tipo==='delay' && (!Number.isInteger(value) || value<0 || value>1000)) throw new Error('Espera: de 0 a 1000 ciclos.');
        return value;
    }
    function validaEscritaSistema(codigo,value){
        const sistema=Object.hasOwn(VARIAVEIS_SISTEMA,codigo)&&VARIAVEIS_SISTEMA[codigo];
        if(!sistema?.definivel)throw new Error('Esta variável do carrinho não aceita Defina.');
        limite('definir',value);
        if((sistema.inteira&&!Number.isSafeInteger(value))||(sistema.minimo!==undefined&&value<sistema.minimo))
            throw new Error(`Defina ${sistema.nome} com um ${sistema.inteira?'inteiro':'número'} de ${sistema.minimo} a 1000000000.`);
        return value;
    }
    class ProgramaVM {
        constructor(blocos, variaveis, lerSistema=()=>{throw new Error('Posição do carrinho indisponível.');}, lerContato=()=>{throw new Error('Contato do carrinho indisponível.');}, labirinto=null,
            escreverSistema=()=>{throw new Error('Não foi possível definir a variável do carrinho.');},
            medirParede=()=>{throw new Error('Distância da parede indisponível.');}) {
            const ast=validaPrograma(blocos,variaveis);
            if(labirinto)validaAlvosContato(ast.blocos,labirinto);
            this.valores=Object.fromEntries(ast.variaveis.map(v=>[v.chave,0]));
            this.stack=[{nodes:ast.blocos,index:0,remaining:1,id:null}];
            this.espera=0; this.passos=0;
            const semContagem=nodes=>nodes.some(n=>['loop','repita_ate'].includes(n.tipo)||(n.blocos&&semContagem(n.blocos)));
            this.continuo=semContagem(ast.blocos);
            this.lerSistema=lerSistema;this.lerContato=lerContato;this.escreverSistema=escreverSistema;
            this.medirParede=medirParede;
        }
        avaliar(tipo,valor){
            return limite(tipo,typeof valor==='number'?valor:valor.sistema?this.lerSistema(valor.sistema):this.valores[valor.variavel]);
        }
        comparar(n){
            const esquerda=this.avaliar(n.tipo,n.esquerda),direita=this.avaliar(n.tipo,n.direita),operador=n.operador||'=';
            return operador==='='?esquerda===direita:operador==='>'?esquerda>direita:esquerda<direita;
        }
        proximo() {
            if (this.espera>0) {this.espera--;return {tipo:'delay',valor:1,id:this.esperaId};}
            // Empty/zero-repeat nested blocks must never block physics or the UI.
            for (let budget=0;budget<1024;budget++) {
                const f=this.stack.at(-1); if(!f)return null;
                if(f.index>=f.nodes.length) {
                    // Repita até checks live operands only after completing its body.
                    // Empty bodies still yield, so physics and interruption keep working.
                    if(f.tipo==='repita_ate'){
                        if(this.comparar(f.condicao))this.stack.pop();
                        else {f.index=0;if(!f.nodes.length)return {tipo:'delay',valor:1,id:f.id};}
                    }
                    else if(--f.remaining>0) {f.index=0; if(!f.nodes.length)return {tipo:'delay',valor:1,id:f.id};}
                    else this.stack.pop();
                    continue;
                }
                const n=f.nodes[f.index++];
                const avaliar=valor=>this.avaliar(n.tipo,valor);
                if(n.tipo==='parar') {this.stack=[];this.espera=0;this.passos++;return {tipo:n.tipo,id:n.id};}
                if(n.tipo==='mostrar_texto'||n.tipo==='limpar_eventos'){this.passos++;return {...n};}
                if(n.tipo==='distancia_parede'){
                    const value=limite(n.tipo,this.medirParede(n.direcao));
                    if(value<0||value>100)throw new Error('Distância da parede fora do labirinto.');
                    this.valores[n.destino]=value;this.passos++;return {...n,valor:value};
                }
                if(n.tipo==='sair_laco') {
                    // Discard the nearest loop and any conditional frames inside it.
                    const index=this.stack.findLastIndex(frame=>LACOS.includes(frame.tipo));
                    if(index<0)throw new Error('Saia do laço precisa estar dentro de Repete, Loop (Sempre) ou Repita até.');
                    this.stack.length=index;continue;
                }
                if(n.tipo==='se') {
                    if(this.comparar(n))
                        this.stack.push({nodes:n.blocos,index:0,remaining:1,id:n.id,tipo:n.tipo});
                    continue;
                }
                if(n.tipo==='repita_ate'){
                    this.stack.push({nodes:n.blocos,index:0,id:n.id,tipo:n.tipo,condicao:n});
                    continue;
                }
                if(n.tipo==='bloco') {
                    this.stack.push({nodes:n.blocos,index:0,remaining:1,id:n.id,tipo:n.tipo});
                    continue;
                }
                if(n.tipo==='se_tocar') {
                    if(this.lerContato(n.alvo,n.id))this.stack.push({nodes:n.blocos,index:0,remaining:1,id:n.id,tipo:n.tipo});
                    continue;
                }
                const value=n.tipo==='loop'?0:avaliar(n.valor);
                if(n.tipo==='loop'||n.tipo==='repeticao') {
                    if(n.tipo==='loop'||value>0)this.stack.push({nodes:n.blocos,index:0,remaining:n.tipo==='loop'?Infinity:value,id:n.id,tipo:n.tipo});
                    continue;
                }
                if(n.tipo==='delay' && value===0)continue;
                if(n.tipo==='definir'){
                    if(n.destino?.sistema)this.escreverSistema(n.destino.sistema,validaEscritaSistema(n.destino.sistema,value));
                    else this.valores[n.destino]=value;
                }
                if(n.tipo==='incrementar')this.valores[n.destino]=limite('incrementar',this.valores[n.destino]+(n.sinal==='-'?-value:value));
                if(n.tipo==='multiplicar')this.valores[n.destino]=limite('multiplicar',this.valores[n.destino]*value);
                if(n.tipo==='inteiro')this.valores[n.destino]=Math.trunc(value)||0;
                if(n.tipo==='delay'){this.espera=value-1;this.esperaId=n.id;}
                this.passos++;
                return {...n,valor:value};
            }
            return {tipo:'delay',valor:1,id:this.stack.at(-1)?.id??null};
        }
    }
    return {VERSAO_LINGUAGEM,TIPOS,LACOS,BLOCOS,CONDICIONAIS,PARAMETROS,VARIAVEIS_SISTEMA,ALVOS_CONTATO,COMPARACOES,SINAIS_INCREMENTO,DIRECOES_PAREDE,apresentacaoIncremento,validaTexto,validaAlvoContato,catalogoAlvosContato,nomeAlvoContato,validaAlvosContato,validaPrograma,validaEscritaSistema,ProgramaVM};
});
