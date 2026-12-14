<?php
declare(strict_types=1);
require_once __DIR__.'/../php/labirintos.php';
admin_inicia_sessao();$db=baborace_db();$user=admin_exige_usuario($db);
$message=isset($_GET['renomeado'])?'Nome do labirinto atualizado.':(isset($_GET['salvo'])?'Alterações salvas.':'');$error=false;$chosen=(int)($_GET['labirinto']??0);
if ($_SERVER['REQUEST_METHOD']==='POST') {
    admin_confere_csrf();
    try {
        $action=(string)($_POST['acao']??'');$id=(int)($_POST['labirinto_id']??0);$chosen=$id;$anchor='';
        $db->begin_transaction();
        try {
            if ($action==='novo') {
                $name=lab_nome($_POST['nome']??'');$file=(string)($_POST['arquivo']??'');
                if (!in_array($file,lab_mapas(),true)) throw new InvalidArgumentException('Escolha um mapa disponível.');
                $path=__DIR__.'/'.$file;$hash=hash_file('sha256',$path);
                lab_query($db,'INSERT INTO labirintos (nome,arquivo,sha256) VALUES (?,?,?)',[$name,$file,$hash]);$id=$db->insert_id;
                $map=json_decode(file_get_contents($path),true,512,JSON_THROW_ON_ERROR);
                lab_geometria($db,$id,$map);lab_largadas_chegada($db,$id,$map);
            } elseif ($action==='clonar') {
                $source=lab_query($db,'SELECT * FROM labirintos WHERE id=?',[$id])->get_result()->fetch_assoc();
                if (!$source) throw new InvalidArgumentException('Labirinto não encontrado.');
                $name=lab_nome($_POST['nome']??'');$old=$id;
                lab_query($db,'INSERT INTO labirintos (nome,arquivo,sha256,origem_id) VALUES (?,?,?,?)',[$name,$source['arquivo'],$source['sha256'],$old]);$id=$db->insert_id;
                lab_query($db,'INSERT INTO paredes_labirinto SELECT ?,ordem,esquerda,topo,direita,baixo FROM paredes_labirinto WHERE labirinto_id=?',[$id,$old]);
                lab_query($db,'INSERT INTO largadas_labirinto SELECT ?,ordem,x,y FROM largadas_labirinto WHERE labirinto_id=?',[$id,$old]);
                $links=[];
                foreach (lab_query($db,'SELECT * FROM labirinto_objetos WHERE labirinto_id=? ORDER BY id',[$old])->get_result()->fetch_all(MYSQLI_ASSOC) as $obj) {
                    lab_query($db,'INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo,largura,altura) VALUES (?,?,?,?,?,?,?)',[$id,$obj['objeto_id'],$obj['x'],$obj['y'],$obj['angulo'],$obj['largura'],$obj['altura']]);$links[(int)$obj['id']]=$db->insert_id;
                }
                foreach (lab_query($db,'SELECT * FROM eventos_labirinto WHERE labirinto_id=? ORDER BY id',[$old])->get_result()->fetch_all(MYSQLI_ASSOC) as $ev) {
                    lab_query($db,'INSERT INTO eventos_labirinto (labirinto_id,origem_objeto_id,destino_objeto_id,tipo_codigo) VALUES (?,?,?,?)',[$id,$links[(int)$ev['origem_objeto_id']],$ev['destino_objeto_id']===null?null:$links[(int)$ev['destino_objeto_id']],$ev['tipo_codigo']]);
                }
            } elseif ($action==='modelo') {
                $name=lab_nome($_POST['nome']??'',80);$body=$_POST['corpo']??'';$behavior=$_POST['comportamento']??'';
                if (!in_array($body,['dinamico','estatico'],true)||!in_array($behavior,['solido','coleta','gatilho','porta','objetivo'],true)) throw new InvalidArgumentException('Tipo de objeto inválido.');
                $profile=(int)($_POST['perfil_id']??0);$image=trim((string)($_POST['imagem']??''))?:null;$deform=lab_number($_POST['deformacao']??0,0,.3);
                if ($image!==null&&!preg_match('~^\.\./(?:php/imagens|fantasias)/[A-Za-z0-9_.-]+\.(?:png|jpe?g)$~D',$image)) throw new InvalidArgumentException('Escolha uma imagem cadastrada.');
                lab_query($db,'INSERT INTO objetos (nome,perfil_fisico_id,corpo,comportamento,imagem,deformacao) VALUES (?,?,?,?,?,?)',[$name,$profile,$body,$behavior,$image,$deform]);
            } elseif ($action==='inatividade') {
                $seconds=(int)lab_number($_POST['segundos']??0,60,86400);
                lab_query($db,'UPDATE configuracoes_partidas SET inatividade_segundos=? WHERE id=1',[$seconds]);
            } else {
                $maze=lab_query($db,'SELECT * FROM labirintos WHERE id=? FOR UPDATE',[$id])->get_result()->fetch_assoc();
                if (!$maze||(int)$maze['publicado']===1) throw new InvalidArgumentException('Labirintos publicados são imutáveis. Crie uma cópia para alterar.');
                if ($action==='renomear') {
                    $name=lab_nome($_POST['nome']??'');
                    if (!is_string($_POST['nome_anterior']??null)||!hash_equals($maze['nome'],$_POST['nome_anterior'])) throw new RuntimeException('O nome foi alterado em outra tela. Confira o nome atual e salve novamente.',409);
                    lab_query($db,'UPDATE labirintos SET nome=? WHERE id=?',[$name,$id]);
                    $anchor='&renomeado=1#labirinto_atual';
                } elseif ($action==='posicionar') {
                    $count=lab_query($db,'SELECT COUNT(*) n FROM labirinto_objetos WHERE labirinto_id=?',[$id])->get_result()->fetch_assoc();
                    if ((int)$count['n']>=120) throw new InvalidArgumentException('Limite de objetos atingido.');
                    $model=lab_query($db,'SELECT o.*,p.forma,p.largura,p.altura FROM objetos o JOIN perfis_fisicos p ON p.id=o.perfil_fisico_id WHERE o.id=?',[(int)($_POST['objeto_id']??0)])->get_result()->fetch_assoc();
                    if (!$model) throw new InvalidArgumentException('Escolha um modelo de objeto.');
                    [$width,$height]=lab_dimensoes_chegada($_POST,$model);
                    lab_query($db,'INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo,largura,altura) VALUES (?,?,?,?,?,?,?)',[$id,$model['id'],lab_number($_POST['x']??null,0,100),lab_number($_POST['y']??null,0,100),lab_number($_POST['angulo']??0,-6.284,6.284),$width,$height]);
                    $anchor='&colocado='.$db->insert_id.'#posicionamento';
                } elseif ($action==='remover') {
                    $placement=(int)($_POST['colocacao_id']??0);
                    lab_query($db,'DELETE FROM eventos_labirinto WHERE labirinto_id=? AND (origem_objeto_id=? OR destino_objeto_id=?)',[$id,$placement,$placement]);
                    lab_query($db,'DELETE FROM labirinto_objetos WHERE labirinto_id=? AND id=?',[$id,$placement]);
                    $anchor='#posicionamento';
                } elseif ($action==='evento') {
                    $type=$_POST['tipo']??'';if (!in_array($type,['abrir','concluir'],true)) throw new InvalidArgumentException('Evento inválido.');
                    $source=(int)($_POST['origem']??0);$target=$type==='abrir'?(int)($_POST['destino']??0):null;
                    $o=lab_query($db,'SELECT o.comportamento FROM labirinto_objetos lo JOIN objetos o ON o.id=lo.objeto_id WHERE lo.labirinto_id=? AND lo.id=?',[$id,$source])->get_result()->fetch_assoc();
                    if (!$o||!in_array($o['comportamento'],['coleta','gatilho','objetivo'],true)) throw new InvalidArgumentException('A origem deve ser uma coleta, gatilho ou objetivo.');
                    lab_query($db,'INSERT INTO eventos_labirinto (labirinto_id,origem_objeto_id,destino_objeto_id,tipo_codigo) VALUES (?,?,?,?)',[$id,$source,$target,$type]);
                } elseif ($action==='remover_evento') {
                    lab_query($db,'DELETE FROM eventos_labirinto WHERE labirinto_id=? AND id=?',[$id,(int)($_POST['evento_id']??0)]);
                } elseif ($action==='publicar') {
                    lab_snapshot($db,$id);lab_valida_fisica($db,$id);
                    lab_query($db,'UPDATE labirintos SET publicado=1 WHERE id=?',[$id]);
                } else throw new InvalidArgumentException('Ação inválida.');
            }
            admin_evento($db,(int)$user['id'],'labirinto_salvo',true,$action);$db->commit();
        } catch(Throwable $e){$db->rollback();throw $e;}
        header('Location: ./admin_labirintos.php?salvo=1&labirinto='.$id.$anchor,true,303);exit;
    } catch (InvalidArgumentException|JsonException $e) {http_response_code(422);$message=$e->getMessage();$error=true;}
      catch (mysqli_sql_exception $e) {http_response_code(422);$message='Confira os modelos, perfis e objetos selecionados.';$error=true;}
      catch (RuntimeException $e) {http_response_code($e->getCode()===409?409:503);$message=$e->getMessage();$error=true;}
} elseif (!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)){header('Allow: GET, HEAD, POST');http_response_code(405);exit;}
$mazes=$db->query('SELECT * FROM labirintos ORDER BY id DESC')->fetch_all(MYSQLI_ASSOC);
$profiles=$db->query('SELECT id,nome,massa,atrito,elasticidade FROM perfis_fisicos ORDER BY id')->fetch_all(MYSQLI_ASSOC);
$models=$db->query('SELECT o.*,p.nome AS perfil_nome,p.forma,p.largura,p.altura,p.vertices FROM objetos o JOIN perfis_fisicos p ON p.id=o.perfil_fisico_id ORDER BY o.id')->fetch_all(MYSQLI_ASSOC);
$images=$db->query('SELECT nome_fantasia,photo_filename_fantasia FROM fantasias ORDER BY nome_fantasia')->fetch_all(MYSQLI_ASSOC);
$maze=null;foreach ($mazes as $m) if ((int)$m['id']===$chosen) $maze=$m;
$placements=$maze?lab_query($db,'SELECT lo.*,o.nome,o.comportamento FROM labirinto_objetos lo JOIN objetos o ON o.id=lo.objeto_id WHERE lo.labirinto_id=? ORDER BY lo.id',[$chosen])->get_result()->fetch_all(MYSQLI_ASSOC):[];
$events=$maze?lab_query($db,'SELECT * FROM eventos_labirinto WHERE labirinto_id=? ORDER BY id',[$chosen])->get_result()->fetch_all(MYSQLI_ASSOC):[];
$preview=$maze?lab_previa($db,$chosen,(bool)$maze['publicado']):null;
$positionInput=$error&&($_POST['acao']??'')==='posicionar'?$_POST:[];
$positionValue=fn(string $key,mixed $default)=>admin_html((string)($positionInput[$key]??$default));
$modelId=(int)($positionInput['objeto_id']??($models[0]['id']??0));$selectedModel=null;
foreach ($models as $model) if ((int)$model['id']===$modelId) $selectedModel=$model;
$isArrival=($selectedModel['aparencia']??'')==='chegada';
$failedAction=$error?(string)($_POST['acao']??''):'';
$formValue=fn(string $action,string $field,string $default='')=>admin_html((string)($failedAction===$action&&is_string($_POST[$field]??null)?$_POST[$field]:$default));
function lab_fields(string $action,int $id=0): void { ?><input type="hidden" name="csrf" value="<?=admin_html(admin_csrf())?>"><input type="hidden" name="acao" value="<?=admin_html($action)?>"><input type="hidden" name="labirinto_id" value="<?=$id?>"><?php }
admin_cabecalho('Labirintos, objetos e partidas', 'labirintos'); ?>
<?php if ($message): ?><p role="<?=$error?'alert':'status'?>" class="mensagem"><?=admin_html($message)?></p><?php endif; ?>
<details class="secao_labirintos" id="escolher_labirinto" <?=!$maze&&$failedAction!=='novo'?'open':''?>>
    <summary><?=$maze?'Trocar labirinto':'Escolher labirinto'?></summary>
    <ul class="lista_labirintos"><?php foreach($mazes as $m): ?><li><a href="?labirinto=<?=$m['id']?>#labirinto_atual" <?=(int)$m['id']===$chosen?'aria-current="true"':''?>><?=admin_html($m['nome'])?></a><span class="estado_labirinto <?=$m['publicado']?'publicado':''?>"><?=$m['publicado']?'Publicado':'Rascunho'?></span></li><?php endforeach; ?></ul>
