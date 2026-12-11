<?php
declare(strict_types=1);
require_once __DIR__ . '/../php/admin.php';
admin_inicia_sessao();
$failed = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    admin_confere_csrf();
    $token = $_POST['token'] ?? '';
    if (is_string($token) && admin_consume_link(baborace_db(), $token)) {
        header('Location: ./admin.php', true, 303); exit;
    }
    $failed = true;
    http_response_code(400);
} elseif ($_SERVER['REQUEST_METHOD'] !== 'GET' && $_SERVER['REQUEST_METHOD'] !== 'HEAD') {
    header('Allow: GET, HEAD, POST'); http_response_code(405); exit;
}
// GET and HEAD never consume a token, including requests by email scanners.
admin_cabecalho('Confirmar entrada');
?>
<?php if ($failed): ?>
<p role="alert">Este link expirou, já foi utilizado ou não permite acesso administrativo.</p>
<p><a href="./admin_login.php">Pedir um novo link</a></p>
<?php else: ?>
<p id="mensagem_link">Confirme abaixo para abrir o painel administrativo.</p>
<form id="form_link" method="post" action="./admin_acessar.php" data-submit-unico>
    <input type="hidden" name="csrf" value="<?= admin_html(admin_csrf()) ?>">
    <input id="token_link" name="token" type="hidden">
    <button id="confirmar_link" type="submit" disabled>Entrar na administração</button>
</form>
<noscript>Ative o JavaScript para abrir o link de acesso.</noscript>
<?php endif; ?>
<?php admin_rodape(); ?>
