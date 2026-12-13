import {miniaturaLabirinto} from './miniatura_labirinto.js';

const renomear=document.getElementById('renomear_labirinto'),nomeForm=document.getElementById('form_renomear');
if(renomear&&nomeForm){
    const nome=nomeForm.elements.namedItem('nome');
    function fecharNome(){
        nome.value=nomeForm.elements.namedItem('nome_anterior').value;
        nomeForm.hidden=true;renomear.setAttribute('aria-expanded','false');renomear.focus();
    }
    renomear.addEventListener('click',()=>{
        nomeForm.hidden=false;renomear.setAttribute('aria-expanded','true');nome.focus();nome.select();
    });
    document.getElementById('cancelar_renomear').addEventListener('click',fecharNome);
    nomeForm.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();fecharNome();}});
}

const data=JSON.parse(document.getElementById('dados_previa').textContent),mapa=document.getElementById('mapa_previa');
const form=document.getElementById('form_posicao'),aviso=document.getElementById('aviso_previa');
const modelos=new Map(data.modelos.map(m=>[String(m.id),m]));
let preparando=!data.adicionado;
const campo=nome=>form.elements.namedItem(nome);
function dimensoes(ajustar=false){
    const ratio=campo('proporcao').value,altura=campo('altura'),largura=campo('largura');
    altura.readOnly=ratio!=='livre';largura.setCustomValidity('');
    if(ratio!=='livre'){
        const [x,y]=ratio.split(':').map(Number);
        if(ajustar&&Number.isFinite(largura.valueAsNumber))largura.value=String(Math.max(.2,.2*x/y,Math.min(15,15*x/y,largura.valueAsNumber)));
        const h=Number((largura.valueAsNumber*y/x).toFixed(12));
        altura.value=Number.isFinite(h)?String(h):'';
        if(Number.isFinite(h)&&(h<.2||h>15))largura.setCustomValidity('Ajuste a largura para que a altura fique entre 0,2 e 15% do mapa.');
    }
}
function modelo(inicial=false){
    const m=modelos.get(campo('objeto_id').value),fieldset=document.getElementById('tamanho_chegada');
    const chegada=m?.aparencia==='chegada';fieldset.hidden=!chegada;fieldset.disabled=!chegada;
    if(chegada&&!inicial){
        campo('largura').value=m.largura;campo('altura').value=m.altura;
        const w=Number(m.largura),h=Number(m.altura);
        campo('proporcao').value=[...campo('proporcao').options].find(o=>o.value!=='livre'&&Math.abs(w/h-Number(o.value.split(':')[0])/Number(o.value.split(':')[1]))<1e-8)?.value||'livre';
    }
    if(chegada)dimensoes();
}
function desenhar(){
    let proposta=null;
    if(form&&preparando){
        const m=modelos.get(campo('objeto_id').value),x=campo('x').valueAsNumber,y=campo('y').valueAsNumber,angulo=campo('angulo').valueAsNumber;
        const w=Number(m?.aparencia==='chegada'?campo('largura').valueAsNumber:m?.largura);
        const h=Number(m?.aparencia==='chegada'?campo('altura').valueAsNumber:m?.forma==='circulo'?m?.largura:m?.altura);
        if(m&&[x,y,angulo,w,h].every(Number.isFinite)&&x>=0&&x<=100&&y>=0&&y<=100&&Math.abs(angulo)<=6.284&&w>=.2&&w<=15&&h>=.2&&h<=15){
            proposta={...m,id:'proposta',x,y,angulo,profile:{forma:m.forma,largura:w,altura:h,vertices:m.vertices}};
            aviso.textContent='Prévia do objeto a adicionar. Confira a posição e clique em “Adicionar objeto ao labirinto” para gravar.';
        }else aviso.textContent='Preencha posição e dimensões válidas para ver o objeto a adicionar.';
    }else aviso.textContent=form?'Objeto adicionado ao mapa. Altere os campos para preparar outro.':'Posições iniciais dos carrinhos e objetos.';
    const svg=miniaturaLabirinto(data.pacote,data.nome,{carrinhos:true,imagens:true,proposta});
    svg.setAttribute('aria-label','Prévia do labirinto '+data.nome);
    if(form)svg.classList.add('clicavel');
    mapa.replaceChildren(svg);
}
if(form){
    modelo(true);
    form.addEventListener('input',e=>{
        preparando=true;
        if(e.target===campo('objeto_id'))modelo();
        if(['largura','proporcao'].includes(e.target.name)&&!document.getElementById('tamanho_chegada').disabled)dimensoes(e.target.name==='proporcao');
        desenhar();
    });
    mapa.addEventListener('click',e=>{
        const svg=mapa.firstElementChild,ponto=svg.createSVGPoint();ponto.x=e.clientX;ponto.y=e.clientY;
        const p=ponto.matrixTransform(svg.getScreenCTM().inverse());
        if(p.x<0||p.x>100||p.y<0||p.y>100)return;
        campo('x').value=(Math.round(p.x*100)/100).toString();campo('y').value=(Math.round((100-p.y)*100)/100).toString();
        preparando=true;desenhar();
    });
}
desenhar();
