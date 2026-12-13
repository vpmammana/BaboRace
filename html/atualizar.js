/* This page and its scripts deliberately bypass the offline asset allowlist. */
const estado=document.getElementById('estado_atualizacao'),tentar=document.getElementById('tentar_atualizacao');
let tentativa=0;
function consultar(worker){
    return new Promise(resolve=>{
        const channel=new MessageChannel();let timer;
        const finish=result=>{clearTimeout(timer);channel.port1.close();resolve(result);};
        timer=setTimeout(()=>finish(null),500);
        channel.port1.onmessage=e=>finish(e.data?.versao);
        try{worker.postMessage({tipo:'versao_app'},[channel.port2]);}catch{finish(null);}
    });
}
function erro(){estado.textContent='Não foi possível concluir a atualização. Verifique a conexão e tente novamente. Seus dados continuam guardados.';tentar.hidden=false;tentar.disabled=false;}
async function atualizar(){
    const id=++tentativa;tentar.hidden=true;tentar.disabled=true;estado.textContent='Buscando a versão mais recente…';
    const timer=setTimeout(()=>{if(id===tentativa){tentativa++;erro();}},20000);
    try{
        if(!('serviceWorker'in navigator)||!window.BABORACE_VERSAO||!navigator.onLine)throw Error('Atualização indisponível.');
        const registro=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
        if(id!==tentativa)return;
        await registro.update();
        while(id===tentativa){
            if(registro.waiting){estado.textContent='Aplicando a atualização…';registro.waiting.postMessage({tipo:'ativar_atualizacao'});}
            const ativo=registro.active;
            if(ativo?.state==='activated'){
                const versao=await consultar(ativo);
                if(id!==tentativa)return;
                if(versao===window.BABORACE_VERSAO&&navigator.serviceWorker.controller===ativo){
                    clearTimeout(timer);location.replace('./laboratorio.html');return;
                }
            }
            await new Promise(resolve=>setTimeout(resolve,150));
        }
    }catch{if(id===tentativa)erro();}finally{clearTimeout(timer);}
}
tentar.onclick=()=>location.reload();
atualizar();
