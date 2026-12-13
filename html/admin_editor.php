<?php
declare(strict_types=1);
require_once __DIR__ . '/../php/admin.php';
require_once __DIR__ . '/../php/configuracao_editor.php';
admin_inicia_sessao();
$db = baborace_db();
$user = admin_exige_usuario($db);
$message = isset($_GET['salvo']) ? 'Aparência salva. As telas conectadas recebem a atualização automaticamente.' : '';
$error = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    admin_confere_csrf();
    $value = $_POST['cor_da_instancia_do_comando'] ?? '0';
    $revision = filter_var($_POST['revisao'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!in_array($value, ['0', '1'], true) || !$revision) {
        http_response_code(422); $error = true; $message = 'Escolha uma opção válida e tente novamente.';
    } else {
        $db->begin_transaction();
        try {
            $stmt = $db->prepare('UPDATE configuracoes_editor SET cor_da_instancia_do_comando = ?, revisao = revisao + 1, atualizado_por = ? WHERE id = 1 AND revisao = ?');
            $color = (int)$value; $id = (int)$user['id'];
            $stmt->bind_param('iii', $color, $id, $revision); $stmt->execute();
            if ($stmt->affected_rows !== 1) {
                $db->rollback(); http_response_code(409); $error = true;
                $message = 'A configuração mudou em outra sessão. Confira os valores atuais antes de salvar novamente.';
            } else {
                admin_evento($db, $id, 'editor_salvo', true, json_encode(['cor_da_instancia_do_comando' => (bool)$color]));
                $db->commit(); baborace_notifica_editor();
                header('Location: ./admin_editor.php?salvo=1', true, 303); exit;
            }
        } catch (Throwable $exception) { $db->rollback(); throw $exception; }
    }
} elseif (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) {
    header('Allow: GET, HEAD, POST'); http_response_code(405); exit;
}
$config = baborace_editor($db);
admin_cabecalho('Aparência da Programação');
?>
<p>Administrador: <?= admin_html($user['email']) ?></p>
<p><a href="./admin.php">Câmera</a> · <a href="./admin_fisica.php">Perfis físicos</a> · <a href="./admin_labirintos.php">Labirintos e partidas</a></p>
<?php if ($message): ?><p role="<?= $error ? 'alert' : 'status' ?>" class="mensagem"><?= admin_html($message) ?></p><?php endif; ?>
<form method="post" action="./admin_editor.php" id="form_editor">
    <input type="hidden" name="csrf" value="<?= admin_html(admin_csrf()) ?>">
    <input type="hidden" name="revisao" value="<?= $config['revisao'] ?>">
    <label class="opcao-checkbox"><input type="checkbox" id="cor_da_instancia_do_comando" name="cor_da_instancia_do_comando" value="1" <?= $config['cor_da_instancia_do_comando'] ? 'checked' : '' ?> aria-describedby="descricao_cor">Colorir toda a instância do comando</label>
    <p id="descricao_cor">Cada bloco na Programação recebe a cor do seu tipo, incluindo comandos dentro de Repete e Loop. Desmarque para colorir somente o título. Padrão: ativado.</p>
    <p>Configuração: <code>cor_da_instancia_do_comando</code>. Aplica-se ao editor de labirintos e biblioteca, no treino e nas partidas em grupo.</p>
    <button type="submit">Salvar aparência</button>
</form>
<?php admin_rodape(); ?>
