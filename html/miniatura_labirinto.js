import {desenhoChegada} from './chegada.js';

function svgElemento(tag,attrs={}){
    const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))e.setAttribute(key,String(value));
    return e;
}
export function miniaturaLabirinto(pacote,nome,{carrinhos=false,imagens=false,proposta=null}={}){
    const svg=svgElemento('svg',{viewBox:'0 0 100 100',role:'img','aria-label':'Miniatura de '+nome,preserveAspectRatio:'xMidYMid meet'});
    svg.append(svgElemento('rect',{width:100,height:100,fill:'#294d80'}));
    for(const p of pacote.mapa.pontos)svg.append(svgElemento('rect',{
        class:'miniatura_parede',x:p.left_percentual,y:100-p.bottom_percentual,
        width:p.right_percentual-p.left_percentual,height:p.bottom_percentual-p.top_percentual,
        fill:'#7d9eae',stroke:'#c4dce8','stroke-width':.2
    }));
    const cores={solido:'#c69a5c',coleta:'#ffe274',porta:'#e8c253',objetivo:'#75d48b',gatilho:'#c187d8'};
    const atores=[...(pacote.objetos||[]),...(carrinhos?pacote.carrinhos||[]:[]),...(proposta?[proposta]:[])];
    for(const o of atores){
        const p=o.profile,w=Number(p.largura),h=Number(p.altura),cor=cores[o.comportamento]||cores.solido;
        const g=svgElemento('g',{class:o.kind==='carrinho'?'miniatura_carrinho':'miniatura_objeto','data-objeto':o.id,
            transform:`translate(${o.x} ${100-o.y}) rotate(${-(o.angulo||0)*180/Math.PI})`});
        const title=svgElemento('title');title.textContent=o.nome||'Objeto';g.append(title);
        if(o.aparencia==='chegada'){
            const faixa=desenhoChegada(w,h);faixa.setAttribute('x',-w/2);faixa.setAttribute('y',-h/2);
            faixa.setAttribute('width',w);faixa.setAttribute('height',h);g.append(faixa);
        }else if(imagens&&o.imagem){
            g.append(svgElemento('image',{href:o.imagem,x:-w/2,y:-h/2,width:w,height:h,preserveAspectRatio:'xMidYMid meet'}));
        }else{
            const vertices=typeof p.vertices==='string'?JSON.parse(p.vertices):p.vertices;
            const shape=p.forma==='circulo'?svgElemento('ellipse',{rx:w/2,ry:w/2}):
                p.forma==='poligono'&&Array.isArray(vertices)?svgElemento('polygon',{points:vertices.map(([x,y])=>`${x*w},${-y*h}`).join(' ')}):
                    svgElemento('rect',{x:-w/2,y:-h/2,width:w,height:h,rx:.2});
            shape.setAttribute('fill',o.kind==='carrinho'?'#ffdc42':cor);shape.setAttribute('stroke','#edf3ff');shape.setAttribute('stroke-width','.2');g.append(shape);
        }
        if(o===proposta)g.append(svgElemento('rect',{class:'miniatura_proposta',x:-w/2-.6,y:-h/2-.6,width:w+1.2,height:h+1.2}));
        svg.append(g);
    }
    return svg;
}
