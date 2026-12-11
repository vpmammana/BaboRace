<?php
declare(strict_types=1);
require_once __DIR__ . '/../php/admin.php';
admin_inicia_sessao();
$db = baborace_db();
if (admin_usuario($db)) { header('Location: ./admin.php', true, 303); exit; }
$sent = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    admin_confere_csrf();
    $email = $_POST['email'] ?? '';
    if (!is_string($email) || strlen($email) > 254 || !filter_var(trim($email), FILTER_VALIDATE_EMAIL)) {
        http_response_code(422);
    } else {
        admin_pede_link($db, $email);
        $sent = true;
    }
} elseif ($_SERVER['REQUEST_METHOD'] !== 'GET' && $_SERVER['REQUEST_METHOD'] !== 'HEAD') {
    header('Allow: GET, HEAD, POST'); http_response_code(405); exit;
}
admin_cabecalho('Acesso administrativo');
?>
<p>Informe seu e-mail autorizado para receber um link de acesso. Não é necessário criar uma senha.</p>
<?php if ($sent): ?>
<p role="status" class="mensagem">Se esse endereço estiver autorizado, você receberá um link de acesso. Confira também a pasta de spam.</p>
<?php endif; ?>
<form method="post" action="./admin_login.php" data-submit-unico>
    <input type="hidden" name="csrf" value="<?= admin_html(admin_csrf()) ?>">
    <label for="email">E-mail</label>
    <input id="email" name="email" type="email" maxlength="254" autocomplete="email" required>
    <button type="submit">Enviar link de acesso</button>
</form>
<?php admin_rodape(); ?>
