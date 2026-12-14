const $=id=>document.getElementById(id);

// Both strips keep their intrinsic grid columns even while clipped/hidden. Measure
// those columns, not scrollWidth (which includes unused space in a wide header).
function larguraNatural(grid){
    const css=getComputedStyle(grid),colunas=css.gridTemplateColumns.split(' ').map(parseFloat).filter(Number.isFinite);
    const px=nome=>parseFloat(css[nome])||0;
    return colunas.reduce((total,n)=>total+n,0)+Math.max(0,colunas.length-1)*px('columnGap')+
        px('paddingLeft')+px('paddingRight')+px('borderLeftWidth')+px('borderRightWidth');
}

export class DebugCabecalho {
    constructor(aoOcultarComandos){
        this.ativo=false;this.recolhido=false;this.aoOcultarComandos=aoOcultarComandos;
        this.observador=new ResizeObserver(()=>this.agendar());
        this.observador.observe($('conteudo_barra'));
        for(const button of $('comandos').children)this.observador.observe(button);
        this.chips=new ResizeObserver(()=>this.agendar());
        document.fonts.ready.then(()=>this.agendar());
    }
    observarChips(){
        this.chips.disconnect();
        for(const chip of $('chips_execucao').children)this.chips.observe(chip);
        this.agendar();
    }
    executar(ativo){
        if(this.ativo===ativo)return;
        this.ativo=ativo;this.recolhido=false;
        if(ativo)this.agendar();else this.aplicar('comandos');
    }
    agendar(){
        if(!this.ativo||this.frame)return;
        this.frame=requestAnimationFrame(()=>{this.frame=null;this.ajustar();});
    }
    ajustar(){
        if(!this.ativo)return;
        const barra=$('conteudo_barra'),disponivel=barra.clientWidth;
        if(!disponivel)return;
        const comandos=Math.ceil(larguraNatural($('comandos'))),variaveis=Math.ceil(larguraNatural($('chips_execucao')));
        // Once space runs out, keep the palette tucked away until this run ends.
        // Changing values or rotating the screen must not make it flicker back.
        this.recolhido ||= comandos+variaveis>disponivel;
        barra.style.setProperty('--largura-comandos',comandos+'px');
        this.aplicar(this.recolhido?'variaveis':'ambos');
    }
    aplicar(modo){
        const barra=$('conteudo_barra');
        if(barra.dataset.modo===modo)return;
        if(modo==='variaveis')this.aoOcultarComandos();
        if(modo==='comandos'&&$('debug_execucao').contains(document.activeElement))$('mostrar_variaveis').focus({preventScroll:true});
        $('faixa_comandos').inert=modo==='variaveis';
        $('faixa_comandos').setAttribute('aria-hidden',String(modo==='variaveis'));
        $('debug_execucao').inert=modo==='comandos';
        $('debug_execucao').setAttribute('aria-hidden',String(modo==='comandos'));
        barra.dataset.modo=modo;
    }
    get comandosVisiveis(){return $('conteudo_barra').dataset.modo!=='variaveis';}
}
