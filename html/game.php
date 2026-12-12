<?php
$baboraceCookie = $_COOKIE['BaboRace'] ?? '';
if (!preg_match('/^[a-f0-9]{10}$/D', $baboraceCookie)) {
    $baboraceCookie = bin2hex(random_bytes(5));
    setcookie('BaboRace', $baboraceCookie, [
        'expires' => time() + 60 * 60 * 24 * 30,
        'path' => '/baborace/',
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}
header('Content-Type: text/html; charset=utf-8');
?>
<!DOCTYPE html> 
<!--- BaboRace - Desenvolvido por Victor Pellegrini Mammana - 2021_10_16 --->
<!--- Desenhos por Victoria Mammana --->
<html lang="pt-br">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate" />
<meta http-equiv="Pragma" content="no-cache" />
<meta http-equiv="Expires" content="0" />

	<head>
        <link rel="icon" href="../favicon.ico">
		<title>
		BaboRace — Corrida da Babolina
		</title>
	</head>
<style>
:root {
    --altura-barra: 64px;
    --largura-programa: clamp(260px, 24vw, 380px);
    --altura-programa: clamp(190px, 32vh, 320px);
}
html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
body { background: radial-gradient(#0047ea, #151515); }
#barra_superior, #comandos, #acoes, #contem, #programa, #area_jogo { box-sizing: border-box; }
#barra_superior { position: absolute; inset: 0 0 auto; height: var(--altura-barra); z-index: 1000; background: blue; }
#comandos { position: absolute; inset: 0 96px 0 0; overflow-x: auto; overflow-y: hidden; border: 1px solid white; }
#acoes { position: absolute; top: 0; right: 0; width: 96px; height: 100%; display: flex; flex-direction: column; }
#acoes input { flex: 1; min-height: 0; width: 100%; padding: 0; font: 16px sans-serif; background: red; color: black; }
#seta { position: absolute; width: 18px; height: 22px; visibility: hidden; pointer-events: none; z-index: 2; }
.exemplo { position: absolute; box-sizing: border-box; }
img { display: block; }
input[type="text"] { font-size: 1em; line-height: 1em; padding: 0; border: 1px solid black; }
#contem { position: absolute; top: var(--altura-barra); right: 0; bottom: 0; width: var(--largura-programa); background: #18234d; border-left: 1px solid #8a92ad; z-index: 100; }
#programa { position: absolute; inset: 0 0 48px; width: 100%; height: calc(100% - 48px); border: 1px solid black; overflow: auto; }
#creditos { position: absolute; bottom: 0; left: 8px; right: 8px; height: 44px; color: white; font: 11px/14px sans-serif; }
#jogo { position: absolute; top: var(--altura-barra); left: 0; right: var(--largura-programa); bottom: 0; }
#area_jogo { position: absolute; inset: 0; overflow: auto; overscroll-behavior: contain; overflow-anchor: none; background: #10204a; }
#superficie_jogo { position: relative; overflow: hidden; }
#principal { position: absolute; width: 3000px; height: 3000px; margin: 0; padding: 0; overflow: hidden; background: #10388d; transform-origin: 0 0; }
#controles_zoom { position: absolute; top: 12px; right: 20px; z-index: 10; display: flex; align-items: center; gap: 4px; padding: 5px; border: 1px solid #879cc6; border-radius: 8px; background: #10204a; color: white; font: 14px sans-serif; }
#controles_zoom button { min-width: 36px; min-height: 36px; border: 1px solid #879cc6; border-radius: 4px; background: #243f75; color: white; font: inherit; cursor: pointer; }
#controles_zoom button:hover:not(:disabled) { background: #365a9d; }
#controles_zoom button:focus-visible { outline: 3px solid yellow; outline-offset: 2px; }
#controles_zoom button:disabled { opacity: 0.45; cursor: default; }
#nivel_zoom { min-width: 46px; text-align: center; font-variant-numeric: tabular-nums; }
#zoom_restaurar { margin-left: 4px; padding: 0 8px; }
@media (max-width: 800px) {
    #contem { top: auto; left: 0; width: auto; height: var(--altura-programa); border-left: 0; border-top: 1px solid #8a92ad; }
    #jogo { right: 0; bottom: var(--altura-programa); }
}
</style>

<body aria-busy="true">
<div id="carregamento" role="status" aria-live="polite" style="position:fixed;inset:0;z-index:3000;background:#10204a;color:white;text-align:center;padding-top:25vh;font:1.2rem sans-serif;">
    <p id="mensagem_carregamento">Carregando o jogo…</p>
    <button id="tentar_novamente" type="button" hidden onclick="location.reload()">Tentar novamente</button>
    <p><a href="./index.html" style="color:yellow">Voltar aos carrinhos</a></p>
</div>




<div id="barra_superior">
    <div id="comandos" tabindex="0" aria-label="Comandos de programação">
        <img id="seta" src="../php/imagens/seta_boa.png" alt="Comando selecionado">
    </div>
    <div id="acoes">
        <input id="help" type="button" value="Ajuda" onclick="alert('Clique nos comandos para montar o programa. A e D selecionam comandos; S insere. As setas movem o ponto de inserção; seta à direita edita o bloco e seta à esquerda sai dele. Delete apaga o comando seguinte. Enter executa o programa. Os botões + e − ajustam apenas o zoom do labirinto; 100% restaura o tamanho original. A câmera mantém seu carrinho visível conforme o modo definido pela administração. Cada jogador tem seu próprio zoom. Use as barras de rolagem da área do jogo para explorar o tabuleiro. O comando se ainda não está disponível.')">
        <input id="sair" type="button" value="Sair" onclick="window.usuarios.logout(); window.open(url_retorna, '_self')">
    </div>
</div>
<div id="contem">
    <div id="programa" tabindex="0" aria-label="Programa do carrinho"></div>
    <div id="creditos">Autor: Victor Pellegrini Mammana<br>CEMADEN · Design: Babolina</div>
</div>
<div id="jogo">
    <div id="area_jogo" tabindex="0" role="region" aria-label="Tabuleiro do jogo">
        <div id="superficie_jogo"><div id="principal"></div></div>
    </div>
    <div id="controles_zoom" role="group" aria-label="Zoom do labirinto">
        <button id="zoom_diminuir" type="button" aria-label="Diminuir zoom do labirinto" title="Diminuir zoom do labirinto">−</button>
        <output id="nivel_zoom" aria-live="polite" aria-atomic="true" aria-label="Zoom atual">100%</output>
        <button id="zoom_aumentar" type="button" aria-label="Aumentar zoom do labirinto" title="Aumentar zoom do labirinto">+</button>
        <button id="zoom_restaurar" type="button" aria-label="Restaurar zoom do labirinto para 100%" title="Restaurar 100% e enquadrar seu carrinho">100%</button>
    </div>
</div>
<script>

var url_retorna;
var whoami;
var razao_botoes = 0.4;

var voices = speechSynthesis.getVoices();

voices.forEach(function(voice) {
  console.log(voice.name, voice.default ? voice.default :'');
});



whoami = new URLSearchParams(location.search).get('usuario') || 'victor';
//alert(whoami);


function speakText(text) {
  // stop any speaking in progress
  window.speechSynthesis.cancel();

  // speak text
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'pt-br';
//  utterance.voice = voices[34]; 
  window.speechSynthesis.speak(utterance);
}

function busca_url_retorna(){
           var resposta="";
           var url='../php/retorna.php';
           var oReq=new XMLHttpRequest();
           oReq.open("GET", url, false);
           oReq.onload = function (e) {
                     url_retorna=oReq.responseText;
                     }
           oReq.send();
}


function ajusta_tamanho_do_exemplo(container, exemplo_entrada, borda_str){

let altura = parseInt(container.getBoundingClientRect().height);
let borda =parseInt(borda_str.replace("px","")) / 1.5;
let exemplo = exemplo_entrada.children[0].children[0];

//console.log(exemplo);
//console.log(exemplo.innerHTML);
//console.log(exemplo.getBoundingClientRect().height);
//console.log(exemplo.parentElement);
//console.log(exemplo.parentElement.parentElement);
	exemplo.style.display = "block";
	exemplo.style.visibility = "visible";
	exemplo.style.fontSize = Math.min(20, altura * 0.32) + "px";
	exemplo.parentElement.style.top = "0px";
	exemplo.parentElement.style.padding = "0px";
	exemplo.parentElement.style.height = exemplo.style.fontSize;
	exemplo.parentElement.parentElement.style.height = exemplo.getBoundingClientRect().height + "px";
	exemplo.style.top="0px";
	exemplo.parentElement.style.width = exemplo.getBoundingClientRect().width + borda + "px";

	exemplo.parentElement.parentElement.style.width = exemplo.parentElement.style.width;
	return parseInt(exemplo.parentElement.parentElement.style.width.replace("px","")) + borda;	


}

function ajusta_tamanho_de_todos_exemplos(container){
    let x = 4;
    for (const bloco of window.config_comandos.lista_de_exemplos) {
        bloco.face.style.left = x + "px";
        const largura = ajusta_tamanho_do_exemplo(container, bloco.face, window.config_comandos.borderradius);
        x += largura + 8;
    }
    window.config_comandos.move_seta_selecao();
}

function limpa_todos_blink(config){
let i;

let lista = document.getElementsByClassName(config.classe_div);
for (i=0; i < lista.length; i++) {
	lista[i].style.pai.fim_blink();
	
} 

}


function habilita_programa(programa, comandos){
					programa.style.opacity = window.controle.opacidade_selecionado;
					comandos.style.opacity = window.controle.opacidade_nao_selecionado;
					programa.style.border = window.controle.borda_selecionado; 
					comandos.style.border = window.controle.borda_nao_selecionado;
					window.controle.toggle_comandos_programa = "comandos/programa";

	speakText(window.controle.toggle_comandos_programa); 
}


function habilita_comandos(programa, comandos){
					comandos.style.opacity = window.controle.opacidade_selecionado;
					programa.style.opacity = window.controle.opacidade_nao_selecionado; 
					comandos.style.border = window.controle.borda_selecionado; 
					programa.style.border = window.controle.borda_nao_selecionado;
					window.controle.toggle_comandos_programa = "comandos/programa";
					comandos.focus(); 
	speakText(window.controle.toggle_comandos_programa); 
}

function swap(lista, indice_origem, indice_destino){

let troca = lista[indice_origem];
lista[indice_origem] = lista[indice_destino];
lista[indice_destino] = troca;

}

function isCharNumber(c) {
  return c >= '0' && c <= '9';
}

function scroll_programa(programa){
let correcao_y = 0;
let elemento = programa.style.ponto_de_insercao.face;
//console.log("elemento funcao");
//console.log(elemento);
while (elemento != programa){
	correcao_y = correcao_y +parseInt( elemento.style.top.replace("px",""));
	elemento = elemento.parentElement;
	//console.log("correcao_y: " + correcao_y);
}

if ( ((correcao_y +  3* parseInt(programa.style.ponto_de_insercao.face.style.height.replace("px","")) ) - programa.scrollTop) > parseInt(contem.clientHeight))
{

	programa.scrollTop=parseInt( (correcao_y + 3* parseInt(programa.style.ponto_de_insercao.face.style.height.replace("px",""))) - parseInt(contem.clientHeight) );
	//console.log("scroll top -> "+programa.scrollTop+ " contem_height: "+contem.clientHeight+ " correcao_y: "+correcao_y);
}

if (correcao_y< programa.scrollTop) {
        let itz = parseInt(correcao_y - 4 * parseInt(programa.style.ponto_de_insercao.face.style.height.replace("px","")));
	if (itz > 0)
	{
		programa.scrollTop = itz ;
	}
	else
	{
		programa.scrollTop = 0;
	}
}

}

function entra_no_bloco (){
let pai =  programa.style.ponto_de_insercao.elemento_pai;
	if (["desvio", "principal", "repeticao"].includes(pai.instrucoes[pai.indice_ponto_de_blinking]?.tipo)) {
		programa.style.ponto_de_insercao = pai.instrucoes[pai.indice_ponto_de_blinking].ativa_ponto_de_insercao(0); // coloca no comeco
		let removed2 = pai.instrucoes.splice(pai.indice_ponto_de_insercao,1); 
					//console.log("direita");
					//console.log(removed2[0]);
					removed2[0].face.remove();
					removed2[0]={};
					removed2=[];
					document.getElementById('programa').style.principal.innerHTML=''; 
					document.getElementById('programa').style.principal.mostra();
					limpa_todos_blink(window.config);
					return;

	}
} // fim entra_no_bloco


document.addEventListener("keydown",
function (e){

if (!window.config || !window.controle?.central) return;
if (e.target.matches('button, input[type="button"], a') || e.target.closest('#area_jogo')) return;
window.config.parametro_de_tamanho = comandos.getBoundingClientRect().height;
window.controle.central.inatividade = Date.now();

if (e.target.className == "entrada") {

	if (!(e.key == "ArrowUp" || e.key == "ArrowDown" || e.key == "Enter" || (e.key == "ArrowRight"))) { return;}
}

if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Enter", "Delete", "Backspace"].includes(e.key)) e.preventDefault();
let pai = programa.style.ponto_de_insercao.elemento_pai;

if (e.keyCode == 32) 
	{ 
			if (window.controle.toggle_comandos_programa == "comandos/programa") 
				{
					habilita_programa(programa, comandos);
				} 
				else 
				{
					habilita_comandos(programa, comandos);
				}
	return; 
	}
if (e.key == "s" && window.controle.toggle_comandos_programa == "comandos/programa" ) {
	window.config_comandos.insere_bloco_apontado_pela_seta_selecao();
}
 
if (e.key == "Enter" && window.controle.toggle_comandos_programa == "comandos/programa" ) { limpa_todos_blink(window.config);
			 if (window.config.em_execucao) 
				{
					window.config.reset = true; 
					setTimeout(function () {if (window.config.em_execucao) {alert("Nao foi possivel parar a execucao!");} else {window.bloco1.monta_executavel(programa.style.principal);}}, 1000);
				}
			else {
				window.bloco1.monta_executavel(programa.style.principal);
			}

		      }

if ((e.key == "Delete" || e.key == "Backspace") && window.controle.toggle_comandos_programa == "comandos/programa" ) { // hackead para apple que fornece backspace quando digita delete
	if (pai.indice_ponto_de_blinking <= pai.instrucoes.length - 1 && pai.indice_ponto_de_blinking >0)
	{
		let removed3 = pai.instrucoes.splice(pai.indice_ponto_de_blinking,1);
		removed3[0].face.remove();
		removed3[0]={};
		removed3=[];
		document.getElementById('programa').style.principal.innerHTML=''; 
		document.getElementById('programa').style.principal.mostra();
		limpa_todos_blink(window.config);
		return;
	
	} 

}		


if (e.key == "ArrowUp" && window.controle.toggle_comandos_programa == "comandos/programa" ) { if (pai.indice_ponto_de_insercao>0) { swap(pai.instrucoes,pai.indice_ponto_de_insercao, pai.indice_ponto_de_insercao - 1);  pai.indice_ponto_de_insercao--; } }
if (e.key == "ArrowDown" && window.controle.toggle_comandos_programa == "comandos/programa"  ) { if (pai.indice_ponto_de_insercao< pai.instrucoes.length - 1) { swap(pai.instrucoes,pai.indice_ponto_de_insercao, pai.indice_ponto_de_insercao + 1);  pai.indice_ponto_de_insercao++; } }
if (e.key == "ArrowRight" && window.controle.toggle_comandos_programa == "comandos/programa"  ) { if (pai.indice_ponto_de_blinking <= pai.instrucoes.length - 1 && pai.indice_ponto_de_blinking >0) 
				{ 
					if (e.target.className != "entrada") {
						pai.instrucoes[pai.indice_ponto_de_blinking].edit_box.focus();
						pai.instrucoes[pai.indice_ponto_de_blinking].edit_box.selectionStart = 0;
						pai.instrucoes[pai.indice_ponto_de_blinking].edit_box.selectionEnd = pai.instrucoes[pai.indice_ponto_de_blinking].edit_box.value.length;
					}
	
					return;
				} 
			}


if (e.key == "a" && window.controle.toggle_comandos_programa == "comandos/programa"  ) { 
	window.config_comandos.retorna_seta_selecao();
	window.config_comandos.move_seta_selecao();
	return;

}

if (e.key == "d" && window.controle.toggle_comandos_programa == "comandos/programa"  ) { 
	window.config_comandos.avanca_seta_selecao();
	window.config_comandos.move_seta_selecao();
	return;

}



if (e.key == "ArrowLeft" && window.controle.toggle_comandos_programa == "comandos/programa"  ) { 
	if ( pai.elemento_pai != document.getElementById("programa")) {
		let removed = pai.instrucoes.splice(pai.indice_ponto_de_insercao,1);  
		pai.indice_ponto_de_insercao=-1;
		let guarda = pai.elemento_pai.indice_ponto_de_insercao;
		//alert(guarda);
		programa.style.ponto_de_insercao = pai.elemento_pai.ativa_ponto_de_insercao(guarda);
		programa.style.ponto_de_insercao.elemento_pai.indice_ponto_de_insercao = guarda;
		//console.log("esquerda");
		//console.log(removed);
		removed[0].face.remove();
		removed[0]={};
		removed=[];
		limpa_todos_blink(window.config);	
		document.getElementById('programa').style.principal.innerHTML=''; 
		document.getElementById('programa').style.principal.mostra();
		scroll_programa(programa);
		return;
	}
}

pai.indice_ponto_de_blinking = pai.indice_ponto_de_insercao + 1;

limpa_todos_blink(window.config);
if (pai.indice_ponto_de_blinking <= pai.instrucoes.length - 1) { 
		if (["freio", "delay", "va_para_x", "va_para_y", "Fy", "Fx", "repeticao", "desvio", "principal"].includes(pai.instrucoes[pai.indice_ponto_de_blinking].tipo) ) {
				pai.instrucoes[pai.indice_ponto_de_blinking].inicia_blink();
		}
}

document.getElementById('programa').style.principal.innerHTML=''; 
document.getElementById('programa').style.principal.mostra();
//console.log(contem.clientHeight + " - " + programa.style.ponto_de_insercao.face.style.top.replace("px","") );

scroll_programa(programa);

}, false
)

function acao(){


window.controle.selecionado.desliza(0.1,0,300); 


//window.movel1.gira(1,2000)

}


busca_url_retorna();
</script>

<script type="module">
	import { movel } from "./objetos.js";
	import { controle_geral } from "./objetos.js";
	import { configuracoes } from "./mod_bloco.js";
	import { bloco } from "./mod_bloco.js";
	import { usuarios } from "./usuarios.js";
	import { websocketa } from "./websocketa.js";

function insere_bloco(objeto, tipo){
if (tipo === "desvio") {
    alert("Este comando ainda não está disponível. Aguarde a próxima versão.");
    return;
}
window.controle.central.inatividade = Date.now();

let objeto_itz = new bloco(window.config, null, null, objeto.esquerda, objeto.topo, tipo, objeto.guarda_altura, objeto.guarda_largura, objeto);
objeto.insere_instrucao(objeto_itz);
document.getElementById('programa').style.principal.innerHTML=''; document.getElementById('programa').style.principal.mostra();
scroll_programa(programa);
}

window.insere_bloco = insere_bloco;

window.addEventListener("pagehide", function () {
    window.conexao_socket?.conn_websocket.close();
});


window.addEventListener("load", async function () {
try {
const programa = document.getElementById("programa");
const comandos = document.getElementById("comandos");
const contem = document.getElementById("contem");

window.controle = new controle_geral(document.getElementById("principal")); // principal eh onde estah o tabuleiro
window.controle.espacamento_superior = document.getElementById("comandos").clientHeight; 
window.conexao_socket = new websocketa();
window.conexao_socket.controle = window.controle;
window.controle.socket = window.conexao_socket;

programa.style.opacity = window.controle.opacidade_nao_selecionado;
comandos.style.opacity = window.controle.opacidade_selecionado;
programa.style.border = window.controle.borda_nao_selecionado;
comandos.style.border = window.controle.borda_selecionado;

window.usuarios = new usuarios(whoami);
window.usuarios.cookie = <?php echo json_encode($baboraceCookie); ?>;
window.usuarios.websocket = window.conexao_socket;
window.controle.usuarios = window.usuarios;
window.controle.url_retorna = url_retorna;


window.usuarios.carrega_lista_usuarios();
//alert(window.usuarios.usuario_local.on_line);

console.log("usuario_local");
console.log(window.usuarios.usuario_local);

if (!window.usuarios.login()) return;
//let mensagem_login ='{"tipo":"login","user":"'+window.usuarios.usuarios[window.usuarios.usuario_local.id].apelido+'"}' ;
//window.conexao_socket.manda_mensagem(mensagem_login);
window.usuarios.usuarios[window.usuarios.usuario_local.id].online = "in";

const [, , configuracaoCamera] = await Promise.all([
    window.controle.palco.carrega_json_cenario(),
    window.controle.cria_moveis_dos_usuarios(),
    fetch('./configuracoes.php', { cache: 'no-store' }).then(resposta => {
        if (!resposta.ok) throw new Error('Configuração indisponível.');
        return resposta.json();
    }).catch(() => null),
]);
window.controle.palco.recebe_configuracao_camera(configuracaoCamera);

	window.controle.inicia_animacao();

const palco = window.controle.palco;
const diminuirZoom = document.getElementById('zoom_diminuir');
const aumentarZoom = document.getElementById('zoom_aumentar');
function ajusta_zoom(valor) {
    palco.define_zoom(valor);
    document.getElementById('nivel_zoom').textContent = Math.round(palco.zoom * 100) + '%';
    diminuirZoom.disabled = palco.zoom <= palco.zoom_minimo;
    aumentarZoom.disabled = palco.zoom >= palco.zoom_maximo;
    window.controle.central.inatividade = Date.now();
}
diminuirZoom.addEventListener('click', () => ajusta_zoom(palco.zoom - 0.25));
aumentarZoom.addEventListener('click', () => ajusta_zoom(palco.zoom + 0.25));
document.getElementById('zoom_restaurar').addEventListener('click', () => ajusta_zoom(1));
ajusta_zoom(1);

var habilita_evento_programa = true;
var habilita_evento_comandos = true;




programa.addEventListener("mouseover", 
function (){
if (habilita_evento_programa){
	habilita_programa(programa, comandos);	
	habilita_evento_programa = false;
}
}
);

programa.addEventListener("mouseout",
function () { habilita_evento_programa = true;}
);



comandos.addEventListener("mouseover", 
function (){
if (habilita_evento_comandos){
	habilita_comandos(programa, comandos);	
	habilita_evento_comandos = false;
}
}
);

programa.addEventListener("mouseout",
function () { habilita_evento_comandos = true;}
);

var espacamento    = comandos.getBoundingClientRect().height * 0.1;
var correcao_borda = comandos.getBoundingClientRect().height * 0.02;



//programa.style.height = "600px";
//alert(contem.getBoundingClientRect().width);
//contem.style.width = programa.offsetWidth + "px";
//contem.style.height = programa.offsetHeight; 
	

window.config = new configuracoes(programa, comandos.getBoundingClientRect().height, programa.getBoundingClientRect().width);
//window.config.topo=parseInt(document.getElementById("comandos").getBoundingClientRect().height) * 0.001; // usando comandos como escala
//window.config.altura =  parseInt(document.getElementById("comandos").getBoundingClientRect().height) * 0.5;
//window.config.altura_insercao = parseInt(document.getElementById("comandos").getBoundingClientRect().height) * 0.5;
//window.config.font_ponto_insercao = window.config.altura_insercao/1.1 ;
//window.config.fonte_tamanho = window.config.font_ponto_insercao; 
//window.config.padding_inferior = parseInt(document.getElementById("comandos").getBoundingClientRect().height) * 0.2;
window.bloco1 = new bloco(window.config, null, null, window.config.esquerda, window.config.topo, "principal", window.config.altura, window.config.largura, window.config.elemento_pai);
window.config.movel = window.controle.central;
//	window.controle.central.posicao_percentual_x=window.controle.posicao_inicial_percentual_x; // sempre posicione o movel depois do config
//	window.controle.central.posicao_percentual_y=window.controle.posicao_inicial_percentual_y + window.controle.objetos_em_cena.indexOf(window.controle.central);

window.config_comandos = new configuracoes(comandos, comandos.getBoundingClientRect().height, programa.getBoundingClientRect().width);
window.config_comandos.seta_selecao = document.getElementById("seta");


//window.config_comandos.topo=parseInt(document.getElementById("comandos").getBoundingClientRect().height) * 0.05;
//window.config_comandos.altura =  parseInt(document.getElementById("comandos").getBoundingClientRect().height) * 0.5;
//window.config_comandos.largura = 200;


window.bloco_repete = new bloco(config_comandos, null, null, config_comandos.esquerda, config_comandos.topo, "repeticao_exemplo", config_comandos.altura, config_comandos.largura, config_comandos.elemento_pai);
window.bloco_repete.face.addEventListener ("click",
function () {window.insere_bloco(document.getElementById('programa').style.ponto_de_insercao.elemento_pai, 'repeticao');});
bloco_repete.mostra();
window.config_comandos.largura = ajusta_tamanho_do_exemplo(comandos, window.bloco_repete.face, window.config_comandos.borderradius);
window.config_comandos.lista_de_exemplos.push(window.bloco_repete);


window.config_comandos.esquerda = window.config_comandos.esquerda + window.config_comandos.largura + espacamento;
window.bloco_va_para_x = new bloco(config_comandos, null, null, config_comandos.esquerda, config_comandos.topo, "va_para_x_exemplo", config_comandos.altura, config_comandos.largura, config_comandos.elemento_pai);
window.bloco_va_para_x.face.addEventListener ("click",
function () {window.insere_bloco(document.getElementById('programa').style.ponto_de_insercao.elemento_pai, 'va_para_x');});
bloco_va_para_x.mostra();
window.config_comandos.largura = ajusta_tamanho_do_exemplo(comandos, window.bloco_va_para_x.face, window.config_comandos.borderradius);
window.config_comandos.lista_de_exemplos.push(window.bloco_va_para_x);

window.config_comandos.esquerda = window.config_comandos.esquerda + window.config_comandos.largura + espacamento;
window.bloco_va_para_y = new bloco(config_comandos, null, null, config_comandos.esquerda, config_comandos.topo, "va_para_y_exemplo", config_comandos.altura, config_comandos.largura, config_comandos.elemento_pai);
window.bloco_va_para_y.face.addEventListener ("click",
function () {window.insere_bloco(document.getElementById('programa').style.ponto_de_insercao.elemento_pai, 'va_para_y');});
bloco_va_para_y.mostra();
window.config_comandos.largura = ajusta_tamanho_do_exemplo(comandos, window.bloco_va_para_y.face, window.config_comandos.borderradius);
window.config_comandos.lista_de_exemplos.push(window.bloco_va_para_y);

window.config_comandos.esquerda = window.config_comandos.esquerda + window.config_comandos.largura + espacamento;
window.bloco_Fx = new bloco(config_comandos, null, null, config_comandos.esquerda, config_comandos.topo, "Fx_exemplo", config_comandos.altura, config_comandos.largura, config_comandos.elemento_pai);
window.bloco_Fx.face.addEventListener ("click",
function () {window.insere_bloco(document.getElementById('programa').style.ponto_de_insercao.elemento_pai, 'Fx');});
bloco_Fx.mostra();
window.config_comandos.largura = ajusta_tamanho_do_exemplo(comandos, window.bloco_Fx.face, window.config_comandos.borderradius);
window.config_comandos.lista_de_exemplos.push(window.bloco_Fx);

window.config_comandos.esquerda = window.config_comandos.esquerda + window.config_comandos.largura + espacamento;
window.bloco_Fy = new bloco(config_comandos, null, null, config_comandos.esquerda, config_comandos.topo, "Fy_exemplo", config_comandos.altura, config_comandos.largura, config_comandos.elemento_pai);
window.bloco_Fy.face.addEventListener ("click",
function () {window.insere_bloco(document.getElementById('programa').style.ponto_de_insercao.elemento_pai, 'Fy');});
bloco_Fy.mostra();
window.config_comandos.largura = ajusta_tamanho_do_exemplo(comandos, window.bloco_Fy.face, window.config_comandos.borderradius);
window.config_comandos.lista_de_exemplos.push(window.bloco_Fy);

window.config_comandos.esquerda = window.config_comandos.esquerda + window.config_comandos.largura + espacamento;
window.bloco_delay = new bloco(config_comandos, null, null, config_comandos.esquerda, config_comandos.topo, "delay_exemplo", config_comandos.altura, config_comandos.largura, config_comandos.elemento_pai);
window.bloco_delay.face.addEventListener ("click",
function () {window.insere_bloco(document.getElementById('programa').style.ponto_de_insercao.elemento_pai, 'delay');});
bloco_delay.mostra();
window.config_comandos.largura = ajusta_tamanho_do_exemplo(comandos, window.bloco_delay.face, window.config_comandos.borderradius);
window.config_comandos.lista_de_exemplos.push(window.bloco_delay);

window.config_comandos.esquerda = window.config_comandos.esquerda + window.config_comandos.largura + espacamento;
window.bloco_freio = new bloco(config_comandos, null, null, config_comandos.esquerda, config_comandos.topo, "freio_exemplo", config_comandos.altura, config_comandos.largura, config_comandos.elemento_pai);
window.bloco_freio.face.addEventListener ("click",
function () {window.insere_bloco(document.getElementById('programa').style.ponto_de_insercao.elemento_pai, 'freio');});
bloco_freio.mostra();
window.config_comandos.largura = ajusta_tamanho_do_exemplo(comandos, window.bloco_freio.face, window.config_comandos.borderradius);
window.config_comandos.lista_de_exemplos.push(window.bloco_freio);

window.config_comandos.esquerda = window.config_comandos.esquerda + window.config_comandos.largura + espacamento;
window.bloco_desvio = new bloco(config_comandos, null, null, config_comandos.esquerda, config_comandos.topo, "desvio_exemplo", config_comandos.altura, config_comandos.largura, config_comandos.elemento_pai);
window.bloco_desvio.face.addEventListener ("click",
function () {window.insere_bloco(document.getElementById('programa').style.ponto_de_insercao.elemento_pai, 'desvio');});
bloco_desvio.mostra();
window.config_comandos.largura = ajusta_tamanho_do_exemplo(comandos, window.bloco_desvio.face, window.config_comandos.borderradius);
window.config_comandos.lista_de_exemplos.push(window.bloco_desvio);






programa.style.principal = bloco1;
programa.style.ponto_de_insercao =  bloco1.ativa_ponto_de_insercao(0);
bloco1.mostra(0);
//ajusta_tamanho_de_todos_exemplos(comandos);


let atualizacao_tela;
const retamanho = new ResizeObserver(() => {
    cancelAnimationFrame(atualizacao_tela);
    atualizacao_tela = requestAnimationFrame(() => {
        window.config.parametro_de_tamanho = comandos.getBoundingClientRect().height;
        window.config.parametro_de_largura = programa.clientWidth;
        window.config_comandos.parametro_de_tamanho = comandos.getBoundingClientRect().height;
        programa.style.principal.mostra();
        ajusta_tamanho_de_todos_exemplos(comandos);
        palco.redimensiona();
        window.controle.correcao_de_palco();
    });
});
retamanho.observe(document.getElementById('area_jogo'));
retamanho.observe(programa);
retamanho.observe(comandos);
ajusta_tamanho_de_todos_exemplos(comandos);
window.controle.toggle_comandos_programa = "comandos/programa";
comandos.focus({preventScroll: true});

document.getElementById('carregamento').hidden = true;
document.body.setAttribute('aria-busy', 'false');
} catch (erro) {
    console.error(erro);
    if (window.controle) window.controle.pronto_para_animar = false;
    if (window.usuarios?.usuario_local?.id) {
        fetch('../php/login_usuario.php?id_usuario=' + encodeURIComponent(window.usuarios.usuario_local.id) + '&operacao=out').catch(console.error);
    }
    window.conexao_socket?.conn_websocket.close();
    document.getElementById('mensagem_carregamento').textContent = 'Não foi possível carregar o jogo. Verifique a conexão e tente novamente.';
    document.getElementById('tentar_novamente').hidden = false;
    document.body.setAttribute('aria-busy', 'false');
}
});
						//window.movel1.posiciona_percentual(50,50);
    </script>
</body>
</html>

