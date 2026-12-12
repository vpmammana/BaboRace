export class websocketa{

constructor (){
	this.websocket_aberto = false;
	this.mensagem_de_falha_mostrada = false;
	this.controle = null;
	this.pendentes = [];
	this.entrada_pendente = new Map();
	this.versoes_posicao = new Map();
	this.encerrado = false;
	this.tentativas = 0;
	this.precisa_login = false;
	this.conecta();
} // fim constructor websocketa

conecta(){
	this.conn_websocket = new WebSocket(new URL("../ws", location.href).href.replace(/^http/, "ws"));
	let that=this;
	this.conn_websocket.onopen = function (e) {
		that.websocket_aberto = true;
		that.tentativas = 0;
		if (that.precisa_login) {
			that.precisa_login = false;
			that.controle?.usuarios?.login();
		} else for (const message of that.pendentes.splice(0)) that.conn_websocket.send(message);
		console.log("Conexão estabelecida");
	}
	this.conn_websocket.onclose = function () {
		that.websocket_aberto = false;
		that.pendentes = []; that.entrada_pendente.clear(); clearTimeout(that.espera_entrada); that.espera_entrada = null;
		that.controle?.fisica?.desconectou();
		if (!that.encerrado) {
			that.precisa_login = true;
			that.reconexao = setTimeout(() => that.conecta(), Math.min(10000,1000*2**that.tentativas++));
		}
	};
	this.conn_websocket.onmessage = function(event) {
		console.log("recebeu mensagem -> "+ event.data);
		that.trata_mensagem(event.data);
	}

}

fecha(){
    this.encerrado = true;
    clearTimeout(this.reconexao); clearTimeout(this.espera_entrada);
    this.conn_websocket.close();
}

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
    if (this.controle?.fisica?.recebe(msg_json)) return;
    if (msg_json.tipo === 'configuracao_camera' && this.controle?.palco) {
        this.controle.palco.recebe_configuracao_camera(msg_json.configuracao);
        return;
    }
    if (!this.controle?.central || !this.controle?.usuarios) {
        if (this.entrada_pendente.size < 128) this.entrada_pendente.set(msg_json.tipo+':'+msg_json.id_u,data);
        if (!this.espera_entrada) this.espera_entrada = setTimeout(() => {
            this.espera_entrada = null;
            const batch = [...this.entrada_pendente.values()]; this.entrada_pendente.clear();
            for (const value of batch) this.trata_mensagem(value);
        },100);
        return;
    }
    if (!this.controle.usuarios.usuarios[msg_json.id_u]) return;
	if (msg_json.tipo == "outro") {
		if (this.controle.fisica?.ativa) return;
		let that=this;
		const version=(this.versoes_posicao.get(msg_json.id_u)||0)+1;
		this.versoes_posicao.set(msg_json.id_u,version);
		setTimeout(function () {if (!that.controle.fisica?.ativa && that.versoes_posicao.get(msg_json.id_u)===version) that.posiciona(msg_json.id_u, msg_json.x, msg_json.y); }, 500);
	}
	if (msg_json.tipo == "pos") {
		if (this.controle.fisica?.ativa) return;
		this.versoes_posicao.set(msg_json.id_u,(this.versoes_posicao.get(msg_json.id_u)||0)+1);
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
        if (this.pendentes.length < 64) this.pendentes.push(mensagem);
        return;
    }
	if (this.conn_websocket.readyState === WebSocket.OPEN) {console.log("vou mandar:"+mensagem); this.conn_websocket.send(mensagem);}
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
    if (this.controle?.fisica?.ativa) return;
	this.mensagem_a_enviar= '{"tipo":"outro","id_u":"'+id_usuario+'","id_f":"'+id_fantasia+'","x":"'+x+'","y":"'+y+'"}';
this.manda_mensagem(this.mensagem_a_enviar);
} // fim msg_posicao



msg_posicao(usuario, id_usuario, id_fantasia, x,y){
    if (this.controle?.fisica?.ativa) return;
	this.mensagem_a_enviar= '{"tipo":"pos","id_u":"'+id_usuario+'","id_f":"'+id_fantasia+'","x":"'+x+'","y":"'+y+'"}';
this.manda_mensagem(this.mensagem_a_enviar);
} // fim msg_posicao

msg_login(usuario, id_usuario){
	this.mensagem_a_enviar= '{"tipo":"in","user":"'+usuario+'","id_u":"'+id_usuario+'"}';
this.manda_mensagem(this.mensagem_a_enviar);

} // fim msg_login

msg_logout(usuario, id_usuario){
    this.encerrado = true;
	this.mensagem_a_enviar= '{"tipo":"out","user":"'+usuario+'","id_u":"'+id_usuario+'"}';
this.manda_mensagem(this.mensagem_a_enviar);
} // msg_logout

} // fim classe websocketa
