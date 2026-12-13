import {ClienteRPC,localLer,localGravar} from './cliente_rpc.js';
import {EditorPrograma,elemento} from './editor_programa.js';
import {RepositorioPrograma} from './repositorio_programa.js';
import {MundoVisual} from './mundo_visual.js';
import {miniaturaLabirinto} from './miniatura_labirinto.js';
if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
const $=id=>document.getElementById(id),rpc=new ClienteRPC();
let selecionado=null,pacote=null,modo='lobby',carro=null,sala=null,executando=false,queda=null,retomando=false,recusouGrupo=false;
let catalogo=[],listando=null,selecaoPedido=0,limiteBiblioteca=0,bibliotecaMaze=null,entradaInicial=true,instalacao=null,atividade=0;
const miniaturas=new Map();
// A new page gets its own identity; only reconnects of this page reuse the session.
// A reservation can be reclaimed by the same anonymous visitor after a reload.
const sessao=crypto.randomUUID();
let avisador;
function avisar(message){$('aviso').textContent=message;$('aviso').hidden=false;clearTimeout(avisador);avisador=setTimeout(()=>$('aviso').hidden=true,6500);}
let dialogQueue=Promise.resolve();
function perguntar(title,text,{entrada=null,botoes=null,valido=()=>true}={}){
    const task=dialogQueue.catch(()=>{}).then(()=>new Promise(resolve=>{
        if(!valido())return resolve(false);
        const dialog=$('dialogo');$('dialogo_titulo').textContent=title;$('dialogo_conteudo').replaceChildren(elemento('p',text));$('dialogo_acoes').replaceChildren();
        let field;
        if(entrada){const label=elemento('label',entrada);field=elemento('input',undefined,{type:'text',maxlength:'30','aria-label':entrada});label.append(field);$('dialogo_conteudo').append(label);}
        const before=document.activeElement;
        const finish=value=>{dialog.removeEventListener('cancel',cancel);field?.removeEventListener('keydown',enter);dialog.close();before?.focus?.({preventScroll:true});resolve(value);};
        const cancel=e=>{e.preventDefault();finish(false);};
        const enter=e=>{if(e.key==='Enter'){e.preventDefault();finish(field.value);}};
        dialog.addEventListener('cancel',cancel);field?.addEventListener('keydown',enter);
        for(const item of botoes||[{rotulo:entrada?'Criar':'Continuar',valor:true},{rotulo:'Cancelar',valor:false}]){
            const button=elemento('button',item.rotulo);button.onclick=()=>finish(entrada&&item.valor?field.value:item.valor);$('dialogo_acoes').append(button);
        }
        dialog.showModal();if(field)field.focus();
    }));
    dialogQueue=task;return task;
}
const repo=new RepositorioPrograma(rpc,(message,conflict=false)=>{$('status_gravacao').textContent=message;$('resolver_conflito').hidden=!conflict;});
const editor=new EditorPrograma({mudou:()=>{repo.mudou();marcaAtividade();},executar:()=>executar(),perguntar,avisar});
const visual=new MundoVisual({status:atualizaExecucao,evento:evento});
function aplicarConfiguracaoEditor(config){if(editor.configurar(config))localGravar('editor',config).catch(()=>{});}
async function carregarConfiguracaoEditor(){
    try{editor.configurar(await localLer('editor'));}catch{}
    try{
        const response=await fetch('./configuracoes_editor.php',{cache:'no-store',signal:AbortSignal.timeout(3500)});
        if(response.ok)aplicarConfiguracaoEditor(await response.json());
    }catch{}
}
function atualizaExecucao(m){
    executando=!!m.ativo;$('executar').textContent=executando?'Interromper · Enter':'Executar · Enter';
    if(m.variaveis)editor.atualizarValores(m.variaveis);
    if(m.bloco!==null){const el=$('comando_'+m.bloco);el?.classList.add('executando');setTimeout(()=>el?.classList.remove('executando'),250);}
    if(!['iniciado','passo','interrompido','concluido'].includes(m.motivo||''))avisar(m.motivo==='destino_ocupado'?'Destino ocupado. Programa interrompido.':m.motivo);
}
function evento(e){
    const name=visual.descriptors.get(e.objeto)?.nome||'Objeto';
    $('evento_jogo').textContent=e.acao==='concluir'?`Objetivo concluído pelo carrinho ${e.carrinho}.`:e.acao==='coleta'?`${name} coletada pelo carrinho ${e.carrinho}.`:`${name} acionado.`;
}
function marcaAtividade(){if(modo==='grupo'&&rpc.aberto&&Date.now()-atividade>5000){atividade=Date.now();rpc.pedir('sala','atividade').catch(()=>{});}}
for(const type of ['pointerdown','keydown'])$('tela_jogo').addEventListener(type,marcaAtividade,{passive:true});
function estado(){
    if(queda){const seconds=Math.max(0,Math.ceil((queda.fim-performance.now())/1000));$('estado_partida').textContent=!Number.isFinite(seconds)?'Aguardando reconexão. Você pode escolher jogar sozinho.':seconds?`Conexão perdida · tentando reconectar por mais ${seconds} s…`:'Não foi possível retomar · você pode continuar sozinho.';return;}
    $('estado_partida').textContent=modo==='grupo'?'Em grupo · física no servidor':modo==='solo'?'Jogando sozinho · outros carrinhos congelados':modo==='treino'?'Treino individual · física neste navegador':'';
    $('voltar_grupo').hidden=modo!=='solo'||!rpc.aberto;
}
async function mostrarMiniatura(maze,container){
    const id=Number(maze.id);
    try{
        if(!miniaturas.has(id)){
            const pending=(async()=>{
                let cached;
                try{cached=await localLer('miniatura:'+id)||await localLer('labirinto:'+id);}catch{}
                if(cached)return cached;
                const mapa=await rpc.pedir('biblioteca','labirinto',{labirinto_id:id});
                const preview={mapa:mapa.mapa,objetos:mapa.objetos};
                try{await localGravar('miniatura:'+id,preview);}catch{}
                return preview;
            })();
            miniaturas.set(id,pending);pending.catch(()=>miniaturas.delete(id));
        }
        const preview=await miniaturas.get(id);
        if(container.isConnected)container.replaceChildren(miniaturaLabirinto(preview,maze.nome));
    }catch{if(container.isConnected)container.textContent='Miniatura indisponível';}
}
function atualizarDestaqueLabirinto(){
    for(const button of $('labirintos').querySelectorAll('[data-labirinto]')){
        const atual=Number(button.dataset.labirinto)===selecionado;
        button.closest('.cartao').classList.toggle('selecionado',atual);
        button.setAttribute('aria-pressed',String(atual));
    }
}
async function atualizarCatalogo(){
    try{
        if(rpc.aberto){catalogo=await rpc.pedir('biblioteca','labirintos');await localGravar('catalogo',catalogo);}
        else catalogo=await localLer('catalogo')||[];
        $('labirintos').replaceChildren();
        for(const maze of catalogo){const card=elemento('article',undefined,{class:'cartao'});
            const preview=elemento('div','Carregando miniatura…',{class:'miniatura_labirinto'});card.append(preview,elemento('h2',maze.nome));
            const b=elemento('button','Ver partidas e treinos',{'data-labirinto':maze.id});
            card.onclick=()=>escolherLabirinto(Number(maze.id),{revelar:true}).catch(e=>avisar(e.message));card.append(b);$('labirintos').append(card);mostrarMiniatura(maze,preview);}
        atualizarDestaqueLabirinto();
        if(!catalogo.length)$('labirintos').append(elemento('p','Conecte-se à internet para carregar os labirintos na primeira visita.'));
        $('rede_lobby').textContent=rpc.aberto?'Conectado · escolha uma partida com vagas ou abra um treino.':'Sem conexão · treinos preparados anteriormente continuam disponíveis.';
        if(entradaInicial){
            const q=new URLSearchParams(location.search),id=Number(q.get('labirinto'));
            if(id&&catalogo.some(x=>Number(x.id)===id)){
                entradaInicial=false;if(!await escolherLabirinto(id))return;
                if(q.get('treino')==='1')await entrarTreino(Number(q.get('carrinho'))||pacote.carrinhos[0].id);
                else if(q.get('instancia')&&q.get('carrinho')){
                    sala=q.get('instancia');carro=Number(q.get('carrinho'));
                    if(rpc.aberto){try{await entrarGrupo(sala,carro);}catch(e){if(e.codigo!=='ocupado')throw e;await prepararJogo(carro);modo='espera';perdeuConexao();}}
                    else{await prepararJogo(carro);modo='espera';perdeuConexao();}
                }
            }else if(rpc.aberto||catalogo.length)entradaInicial=false;
        }
    }catch(e){avisar(e.message);}
}
async function escolherLabirinto(id,{revelar=false}={}){
    const pedido=++selecaoPedido;
    selecionado=id;pacote=null;atualizarDestaqueLabirinto();$('partidas').hidden=false;
    $('nome_labirinto').textContent=catalogo.find(maze=>Number(maze.id)===id)?.nome||'Labirinto';
    $('lista_partidas').replaceChildren();$('regra_partidas').textContent='Carregando labirinto…';
    for(const action of ['treinar','criar_partida','biblioteca_lobby'])$(action).disabled=true;
    if(revelar&&matchMedia('(max-width:800px)').matches)$('partidas').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    try{
        let escolhido;
        if(rpc.aberto){
            escolhido=await rpc.pedir('biblioteca','labirinto',{labirinto_id:id});
            if(pedido!==selecaoPedido)return false;
            await localGravar('labirinto:'+id,escolhido);
        }else{escolhido=await localLer('labirinto:'+id);if(!escolhido)throw Error('Este labirinto ainda não foi preparado para jogar offline.');}
        if(pedido!==selecaoPedido)return false;
        pacote=escolhido;$('nome_labirinto').textContent=pacote.nome;$('treinar').disabled=false;$('biblioteca_lobby').disabled=false;
        preparaOffline(pacote).catch(()=>{});await listarPartidas();
        return pedido===selecaoPedido;
    }catch(e){
        if(pedido!==selecaoPedido)return false;
        pacote=null;$('regra_partidas').textContent=e.message;
        for(const action of ['treinar','criar_partida','biblioteca_lobby'])$(action).disabled=true;
        throw e;
    }
}
async function listarPartidas(){
    const pedido=selecaoPedido,id=selecionado;
    if(listando===pedido||!pacote||pacote.id!==id||modo!=='lobby')return;listando=pedido;
    try{
        if(!rpc.aberto){$('lista_partidas').replaceChildren();$('criar_partida').disabled=true;$('regra_partidas').textContent='Partidas em grupo precisam de conexão. Você pode abrir um treino já preparado.';return;}
        const rooms=await rpc.pedir('sala','listar',{labirinto_id:id});
        if(pedido!==selecaoPedido||modo!=='lobby')return;
        $('lista_partidas').replaceChildren();
        const free=rooms.some(r=>r.vagas>0);$('criar_partida').disabled=free;
        $('regra_partidas').textContent=free?'Há vagas nas partidas abaixo. Uma nova partida só é criada quando todas estiverem cheias.':rooms.length?'Todas as vagas estão ocupadas ou reservadas. Você pode criar outra partida.':'Nenhuma partida em andamento. Crie a primeira ou treine sozinho.';
        for(const room of rooms){const article=elemento('article',undefined,{class:'cartao'});article.append(elemento('h3','Partida '+room.id.slice(0,6)),elemento('p',`${room.ativos} ativos · ${room.vagas} vagas · ${room.reservados} reservas`,{class:'ocupacao'}));
            const cars=elemento('div',undefined,{class:'carrinhos'});
            for(const car of room.carrinhos){const b=elemento('button',undefined,{'data-instancia':room.id,'data-carrinho':car.id});b.disabled=car.estado!=='livre';
                if(car.imagem)b.append(elemento('img',undefined,{src:car.imagem,alt:''}));b.append(elemento('span',car.nome+(car.estado==='reservado'?` · reservado por ${car.reserva_segundos} s`:car.estado==='ocupado'?' · ocupado':'')));
                b.onclick=()=>entrarGrupo(room.id,car.id).catch(e=>{avisar(e.message);listarPartidas();});cars.append(b);}
            article.append(cars);$('lista_partidas').append(article);}
    }catch(e){if(pedido===selecaoPedido&&modo==='lobby'){$('criar_partida').disabled=true;$('regra_partidas').textContent=e.message;}}
    finally{if(listando===pedido)listando=null;}
}
async function prepararJogo(id,descriptors){
    carro=id;
    if(!repo.doc)editor.carregar(await repo.carregar(selecionado));
    else if(repo.doc.labirinto_id!==selecionado)editor.carregar(await repo.novo(selecionado));
    $('lobby').hidden=true;$('tela_jogo').hidden=false;$('evento_jogo').textContent='';
    visual.carregar(pacote,id,descriptors);visual.audioAt=0;if(visual.som)visual.audio();
    try{const config=await (await fetch('./configuracoes.php',{cache:'no-store',signal:AbortSignal.timeout(3500)})).json();visual.configurar(config);await localGravar('camera',config);}
    catch{const config=await localLer('camera');if(config)visual.configurar(config);}
    $('programa').focus({preventScroll:true});editor.foco='programa';editor.focoVisual();
}
async function entrarGrupo(room,id){
    if(!pacote)throw Error('Escolha um labirinto.');
    const join=await rpc.pedir('sala','entrar',{instancia:room,carrinho_id:id,sessao});
    if(!join)throw Error('A entrada não foi concluída. Tente novamente.');
    sala=room;modo='carregando';queda=null;executando=false;
    await prepararJogo(id,join.objetos);visual.compartilhada(join);modo='grupo';
    history.replaceState(null,'',`?labirinto=${selecionado}&instancia=${encodeURIComponent(room)}&carrinho=${id}`);estado();
}
async function entrarTreino(id){
    if(!pacote)throw Error('Escolha um labirinto preparado para treino.');
    sala=null;modo='carregando';queda=null;executando=false;
    await prepararJogo(id);visual.local();modo='treino';
    history.replaceState(null,'',`?labirinto=${selecionado}&treino=1&carrinho=${id}`);estado();
}
async function escolherCarrinhoTreino(){
    if(!pacote)return;
    const answer=await perguntar('Escolha seu carrinho','O treino é individual. Caixas, coletas e mecanismos pertencem somente a este treino.',{
        botoes:[...pacote.carrinhos.map(c=>({rotulo:c.nome,valor:c.id})),{rotulo:'Cancelar',valor:false}]});
    if(answer)await entrarTreino(answer);
}
async function executar(){
    if(modo==='carregando'){avisar('Aguarde o carregamento do labirinto.');return;}
    if(modo==='espera'||queda){avisar('Aguarde a tentativa de reconexão ou escolha jogar sozinho quando o prazo terminar.');return;}
    try{
        if(executando){if(modo==='grupo')await rpc.pedir('sala','parar');else visual.world?.stop(carro);executando=false;}
        else{const ast=window.BaboPrograma.validaPrograma(repo.doc.blocos,repo.doc.variaveis);
            editor.atualizarValores(Object.fromEntries(ast.variaveis.map(v=>[v.chave,0])));
            if(modo==='grupo')await rpc.pedir('sala','executar',ast);else visual.world.start(carro,ast.blocos,ast.variaveis);executando=true;}
        $('executar').textContent=executando?'Interromper · Enter':'Executar · Enter';
    }catch(e){avisar(e.message);}
}
function perdeuConexao(){
    repo.situacao();$('rede_lobby').textContent='Sem conexão · rascunhos e treinos preparados continuam disponíveis.';
    if(!['grupo','espera'].includes(modo)||queda)return;
    modo='espera';visual.congelar();executando=false;$('executar').textContent='Executar · Enter';
    queda={fim:performance.now()+10000,oferecido:false};estado();
}
async function oferecerSolo(){
    if(!queda||queda.oferecido)return;const current=queda;current.oferecido=true;
    const accept=await perguntar(current.motivo?'Não foi possível retomar a partida':'O BaboRace perdeu conexão com o servidor',
        current.motivo?current.motivo+' Você pode continuar sozinho ou escolher outra partida.':
        'Não foi possível retomar o jogo em grupo em dez segundos. Você pode continuar jogando sozinho até a conexão retornar. Os outros carrinhos ficarão congelados.',{
        valido:()=>queda===current&&modo==='espera',botoes:[{rotulo:'Jogar sozinho',valor:true},{rotulo:sala?'Continuar tentando':'Escolher outra partida',valor:false}]});
    if(queda!==current)return;
    if(accept){visual.local({solo:true});modo='solo';queda=null;recusouGrupo=false;estado();}
    else if(!sala)await sair(false);
    else{current.oferecido=false;current.fim=Infinity;estado();$('estado_partida').textContent='Aguardando reconexão. Você pode escolher jogar sozinho.';$('voltar_grupo').hidden=false;$('voltar_grupo').textContent='Jogar sozinho';}
}
async function retomarGrupo(perguntarAntes=false){
    if(retomando||!rpc.aberto||!sala||!['espera','solo'].includes(modo))return;retomando=true;
    try{
        if(perguntarAntes){const yes=await perguntar('Retornar para o jogo em grupo?','Ao retornar, seu carrinho usará a posição atual do servidor. Seu programa será mantido; pressione Enter para executá-lo novamente.',{valido:()=>modo==='solo'&&rpc.aberto,botoes:[{rotulo:'Voltar ao grupo',valor:true},{rotulo:'Continuar sozinho',valor:false}]});if(!yes){recusouGrupo=true;return;}}
        const join=await rpc.pedir('sala','entrar',{instancia:sala,carrinho_id:carro,sessao});
        if(!join)return;
        modo='grupo';queda=null;executando=false;recusouGrupo=false;visual.compartilhada(join);editor.atualizarValores({});estado();$('voltar_grupo').textContent='Voltar ao grupo';
        avisar('Conexão restabelecida. Pressione Enter para executar seu programa.');
    }catch(e){
        if(['ocupado','encerrada'].includes(e.codigo)){
            sala=null;if(queda)queda.motivo=e.message;estado();
            if(modo==='solo'){$('estado_partida').textContent=e.message+' Seu programa está preservado.';$('voltar_grupo').hidden=false;$('voltar_grupo').textContent='Escolher outra partida';}
        }else if(e.codigo!=='offline')avisar(e.message);
    }finally{retomando=false;}
}
async function sair(confirmar=true){
    if(confirmar&&!await perguntar('Sair da partida?','O estado desta partida será deixado para trás. Seu programa fica guardado e pode ser usado em outra instância do mesmo labirinto.',{botoes:[{rotulo:'Sair da partida',valor:true},{rotulo:'Continuar jogando',valor:false}]}))return;
    await repo.guardar();if(rpc.aberto)await rpc.pedir('sala','sair').catch(()=>{});
    visual.world=null;visual.frames=[];visual.pkg=null;modo='lobby';queda=null;sala=null;executando=false;
    $('tela_jogo').hidden=true;$('lobby').hidden=false;history.replaceState(null,'',location.pathname);
    await atualizarCatalogo();await listarPartidas();
}
async function abrirBiblioteca(reset=true){
    if(!selecionado)return;
    if(reset){limiteBiblioteca=0;bibliotecaMaze=selecionado;$('lista_programas').replaceChildren();}
    $('biblioteca_labirinto').textContent=pacote?.nome||'';
    if(!$('biblioteca').open)$('biblioteca').showModal();
    try{
        if(reset){
            const locals=await repo.locais(bibliotecaMaze);
            for(const d of locals.filter(x=>x.dirty||x.pending||x.conflict)){
                const article=elemento('article',undefined,{class:'publicacao'});article.append(elemento('h3',d.titulo),elemento('p',d.conflict?'Sua edição com conflito, guardada neste navegador.':'Rascunho neste navegador · alterações ainda não confirmadas no servidor.'));
                const button=elemento('button','Recuperar edição local');button.onclick=async()=>{editor.carregar(await repo.recuperar(d));$('biblioteca').close();if(modo==='lobby')await entrarTreino(pacote.carrinhos[0].id);};article.append(button);$('lista_programas').append(article);
            }
        }
        if(!rpc.aberto){$('mais_programas').hidden=true;$('lista_programas').append(elemento('p','Conecte-se para consultar as publicações do servidor.'));return;}
        const rows=await rpc.pedir('biblioteca','listar',{labirinto_id:bibliotecaMaze,offset:limiteBiblioteca});
        limiteBiblioteca+=rows.length;$('mais_programas').hidden=rows.length<50;
        if(!rows.length&&reset)$('lista_programas').append(elemento('p','Nenhuma publicação ainda. Monte um programa e use Gravar e publicar.'));
        for(const row of rows){
            const article=elemento('article',undefined,{class:'publicacao','data-versao':row.id});
            article.append(elemento('h3',row.titulo),elemento('p',row.estado==='publicado'?`Versão ${row.numero}${row.origem_id?' · derivada da publicação '+row.origem_id:''}`:'Seu rascunho privado'));
            if(row.estado==='publicado'){
                const votes=elemento('div',undefined,{class:'opinioes','aria-label':'Opinar sobre o programa'});
                for(const [id,label,key] of [[1,'Funciona','funciona'],[2,'Não funciona','nao_funciona'],[3,'Funciona em parte','funciona_em_parte']]){
                    const button=elemento('button',`${label} · ${row[key]}`,{'aria-pressed':String(Number(row.opiniao)===id),'data-opiniao':id});
                    button.onclick=async()=>{try{const result=await rpc.pedir('biblioteca','opinar',{id:Number(row.id),opiniao:id});
                        const counts=new Map(result.contagens.map(c=>[Number(c.tipo_id),Number(c.quantidade)]));
                        for(const b of votes.children){const type=Number(b.dataset.opiniao);b.textContent=['','Funciona','Não funciona','Funciona em parte'][type]+' · '+(counts.get(type)||0);b.setAttribute('aria-pressed',String(type===id));}
                    }catch(e){avisar(e.message);}};votes.append(button);
                }
                article.append(votes);
            }
            const load=elemento('button',row.estado==='publicado'?'Carregar uma cópia':'Abrir rascunho');
            load.onclick=async()=>{
                try{
                    if(executando){if(modo==='grupo')await rpc.pedir('sala','parar');else visual.world?.stop(carro);}
                    await repo.guardar();const source=await rpc.pedir('biblioteca','ler',{id:Number(row.id)});
                    const doc=source.estado==='publicado'?await repo.novo(bibliotecaMaze,source):await repo.recuperar({...source,localId:crypto.randomUUID(),dirty:false,geracao:0});
                    editor.carregar(doc);$('biblioteca').close();if(modo==='lobby')await entrarTreino(pacote.carrinhos[0].id);
                }catch(e){avisar(e.message);}
            };article.append(load);$('lista_programas').append(article);
        }
    }catch(e){avisar(e.message);}
}
async function preparaOffline(pkg){
    if(!('serviceWorker'in navigator))return;
    try{
        const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('cache')),6000))]),worker=registration.active;if(!worker)return;
        const channel=new MessageChannel();
        const result=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('cache')),15000);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data);};});
        worker.postMessage({tipo:'preparar',urls:[...pkg.carrinhos,...pkg.objetos].map(x=>x.imagem).filter(Boolean)},[channel.port2]);
        const ok=await result;if(pacote===pkg)$('status_offline').textContent=ok.ok?`${pkg.nome}: pronto para treino offline.`:'O labirinto foi guardado, mas algumas imagens ainda precisam de conexão.';
    }catch{if(pacote===pkg)$('status_offline').textContent='O labirinto foi guardado neste navegador. A preparação das imagens offline ainda está pendente.';}
}
rpc.addEventListener('conexao',async e=>{
    if(!e.detail){perdeuConexao();return;}
    repo.situacao();repo.salvar().catch(e=>repo.situacao(e.message));
    if(modo==='espera')await retomarGrupo();else if(modo==='solo'&&!recusouGrupo)await retomarGrupo(true);
    if(modo==='lobby'){await atualizarCatalogo();await listarPartidas();}estado();
});
rpc.addEventListener('mensagem',async e=>{
    const m=e.detail;
    if(m.tipo==='configuracao_camera'){visual.configurar(m.configuracao);localGravar('camera',m.configuracao).catch(()=>{});}
    if(m.tipo==='configuracao_editor')aplicarConfiguracaoEditor(m.configuracao);
    if(m.tipo==='sala_estado'&&modo==='grupo'&&m.instancia===sala)visual.receber(m);
    if(m.tipo==='programa_status'&&modo==='grupo'&&m.instancia===sala)atualizaExecucao(m);
    if(m.tipo==='sala_encerrada'&&['grupo','espera'].includes(modo)){
        visual.congelar();modo='espera';queda=null;sala=null;executando=false;$('estado_partida').textContent=m.motivo;
        const alone=await perguntar('Partida encerrada',m.motivo+' Seu programa está preservado.',{botoes:[{rotulo:'Continuar sozinho',valor:true},{rotulo:'Escolher outra partida',valor:false}]});
        if(alone){visual.local({solo:true});modo='solo';estado();$('voltar_grupo').textContent='Escolher outra partida';$('voltar_grupo').hidden=false;}
        else await sair(false);
    }
});
$('criar_partida').onclick=async()=>{try{await rpc.pedir('sala','criar',{labirinto_id:selecionado});await listarPartidas();}catch(e){avisar(e.message);listarPartidas();}};
$('treinar').onclick=()=>escolherCarrinhoTreino().catch(e=>avisar(e.message));
$('executar').onclick=()=>executar();$('sair').onclick=()=>sair();
$('voltar_grupo').onclick=()=>{if(queda){queda.fim=performance.now();queda.oferecido=false;oferecerSolo();}else if(!sala)sair(false);else retomarGrupo(true);};
for(const id of ['biblioteca_lobby','biblioteca_jogo'])$(id).onclick=()=>abrirBiblioteca();
$('fechar_biblioteca').onclick=()=>$('biblioteca').close();$('mais_programas').onclick=()=>abrirBiblioteca(false);
$('novo_programa').onclick=async()=>{
    if(!await perguntar('Começar outro programa?','O rascunho atual continuará disponível na biblioteca para sua identidade.',{botoes:[{rotulo:'Novo programa',valor:true},{rotulo:'Cancelar',valor:false}]}))return;
    if(executando){if(modo==='grupo')await rpc.pedir('sala','parar');else visual.world?.stop(carro);}
    editor.carregar(await repo.novo(selecionado));
};
$('resolver_conflito').onclick=async()=>{editor.carregar(await repo.resolverConflito());avisar('Sua edição será guardada em outro rascunho.');};
$('publicar').onclick=async()=>{
    for(const id of ['painel_programa','comandos','variaveis'])$(id).inert=true;
    try{const d=await repo.publicar();avisar(`Versão ${d.numero} publicada na biblioteca deste labirinto.`);}catch(e){avisar(e.message);}
    finally{for(const id of ['painel_programa','comandos','variaveis'])$(id).inert=false;}
};
$('ajuda').onclick=()=>perguntar('Como programar','Clique num comando para inserir no marcador. A/D selecionam e S insere. Espaço alterna Comandos e Programação. Setas movem o marcador; direita entra em repete/loop ou edita um valor, esquerda sai do bloco. Delete apaga o próximo comando. Enter executa ou interrompe. Escape abre a saída. Variáveis começam em zero; use Defina, Incremente e Multiplique para mudá-las. Multiplique substitui o valor da variável pelo produto com o número escolhido. Os chips mostram valores de debug. A biblioteca publica somente quando você usa Gravar e publicar. Os botões + e − alteram apenas o labirinto.',{botoes:[{rotulo:'Entendi',valor:true}]});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&modo!=='lobby'){e.preventDefault();sair();}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalacao=e;$('instalar').hidden=false;});
$('instalar').onclick=async()=>{if(instalacao){await instalacao.prompt();instalacao=null;$('instalar').hidden=true;}};
setInterval(()=>{if(modo==='lobby')listarPartidas();if(queda){if(queda.fim!==Infinity)estado();if(performance.now()>=queda.fim)oferecerSolo();}if(modo==='espera'&&rpc.aberto)retomarGrupo();},1000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
await Promise.all([rpc.iniciar(),carregarConfiguracaoEditor()]);await atualizarCatalogo();
window.baborace={rpc,repo,editor,visual,get modo(){return modo;},get sala(){return sala;},get carro(){return carro;},get pacote(){return pacote;}};