</details>
<details class="secao_labirintos" id="novo_labirinto" <?=$failedAction==='novo'?'open':''?>>
    <summary>Novo labirinto a partir de arquivo</summary>
    <form method="post"><?php lab_fields('novo'); ?>
        <label>Nome do novo labirinto<input name="nome" required maxlength="100" value="<?=$formValue('novo','nome')?>"></label>
        <label>Arquivo do mapa<select name="arquivo" required><option value="">Escolha um mapa</option><?php foreach(lab_mapas() as $f): ?><option value="<?=admin_html($f)?>" <?=$failedAction==='novo'&&($_POST['arquivo']??'')===$f?'selected':''?>><?=admin_html($f)?></option><?php endforeach; ?></select></label>
        <button>Criar rascunho de labirinto</button>
    </form>
</details>
<?php if($maze): ?>
<section class="labirinto_atual" id="labirinto_atual" aria-labelledby="nome_labirinto_atual">
<div class="titulo_labirinto">
    <h2 id="nome_labirinto_atual"><?=admin_html($maze['nome'])?></h2>
    <?php if(!$maze['publicado']): ?><button type="button" class="secundario" id="renomear_labirinto" aria-controls="form_renomear" aria-expanded="<?=$failedAction==='renomear'?'true':'false'?>">Renomear</button><?php endif; ?>
    <span class="estado_labirinto <?=$maze['publicado']?'publicado':''?>"><?=$maze['publicado']?'Publicado':'Rascunho'?></span>
