let sequencia=0;
function elemento(tag,attrs){
    const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs||{}))e.setAttribute(key,String(value));
    return e;
}
// The same square tiles and physical proportions appear in the game and previews.
export function desenhoChegada(largura,altura){
    const w=Number(largura),h=Number(altura),lado=Math.min(w,h)/2,id='quadriculado-chegada-'+(++sequencia);
    const svg=elemento('svg',{viewBox:`0 0 ${w} ${h}`,width:'100%',height:'100%',preserveAspectRatio:'none',role:'img','aria-label':'Chegada quadriculada',class:'desenho_chegada'});
    const defs=elemento('defs'),pattern=elemento('pattern',{id,patternUnits:'userSpaceOnUse',width:lado*2,height:lado*2});
    pattern.append(elemento('rect',{width:lado*2,height:lado*2,fill:'#fff'}),
        elemento('rect',{width:lado,height:lado,fill:'#182033'}),
        elemento('rect',{x:lado,y:lado,width:lado,height:lado,fill:'#182033'}));
    defs.append(pattern);svg.append(defs,elemento('rect',{width:w,height:h,fill:`url(#${id})`}),
        elemento('rect',{x:.025,y:.025,width:w-.05,height:h-.05,fill:'none',stroke:'#fff','stroke-width':.05}));
    return svg;
}
