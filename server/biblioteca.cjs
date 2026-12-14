'use strict';
const {createHash}=require('node:crypto');
const {existsSync}=require('node:fs');
const {join}=require('node:path');
const shared=existsSync(join(__dirname,'programa-core.js'))?'./programa-core.js':'../html/programa-core.js';
const {validaPrograma,validaAlvosContato,BLOCOS,CONDICIONAIS,PARAMETROS,VERSAO_LINGUAGEM}=require(shared);
const fail=(message,code='invalido')=>{const e=new Error(message);e.code=code;throw e;};
function positive(value) {const n=Number(value);if(!Number.isSafeInteger(n)||n<1)fail('Identificador inválido.');return n;}
function operation(value) {if(typeof value!=='string'||!/^[a-f0-9-]{36}$/.test(value))fail('Identificador de operação inválido.');return value;}
class Biblioteca {
  constructor(pool){this.pool=pool;this.maps=new Map();}
  cliente(request,doc){
    const sinais=nodes=>nodes.some(n=>n.tipo==='distancia_parede'||(n.tipo==='incrementar'&&n.sinal==='-')||(n.blocos&&sinais(n.blocos)));
    if(!(request.programa_versao>=7)&&sinais(doc?.blocos||[]))
      fail('Use Atualizar aplicativo para abrir este programa com sinal no Incremente ou Distância da parede.','atualizar_aplicativo');
    const ate=nodes=>nodes.some(n=>n.tipo==='repita_ate'||(n.blocos&&ate(n.blocos)));
    if(!(request.programa_versao>=6)&&ate(doc?.blocos||[]))
      fail('Use Atualizar aplicativo para abrir este programa com Repita até.','atualizar_aplicativo');
    const inteiro=nodes=>nodes.some(n=>n.tipo==='inteiro'||(n.blocos&&inteiro(n.blocos)));
    if(!(request.programa_versao>=5)&&inteiro(doc?.blocos||[]))
      fail('Use Atualizar aplicativo para abrir este programa com Inteiro.','atualizar_aplicativo');
    const limpeza=nodes=>nodes.some(n=>n.tipo==='limpar_eventos'||(n.blocos&&limpeza(n.blocos)));
    if(!(request.programa_versao>=4)&&limpeza(doc?.blocos||[]))
      fail('Use Atualizar aplicativo para abrir este programa com Limpar eventos.','atualizar_aplicativo');
    const recente=nodes=>nodes.some(n=>n.tipo==='mostrar_texto'||n.destino?.sistema==='cronometro'||
      (PARAMETROS[n.tipo]||[]).some(p=>n[p]?.sistema==='cronometro')||(n.blocos&&recente(n.blocos)));
    if(!(request.programa_versao>=3)&&recente(doc?.blocos||[]))
      fail('Use Atualizar aplicativo para abrir este programa com Mostre texto ou cronômetro.','atualizar_aplicativo');
    const novo=nodes=>nodes.some(n=>n.destino?.sistema||(n.tipo==='se'&&n.operador&&n.operador!=='=')||(n.blocos&&novo(n.blocos)));
    if(!(request.programa_versao>=2)&&novo(doc?.blocos||[]))
      fail('Use Atualizar aplicativo para abrir este programa com novas comparações ou Defina nas variáveis do carrinho.','atualizar_aplicativo');
    return doc;
  }
  async identity(ws) {
    if(ws.visitor)return ws.visitor;
    if(!/^[a-f0-9]{64}$/.test(ws.visitorToken||''))fail('Abra o jogo para criar sua identidade anônima.','identidade');
    const [rows]=await this.pool.execute('SELECT id FROM visitantes WHERE token_hash=?',[createHash('sha256').update(ws.visitorToken).digest('hex')]);
    if(!rows.length)fail('Identidade anônima não encontrada.','identidade');
    ws.visitor=Number(rows[0].id);return ws.visitor;
  }
  async transaction(visitor,fn) {
    const db=await this.pool.getConnection();
    try {
      for(let attempt=0;attempt<3;attempt++) {
        try {
          // Writes are serialized by visitor/family locks; see newly committed versions after waiting.
          await db.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
          await db.beginTransaction();
          // Serializes retries and multiple tabs belonging to the same anonymous visitor.
          await db.execute('SELECT id FROM visitantes WHERE id=? FOR UPDATE',[visitor]);
          const result=await fn(db);await db.commit();return result;
        } catch(e) {
          await db.rollback();
          if(attempt===2||!['ER_LOCK_DEADLOCK','ER_LOCK_WAIT_TIMEOUT'].includes(e.code))throw e;
          // All effects in fn are transactional. Retry the whole operation after rollback.
          await new Promise(resolve=>setTimeout(resolve,10*(attempt+1)));
        }
      }
    } finally{db.release();}
  }
  async snapshot(fn) {
    const db=await this.pool.getConnection();
    try{await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');await db.beginTransaction();const result=await fn(db);await db.commit();return result;}
    catch(e){await db.rollback();throw e;}finally{db.release();}
  }
  async maze(id,db=this.pool) {
    const [rows]=await db.execute('SELECT * FROM labirintos WHERE id=? AND publicado=1',[positive(id)]);
    if(!rows.length)fail('Labirinto não encontrado.');
    const row=rows[0];
    let map=this.maps.get(Number(row.id));
    if(!map) {
      const [walls]=await db.execute('SELECT esquerda,topo,direita,baixo FROM paredes_labirinto WHERE labirinto_id=? ORDER BY ordem',[row.id]);
      map={pontos:walls.map(w=>({left_percentual:Number(w.esquerda),top_percentual:Number(w.topo),right_percentual:Number(w.direita),bottom_percentual:Number(w.baixo)}))};
      this.maps.set(Number(row.id),map);
    }
    const [cars]=await db.execute(`SELECT p.*,p.perfil_origem_id AS id,c.x,c.y,c.imagem,c.carrinho_id,c.nome AS carrinho_nome
      FROM carrinhos_labirinto c JOIN perfis_labirinto p ON p.labirinto_id=c.labirinto_id AND p.perfil_origem_id=c.perfil_origem_id
      WHERE c.labirinto_id=? ORDER BY c.carrinho_id`,[row.id]);
    const [objects]=await db.execute(`SELECT p.*,COALESCE(lo.largura,p.largura) AS largura,COALESCE(lo.altura,p.altura) AS altura,
      p.perfil_origem_id AS id,o.nome AS objeto_nome,o.corpo,o.comportamento,o.imagem,o.deformacao,o.aparencia,
      lo.id AS colocacao_id,lo.x,lo.y,lo.angulo FROM labirinto_objetos lo JOIN modelos_objetos_labirinto o ON o.objeto_id=lo.objeto_id AND o.labirinto_id=lo.labirinto_id
      JOIN perfis_labirinto p ON p.labirinto_id=o.labirinto_id AND p.perfil_origem_id=o.perfil_origem_id WHERE lo.labirinto_id=? ORDER BY lo.id`,[row.id]);
    const [events]=await db.execute('SELECT origem_objeto_id,destino_objeto_id,tipo_codigo FROM eventos_labirinto WHERE labirinto_id=? ORDER BY id',[row.id]);
    const profile=r=>Object.fromEntries(['id','nome','forma','largura','altura','massa','amortecimento','atrito','elasticidade','rotacao','vertices'].map(k=>[k,r[k]]));
    return {id:Number(row.id),nome:row.nome,sha256:row.sha256,mapa:map,eventos:events,
      carrinhos:cars.map(r=>({id:Number(r.carrinho_id),nome:r.carrinho_nome,kind:'carrinho',x:Number(r.x),y:Number(r.y),imagem:r.imagem,profile:profile(r)})),
      objetos:objects.map(r=>({id:-Number(r.colocacao_id),nome:r.objeto_nome,kind:'objeto',x:Number(r.x),y:Number(r.y),angulo:Number(r.angulo),
        corpo:r.corpo,comportamento:r.comportamento,imagem:r.imagem,aparencia:r.aparencia,deformacao:Number(r.deformacao),profile:profile(r)}))};
  }
  async read(db,id,visitor) {
    const [rows]=await db.execute('SELECT v.*,p.labirinto_id FROM versoes_programa v JOIN programas p ON p.id=v.programa_id WHERE v.id=?',[positive(id)]);
    const v=rows[0];if(!v || (v.estado!=='publicado'&&Number(v.autor_visitante_id)!==visitor))fail('Programa não encontrado.','ausente');
    const [variables]=await db.execute('SELECT chave,nome FROM variaveis_programa WHERE versao_id=? ORDER BY chave',[v.id]);
    const [commands]=await db.execute('SELECT chave,pai_chave,ordem,tipo_codigo FROM comandos_programa WHERE versao_id=? AND chave<>0 ORDER BY ordem,chave',[v.id]);
    const [args]=await db.execute('SELECT comando_chave,parametro,literal,variavel_chave,sistema_codigo FROM argumentos_comando WHERE versao_id=?',[v.id]);
    const [targets]=await db.execute('SELECT comando_chave,filtro,objeto_colocacao_id,carrinho_id FROM alvos_contato_comando WHERE versao_id=?',[v.id]);
    const [comparisons]=await db.execute('SELECT comando_chave,operador FROM comparacoes_comando WHERE versao_id=?',[v.id]);
    const [texts]=await db.execute('SELECT comando_chave,texto FROM textos_comando WHERE versao_id=?',[v.id]);
    const [signs]=await db.execute('SELECT comando_chave,sinal FROM sinais_incremento_comando WHERE versao_id=?',[v.id]);
    const [distances]=await db.execute('SELECT comando_chave,direcao FROM distancias_parede_comando WHERE versao_id=?',[v.id]);
    const byId=new Map(commands.map(c=>[Number(c.chave),{id:Number(c.chave),tipo:c.tipo_codigo,...(BLOCOS.includes(c.tipo_codigo)?{blocos:[]}:{} )}]));
    for(const a of args) {
      const n=byId.get(Number(a.comando_chave));
      if(a.parametro==='destino')n.destino=a.sistema_codigo?{sistema:a.sistema_codigo}:a.variavel_chave;
      else n[a.parametro]=a.sistema_codigo?{sistema:a.sistema_codigo}:a.variavel_chave===null?Number(a.literal):{variavel:a.variavel_chave};
    }
    for(const t of targets)byId.get(Number(t.comando_chave)).alvo={tipo:t.filtro,...(t.objeto_colocacao_id!==null?{id:Number(t.objeto_colocacao_id)}:t.carrinho_id!==null?{id:Number(t.carrinho_id)}:{})};
    for(const c of comparisons)if(c.operador!=='=')byId.get(Number(c.comando_chave)).operador=c.operador;
    for(const t of texts)byId.get(Number(t.comando_chave)).texto=t.texto;
    for(const s of signs)if(s.sinal==='-')byId.get(Number(s.comando_chave)).sinal='-';
    for(const d of distances)byId.get(Number(d.comando_chave)).direcao=d.direcao;
    const blocks=[];
    for(const c of commands) (Number(c.pai_chave)===0?blocks:byId.get(Number(c.pai_chave)).blocos).push(byId.get(Number(c.chave)));
    return {id:Number(v.id),programa_id:Number(v.programa_id),labirinto_id:Number(v.labirinto_id),titulo:v.titulo,comentario:v.comentario,estado:v.estado,
      numero:v.numero===null?null:Number(v.numero),origem_id:v.origem_id===null?null:Number(v.origem_id),revisao:Number(v.revisao),
      minha:Number(v.autor_visitante_id)===visitor,variaveis:variables,blocos:blocks};
  }
  async writeTree(db,id,ast,replace=true) {
    const specific=nodes=>nodes.some(n=>n.tipo==='se_tocar'&&n.alvo.id!==undefined||n.blocos&&specific(n.blocos));
    if(specific(ast.blocos)){
      const [[row]]=await db.execute('SELECT p.labirinto_id FROM versoes_programa v JOIN programas p ON p.id=v.programa_id WHERE v.id=?',[id]);
      validaAlvosContato(ast.blocos,await this.maze(row.labirinto_id,db));
    }
    // Removing the root cascades through nested commands and their arguments.
    if(replace) {
      await db.execute('DELETE FROM comandos_programa WHERE versao_id=? AND chave=0',[id]);
      await db.execute('DELETE FROM variaveis_programa WHERE versao_id=?',[id]);
    }
    for(const v of ast.variaveis)await db.execute('INSERT INTO variaveis_programa (versao_id,chave,nome) VALUES (?,?,?)',[id,v.chave,v.nome]);
    await db.execute("INSERT INTO comandos_programa (versao_id,chave,pai_chave,ordem,tipo_codigo) VALUES (?,0,NULL,0,'principal')",[id]);
    const visit=async(nodes,parent)=>{
      for(let i=0;i<nodes.length;i++) {
        const n=nodes[i];
        await db.execute('INSERT INTO comandos_programa (versao_id,chave,pai_chave,ordem,tipo_codigo) VALUES (?,?,?,?,?)',[id,n.id,parent,i,n.tipo]);
        if(n.tipo==='se_tocar')await db.execute('INSERT INTO alvos_contato_comando (versao_id,comando_chave,filtro,objeto_colocacao_id,carrinho_id) VALUES (?,?,?,?,?)',
          [id,n.id,n.alvo.tipo,n.alvo.tipo==='objeto'?n.alvo.id??null:null,n.alvo.tipo==='carrinho'?n.alvo.id??null:null]);
        if(CONDICIONAIS.includes(n.tipo))await db.execute('INSERT INTO comparacoes_comando (versao_id,comando_chave,tipo_codigo,operador) VALUES (?,?,?,?)',[id,n.id,n.tipo,n.operador||'=']);
        if(n.tipo==='mostrar_texto')await db.execute('INSERT INTO textos_comando (versao_id,comando_chave,texto) VALUES (?,?,?)',[id,n.id,n.texto]);
        if(n.tipo==='incrementar'&&n.sinal==='-')await db.execute('INSERT INTO sinais_incremento_comando (versao_id,comando_chave,sinal) VALUES (?,?,?)',[id,n.id,n.sinal]);
        if(n.tipo==='distancia_parede')await db.execute('INSERT INTO distancias_parede_comando (versao_id,comando_chave,direcao) VALUES (?,?,?)',[id,n.id,n.direcao]);
        for(const parametro of PARAMETROS[n.tipo]){
          const valor=n[parametro];
          await db.execute('INSERT INTO argumentos_comando (versao_id,comando_chave,tipo_codigo,parametro,literal,variavel_chave,sistema_codigo) VALUES (?,?,?,?,?,?,?)',
            [id,n.id,n.tipo,parametro,typeof valor==='number'?valor:null,valor?.variavel||null,valor?.sistema||null]);
        }
        if(n.destino)await db.execute("INSERT INTO argumentos_comando (versao_id,comando_chave,tipo_codigo,parametro,variavel_chave,sistema_codigo) VALUES (?,?,?,'destino',?,?)",
          [id,n.id,n.tipo,typeof n.destino==='string'?n.destino:null,n.destino?.sistema||null]);
        if(n.blocos)await visit(n.blocos,n.id);
      }
    };
    await visit(ast.blocos,0);
  }
  async draft(visitor,request) {
    const key=operation(request.operacao),maze=positive(request.labirinto_id);
    return this.transaction(visitor,async db=>{
      const [old]=await db.execute('SELECT versao_id FROM operacoes_biblioteca WHERE visitante_id=? AND chave=? AND acao=\'criar\'',[visitor,key]);
      if(old.length)return this.cliente(request,await this.read(db,old[0].versao_id,visitor));
      await this.maze(maze,db);
      let family,origin=null,ast={blocos:[],variaveis:[]},title='Meu programa',comment='';
      if(request.origem_id) {
        const source=this.cliente(request,await this.read(db,request.origem_id,visitor));
        if(source.estado!=='publicado'||source.labirinto_id!==maze)fail('Escolha uma publicação deste labirinto.');
        family=source.programa_id;origin=source.id;ast=source;title=source.titulo;comment=source.comentario;
      } else {const [r]=await db.execute('INSERT INTO programas (labirinto_id) VALUES (?)',[maze]);family=r.insertId;}
      const [r]=await db.execute('INSERT INTO versoes_programa (programa_id,autor_visitante_id,titulo,comentario,origem_id) VALUES (?,?,?,?,?)',[family,visitor,title,comment,origin]);
      await this.writeTree(db,r.insertId,ast,false);
      await db.execute('INSERT INTO rascunhos_atuais (visitante_id,labirinto_id,versao_id) VALUES (?,?,?) ON DUPLICATE KEY UPDATE versao_id=VALUES(versao_id)',[visitor,maze,r.insertId]);
      await db.execute("INSERT INTO operacoes_biblioteca VALUES (?,?,'criar',?)",[visitor,key,r.insertId]);
      return this.read(db,r.insertId,visitor);
    });
  }
  async save(visitor,r) {
    const id=positive(r.id),key=operation(r.operacao),ast=this.cliente(r,validaPrograma(r.blocos,r.variaveis));
    const title=typeof r.titulo==='string'?r.titulo.trim():'';if(!title||title.length>100)fail('Título: de 1 a 100 caracteres.');
    let comment;
    if(Object.hasOwn(r,'comentario')){
      if(typeof r.comentario!=='string'||r.comentario.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(r.comentario))
        fail('Comentário: use até 1000 caracteres ou deixe vazio.');
      comment=r.comentario.replace(/\r\n?/g,'\n').trim();
    }
    return this.transaction(visitor,async db=>{
      const [rows]=await db.execute('SELECT * FROM versoes_programa WHERE id=? FOR UPDATE',[id]);const v=rows[0];
      if(!v||Number(v.autor_visitante_id)!==visitor||v.estado!=='rascunho')fail('Esta versão não pode ser editada.');
      // A stale cached editor must not silently erase an operator it cannot display.
      if(!(r.programa_versao>=VERSAO_LINGUAGEM))this.cliente(r,await this.read(db,id,visitor));
      if(v.ultima_operacao===key)return this.read(db,id,visitor);
      if(Number(v.revisao)!==r.revisao)fail('Outra aba alterou este rascunho. Sua edição continua guardada neste navegador.','conflito');
      await this.writeTree(db,id,ast);
      // Cached clients that do not know this optional field must preserve it.
      await db.execute('UPDATE versoes_programa SET titulo=?,comentario=?,revisao=revisao+1,ultima_operacao=? WHERE id=?',[title,comment??v.comentario,key,id]);
      return this.read(db,id,visitor);
    });
  }
  async publish(visitor,r) {
    const id=positive(r.id),key=operation(r.operacao);
    return this.transaction(visitor,async db=>{
      const [old]=await db.execute("SELECT versao_id FROM operacoes_biblioteca WHERE visitante_id=? AND chave=? AND acao='publicar'",[visitor,key]);
      if(old.length)return this.cliente(r,await this.read(db,old[0].versao_id,visitor));
      const v=this.cliente(r,await this.read(db,id,visitor));
      if(!v.minha||v.estado!=='rascunho')fail('Escolha seu rascunho para publicar.');
      if(v.revisao!==r.revisao)fail('O rascunho mudou. Grave as alterações antes de publicar.','conflito');
      validaPrograma(v.blocos,v.variaveis);
      await db.execute('SELECT id FROM programas WHERE id=? FOR UPDATE',[v.programa_id]);
      // READ COMMITTED sees publications completed while this transaction waited for the family lock.
      const [[next]]=await db.execute('SELECT COALESCE(MAX(numero),0)+1 AS numero FROM versoes_programa WHERE programa_id=?',[v.programa_id]);
      await db.execute("UPDATE versoes_programa SET estado='publicado',numero=?,publicada_em=NOW(),revisao=revisao+1 WHERE id=?",[next.numero,id]);
      await db.execute("INSERT INTO operacoes_biblioteca VALUES (?,?,'publicar',?)",[visitor,key,id]);
      return this.read(db,id,visitor);
    });
  }
  async handle(visitor,r) {
    switch(r.acao) {
      case 'labirintos':{const [rows]=await this.pool.query('SELECT id,nome FROM labirintos WHERE publicado=1 ORDER BY id');return rows;}
      case 'labirinto':return this.maze(r.labirinto_id);
      case 'criar':return this.draft(visitor,r);
      case 'salvar':return this.save(visitor,r);
      case 'publicar':return this.publish(visitor,r);
      case 'ler':return this.snapshot(async db=>this.cliente(r,await this.read(db,r.id,visitor)));
      case 'atual':{
        return this.snapshot(async db=>{
          const [rows]=await db.execute('SELECT versao_id FROM rascunhos_atuais WHERE visitante_id=? AND labirinto_id=?',[visitor,positive(r.labirinto_id)]);
          return rows.length?this.cliente(r,await this.read(db,rows[0].versao_id,visitor)):null;
        });
      }
      case 'listar':{
        const maze=positive(r.labirinto_id),offset=Number.isSafeInteger(r.offset)&&r.offset>=0?Math.min(r.offset,100000):0;
        const [rows]=await this.pool.execute(`SELECT v.id,v.titulo,v.comentario,v.numero,v.estado,v.origem_id,v.publicada_em,
          v.autor_visitante_id=? AS minha,
          (SELECT COUNT(*) FROM opinioes_programa o WHERE o.versao_id=v.id AND tipo_id=1) funciona,
          (SELECT COUNT(*) FROM opinioes_programa o WHERE o.versao_id=v.id AND tipo_id=2) nao_funciona,
          (SELECT COUNT(*) FROM opinioes_programa o WHERE o.versao_id=v.id AND tipo_id=3) funciona_em_parte,
          (SELECT tipo_id FROM opinioes_programa o WHERE o.versao_id=v.id AND visitante_id=?) opiniao
          FROM versoes_programa v JOIN programas p ON p.id=v.programa_id
          WHERE p.labirinto_id=? AND (v.estado='publicado' OR v.autor_visitante_id=?) ORDER BY v.id DESC LIMIT 50 OFFSET ?`,[visitor,visitor,maze,visitor,offset]);
        return rows;
      }
      case 'opinar':{
        const id=positive(r.id),type=Number(r.opiniao);if(![1,2,3].includes(type))fail('Escolha uma das três opiniões.');
        return this.transaction(visitor,async db=>{
          const v=await this.read(db,id,visitor);if(v.estado!=='publicado')fail('Somente versões publicadas recebem opiniões.');
          await db.execute('INSERT INTO opinioes_programa (versao_id,visitante_id,tipo_id) VALUES (?,?,?) ON DUPLICATE KEY UPDATE tipo_id=VALUES(tipo_id)',[id,visitor,type]);
          const [counts]=await db.execute('SELECT tipo_id,COUNT(*) quantidade FROM opinioes_programa WHERE versao_id=? GROUP BY tipo_id',[id]);
          return {opiniao:type,contagens:counts};
        });
      }
      default:fail('Operação desconhecida.');
    }
  }
}
module.exports={Biblioteca,positive,operation,fail};