</div>
<?php if(!$maze['publicado']): ?>
<form method="post" id="form_renomear" <?=$failedAction==='renomear'?'':'hidden'?>>
    <?php lab_fields('renomear',$chosen); ?><input type="hidden" name="nome_anterior" value="<?=admin_html($maze['nome'])?>">
    <label>Nome do labirinto<input name="nome" required maxlength="100" value="<?=$formValue('renomear','nome',$maze['nome'])?>"></label>
    <div class="botoes"><button>Salvar nome</button><button type="button" class="secundario" id="cancelar_renomear">Cancelar</button></div>
</form>
<div class="publicacao_labirinto">
    <p>As alterações ficam salvas neste rascunho. Publique quando estiver pronto para disponibilizá-lo na escolha de labirintos.</p>
    <form method="post"><?php lab_fields('publicar',$chosen); ?><button>Publicar labirinto</button></form>
</div>
<?php else: ?><p>Este labirinto está disponível no jogo. Mapa, carrinhos, perfis e objetos estão preservados; para alterar, crie uma cópia com biblioteca própria.</p><?php endif; ?>
<details class="secao_labirintos" id="copiar_labirinto" <?=$failedAction==='clonar'?'open':''?>>
    <summary>Criar uma cópia</summary>
    <p>Cria outro labirinto para edição, mantendo este intacto.</p>
    <form method="post"><?php lab_fields('clonar',$chosen); ?><label>Nome da nova cópia<input name="nome" required maxlength="100" value="<?=$formValue('clonar','nome')?>"></label><button>Criar cópia para alterar</button></form>
