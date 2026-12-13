<?php
declare(strict_types=1);
require_once __DIR__ . '/../php/admin.php';
require_once __DIR__ . '/../php/fisica.php';
admin_inicia_sessao();
$db = baborace_db();
$user = admin_exige_usuario($db);
$message = isset($_GET['salvo']) ? 'Física salva. As telas conectadas recebem a atualização automaticamente.' : '';
if (($_GET['salvo'] ?? '') === 'pendente') $message = 'Física salva; o servidor ainda não confirmou a aplicação. Ele tentará novamente. Se persistir, confira se os perfis cabem no mapa e consulte os logs do serviço WebSocket.';
$error = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    admin_confere_csrf();
    try {
        $action = $_POST['acao'] ?? '';
        $revision = filter_var($_POST['revisao'] ?? null, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]);
        if (!$revision || !in_array($action,['modo','perfil','vinculo'],true)) throw new InvalidArgumentException('Pedido inválido.');
        if ($action === 'modo' && !in_array($_POST['modo'] ?? '', ['local','servidor'],true)) throw new InvalidArgumentException('Modo inválido.');
        if ($action === 'perfil') $p = baborace_valida_perfil($_POST);
        $db->begin_transaction();
        try {
            $stmt = $db->prepare('UPDATE configuracoes_fisica SET revisao=revisao+1 WHERE id=1 AND revisao=?');
            $stmt->bind_param('i',$revision); $stmt->execute();
            if ($stmt->affected_rows !== 1) throw new RuntimeException('Outra sessão alterou a física. Confira os valores atuais e salve novamente.',409);
            if ($action === 'modo') {
                $stmt=$db->prepare('UPDATE configuracoes_fisica SET modo=? WHERE id=1');
                $stmt->bind_param('s',$_POST['modo']); $stmt->execute();
            } elseif ($action === 'perfil') {
                $id=filter_var($_POST['perfil_id'] ?? null,FILTER_VALIDATE_INT,['options'=>['min_range'=>0]]);
                if ($id===false) throw new InvalidArgumentException('Perfil inválido.');
                if ($id===0) {
                    $stmt=$db->prepare('INSERT INTO perfis_fisicos (nome,forma,largura,altura,massa,amortecimento,atrito,elasticidade,rotacao,vertices) VALUES (?,?,?,?,?,?,?,?,?,?)');
                    $stmt->bind_param('ssddddddis',$p['nome'],$p['forma'],$p['largura'],$p['altura'],$p['massa'],$p['amortecimento'],$p['atrito'],$p['elasticidade'],$p['rotacao'],$p['vertices']);
                } else {
                    $stmt=$db->prepare('UPDATE perfis_fisicos SET nome=?,forma=?,largura=?,altura=?,massa=?,amortecimento=?,atrito=?,elasticidade=?,rotacao=?,vertices=? WHERE id=?');
                    $stmt->bind_param('ssddddddisi',$p['nome'],$p['forma'],$p['largura'],$p['altura'],$p['massa'],$p['amortecimento'],$p['atrito'],$p['elasticidade'],$p['rotacao'],$p['vertices'],$id);
                }
                $stmt->execute();
            } else {
                $movel=filter_var($_POST['movel_id'] ?? null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
                $perfil=filter_var($_POST['perfil_id'] ?? null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
                if (!$movel || !$perfil) throw new InvalidArgumentException('Escolha objeto e perfil.');
                $stmt=$db->prepare('UPDATE moveis SET perfil_fisico_id=? WHERE id_chave_movel=?');
                $stmt->bind_param('ii',$perfil,$movel); $stmt->execute();
            }
            admin_evento($db,(int)$user['id'],'fisica_salva',true,$action);
            $db->commit();
        } catch (Throwable $e) { $db->rollback(); throw $e; }
        $applied = baborace_notifica_fisica();
        header('Location: ./admin_fisica.php?salvo=' . ($applied ? '1' : 'pendente'),true,303); exit;
    } catch (InvalidArgumentException $e) { http_response_code(422); $message=$e->getMessage(); $error=true; }
      catch (mysqli_sql_exception $e) { http_response_code(422); $message='Confira o nome do perfil e os objetos selecionados. Nomes de perfil devem ser únicos.'; $error=true; }
      catch (RuntimeException $e) { if ($e->getCode()!==409) throw $e; http_response_code(409); $message=$e->getMessage(); $error=true; }
} elseif (!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)) { header('Allow: GET, HEAD, POST'); http_response_code(405); exit; }
$config=baborace_fisica($db);
$profiles=$db->query('SELECT * FROM perfis_fisicos ORDER BY id')->fetch_all(MYSQLI_ASSOC);
$objects=$db->query('SELECT m.id_chave_movel id, m.nome_movel nome, m.perfil_fisico_id, r.apelido FROM moveis m JOIN registrados r ON r.id_movel=m.id_chave_movel ORDER BY m.id_chave_movel')->fetch_all(MYSQLI_ASSOC);
$chosen=(int)($_GET['perfil'] ?? 0);
$p=['id'=>0,'nome'=>'','forma'=>'retangulo','largura'=>4,'altura'=>1.5,'massa'=>.5,'amortecimento'=>1.2,'atrito'=>.1,'elasticidade'=>.9,'rotacao'=>0,'vertices'=>null];
foreach ($profiles as $profile) if ((int)$profile['id']===$chosen) $p=$profile;
$points=$p['vertices'] ? implode("\n",array_map(fn($xy)=>implode(', ',$xy),json_decode($p['vertices'],true))) : "-0.5, -0.5\n0.5, -0.5\n0.5, 0.5\n-0.5, 0.5";
function physics_fields(array $config, string $action): void { ?>
<input type="hidden" name="csrf" value="<?=admin_html(admin_csrf())?>"><input type="hidden" name="revisao" value="<?=admin_html($config['revisao'])?>"><input type="hidden" name="acao" value="<?=admin_html($action)?>">
<?php }
admin_cabecalho('Física e objetos');
?>
<p><a href="./admin.php">Configurações da câmera</a> · Administrador: <?=admin_html($user['email'])?></p>
<p><a href="./admin_editor.php">Aparência da Programação</a></p>
<p><a href="./admin_labirintos.php">Labirintos, objetos e partidas</a>. As novas partidas em grupo são sempre compartilhadas. A escolha de modo abaixo se aplica à versão anterior do jogo. Perfis alterados são incorporados aos novos labirintos quando publicados; labirintos já publicados preservam seus perfis.</p>
<?php if ($message): ?><p role="<?=$error?'alert':'status'?>" class="mensagem"><?=admin_html($message)?></p><?php endif; ?>
<p>A física compartilhada permite colisões entre objetos. Alterar modo, perfil ou associação interrompe programas em execução; objetos em locais ocupados são reposicionados perto dali.</p>
<form method="post" id="form_fisica">
    <?php physics_fields($config,'modo'); ?>
    <label for="modo_fisica">Simulação do jogo</label>
    <select id="modo_fisica" name="modo"><option value="local" <?=$config['modo']==='local'?'selected':''?>>Original — cada tela calcula seu carrinho</option><option value="servidor" <?=$config['modo']==='servidor'?'selected':''?>>Compartilhada — colisões calculadas pelo servidor</option></select>
    <button type="submit">Salvar modo</button>
