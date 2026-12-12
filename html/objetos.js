// BaboRace - Desenvolvido por Victor Pellegrini Mammana - 2021_10_16

import { normaliza_camera } from './configuracao_camera.js';

// é preciso avaliar se transitio="all 0.05s linear" eh realmente necessario para o this.controle.central... serah que eh? 
// cuidado quando coloca animacao em objetos fixos. Por algum motivo corrompe o posicionamento. Eu acredito que seja um problema de timing
// cuidado com o timing de acrescenta_objeto_x

function noSegmento(px, py, qx, qy, rx, ry){

        if (qx <= Math.max(px,rx) && qx >= Math.min(px, rx) && qy <= Math.max(py, ry) && qy >= Math.min(py, ry)) return true;
        return false;

}

function orientacao(px, py, qx, qy, rx, ry){
        var val = (qy - py) * (rx - qx) - (qx - px) * (ry - qy);

        if (val == 0) {return 0;}

        return (val>0)? 1: 2;

}

function interseccao_retas(p1_x, p1_y, q1_x, q1_y, p2_x, p2_y, q2_x, q2_y){
// esta funcao verifica se a reta formada entre p1-q1 intersecta a reta formada entre p2-q2
        var o1=orientacao(p1_x, p1_y, q1_x, q1_y, p2_x, p2_y);
        var o2=orientacao(p1_x, p1_y, q1_x, q1_y, q2_x, q2_y);
        var o3=orientacao(p2_x, p2_y, q2_x, q2_y, p1_x, p1_y);
        var o4=orientacao(p2_x, p2_y, q2_x, q2_y, q1_x, q1_y);

        if (o1 != o2 && o3 != o4){
                return true;
        }

        // Casos Especiais

        if (o1 == 0 && noSegmento(p1_x, p1_y, p2_x, p2_y, q1_x, q1_y)) {return true;}
        if (o2 == 0 && noSegmento(p1_x, p1_y, q2_x, q2_y, q1_x, q1_y)) {return true;}
        if (o3 == 0 && noSegmento(p2_x, p2_y, p1_x, p1_y, q2_x, q2_y)) {return true;}
        if (o4 == 0 && noSegmento(p2_x, p2_y, q1_x, q1_y, q2_x, q2_y)) {return true;}

        return false;
}




function intersect(a, b) { // retorna a interseccao de duas arrays, obtida do stackoverflow https://stackoverflow.com/questions/16227197/compute-intersection-of-two-arrays-in-javascript/16227294#16227294
    var t;
    if (b.length > a.length) t = b, b = a, a = t; // indexOf to loop over shorter
    return a.filter(function (e) {
        return b.indexOf(e) > -1;
    });
}


function doOverlap( l1x, l1y,  r1x, r1y,  l2x, l2y,  r2x, r2y) {
//console.log(l1x+ " - " + l1y+ " - " +  r1x+ " - " + r1y+ " - " +  l2x+ " - " + l2y+ " - " +  r2x+ " - " + r2y);
 	// fonte: geeksforgeeks
        // To check if either rectangle is actually a line
        // For example : l1 ={-1,0} r1={1,1} l2={0,-1} r2={0,1}
 
        if (l1x == r1x || l1y == r1y ||
        l2x == r2x || l2y == r2y) {
            // the line cannot have positive overlap
            return false;
        }
 
        // If one rectangle is on left side of other
        if (l1x >= r2x || l2x >= r1x) {
            return false;
        }
 
        // If one rectangle is above other
        if (r1y <= l2y || r2y <= l1y) {
            return false;
        }
 
        return true;
    }

class sistema_de_colisao {

constructor (largura_tabuleiro, altura_tabuleiro, controle){
	this.controle = controle;
	this.largura_tabuleiro = largura_tabuleiro;
	this.altura_tabuleiro = altura_tabuleiro;
	this.matriz_colisao_x = [];
	this.matriz_colisao_y = [];
	//this.inicializa_matrizes(); Nao precisa inicializar as matrizes se for usar o metodo preenche. Nao eh proibido, mas eh inutil

}

inicializa_matrizes(){
	let i;
  	for (i=0; i < this.largura_tabuleiro + 1; i++) {
		let objetos=[];
		this.matriz_colisao_x.push(objetos);
	}
	let j;
  	for (j=0; j < this.altura_tabuleiro + 1; j++) {
		let objetos=[];
		this.matriz_colisao_y.push(objetos);
	}
}


preenche_matriz_x (){ // preenche a partir de uma lista de objetos cuja colisao tem que ser monitorada. Mas pode ser preenchido de outra forma
// este metodo de preenchimento requer que toda a lista de objetos que colidem seja conhecida a priori e tem que zerar as matrizes
	let i,j;
	this.matriz_colisao_x.length = 0;
	for (i=0; i<this.largura_tabuleiro; i++){
	let objetos = [];
	  for (j=0; j < this.controle.objetos_que_colidem.length; j++) {
		let objeto = this.controle.objetos_que_colidem[j];
		let img_no_div = objeto.lista_de_fantasias[objeto.fantasia - 1];
		if ( i >= parseInt(img_no_div.style.left.replace("px","")) && i <= (parseInt(img_no_div.style.left.replace("px","")) + img_no_div.width))
			{ objetos.push(j); }
	  }
	this.matriz_colisao_x.push(objetos);
	}
	
}

preenche_matriz_y (){ // preenche a partir de uma lista de objetos cuja colisao tem que ser monitorada. Mas pode ser preenchido de outra forma
// este metodo de preenchimento requer que toda a lista de objetos que colidem seja conhecida a priori

	let i,j;
	this.matriz_colisao_y.length = 0;
	for (i=0; i<this.altura_tabuleiro; i++){
	let objetos = [];
	  for (j=0; j < this.controle.objetos_que_colidem.length; j++) {
		let objeto = this.controle.objetos_que_colidem[j];
		let img_no_div = objeto.lista_de_fantasias[objeto.fantasia - 1];
		if ( i >= parseInt(img_no_div.style.top.replace("px","")) && i <= (parseInt(img_no_div.style.top.replace("px","")) + img_no_div.height))
			{ objetos.push(j); }
	  }
	this.matriz_colisao_y.push(objetos);
	}
	
}

acrescenta_objeto_x (left, right, id){
	console.log(left + " - " + right + " - " + id);
	let i;
	for (i = left; i<= right; i++) {
		this.matriz_colisao_x[i].push(id);
	}

}

acrescenta_objeto_y (top, bottom, id){
console.log(top + " % " + " % " + bottom );
	let i;
	for (i = top; i<= bottom; i++) {
		this.matriz_colisao_y[i].push(id);
		}
}

retorna_colisao(x,y){

//console.log("x");
//console.log(this.matriz_colisao_x[x]);
//console.log("y");
//console.log(this.matriz_colisao_y[y]);

if (x < 0) {x =1;}
if (x >= this.controle.tabuleiro.clientWidth) { x = this.controle.tabuleiro.clientWidth -1;}
if (y < 0) {y = 1;}
if (y >= this.controle.tabuleiro.clientHeight) { y = this.controle.tabuleiro.clientHeight -1;}

return intersect(this.matriz_colisao_x[x], this.matriz_colisao_y[y]);

}


} // fim class sistema_de_colisao