</details>
<section class="posicionamento" id="posicionamento" aria-label="Posicionamento de objetos">
<figure class="previa_labirinto">
    <div id="mapa_previa"></div>
    <figcaption>X cresce para a direita; Y cresce para cima. As coordenadas indicam o centro do objeto.</figcaption>
    <p id="aviso_previa" class="ajuda_campo" aria-live="polite"></p>
    <noscript>Ative o JavaScript para ver o posicionamento no mapa.</noscript>
</figure>
<?php if(!$maze['publicado']): ?>
<form method="post" class="form_posicao" id="form_posicao">
    <?php lab_fields('posicionar',$chosen); ?><h3>Colocar objeto</h3>
    <label>Modelo<select name="objeto_id"><?php foreach($models as $o): ?><option value="<?=$o['id']?>" <?=(int)$o['id']===$modelId?'selected':''?>><?=admin_html($o['nome'].' · '.$o['comportamento'])?></option><?php endforeach; ?></select></label>
    <p class="ajuda_campo">Clique ou toque no mapa para posicionar, ou preencha X e Y. O contorno amarelo mostra o objeto a adicionar.</p>
    <div class="campos_lado">
        <label>X (%)<input type="number" name="x" min="0" max="100" step="any" value="<?=$positionValue('x',50)?>" required></label>
        <label>Y (%)<input type="number" name="y" min="0" max="100" step="any" value="<?=$positionValue('y',50)?>" required></label>
    </div>
    <fieldset id="tamanho_chegada" <?=$isArrival?'':'hidden disabled'?>>
        <legend>Formato da chegada</legend>
        <label>Proporção (largura : altura)<select name="proporcao">
            <?php foreach(['1:1'=>'1:1 · quadrada','2:1'=>'2:1 · horizontal','3:1'=>'3:1 · horizontal','4:1'=>'4:1 · horizontal','1:2'=>'1:2 · vertical','1:3'=>'1:3 · vertical','1:4'=>'1:4 · vertical','livre'=>'Personalizada'] as $value=>$label): ?>
            <option value="<?=$value?>" <?=($positionInput['proporcao']??'4:1')===$value?'selected':''?>><?=$label?></option><?php endforeach; ?>
        </select></label>
        <div class="campos_lado">
            <label>Largura (% do mapa)<input type="number" name="largura" min=".2" max="15" step="any" value="<?=$positionValue('largura',$isArrival?$selectedModel['largura']:8)?>" required></label>
            <label>Altura (% do mapa)<input type="number" name="altura" min=".2" max="15" step="any" value="<?=$positionValue('altura',$isArrival?$selectedModel['altura']:2)?>" required></label>
        </div>
        <p class="ajuda_campo">A altura acompanha a proporção. Escolha “Personalizada” para editar as duas dimensões. A chegada detecta passagem sem bloquear o carrinho.</p>
    </fieldset>
    <label>Rotação (radianos)<input type="number" name="angulo" min="-6.284" max="6.284" step="any" value="<?=$positionValue('angulo',0)?>" required></label>
    <button>Adicionar objeto ao labirinto</button>
