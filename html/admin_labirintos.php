<?php
declare(strict_types=1);
require_once __DIR__.'/../php/labirintos.php';
admin_inicia_sessao();$db=baborace_db();$user=admin_exige_usuario($db);
$message=isset($_GET['salvo'])?'Alterações salvas.':'';$error=false;$chosen=(int)($_GET['labirinto']??0);
if ($_SERVER['REQUEST_METHOD']==='POST') {
    admin_confere_csrf();
    try {
        $action=(string)($_POST['acao']??'');$id=(int)($_POST['labirinto_id']??0);
        $db->begin_transaction();
        try {
            if ($action==='novo') {
                $name=lab_nome($_POST['nome']??'');$file=(string)($_POST['arquivo']??'');
                if (!in_array($file,lab_mapas(),true)) throw new InvalidArgumentException('Escolha um mapa disponível.');
                $path=__DIR__.'/'.$file;$hash=hash_file('sha256',$path);
                lab_query($db,'INSERT INTO labirintos (nome,arquivo,sha256) VALUES (?,?,?)',[$name,$file,$hash]);$id=$db->insert_id;
                lab_geometria($db,$id,json_decode(file_get_contents($path),true,512,JSON_THROW_ON_ERROR));
            } elseif ($action==='clonar') {
                $source=lab_query($db,'SELECT * FROM labirintos WHERE id=?',[$id])->get_result()->fetch_assoc();
                if (!$source) throw new InvalidArgumentException('Labirinto não encontrado.');
                $name=lab_nome($_POST['nome']??'');$old=$id;
                lab_query($db,'INSERT INTO labirintos (nome,arquivo,sha256,origem_id) VALUES (?,?,?,?)',[$name,$source['arquivo'],$source['sha256'],$old]);$id=$db->insert_id;
                lab_query($db,'INSERT INTO paredes_labirinto SELECT ?,ordem,esquerda,topo,direita,baixo FROM paredes_labirinto WHERE labirinto_id=?',[$id,$old]);
                $links=[];
                foreach (lab_query($db,'SELECT * FROM labirinto_objetos WHERE labirinto_id=? ORDER BY id',[$old])->get_result()->fetch_all(MYSQLI_ASSOC) as $obj) {
                    lab_query($db,'INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo) VALUES (?,?,?,?,?)',[$id,$obj['objeto_id'],$obj['x'],$obj['y'],$obj['angulo']]);$links[(int)$obj['id']]=$db->insert_id;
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
                if ($action==='posicionar') {
                    $count=lab_query($db,'SELECT COUNT(*) n FROM labirinto_objetos WHERE labirinto_id=?',[$id])->get_result()->fetch_assoc();
                    if ((int)$count['n']>=120) throw new InvalidArgumentException('Limite de objetos atingido.');
                    lab_query($db,'INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo) VALUES (?,?,?,?,?)',[$id,(int)($_POST['objeto_id']??0),lab_number($_POST['x']??null,0,100),lab_number($_POST['y']??null,0,100),lab_number($_POST['angulo']??0,-6.284,6.284)]);
                } elseif ($action==='remover') {
                    $placement=(int)($_POST['colocacao_id']??0);
                    lab_query($db,'DELETE FROM eventos_labirinto WHERE labirinto_id=? AND (origem_objeto_id=? OR destino_objeto_id=?)',[$id,$placement,$placement]);
                    lab_query($db,'DELETE FROM labirinto_objetos WHERE labirinto_id=? AND id=?',[$id,$placement]);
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
        header('Location: ./admin_labirintos.php?salvo=1&labirinto='.$id,true,303);exit;
    } catch (InvalidArgumentException|JsonException $e) {http_response_code(422);$message=$e->getMessage();$error=true;}
      catch (mysqli_sql_exception $e) {http_response_code(422);$message='Confira os modelos, perfis e objetos selecionados.';$error=true;}
      catch (RuntimeException $e) {http_response_code(503);$message=$e->getMessage();$error=true;}
} elseif (!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)){header('Allow: GET, HEAD, POST');http_response_code(405);exit;}
$mazes=$db->query('SELECT * FROM labirintos ORDER BY id DESC')->fetch_all(MYSQLI_ASSOC);
$profiles=$db->query('SELECT id,nome,massa,atrito,elasticidade FROM perfis_fisicos ORDER BY id')->fetch_all(MYSQLI_ASSOC);
$models=$db->query('SELECT o.*,p.nome AS perfil_nome FROM objetos o JOIN perfis_fisicos p ON p.id=o.perfil_fisico_id ORDER BY o.id')->fetch_all(MYSQLI_ASSOC);
$images=$db->query('SELECT nome_fantasia,photo_filename_fantasia FROM fantasias ORDER BY nome_fantasia')->fetch_all(MYSQLI_ASSOC);
$maze=null;foreach ($mazes as $m) if ((int)$m['id']===$chosen) $maze=$m;
$placements=$maze?lab_query($db,'SELECT lo.*,o.nome,o.comportamento FROM labirinto_objetos lo JOIN objetos o ON o.id=lo.objeto_id WHERE lo.labirinto_id=? ORDER BY lo.id',[$chosen])->get_result()->fetch_all(MYSQLI_ASSOC):[];
$events=$maze?lab_query($db,'SELECT * FROM eventos_labirinto WHERE labirinto_id=? ORDER BY id',[$chosen])->get_result()->fetch_all(MYSQLI_ASSOC):[];
function lab_fields(string $action,int $id=0): void { ?><input type="hidden" name="csrf" value="<?=admin_html(admin_csrf())?>"><input type="hidden" name="acao" value="<?=admin_html($action)?>"><input type="hidden" name="labirinto_id" value="<?=$id?>"><?php }
admin_cabecalho('Labirintos, objetos e partidas'); ?>
<p><a href="./admin.php">Câmera</a> · <a href="./admin_fisica.php">Perfis físicos</a> · <a href="./admin_editor.php">Aparência da Programação</a></p>
<?php if ($message): ?><p role="<?=$error?'alert':'status'?>" class="mensagem"><?=admin_html($message)?></p><?php endif; ?>
<p>Partidas públicas usam física compartilhada. Treinos são individuais. Labirintos publicados preservam mapa, carrinhos, perfis e objetos; alterações exigem uma nova cópia, com biblioteca própria.</p>
<h2>Labirintos</h2><ul><?php foreach($mazes as $m): ?><li><a href="?labirinto=<?=$m['id']?>"><?=admin_html($m['nome'])?></a> — <?=$m['publicado']?'publicado':'rascunho'?></li><?php endforeach; ?></ul>
<form method="post"><?php lab_fields('novo'); ?><h3>Novo labirinto a partir de arquivo</h3><label>Nome<input name="nome" required maxlength="100"></label><label>Mapa<select name="arquivo"><?php foreach(lab_mapas() as $f): ?><option><?=admin_html($f)?></option><?php endforeach; ?></select></label><button>Criar rascunho de labirinto</button></form>
<?php if($maze): ?>
<h2><?=admin_html($maze['nome'])?></h2>
<form method="post"><?php lab_fields('clonar',$chosen); ?><label>Nome da cópia<input name="nome" required maxlength="100" value="<?=admin_html($maze['nome'].' — cópia')?>"></label><button>Criar cópia para alterar</button></form>
<p>Objetos colocados neste labirinto:</p><ul><?php foreach($placements as $p): ?><li>#<?=$p['id']?> <?=admin_html($p['nome'])?> — X <?=admin_html((string)$p['x'])?>, Y <?=admin_html((string)$p['y'])?>
<?php if(!$maze['publicado']): ?><form method="post"><?php lab_fields('remover',$chosen); ?><input type="hidden" name="colocacao_id" value="<?=$p['id']?>"><button>Remover objeto #<?=$p['id']?></button></form><?php endif; ?></li><?php endforeach; ?></ul>
<?php if(!$maze['publicado']): ?>
<form method="post"><?php lab_fields('posicionar',$chosen); ?><h3>Colocar objeto</h3><label>Modelo<select name="objeto_id"><?php foreach($models as $o): ?><option value="<?=$o['id']?>"><?=admin_html($o['nome'].' · '.$o['comportamento'])?></option><?php endforeach; ?></select></label><label>X (%)<input type="number" name="x" min="0" max="100" step="any" value="50" required></label><label>Y (%)<input type="number" name="y" min="0" max="100" step="any" value="50" required></label><label>Rotação (radianos)<input type="number" name="angulo" min="-6.284" max="6.284" step="any" value="0" required></label><button>Adicionar objeto ao labirinto</button></form>
<form method="post"><?php lab_fields('evento',$chosen); ?><h3>Acionar evento</h3><label>Coleta ou gatilho de origem<select name="origem"><?php foreach($placements as $p): if(!in_array($p['comportamento'],['coleta','gatilho','objetivo'],true))continue; ?><option value="<?=$p['id']?>">#<?=$p['id']?> <?=admin_html($p['nome'])?></option><?php endforeach; ?></select></label><label>Ação<select name="tipo"><option value="abrir">Abrir objeto ou porta</option><option value="concluir">Concluir objetivo</option></select></label><label>Objeto a abrir (somente na ação Abrir)<select name="destino"><?php foreach($placements as $p): ?><option value="<?=$p['id']?>">#<?=$p['id']?> <?=admin_html($p['nome'])?></option><?php endforeach; ?></select></label><button>Adicionar evento</button></form>
<?php endif; ?>
<ul><?php foreach($events as $e): ?><li>Objeto #<?=$e['origem_objeto_id']?> → <?=admin_html($e['tipo_codigo'])?> <?=$e['destino_objeto_id']?'#'.$e['destino_objeto_id']:''?><?php if(!$maze['publicado']): ?><form method="post"><?php lab_fields('remover_evento',$chosen); ?><input type="hidden" name="evento_id" value="<?=$e['id']?>"><button>Remover evento</button></form><?php endif; ?></li><?php endforeach; ?></ul>
<?php if(!$maze['publicado']): ?><form method="post"><?php lab_fields('publicar',$chosen); ?><p>Publicar congela a geometria e os modelos atuais. O servidor verificará os corpos antes da publicação.</p><button>Publicar labirinto</button></form><?php endif; ?>
<?php endif; ?>
<h2>Modelos de objetos</h2><p>Massa, atrito, restituição e forma vêm do perfil físico. O tipo estático mantém o objeto imóvel; não exige massa artificialmente grande. Coletas e gatilhos detectam passagem sem bloquear. Nesta versão, coleta é única para a partida, sem reaparecimento.</p>
<ul><?php foreach($models as $o): ?><li><?=admin_html($o['nome'].' · '.$o['corpo'].' · '.$o['comportamento'].' · '.$o['perfil_nome'])?></li><?php endforeach; ?></ul>
<form method="post"><?php lab_fields('modelo',$chosen); ?><label>Nome do modelo<input name="nome" required maxlength="80"></label><label>Perfil físico<select name="perfil_id"><?php foreach($profiles as $p): ?><option value="<?=$p['id']?>"><?=admin_html($p['nome'].' · massa '.$p['massa'].' · atrito '.$p['atrito'].' · restituição '.$p['elasticidade'])?></option><?php endforeach; ?></select></label><label>Tipo de corpo<select name="corpo"><option value="dinamico">Móvel</option><option value="estatico">Estático (imóvel)</option></select></label><label>Comportamento<select name="comportamento"><option value="solido">Sólido</option><option value="coleta">Coleta</option><option value="gatilho">Gatilho</option><option value="porta">Porta</option><option value="objetivo">Objetivo</option></select></label><label>Imagem<select name="imagem"><option value="">Forma simples</option><?php foreach($images as $f): ?><option value="<?=admin_html($f['photo_filename_fantasia'])?>"><?=admin_html($f['nome_fantasia'])?></option><?php endforeach; ?></select></label><label>Deformação visual máxima de referência (0 a 0,3)<input name="deformacao" type="number" min="0" max=".3" step=".01" value=".12"></label><button>Criar modelo de objeto</button></form>
<h2>Inatividade das partidas</h2><form method="post"><?php lab_fields('inatividade',$chosen); ?><label>Segundos sem atividade<input type="number" name="segundos" min="60" max="86400" value="<?=$db->query('SELECT inatividade_segundos FROM configuracoes_partidas WHERE id=1')->fetch_row()[0]?>" required></label><p>Programa em execução ou interação do jogador mantém a partida ativa. Reservas de reconexão duram dez segundos. O encerramento não apaga programas publicados ou rascunhos.</p><button>Salvar prazo de inatividade</button></form>
<?php admin_rodape(); ?>
