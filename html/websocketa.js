export class websocketa{

constructor (){
	this.websocket_aberto = false;
	this.mensagem_de_falha_mostrada = false;
	this.controle = null;
	this.pendentes = [];
	this.conn_websocket = new WebSocket(new URL("../ws", location.href).href.replace(/^http/, "ws"));
	let that=this;
	this.conn_websocket.onopen = function (e) {
		that.websocket_aberto = true;
		for (const message of that.pendentes.splice(0)) that.conn_websocket.send(message);
		console.log("Conexão estabelecida");
	}
	this.conn_websocket.onclose = function () { that.websocket_aberto = false; };
	this.conn_websocket.onmessage = function(event) {
		console.log("recebeu mensagem -> "+ event.data);
		that.trata_mensagem(event.data);
	}

} // fim constructor websocketa

posiciona(id_usuario, x, y){

let i;

for (i=0; i < this.controle.objetos_remotos.length; i++){
	let objeto = this.controle.objetos_remotos[i];
	if (objeto.id_usuario == id_usuario){
		objeto.posicao_percentual_x = x;
		objeto.posicao_percentual_y = y;
	}
}

}

trata_mensagem(data){
    let msg_json;
    try { msg_json = JSON.parse(data); } catch { return; }
    if (!msg_json || typeof msg_json !== 'object') return;
    if (msg_json.tipo === 'configuracao_camera' && this.controle?.palco) {
        this.controle.palco.recebe_configuracao_camera(msg_json.configuracao);
        return;
    }
    if (!this.controle?.central || !this.controle?.usuarios) {
        setTimeout(() => this.trata_mensagem(data), 100);
        return;
    }
    if (!this.controle.usuarios.usuarios[msg_json.id_u]) return;
	if (msg_json.tipo == "outro") {
		let that=this;
		setTimeout(function () {that.posiciona(msg_json.id_u, msg_json.x, msg_json.y); }, 500);
	}
	if (msg_json.tipo == "pos") {
		this.posiciona(msg_json.id_u, msg_json.x, msg_json.y);
	}
	if (msg_json.tipo == "in") {
		let itzao = this.controle.central;
		this.msg_outro_carro(itzao.apelido, itzao.id_usuario, itzao.id_fantasia, itzao.posicao_percentual_x, itzao.posicao_percentual_y);
		this.controle.usuarios.usuarios[msg_json.id_u].online="in";
	}
	if (msg_json.tipo == "out") {

		this.controle.usuarios.usuarios[msg_json.id_u].online="out";
	}

//	alert(this.mensagem_recebida);		
} // fim trata_mensagem

manda_mensagem(mensagem){
    if (this.conn_websocket.readyState === WebSocket.CONNECTING) {
        this.pendentes.push(mensagem);
        return;
    }
	if (this.websocket_aberto) {console.log("vou mandar:"+mensagem); this.conn_websocket.send(mensagem);} 
	else 
		{ 
			if (this.mensagem_de_falha_mostrada == false){
			speakText("Você está jogando ofi laine");
			alert("Você está jogando offline");
			this.mensagem_de_falha_mostrada = true;
			}
		};
} // fim manda_mensagem

msg_outro_carro(usuario, id_usuario, id_fantasia, x,y){
	this.mensagem_a_enviar= '{"tipo":"outro","id_u":"'+id_usuario+'","id_f":"'+id_fantasia+'","x":"'+x+'","y":"'+y+'"}';
this.manda_mensagem(this.mensagem_a_enviar);
} // fim msg_posicao



msg_posicao(usuario, id_usuario, id_fantasia, x,y){
	this.mensagem_a_enviar= '{"tipo":"pos","id_u":"'+id_usuario+'","id_f":"'+id_fantasia+'","x":"'+x+'","y":"'+y+'"}';
this.manda_mensagem(this.mensagem_a_enviar);
} // fim msg_posicao

msg_login(usuario, id_usuario){
	this.mensagem_a_enviar= '{"tipo":"in","user":"'+usuario+'","id_u":"'+id_usuario+'"}';
this.manda_mensagem(this.mensagem_a_enviar);

} // fim msg_login

msg_logout(usuario, id_usuario){
	this.mensagem_a_enviar= '{"tipo":"out","user":"'+usuario+'","id_u":"'+id_usuario+'"}';
this.manda_mensagem(this.mensagem_a_enviar);
} // msg_logout

} // fim classe websocketa
