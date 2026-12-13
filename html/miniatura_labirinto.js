function svgElemento(tag,attrs={}){
    const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))e.setAttribute(key,String(value));
    return e;
}
export function miniaturaLabirinto(pacote,nome){
    const svg=svgElemento('svg',{viewBox:'0 0 100 100',role:'img','aria-label':'Miniatura de '+nome,preserveAspectRatio:'xMidYMid meet'});
    svg.append(svgElemento('rect',{width:100,height:100,fill:'#294d80'}));
    for(const p of pacote.mapa.pontos)svg.append(svgElemento('rect',{
        class:'miniatura_parede',x:p.left_percentual,y:100-p.bottom_percentual,
        width:p.right_percentual-p.left_percentual,height:p.bottom_percentual-p.top_percentual,
        fill:'#7d9eae',stroke:'#c4dce8','stroke-width':.2
    }));
    const cores={solido:'#c69a5c',coleta:'#ffe274',porta:'#e8c253',objetivo:'#75d48b',gatilho:'#c187d8'};
    for(const o of pacote.objetos||[]){
        const p=o.profile,w=Number(p.largura),h=Number(p.altura),cor=cores[o.comportamento]||cores.solido;
        const g=svgElemento('g',{class:'miniatura_objeto',transform:`translate(${o.x} ${100-o.y}) rotate(${-o.angulo*180/Math.PI})`});
        const shape=p.forma==='circulo'?svgElemento('ellipse',{rx:w/2,ry:h/2}):svgElemento('rect',{x:-w/2,y:-h/2,width:w,height:h,rx:.2});
        shape.setAttribute('fill',cor);shape.setAttribute('stroke','#edf3ff');shape.setAttribute('stroke-width','.2');g.append(shape);svg.append(g);
    }
    return svg;
}
