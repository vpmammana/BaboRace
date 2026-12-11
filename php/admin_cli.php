<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/admin.php';
try {
    [$script, $action, $email] = array_pad($argv, 3, '');
    $email = strtolower(trim($email));
    if (!in_array($action, ['autorizar', 'revogar'], true) || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        throw new InvalidArgumentException('Uso: php admin_cli.php autorizar|revogar email@example.com');
    }
    $db = baborace_db();
    $db->begin_transaction();
    if ($action === 'autorizar') {
        $stmt = $db->prepare("INSERT INTO admin_usuarios (email, papel) VALUES (?, 'admin') ON DUPLICATE KEY UPDATE papel = 'admin', ativo = 1, session_version = session_version + 1");
    } else {
        $stmt = $db->prepare('UPDATE admin_usuarios SET ativo = 0, session_version = session_version + 1 WHERE email = ?');
    }
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $stmt = $db->prepare('UPDATE admin_magic_tokens t JOIN admin_usuarios u ON u.id = t.id_usuario SET t.usado_em = UTC_TIMESTAMP() WHERE u.email = ? AND t.usado_em IS NULL');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $db->commit();
    fwrite(STDOUT, 'Acesso administrativo atualizado.' . PHP_EOL);
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . PHP_EOL);
    exit(1);
}
