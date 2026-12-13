<?php
declare(strict_types=1);
require_once __DIR__ . '/../php/admin.php';
admin_inicia_sessao();
$db = baborace_db();
$user = admin_exige_usuario($db);
$message = '';
$error = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    admin_confere_csrf();
    if (($_POST['acao'] ?? '') === 'sair') {
        admin_evento($db, (int)$user['id'], 'logout', true);
        $_SESSION = [];
        session_destroy();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => '/baborace/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => session_get_cookie_params()['secure']]);
        header('Location: ./admin_login.php', true, 303); exit;
    }
    $config = baborace_valida_camera($_POST);
    $revision = filter_var($_POST['revisao'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!$config || !$revision) {
        http_response_code(422); $error = true;
        $message = 'Escolha modos válidos e margens inteiras entre 0% e 40%.';
    } else {
        $db->begin_transaction();
        try {
            $stmt = $db->prepare('UPDATE configuracoes_camera SET movimento = ?, limite = ?, margem_x = ?, margem_y = ?, revisao = revisao + 1, atualizado_por = ? WHERE id = 1 AND revisao = ?');
            $id = (int)$user['id'];
            $stmt->bind_param('ssiiii', $config['movimento'], $config['limite'], $config['margem_x'], $config['margem_y'], $id, $revision);
            $stmt->execute();
            if ($stmt->affected_rows !== 1) {
                $db->rollback(); http_response_code(409); $error = true;
                $message = 'A configuração mudou em outra sessão. Confira os valores atuais antes de salvar novamente.';
            } else {
                admin_evento($db, $id, 'camera_salva', true, json_encode($config));
                $db->commit();
                baborace_notifica_camera();
                header('Location: ./admin.php?salvo=1', true, 303); exit;
            }
        } catch (Throwable $exception) { $db->rollback(); throw $exception; }
    }
} elseif ($_SERVER['REQUEST_METHOD'] !== 'GET' && $_SERVER['REQUEST_METHOD'] !== 'HEAD') {
    header('Allow: GET, HEAD, POST'); http_response_code(405); exit;
}
if (!$error && isset($_GET['salvo'])) $message = 'Configuração salva. As telas conectadas recebem a atualização automaticamente.';
$config = baborace_camera($db);
admin_cabecalho('Configurações da câmera');
?>
<p>Administrador: <?= admin_html($user['email']) ?></p>
<p><a href="./admin_fisica.php">Física compartilhada e perfis dos objetos</a></p>
<p><a href="./admin_labirintos.php">Labirintos, objetos, eventos e partidas</a></p>
<p><a href="./admin_editor.php">Aparência da Programação</a></p>
<p>Estas opções definem o comportamento do jogo. Cada tela acompanha o seu próprio carrinho e mantém seu próprio nível de zoom.</p>
<?php if ($message): ?><p role="<?= $error ? 'alert' : 'status' ?>" class="mensagem"><?= admin_html($message) ?></p><?php endif; ?>
<form method="post" action="./admin.php" id="form_camera">
    <input type="hidden" name="csrf" value="<?= admin_html(admin_csrf()) ?>">
    <input type="hidden" name="revisao" value="<?= $config['revisao'] ?>">
    <label for="camera_movimento">Movimento da câmera</label>
    <select id="camera_movimento" name="movimento">
        <option value="acompanhar" <?= $config['movimento'] === 'acompanhar' ? 'selected' : '' ?>>Acompanhar o carrinho</option>
        <option value="margem" <?= $config['movimento'] === 'margem' ? 'selected' : '' ?>>Rolar ao chegar à margem</option>
    </select>
    <label for="camera_limite">Prioridade do enquadramento</label>
    <select id="camera_limite" name="limite">
        <option value="labirinto" <?= $config['limite'] === 'labirinto' ? 'selected' : '' ?>>Prender o labirinto às bordas</option>
        <option value="carrinho" <?= $config['limite'] === 'carrinho' ? 'selected' : '' ?>>Manter o carrinho sempre no centro</option>
        <option value="adaptativo" <?= $config['limite'] === 'adaptativo' ? 'selected' : '' ?>>Centralizar por eixo quando couber</option>
    </select>
    <p id="descricao_limite"></p>
    <fieldset id="margens_camera">
        <legend>Margens para iniciar a rolagem</legend>
        <label for="margem_x">Horizontal (% da largura visível do jogo)</label>
        <input id="margem_x" name="margem_x" type="number" min="0" max="40" step="1" required value="<?= $config['margem_x'] ?>">
        <label for="margem_y">Vertical (% da altura visível do jogo)</label>
        <input id="margem_y" name="margem_y" type="number" min="0" max="40" step="1" required value="<?= $config['margem_y'] ?>">
        <p id="descricao_margens"></p>
    </fieldset>
    <div class="botoes"><button type="submit">Salvar configurações</button><button id="camera_padrao" type="button">Restaurar padrão</button></div>
</form>
<form method="post" action="./admin.php"><input type="hidden" name="csrf" value="<?= admin_html(admin_csrf()) ?>"><input type="hidden" name="acao" value="sair"><button type="submit" class="secundario">Sair da administração</button></form>
<?php admin_rodape(); ?>