export class controle_geral {

constructor (div){
	this.posicao_inicial_percentual_x = 10;
	this.toggle_comandos_programa = "comandos"; // define se as setas selecionam comandos ou programas
	this.opacidade_selecionado =0.9;
	this.opacidade_nao_selecionado = 0.9;
	this.borda_selecionado ="5px solid yellow";
	this.borda_nao_selecionado = "1px solid black";
	this.posicao_inicial_percentual_y = 82;
	this.largura_inicial_percentual = 3;
	this.altura_inicial_percentual = 3;
	this.proporcao_inicial = 1.5;
	this.velocidade_limite = 0.003; // velocidade a partir da qual não vale mais a pena mandar pelo websocket
	this.periodo_envio_websocket = 5; // reduz a taxa de envio para o websocket	
	this.casas_decimais = 4; // casas decimais no websocket
	this.conta_animation_steps = 0;
	this.socket = null;
	this.forca_x = 100;
	this.limite_inatividade = 1800000; // 1 minuto de inatividade derruba o usuario
	this.forca_y = 100;
	this.auto_increment=0; // usado para gerar ids
	this.fator_thrust_height = 0.3;	
	this.fator_thrust_width  = 0.3;
	this.tabuleiro = div;
	this.selecionado = null; // objeto que estah sendo programado ou controlado
	this.pronto_para_animar=false; // espera ficar pronto para animar
	this.guarda_atrito       = 2; // coeficiente de atrito para todos os objetos deslizantes
	this.guarda_atrito_freio = 10;
	this.objetos_em_cena = []; // todos os objetos em cena que precisam ser animados
	this.objetos_fixos = []; // todos os objetos que nao precisam ser animados -> cenario
	this.objetos_remotos = []; // todos os moveis vinculados a usuarios que tem a posicao definida por clientes remotos
	this.objetos_que_colidem = [];
	this.delta_t_animacao=100; // tempo de repeticao do algoritmo de anomacao (setInterval)
	this.delta_t_simulacao= 0.01; // tempo de simulacao
	let that = this;
	this.palco = null;
	this.guarda_central = this.selecionado; // por enquanto null e soh pode ser definido pela propriedade
	this.espacamento_superior = 0;
	this.palco = new classe_palco(this.tabuleiro, null, this);
	this.palco.adiciona_event_listeners();
	this.sistema_de_colisao = new sistema_de_colisao (this.tabuleiro.offsetWidth, this.tabuleiro.offsetHeight, this);
	this.nome_imagem_thrust="fogo_victor.png";
	this.conta_frames = 0;
	this.intervalo_frames_troca_fantasia = 4;
	this.usuarios = null;
	this.url_retorna;
}

cria_moveis_dos_usuarios(){
    const carregando = [];
    for (const [key, usuario] of Object.entries(this.usuarios.usuarios)) {
        if (key === "length") continue;
        const local = usuario.id_usuario == this.usuarios.usuario_local.id;
        const objeto = new movel("movel_" + usuario.id_usuario, usuario.imagem, usuario.nome_fantasia,
            this, local ? "movel" : "remoto", "img", "falta_algoritmo_para_sofre_colisao");
        if (local) {
            this.selecionado = objeto;
            this.central = objeto;
        }
        objeto.usuario = usuario.nome_registrado;
        objeto.id_fantasia = usuario.id_fantasia;
        objeto.id_usuario = usuario.id_usuario;
        objeto.proporcao = this.proporcao_inicial;
        objeto.posicao_percentual_x = usuario.x_inicial;
        objeto.posicao_percentual_y = usuario.y_inicial;
        for (const fantasia of this.usuarios.lista_de_fantasias[usuario.id_usuario]) {
            if (fantasia.id_fantasia != usuario.id_fantasia) {
                objeto.acrescenta_fantasia(fantasia.imagem, fantasia.nome_fantasia);
            }
        }
        carregando.push(objeto.aguarda_carregamento());
    }
    return Promise.all(carregando);
}

set central(objeto){
	this.guarda_central = objeto;
	if (this.palco == null ) {alert("Erro: Por algum motivo o palco nao foi criado.");}
	else {this.palco.central = objeto;}
}

get central() {
	return this.guarda_central;
}

correcao_de_palco(){
 	this.palco.corrige_palco(parseInt(this.central.lista_de_fantasias[this.central.fantasia - 1].style.left.replace("px","")),parseInt(this.central.lista_de_fantasias[this.central.fantasia - 1].style.top.replace("px","")));
}

inicia_animacao(){
	if (!this.central) throw new Error("Carrinho não encontrado.");
	let that=this;
	this.sistema_de_colisao.preenche_matriz_x();
	this.sistema_de_colisao.preenche_matriz_y();
	this.pronto_para_animar = true;

	//this.animacao = setInterval(function () { that.animar();}, that.delta_t_animacao);
	this.animar(this);
}

animar(that) {
requestAnimationFrame(function () {that.animar(that);});
if (that.palco == null) { return;}
if ( that.pronto_para_animar == false) { return;} // ainda nao tem os imgs para animar
if (that.guarda_central == null) {that.guarda_central = that.selecionado;}
if (that.conectividade?.pausada) {that.central.inatividade=Date.now();return;}
let i;

if ( that.central.guarda_vx !=0 || that.central.guarda_vy !=0 ) { // para otimizar performance
	that.central.inatividade=Date.now();
}

if (Date.now() - that.central.inatividade > that.limite_inatividade) {
	that.usuarios.logout();
	window.open(that.url_retorna,"_self");
		
}

		if (that.fisica?.ativa) { that.fisica.renderiza(performance.now()); return; }
		for (i=0; i < that.objetos_em_cena.length; i++){
		
		let objeto = that.objetos_em_cena[i];
			objeto.guarda_vx = objeto.guarda_vx + objeto.guarda_ax * that.delta_t_simulacao;
			objeto.guarda_ax = - objeto.guarda_vx * (objeto.atrito + (objeto.freio * objeto.guarda_atrito_freio));
			objeto.guarda_vy = objeto.guarda_vy + objeto.guarda_ay * that.delta_t_simulacao;
			objeto.guarda_ay = - objeto.guarda_vy * (objeto.atrito + (objeto.freio * objeto.guarda_atrito_freio));
			if (Math.abs(objeto.guarda_vx) < this.velocidade_limite) { objeto.guarda_vx = 0;} // mata um resquicio de velocidade o que vai melhorar a performance
			if (Math.abs(objeto.guarda_vy) < this.velocidade_limite) { objeto.guarda_vy = 0;}

			if ( objeto.guarda_vx !=0 || objeto.guarda_vy !=0 ) { // para otimizar performance
				if (that.conta_animation_steps >= that.periodo_envio_websocket){
				that.socket.msg_posicao(objeto.usuario, objeto.id_usuario, objeto.id_fantasia, objeto.posicao_percentual_x.toFixed(that.casas_decimais), objeto.posicao_percentual_y.toFixed(that.casas_decimais));
				that.conta_animation_steps = 0;
				}
				else
				{
				that.conta_animation_steps++;
				}
				objeto.velho_x = parseInt(objeto.lista_de_fantasias[objeto.fantasia -1].style.left.replace("px","")); // importante para a colisao: vai determinar a direcao do "ricochete"
				objeto.velho_y = parseInt(objeto.lista_de_fantasias[objeto.fantasia -1].style.top.replace("px",""));
	
				objeto.posicao_percentual_x = objeto.posicao_percentual_x + objeto.guarda_vx * that.delta_t_simulacao;
				objeto.posicao_percentual_y = objeto.posicao_percentual_y + objeto.guarda_vy * that.delta_t_simulacao;
				var valores_de_k = objeto.retorna_colisao_movel();
				objeto.guarda_vx = valores_de_k.kx * objeto.guarda_vx;
				objeto.guarda_vy = valores_de_k.ky * objeto.guarda_vy;

			}
			objeto.freio = 0;
	
	
	} // fim for
} // fim metodo animacao

set atrito_freio(valor) {
	this.guarda_atrito_freio=valor;
let i;

	for (i=0; i < this.objetos_em_cena.length; i++){
		
		let objeto = this.objetos_em_cena[i];
		objeto.atrito_freio = this.guarda_atrito_freio;

	}

}

get atrito_freio(){
	return this.guarda_atrito_freio;
}

set atrito_geral(valor) { // quando esta propriedade eh definida, sobescreve os atritos de todos os objetos em cena
	this.guarda_atrito=valor;
let i;

	for (i=0; i < this.objetos_em_cena.length; i++){
		
		let objeto = this.objetos_em_cena[i];
		objeto.atrito = this.guarda_atrito;

	}
} // fim class controle_geral

get atrito_geral(){
	return this.guarda_atrito;
}
}