</form>
<?php else: ?><p>A prévia mostra as posições iniciais dos carrinhos e objetos desta versão publicada.</p><?php endif; ?>
</section>
<script type="application/json" id="dados_previa"><?=json_encode(['pacote'=>$preview,'nome'=>$maze['nome'],'modelos'=>$models,'adicionado'=>(int)($_GET['colocado']??0)],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_THROW_ON_ERROR)?></script>
<script type="module" src="./admin_labirintos.js"></script>
<h3>Objetos neste labirinto</h3><?php if(!$placements): ?><p>Nenhum objeto adicionado.</p><?php endif; ?><ul class="objetos_colocados"><?php foreach($placements as $p): ?><li>#<?=$p['id']?> <?=admin_html($p['nome'])?> — X <?=admin_html((string)$p['x'])?>, Y <?=admin_html((string)$p['y'])?><?php if($p['largura']!==null): ?> · <?=admin_html($p['largura'].' × '.$p['altura'])?> (% do mapa)<?php endif; ?>
<?php if(!$maze['publicado']): ?><form method="post"><?php lab_fields('remover',$chosen); ?><input type="hidden" name="colocacao_id" value="<?=$p['id']?>"><button>Remover objeto #<?=$p['id']?></button></form><?php endif; ?></li><?php endforeach; ?></ul>
<details class="secao_labirintos" id="eventos_labirinto" <?=in_array($failedAction,['evento','remover_evento'],true)?'open':''?>>
<summary>Eventos deste labirinto (<?=count($events)?>)</summary>
<?php if(!$maze['publicado']): ?>
<form method="post"><?php lab_fields('evento',$chosen); ?><h3>Acionar evento</h3><label>Coleta ou gatilho de origem<select name="origem"><?php foreach($placements as $p): if(!in_array($p['comportamento'],['coleta','gatilho','objetivo'],true))continue; ?><option value="<?=$p['id']?>">#<?=$p['id']?> <?=admin_html($p['nome'])?></option><?php endforeach; ?></select></label><label>Ação<select name="tipo"><option value="abrir">Abrir objeto ou porta</option><option value="concluir">Concluir objetivo</option></select></label><label>Objeto a abrir (somente na ação Abrir)<select name="destino"><?php foreach($placements as $p): ?><option value="<?=$p['id']?>">#<?=$p['id']?> <?=admin_html($p['nome'])?></option><?php endforeach; ?></select></label><button>Adicionar evento</button></form>
<?php endif; ?>
<ul><?php foreach($events as $e): ?><li>Objeto #<?=$e['origem_objeto_id']?> → <?=admin_html($e['tipo_codigo'])?> <?=$e['destino_objeto_id']?'#'.$e['destino_objeto_id']:''?><?php if(!$maze['publicado']): ?><form method="post"><?php lab_fields('remover_evento',$chosen); ?><input type="hidden" name="evento_id" value="<?=$e['id']?>"><button>Remover evento</button></form><?php endif; ?></li><?php endforeach; ?></ul>
</details>
</section>
<?php endif; ?>
<details class="secao_labirintos" id="modelos_objetos" <?=$failedAction==='modelo'?'open':''?>>
<summary>Catálogo de modelos de objetos</summary><p>Massa, atrito, restituição e forma vêm do perfil físico. O tipo estático mantém o objeto imóvel; não exige massa artificialmente grande. Coletas e gatilhos detectam passagem sem bloquear. Nesta versão, coleta é única para a partida, sem reaparecimento.</p>
<ul><?php foreach($models as $o): ?><li><?=admin_html($o['nome'].' · '.$o['corpo'].' · '.$o['comportamento'].' · '.$o['perfil_nome'])?></li><?php endforeach; ?></ul>
<form method="post"><?php lab_fields('modelo',$chosen); ?><label>Nome do modelo<input name="nome" required maxlength="80"></label><label>Perfil físico<select name="perfil_id"><?php foreach($profiles as $p): ?><option value="<?=$p['id']?>"><?=admin_html($p['nome'].' · massa '.$p['massa'].' · atrito '.$p['atrito'].' · restituição '.$p['elasticidade'])?></option><?php endforeach; ?></select></label><label>Tipo de corpo<select name="corpo"><option value="dinamico">Móvel</option><option value="estatico">Estático (imóvel)</option></select></label><label>Comportamento<select name="comportamento"><option value="solido">Sólido</option><option value="coleta">Coleta</option><option value="gatilho">Gatilho</option><option value="porta">Porta</option><option value="objetivo">Objetivo</option></select></label><label>Imagem<select name="imagem"><option value="">Forma simples</option><?php foreach($images as $f): ?><option value="<?=admin_html($f['photo_filename_fantasia'])?>"><?=admin_html($f['nome_fantasia'])?></option><?php endforeach; ?></select></label><label>Deformação visual máxima de referência (0 a 0,3)<input name="deformacao" type="number" min="0" max=".3" step=".01" value=".12"></label><button>Criar modelo de objeto</button></form>
</details>
<details class="secao_labirintos" id="config_partidas" <?=$failedAction==='inatividade'?'open':''?>>
<summary>Inatividade das partidas</summary><form method="post"><?php lab_fields('inatividade',$chosen); ?><label>Segundos sem atividade<input type="number" name="segundos" min="60" max="86400" value="<?=$db->query('SELECT inatividade_segundos FROM configuracoes_partidas WHERE id=1')->fetch_row()[0]?>" required></label><p>Partidas públicas usam física compartilhada; treinos são individuais. Programa em execução ou interação do jogador mantém a partida ativa. Reservas de reconexão duram dez segundos. O encerramento não apaga programas publicados ou rascunhos.</p><button>Salvar prazo de inatividade</button></form>
</details>
<?php admin_rodape(); ?>