</form>
<h2>Perfis físicos</h2>
<p>A imagem e o corpo são independentes. Trocar uma fantasia preserva este perfil. As dimensões são percentuais do mapa inteiro; o zoom não altera a física.</p>
<p><a href="./admin_fisica.php">Novo perfil</a><?php foreach ($profiles as $profile): ?> · <a href="?perfil=<?=(int)$profile['id']?>"><?=admin_html($profile['nome'])?></a><?php endforeach; ?></p>
<form method="post" id="form_perfil">
    <?php physics_fields($config,'perfil'); ?><input type="hidden" name="perfil_id" value="<?=(int)$p['id']?>">
    <label for="perfil_nome">Nome do perfil</label><input id="perfil_nome" name="nome" maxlength="80" required value="<?=admin_html($p['nome'])?>">
    <label for="perfil_forma">Forma de colisão</label><select id="perfil_forma" name="forma"><?php foreach (['retangulo'=>'Retângulo','circulo'=>'Círculo','poligono'=>'Polígono convexo'] as $key=>$label): ?><option value="<?=$key?>" <?=$p['forma']===$key?'selected':''?>><?=$label?></option><?php endforeach; ?></select>
    <?php foreach (['largura'=>['Largura / diâmetro (% do mapa)',.2,15],'altura'=>['Altura (% do mapa)',.2,15],'massa'=>['Massa',.1,50],'amortecimento'=>['Resistência ao movimento',0,10],'atrito'=>['Atrito de contato',0,1],'elasticidade'=>['Elasticidade dos choques',0,1]] as $key=>[$label,$min,$max]): ?>
    <label for="perfil_<?=$key?>"><?=$label?></label><input id="perfil_<?=$key?>" name="<?=$key?>" type="number" min="<?=$min?>" max="<?=$max?>" step="any" required value="<?=admin_html((string)$p[$key])?>">
    <?php endforeach; ?>
    <label><input type="checkbox" name="rotacao" value="1" <?=$p['rotacao']?'checked':''?>> Permitir rotação nos impactos</label>
    <label for="perfil_pontos">Contorno do polígono</label><textarea id="perfil_pontos" name="pontos" rows="8"><?=admin_html($points)?></textarea>
    <p>Para polígonos: um par x, y por linha, entre -0.5 e 0.5, em sentido anti-horário. O centro é 0, 0. Use ponto decimal. Para círculos, o diâmetro define largura e altura.</p>
    <button type="submit">Salvar perfil</button>
</form>
<h2>Perfil de cada objeto</h2>
<?php foreach ($objects as $object): ?>
<form method="post" class="vinculo_fisico">
    <?php physics_fields($config,'vinculo'); ?><input type="hidden" name="movel_id" value="<?=(int)$object['id']?>">
    <label for="objeto_<?=(int)$object['id']?>"><?=admin_html($object['apelido'].' — '.$object['nome'])?></label>
    <select id="objeto_<?=(int)$object['id']?>" name="perfil_id"><?php foreach ($profiles as $profile): ?><option value="<?=(int)$profile['id']?>" <?=$object['perfil_fisico_id']===$profile['id']?'selected':''?>><?=admin_html($profile['nome'])?></option><?php endforeach; ?></select>
    <button type="submit">Aplicar perfil</button>
</form>
<?php endforeach; admin_rodape(); ?>