export class classe_palco{

constructor (div, movel_central, controle) {
	
	this.tabuleiro = div;
	this.central = movel_central;
	this.superficie = div.parentElement;
	this.viewport = div.closest('#area_jogo');
	this.zoom = 1;
	this.zoom_minimo = 0.25;
	this.zoom_maximo = 2;
	this.configuracao_camera = normaliza_camera();
	this.revisao_camera = 0;
	this.controle = controle;
	this.cenario_json = null;
	this.redimensiona();
}

redimensiona() {
    const limite = this.configuracao_camera.limite;
    const largura = this.tabuleiro.clientWidth * this.zoom;
    const altura = this.tabuleiro.clientHeight * this.zoom;
    // In adaptive mode, only an axis that fits entirely gains symmetric space.
    const margem = (visivel, mapa) => limite === 'carrinho' ? visivel / 2
        : limite === 'adaptativo' ? Math.max(0, (visivel - mapa) / 2) : 0;
    this.margem_x = margem(this.viewport.clientWidth, largura);
    this.margem_y = margem(this.viewport.clientHeight, altura);
    this.superficie.style.width = (largura + 2 * this.margem_x) + 'px';
    this.superficie.style.height = (altura + 2 * this.margem_y) + 'px';
    this.tabuleiro.style.left = this.margem_x + 'px';
    this.tabuleiro.style.top = this.margem_y + 'px';
    // A escala é só visual: o mapa e as colisões continuam nas coordenadas originais.
    this.tabuleiro.style.transform = 'scale(' + this.zoom + ')';
}

define_zoom(valor) {
    if (!Number.isFinite(valor)) return;
    const centroX = (this.viewport.scrollLeft + this.viewport.clientWidth / 2 - this.margem_x) / this.zoom;
    const centroY = (this.viewport.scrollTop + this.viewport.clientHeight / 2 - this.margem_y) / this.zoom;
    this.zoom = Math.max(this.zoom_minimo, Math.min(this.zoom_maximo, valor));
    this.redimensiona();
    this.viewport.scrollLeft = this.margem_x + centroX * this.zoom - this.viewport.clientWidth / 2;
    this.viewport.scrollTop = this.margem_y + centroY * this.zoom - this.viewport.clientHeight / 2;
    if (this.central?.fantasia_pronta()) this.controle.correcao_de_palco();
}

define_configuracao_camera(valor) {
    const x = this.viewport.scrollLeft - this.margem_x;
    const y = this.viewport.scrollTop - this.margem_y;
    this.configuracao_camera = normaliza_camera(valor);
    this.redimensiona();
    this.viewport.scrollLeft = x + this.margem_x;
    this.viewport.scrollTop = y + this.margem_y;
    if (this.central?.fantasia_pronta()) this.controle.correcao_de_palco();
}

recebe_configuracao_camera(valor) {
    // HTTP startup and WebSocket updates may arrive in either order.
    if (!Number.isSafeInteger(valor?.revisao) || valor.revisao <= this.revisao_camera) return;
    this.revisao_camera = valor.revisao;
    this.define_configuracao_camera(valor);
}

carrega_objetos_cenario(){ // carrega os objetos do cenario a partir do json que foi lido no servidor. Estes objetos nao serao animados (serao fixos)
const carregando = [];
var i;
for (i=0; i<this.cenario_json.pontos.length; i++){
	var ponto=this.cenario_json.pontos[i];
	var objeto_do_cenario = new movel("parede_bloco_"+i, "../fantasias/parede_pequena.jpeg", "parede_bloco_"+i, this.controle, "fixo", "img","sofre_colisao", this.chama_de_volta);
	//console.log(i+") auto: "+this.controle.auto_increment);
	let largura = Math.abs(ponto.right_percentual -  ponto.left_percentual  );
	let altura  = Math.abs(ponto.top_percentual   -  ponto.bottom_percentual);
	objeto_do_cenario.posicao_percentual_x = parseFloat(ponto.left_percentual) + parseFloat(largura) / 2;
	objeto_do_cenario.posicao_percentual_y = parseFloat(ponto.top_percentual) + parseFloat(altura) /2;
	objeto_do_cenario.largura_percentual = parseFloat(largura) ;
	objeto_do_cenario.altura_percentual =  parseFloat(altura);
	carregando.push(objeto_do_cenario.aguarda_carregamento());
}
return Promise.all(carregando);
}

async carrega_json_cenario(){
    const resposta = await fetch('../php/read_json.php?arquivo=mapa_gigante_percentual.json');
    if (!resposta.ok) throw new Error('Não foi possível carregar o mapa.');
    this.cenario_json = await resposta.json();
    return this.carrega_objetos_cenario();
}

adiciona_event_listeners(){
//document.body.tabuleiro.tabIndex=0;
//document.body.tabuleiro.focus();
//let that=this;
//document.body.addEventListener( "keydown", 
//function (e) { 
////console.log(e.key);
//if (e.key == "ArrowRight") { console.log(e.key); that.central.Fx =   that.controle.forca_x; that.controle.palco.tabuleiro.focus();}
//if (e.key == "ArrowLeft")  { console.log(e.key); that.central.Fx = - that.controle.forca_x; that.controle.palco.tabuleiro.focus();}
//if (e.key == "ArrowUp")    { console.log(e.key); that.central.Fy =   that.controle.forca_y; that.controle.palco.tabuleiro.focus();}
//if (e.key == "ArrowDown")  { console.log(e.key); that.central.Fy = - that.controle.forca_y; that.controle.palco.tabuleiro.focus();}
//if (e.key == " ") { that.central.freio = 1;}
//
//
//}, true)


}


corrige_palco(x, y) {
    if (!this.central?.fantasia_pronta()) return;
    const imagem = this.central.lista_de_fantasias[this.central.fantasia - 1];
    imagem.style.left = x + "px";
    imagem.style.top = y + "px";

    const area = this.viewport;
    const config = this.configuracao_camera;
    const esquerda = this.margem_x + x * this.zoom;
    const topo = this.margem_y + y * this.zoom;
    const largura = imagem.width * this.zoom;
    const altura = imagem.height * this.zoom;
    let rolagemX = esquerda + largura / 2 - area.clientWidth / 2;
    let rolagemY = topo + altura / 2 - area.clientHeight / 2;
    if (config.movimento === 'margem' && config.limite !== 'carrinho') {
        // Reduz a margem quando o carrinho ocupa quase toda a área visível.
        const margemX = Math.min(area.clientWidth * config.margem_x / 100, Math.max(0, (area.clientWidth - largura) / 2));
        const margemY = Math.min(area.clientHeight * config.margem_y / 100, Math.max(0, (area.clientHeight - altura) / 2));
        rolagemX = area.scrollLeft;
        rolagemY = area.scrollTop;
        if (esquerda < rolagemX + margemX) rolagemX = esquerda - margemX;
        else if (esquerda + largura > rolagemX + area.clientWidth - margemX) rolagemX = esquerda + largura + margemX - area.clientWidth;
        if (topo < rolagemY + margemY) rolagemY = topo - margemY;
        else if (topo + altura > rolagemY + area.clientHeight - margemY) rolagemY = topo + altura + margemY - area.clientHeight;
    }
    area.scrollLeft = Math.max(0, Math.min(rolagemX, area.scrollWidth - area.clientWidth));
    area.scrollTop = Math.max(0, Math.min(rolagemY, area.scrollHeight - area.clientHeight));

    const fogo = this.central.img_imagem_thrust;
    fogo.style.left = (x + (this.central.correcao_thrust_x || 0)) + "px";
    fogo.style.top = (y + (this.central.correcao_thrust_y || 0)) + "px";
    this.controle.conta_frames++;
}

}


export class movel {
   estado="indefinido";

constructor (id, arquivo, nome_fantasia, controle, tipo_objeto, tipo_tag, sofre_colisao, chama_de_volta){ // tipo tag determina se eh um IMG ou um DIV que guarda a fantasia
	this.inatividade=Date.now();
	this.chama_de_volta = chama_de_volta;
	this.tipo_tag = tipo_tag;
	this.controle = controle;
	this.automatiza=null;
	this.automatiza_giros=null;
	this.usuario = "";
	this.id_fantasia = -1;
	this.id_usuario = -1;
	this.razao_de_aspecto = 1;
	
	this.guarda_rotacao = 0;

	this.controle.auto_increment++;
	this.id = this.controle.auto_increment;

	this.delta_t=10; // ms

	this.guarda_atrito = controle.atrito_geral;
	this.guarda_atrito_freio = controle.guarda_atrito_freio;
        this.freio = 0;
	this.massa=0.5;

	this.guarda_vx=0;
	this.guarda_vy=0;
	this.guarda_ax=0;
	this.guarda_ay=0;
	this.guarda_Fx=0;
	this.guarda_Fy=0;
		
	this.carregamentos = [];
	this.estado = "carregando";
	this.modo_tamanho = tipo_objeto === "fixo" ? "percentual" : "proporcional";

	this.img_imagem_thrust = null;
	this.lista_de_detecao=[];
	this.lista_de_fantasias=[];
	this.velho_fantasia=0;
	this.fantasia=0; // zero indica que não tem fantasia

	this.conta_passos=0;

	this.topo      = 0; // top
	this.baixo     = 0; // bottom
	this.esquerda  = 0; // left
	this.direita   = 0; // right

	this.elemento_colisao_top_esq = -1;
	this.elemento_colisao_top_dir = -1;
	this.elemento_colisao_bax_esq = -1;
	this.elemento_colisao_bax_dir = -1;

	this.conta_giros=0;

	this.largura_container=document.getElementById("principal").clientWidth;
	this.altura_container=document.getElementById("principal").clientHeight;
	this.guarda_proporcao = 100;
	this.guarda_largura_percentual=100;
	this.guarda_altura_percentual=100;
	this.guarda_posicao_percentual_x = 50;
	this.guarda_posicao_percentual_y = 50;

	this.velho_x = 0; 
	this.velho_y = 0; 

	this.tipo_objeto = tipo_objeto;
	this.sofre_colisao = sofre_colisao;
	//console.log("colisaoi2: "+sofre_colisao);
	
	if (this.tipo_objeto == "remoto")   { this.controle.objetos_remotos.push(this);}
	if (this.tipo_objeto == "movel")   { this.controle.objetos_em_cena.push(this);}
	if (this.tipo_objeto == "fixo") { this.controle.objetos_fixos.push(this);}
	if (this.sofre_colisao == "sofre_colisao") { let temp = this.controle.objetos_que_colidem.push(this);
							this.id_colisao  = temp - 1;
							}
	else {this.id_colisao = -1000;}
	this.acrescenta_imagem_thrust(this.controle.nome_imagem_thrust);
	this.acrescenta_fantasia(arquivo, nome_fantasia);

}

set atrito(valor) {
	this.guarda_atrito = valor;
}

get atrito() {
	return this.guarda_atrito;
}

set Fx(valor) {
	this.guarda_Fx = valor;
	this.impulso(this.guarda_Fx, 0);
	this.guarda_Fx = 0;
	if (valor != 0) {	
		if (valor > 0){
			this.img_imagem_thrust.style.transform="rotate(0deg)";
			this.correcao_thrust_x = - this.img_imagem_thrust.width;
			this.correcao_thrust_y = this.lista_de_fantasias[this.fantasia - 1].height /2;
			
		}
		if (valor < 0){
			this.img_imagem_thrust.style.transform="rotate(180deg)";
			this.correcao_thrust_x = this.lista_de_fantasias[this.fantasia - 1].width;
			this.correcao_thrust_y = this.lista_de_fantasias[this.fantasia - 1].height /2;
		}
	this.img_imagem_thrust.style.visibility = "visible";
	let that = this;
	setTimeout(
		function () {
			that.img_imagem_thrust.style.visibility = "hidden";		
		}, 500
	)
	}

}

set Fy(valor) {
	this.guarda_Fy = valor;
	this.impulso(0, this.guarda_Fy);
	this.guarda_Fy = 0;
	if (valor != 0) {	
		if (valor < 0){
			this.img_imagem_thrust.style.transform="rotate(90deg)";
			this.correcao_thrust_y = - this.img_imagem_thrust.height;
			this.correcao_thrust_x =  this.lista_de_fantasias[this.fantasia - 1].width /2;
		}
		if (valor > 0){
			this.img_imagem_thrust.style.transform="rotate(270deg)";
			this.correcao_thrust_y =   this.lista_de_fantasias[this.fantasia - 1].height;
			this.correcao_thrust_x =  this.lista_de_fantasias[this.fantasia - 1].width /2;
		}
	this.img_imagem_thrust.style.visibility = "visible";
	let that = this;
	setTimeout(
		function () {
			that.img_imagem_thrust.style.visibility = "hidden";		
		}, 500
	)
	}

}

get Fx(){
	return this.guarda_Fx;
}

get Fy(){
	return this.guarda_Fy;
}

impulso (fx,fy) {
	this.guarda_ax = fx / this.massa;	
	this.guarda_ay = fy / this.massa;	

}

atualiza_fantasia() {
if (this.lista_de_fantasias.length < 1) {return;}
	if (this.velho_fantasia != this.fantasia) {
		if ( this.velho_fantasia >0 ) { this.lista_de_fantasias[this.velho_fantasia - 1].style.visibility = "hidden";
		this.lista_de_fantasias[this.fantasia - 1].style.top = this.lista_de_fantasias[this.velho_fantasia - 1].style.top;
		this.lista_de_fantasias[this.fantasia - 1].style.left = this.lista_de_fantasias[this.velho_fantasia - 1].style.left;
		}
		this.lista_de_fantasias[this.fantasia - 1].style.visibility = "visible";
		
		this.velho_fantasia = this.fantasia;
	}

}

set fantasia_atual(valor){
	this.fantasia=valor;
	this.tamanho_percentual(this.guarda_largura_percentual, this.guarda_altura_percentual);
}

get fantasia_atual(){
	return this.fantasia;
}

get rotacao(){
	return this.guarda_rotacao;
}

set rotacao(graus){
	this.rotaciona(graus);
	this.guarda_rotacao = graus;
}

get estado_prop() {
	return this.estado;
}

set estado_prop(valor) {
	this.estado=valor;
}

get largura_percentual (){
	return this.guarda_largura_percentual;
}

get altura_percentual (){
	return this.guarda_altura_percentual;
}

get proporcao(){
	return this.guarda_proporcao;
}

set proporcao(value){
	this.tamanho_proporcional(value);
}

set largura_percentual (value){
	this.tamanho_percentual(value,this.guarda_altura_percentual);
}

set altura_percentual (value){
	this.tamanho_percentual(this.guarda_largura_percentual,value);
}

set posicao_percentual_x (value){
	this.posiciona_percentual(parseFloat(value),this.guarda_posicao_percentual_y);
}

set posicao_percentual_y (value){
	this.posiciona_percentual(this.guarda_posicao_percentual_x,parseFloat(value));
}

get posicao_percentual_x (){
	return this.guarda_posicao_percentual_x;
}

get posicao_percentual_y (){
	return this.guarda_posicao_percentual_y;
}

async aguarda_carregamento(){
    try {
        await Promise.all(this.carregamentos);
        this.aplica_medidas();
        this.estado = "sucesso";
    } catch (erro) {
        this.estado = "falhou";
        throw erro;
    }
}

fantasia_pronta(){
    const imagem = this.lista_de_fantasias[this.fantasia - 1];
    return imagem && imagem.complete && imagem.naturalWidth > 0 && imagem.naturalHeight > 0;
}

aplica_medidas(){
    if (this.modo_tamanho === "percentual") {
        this.tamanho_percentual(this.guarda_largura_percentual, this.guarda_altura_percentual);
    } else {
        this.tamanho_proporcional(this.guarda_proporcao);
    }
}

check_entrou_pelo_sul(indice, x_in, y_in, x_out, y_out){ // x/y_in -> ponto que penetrou o obstaculo ; x/y_out -> ponto que nao penetrou o obstaculo
// indice indica o indice do obstaculo atingido no contexto da lista objetos_que_colidem
let objeto = this.controle.objetos_que_colidem[indice];
let p1_x = objeto.esquerda;
let p1_y = objeto.baixo;
let q1_x = objeto.direita;
let q1_y = objeto.baixo;
return interseccao_retas(p1_x, p1_y, q1_x, q1_y, x_in, y_in, x_out, y_out);
}

check_entrou_pelo_norte(indice, x_in, y_in, x_out, y_out){ // x/y_in -> ponto que penetrou o obstaculo ; x/y_out -> ponto que nao penetrou o obstacul
let objeto = this.controle.objetos_que_colidem[indice];
let p1_x = objeto.esquerda;
let p1_y = objeto.topo;
let q1_x = objeto.direita;
let q1_y = objeto.topo;
return interseccao_retas(p1_x, p1_y, q1_x, q1_y, x_in, y_in, x_out, y_out);
}

check_entrou_pelo_leste(indice, x_in, y_in, x_out, y_out){ // x/y_in -> ponto que penetrou o obstaculo ; x/y_out -> ponto que nao penetrou o obstacul
let objeto = this.controle.objetos_que_colidem[indice];
let p1_x = objeto.direita;
let p1_y = objeto.topo;
let q1_x = objeto.direita;
let q1_y = objeto.baixo;
return interseccao_retas(p1_x, p1_y, q1_x, q1_y, x_in, y_in, x_out, y_out);
}

check_entrou_pelo_oeste(indice, x_in, y_in, x_out, y_out){ // x/y_in -> ponto que penetrou o obstaculo ; x/y_out -> ponto que nao penetrou o obstacul
let objeto = this.controle.objetos_que_colidem[indice];
let p1_x = objeto.esquerda;
let p1_y = objeto.topo;
let q1_x = objeto.esquerda;
let q1_y = objeto.baixo;
return interseccao_retas(p1_x, p1_y, q1_x, q1_y, x_in, y_in, x_out, y_out);

}


retorna_colisao_movel() { // retorna qual velocidade deve ser invertida: x ou y?
let that = this;
this.elemento_colisao_top_esq = this.controle.sistema_de_colisao.retorna_colisao(this.esquerda, this.topo);
//console.log(this.elemento_colisao_top_esq);
let itz_top_esq = this.elemento_colisao_top_esq.filter( function(item) { return item !== that.id_colisao;});
//console.log(" -> "+this.elemento_colisao_top_esq.length);

this.elemento_colisao_top_dir = this.controle.sistema_de_colisao.retorna_colisao(this.direita, this.topo);
let itz_top_dir = this.elemento_colisao_top_dir.filter( function(item) { return item !== that.id_colisao;});

this.elemento_colisao_bax_esq = this.controle.sistema_de_colisao.retorna_colisao(this.esquerda, this.baixo);
let itz_bax_esq = this.elemento_colisao_bax_esq.filter( function(item) { return item !== that.id_colisao;});

this.elemento_colisao_bax_dir = this.controle.sistema_de_colisao.retorna_colisao(this.direita, this.baixo);
let itz_bax_dir = this.elemento_colisao_bax_dir.filter( function(item) { return item !== that.id_colisao;});

let x_out, x_in, y_out, y_in, indice;

if (this.elemento_colisao_top_esq.length >0) { // isto aqui indica a certeza de que este canto bateu
		let interseccao1 = intersect( itz_top_esq, itz_top_dir ); // verifica se os dois cantos bateram no mesmo obstaculo. Nesse caso eh facil saber a direcao do ricochete. Isto acelera o algoritmo
		if ( interseccao1.length > 0 ) { console.log("intersecao -> "+interseccao1+" id:"+this.id_colisao); return {kx:1, ky:-1}; }// 2 cantos no mesmo obstaculo
		let interseccao2 = intersect( itz_top_esq, itz_bax_esq );
		if ( interseccao2.length > 0 ) { return {kx:-1, ky:1}; }
		else { // aqui eh certo que o canto top_esq bateu bateu no obstaculo X e o itz_bax_esq nao bateu no obstaculo X (pode ter batido em outro)
			indice = this.elemento_colisao_top_esq[0]; // indice do canto que com certeza bateu, no contexto da lista objetos_que_colidem
			x_in = this.esquerda;
			y_in = this.topo;
			x_out = this.velho_x;
			y_out = this.velho_y;
			if (   this.check_entrou_pelo_sul(indice, x_in, y_in, x_out, y_out) ) { return {kx:  1,ky: -1}; };
			if ( this.check_entrou_pelo_leste(indice, x_in, y_in, x_out, y_out) ) { return {kx: -1,ky:  1}; } ;
		}
	}

if (this.elemento_colisao_bax_dir.length >0) {
		let interseccao3 = intersect( itz_top_dir, itz_bax_dir );
		if ( interseccao3.length > 0 ) { return {kx:-1, ky:1}; }
		let interseccao4 = intersect( itz_bax_dir, itz_bax_esq );
		if ( interseccao4.length > 0 ) { return {kx:1, ky:-1}; }
		else {
			indice = this.elemento_colisao_bax_dir[0];
			x_in = this.direita;
			y_in = this.baixo;
			x_out = this.velho_x + this.lista_de_fantasias[this.fantasia -1].width;
			y_out = this.velho_y + this.lista_de_fantasias[this.fantasia -1].height;
			if ( this.check_entrou_pelo_norte(indice, x_in, y_in, x_out, y_out) ) { return {kx:  1,ky: -1}; };
			if ( this.check_entrou_pelo_oeste(indice, x_in, y_in, x_out, y_out) ) { return {kx: -1,ky:  1}; } ;
		}
	}

if (this.elemento_colisao_top_dir.length >0) { // ainda existe a chace de a colisao ter sido com esse canto... faca a analise logica voce mesmo
			indice = this.elemento_colisao_top_dir[0];
			x_in = this.direita;
			y_in = this.topo;
			x_out = this.velho_x + this.lista_de_fantasias[this.fantasia -1].width;
			y_out = this.velho_y;
			if (   this.check_entrou_pelo_sul(indice, x_in, y_in, x_out, y_out) ) { return {kx:  1,ky: -1}; };
			if ( this.check_entrou_pelo_oeste(indice, x_in, y_in, x_out, y_out) ) { return {kx: -1,ky:  1}; } ;
}

if (this.elemento_colisao_bax_esq.length >0) { // ainda existe a chace de a colisao ter sido com esse canto... faca a analise logica voce mesmo
			indice = this.elemento_colisao_bax_esq[0];
			x_in = this.esquerda;
			y_in = this.baixo;
			x_out = this.velho_x;
			y_out = this.velho_y + this.lista_de_fantasias[this.fantasia -1].height;
			if ( this.check_entrou_pelo_norte(indice, x_in, y_in, x_out, y_out) ) { return {kx:  1,ky: -1}; };
			if ( this.check_entrou_pelo_leste(indice, x_in, y_in, x_out, y_out) ) { return {kx: -1,ky:  1}; } ;
}

return {kx: 1, ky: 1};

}

rotaciona (graus){
	this.lista_de_fantasias[this.fantasia - 1].style.transform="rotate(" + graus + "deg)";
	this.atualiza_fantasia();
}

posiciona_percentual(x,y){
	// talvez fosse legal pegar de novo o valor da largura do container caso o usuario mude o tamanho da janela depois que o jogo comecou
	if (this.largura_container >= this.altura_container) {
		var fator_x = 100;
		var fator_y = this.altura_container / this.largura_container *100;
	}

	if (this.largura_container < this.altura_container) {
		var fator_y = 100;
		var fator_x = this.largura_container / this.altura_container * 100;
	}

	this.guarda_posicao_percentual_x=x;
	this.guarda_posicao_percentual_y=y;

if (this.fantasia_pronta()) {

	let largura_itz = this.lista_de_fantasias[this.fantasia - 1].width;
	let  altura_itz = this.lista_de_fantasias[this.fantasia - 1].height;

	let x_itz = Math.round(this.largura_container * x/fator_x - largura_itz/2);
	let y_itz = Math.round(((this.altura_container) - (this.altura_container) * y/ fator_y ) - altura_itz/2);
    if (this.tipo_objeto !== "fixo") {
        const limitadoX = Math.max(0, Math.min(x_itz, this.largura_container - largura_itz));
        const limitadoY = Math.max(0, Math.min(y_itz, this.altura_container - altura_itz));
        if (limitadoX !== x_itz) this.guarda_posicao_percentual_x = (limitadoX + largura_itz / 2) / this.largura_container * fator_x;
        if (limitadoY !== y_itz) this.guarda_posicao_percentual_y = (this.altura_container - limitadoY - altura_itz / 2) / this.altura_container * fator_y;
        x_itz = limitadoX;
        y_itz = limitadoY;
    }
	
//	if (this.tipo_objeto == "movel") {this.lista_de_fantasias[this.fantasia - 1].style.transition = "all 0.05s linear";} // se o objeto eh fixo e demora para carregar, essa animacao dah problema... 
	
	if (this == this.controle.central && this != null && this != undefined && this !="undefined" ) { // esse if eh para evitar que o movel fique chacoalhando quando bate no final da tela. Talvez com a requestAnimationFrame recem incluido, não precise mais disso (2021_10_14)
// XXX		this.lista_de_fantasias[this.fantasia - 1].style.transition = "all 0.05s linear";
		this.controle.palco.corrige_palco(x_itz, y_itz);

	}
	else
	{
		this.lista_de_fantasias[this.fantasia - 1].style.top  = y_itz + "px"; 
		this.lista_de_fantasias[this.fantasia - 1].style.left = x_itz + "px" ;

	}
	
	this.esquerda = x_itz;
	this.topo     = y_itz;
	this.direita  = x_itz + largura_itz;
	this.baixo    = y_itz + altura_itz;

	this.atualiza_fantasia();
}

}

tamanho_proporcional(proporcao){
    this.modo_tamanho = "proporcional";
    this.guarda_proporcao = proporcao;
    if (!this.fantasia_pronta()) return;

    this.largura_container = this.controle.tabuleiro.clientWidth;
    this.altura_container = this.controle.tabuleiro.clientHeight;
    for (const imagem of this.lista_de_fantasias) {
        if (!imagem.naturalWidth || !imagem.naturalHeight) continue;
        imagem.height = this.perfil_fisico
            ? Math.round(Math.min(this.altura_container*this.perfil_fisico.altura/100,
                this.largura_container*this.perfil_fisico.largura/100*imagem.naturalHeight/imagem.naturalWidth))
            : Math.round(this.altura_container * proporcao / 100);
        imagem.width = Math.round(imagem.height * imagem.naturalWidth / imagem.naturalHeight);
    }
    const imagem = this.lista_de_fantasias[this.fantasia - 1];
    this.razao_de_aspecto = imagem.naturalWidth / imagem.naturalHeight;
    this.guarda_largura_percentual = imagem.width / this.largura_container * 100;
    this.guarda_altura_percentual = imagem.height / this.altura_container * 100;
    this.img_imagem_thrust.height = imagem.height * this.controle.fator_thrust_height;
    this.img_imagem_thrust.width = imagem.width * this.controle.fator_thrust_width;
    this.posiciona_percentual(this.posicao_percentual_x, this.posicao_percentual_y);
    this.atualiza_fantasia();
}

tamanho_percentual(x,y){
    this.modo_tamanho = "percentual";
    this.guarda_largura_percentual = x;
    this.guarda_altura_percentual = y;
    if (!this.fantasia_pronta()) return;

    this.largura_container = this.controle.tabuleiro.clientWidth;
    this.altura_container = this.controle.tabuleiro.clientHeight;
    for (const imagem of this.lista_de_fantasias) {
        imagem.height = Math.round(this.altura_container * y / 100);
        imagem.width = Math.round(this.largura_container * x / 100);
    }
    const imagem = this.lista_de_fantasias[this.fantasia - 1];
    this.img_imagem_thrust.height = imagem.height * this.controle.fator_thrust_height;
    this.img_imagem_thrust.width = imagem.width * this.controle.fator_thrust_width;
    this.posiciona_percentual(this.posicao_percentual_x, this.posicao_percentual_y);
    this.atualiza_fantasia();
}

gira(delta_graus, giros){
	if ( this.automatiza_giros != null ) { clearInterval(this.automatiza_giros); this.automatiza_giros=null;}
	this.conta_giros = 0;
	let that=this;
	
	this.automatiza_giros = setInterval(function ()
			{ 
				//console.log(that.rotacao);
				if ( that.conta_giros < parseFloat(giros) ) {
					that.rotacao = that.rotacao + parseFloat(delta_graus);
					that.conta_giros++;
				}
				else {
					clearInterval(that.automatiza_giros);
					that.automatiza_giros = null;
				}
			},this.delta_t);	
	
}

para_giro(){
 	if (this.automatiza_giros != null ) {clearInterval(this.automatiza_giros); this.automatiza_giros=null;}
}

verifica_se_bateu (){
	let i;
	for (i=0; i < this.lista_de_detecao.length; i++) {
		let objeto=this.lista_de_detecao[i];
		//console.log(objeto);
		let l1x = parseInt(objeto.lista_de_fantasias[objeto.fantasia -1].getBoundingClientRect().left);
		let l1y = parseInt(objeto.lista_de_fantasias[objeto.fantasia -1].getBoundingClientRect().top);
		let r1x = parseInt(objeto.lista_de_fantasias[objeto.fantasia -1].getBoundingClientRect().right);
		let r1y = parseInt(objeto.lista_de_fantasias[objeto.fantasia -1].getBoundingClientRect().bottom);
		
		let l2x = parseInt(this.lista_de_fantasias[this.fantasia - 1].getBoundingClientRect().left);
		let l2y = parseInt(this.lista_de_fantasias[this.fantasia - 1].getBoundingClientRect().top);
		let r2x = parseInt(this.lista_de_fantasias[this.fantasia - 1].getBoundingClientRect().right);
		let r2y = parseInt(this.lista_de_fantasias[this.fantasia - 1].getBoundingClientRect().bottom);
		//console.log( doOverlap( l1x, l1y,  r1x, r1y,  l2x, l2y,  r2x, r2y) );

		if ( doOverlap( l1x, l1y,  r1x, r1y,  l2x, l2y,  r2x, r2y) ) { console.log("bateu");}
		
	}


}

desliza(delta_x, delta_y, passos){
	this.conta_passos = 0;
	let that = this;
	this.automatiza = setInterval(function ()
			{ 
				if ( that.conta_passos < parseFloat(passos) ) {
					that.verifica_se_bateu();
					that.posicao_percentual_x = that.posicao_percentual_x + parseFloat(delta_x);
					that.posicao_percentual_y = that.posicao_percentual_y + parseFloat(delta_y);
					that.conta_passos++;
				}
				else {
					clearInterval(that.automatiza);
					that.automatiza = null;
				}
			},this.delta_t);	
		
}

para_desliza() {
	if (this.automatiza != null) {clearInterval(this.automatiza); this.automatiza=null;}	
}


proxima_fantasia(){
	this.velho_fantasia=this.fantasia;
	this.fantasia++;

	if (this.fantasia > this.lista_de_fantasias.length) {this.fantasia = 1;} // verificar isso aqui. nao testado
	this.lista_de_fantasias[this.fantasia -1].style.top = this.lista_de_fantasias[this.velho_fantasia -1].style.top;
	this.lista_de_fantasias[this.fantasia -1].style.left = this.lista_de_fantasias[this.velho_fantasia -1].style.left;
	this.lista_de_fantasias[this.fantasia - 1].style.visibility = "visible";
	this.lista_de_fantasias[this.velho_fantasia -1].style.visibility = "hidden";
	console.log(this.lista_de_fantasias[this.fantasia -1]);
}

carrega_imagem(imagem, arquivo){
    imagem.src = arquivo;
    return imagem.decode().catch(() => {
        throw new Error('Não foi possível carregar a imagem: ' + arquivo);
    });
}

acrescenta_imagem_thrust(arquivo){
    const imagem = document.createElement("img");
    imagem.style.pai = this;
    imagem.style.visibility = "hidden";
    imagem.style.display = "block";
    imagem.style.position = "absolute";
    imagem.id = this.id + "_thrust";
    imagem.alt = "";
    this.img_imagem_thrust = imagem;
    this.controle.tabuleiro.appendChild(imagem);
    this.carregamentos.push(this.carrega_imagem(imagem, arquivo));
}

acrescenta_fantasia(arquivo, nome){
    const imagem = document.createElement("img");
    imagem.style.pai = this;
    imagem.style.visibility = "hidden";
    imagem.style.display = "block";
    imagem.style.position = "absolute";
    imagem.id = this.id + "_" + nome;
    imagem.alt = nome;
    this.controle.tabuleiro.appendChild(imagem);
    // Keep the requested order even when another image finishes loading first.
    this.lista_de_fantasias.push(imagem);
    if (this.fantasia === 0) this.fantasia = 1;
    const carregamento = this.carrega_imagem(imagem, arquivo).then(() => this.aplica_medidas());
    this.carregamentos.push(carregamento);
    return carregamento;
}


acrescenta_em_detecao(objeto) {

	this.lista_de_detecao.push(objeto);

}


}
