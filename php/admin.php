<?php
declare(strict_types=1);
require_once __DIR__ . '/configuracao.php';

function admin_html(string $value): string { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function admin_inicia_sessao(): void
{
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    header('Referrer-Policy: no-referrer');
    header('X-Frame-Options: DENY');
    header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_name('BaboRaceAdmin');
    session_set_cookie_params([
        'lifetime' => 0, 'path' => '/baborace/', 'httponly' => true, 'samesite' => 'Lax',
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https',
    ]);
    session_start();
    if (!isset($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function admin_csrf(): string { return (string)$_SESSION['csrf']; }

function admin_confere_csrf(): void
{
    $token = $_POST['csrf'] ?? null;
    if (!is_string($token) || !hash_equals(admin_csrf(), $token)) {
        http_response_code(403);
        exit('Solicitação inválida. Reabra a página e tente novamente.');
    }
}

function admin_evento(mysqli $db, ?int $id, string $evento, bool $sucesso, ?string $detalhe = null): void
{
    $stmt = $db->prepare('INSERT INTO admin_eventos (id_usuario, evento, sucesso, detalhe) VALUES (?, ?, ?, ?)');
    $ok = (int)$sucesso;
    $stmt->bind_param('isis', $id, $evento, $ok, $detalhe);
    $stmt->execute();
}

function admin_usuario(mysqli $db): ?array
{
    $id = (int)($_SESSION['admin_id'] ?? 0);
    if (!$id) return null;
    if (time() - (int)($_SESSION['ultimo_acesso'] ?? 0) > 3600 || time() - (int)($_SESSION['autenticado_em'] ?? 0) > 28800) {
        unset($_SESSION['admin_id'], $_SESSION['admin_version']);
        return null;
    }
    $stmt = $db->prepare("SELECT id, email, session_version FROM admin_usuarios WHERE id = ? AND papel = 'admin' AND ativo = 1");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    if (!$user || (int)$user['session_version'] !== (int)($_SESSION['admin_version'] ?? 0)) {
        unset($_SESSION['admin_id'], $_SESSION['admin_version']);
        return null;
    }
    $_SESSION['ultimo_acesso'] = time();
    return $user;
}

function admin_exige_usuario(mysqli $db): array
{
    $user = admin_usuario($db);
    if ($user) return $user;
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        header('Location: ./admin_login.php', true, 303);
    } else {
        http_response_code(403);
        echo 'Acesso restrito a administradores autenticados.';
    }
    exit;
}

function admin_limite(mysqli $db, string $key, int $max, int $seconds): bool
{
    $hash = hash('sha256', $key);
    $db->begin_transaction();
    try {
        $stmt = $db->prepare('INSERT IGNORE INTO admin_limites (chave, inicio, tentativas) VALUES (?, UTC_TIMESTAMP(), 0)');
        $stmt->bind_param('s', $hash);
        $stmt->execute();
        $stmt = $db->prepare('SELECT tentativas, TIMESTAMPDIFF(SECOND, inicio, UTC_TIMESTAMP()) AS idade FROM admin_limites WHERE chave = ? FOR UPDATE');
        $stmt->bind_param('s', $hash);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $expired = (int)$row['idade'] >= $seconds;
        $count = $expired ? 0 : (int)$row['tentativas'];
        if ($count >= $max) { $db->commit(); return false; }
        $count++;
        $stmt = $db->prepare('UPDATE admin_limites SET tentativas = ?, inicio = IF(?, UTC_TIMESTAMP(), inicio) WHERE chave = ?');
        $reset = (int)$expired;
        $stmt->bind_param('iis', $count, $reset, $hash);
        $stmt->execute();
        $db->commit();
        return true;
    } catch (Throwable $error) { $db->rollback(); throw $error; }
}

function admin_pede_link(mysqli $db, string $email): void
{
    $email = strtolower(trim($email));
    if (!admin_limite($db, 'ip:' . ($_SERVER['REMOTE_ADDR'] ?? ''), 20, 600) ||
        !admin_limite($db, 'email:' . $email, 3, 600)) return;
    $stmt = $db->prepare("SELECT id FROM admin_usuarios WHERE email = ? AND papel = 'admin' AND ativo = 1");
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    if (!$user) return; // Never create an account or send mail to an unauthorized address.
    $id = (int)$user['id'];
    $token = bin2hex(random_bytes(32));
    $hash = hash('sha256', $token);
    $stmt = $db->prepare('INSERT INTO admin_magic_tokens (id_usuario, token_hash, expira_em) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 MINUTE))');
    $stmt->bind_param('is', $id, $hash);
    $stmt->execute();
    $base = rtrim(getenv('BABORACE_PUBLIC_URL') ?: '', '/');
    $from = getenv('BABORACE_MAIL_FROM') ?: '';
    $ok = false;
    if (filter_var($from, FILTER_VALIDATE_EMAIL) && preg_match('~^https?://[^\s?#]+$~D', $base)) {
        // Fragment keeps the token out of HTTP access logs and referrer headers.
        $link = $base . '/html/admin_acessar.php#t=' . $token;
        $body = '<p>Foi solicitado acesso à administração do BaboRace.</p><p><a href="' . admin_html($link) . '">Entrar na administração</a></p>'
            . '<p>O link vale por 30 minutos e só pode ser usado uma vez. Abra-o e confirme a entrada.</p>'
            . '<p>Se você não fez esta solicitação, ignore esta mensagem.</p>';
        $subject = '=?UTF-8?B?' . base64_encode('Seu acesso administrativo ao BaboRace') . '?=';
        $ok = mail($email, $subject, $body, ['MIME-Version' => '1.0', 'Content-Type' => 'text/html; charset=UTF-8',
            'Content-Transfer-Encoding' => '8bit', 'From' => 'BaboRace <' . $from . '>']);
    }
    if (!$ok) {
        $stmt = $db->prepare('UPDATE admin_magic_tokens SET usado_em = UTC_TIMESTAMP() WHERE token_hash = ?');
        $stmt->bind_param('s', $hash);
        $stmt->execute();
    }
    admin_evento($db, $id, 'link_solicitado', $ok, $ok ? 'Aceito pelo serviço de envio.' : 'Serviço de envio indisponível.');
    $db->query('DELETE FROM admin_limites WHERE inicio < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)');
    $db->query('DELETE FROM admin_magic_tokens WHERE expira_em < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY)');
}

function admin_consume_link(mysqli $db, string $token): bool
{
    if (!preg_match('/^[a-f0-9]{64}$/D', $token)) return false;
    $hash = hash('sha256', $token);
    $db->begin_transaction();
    try {
        $stmt = $db->prepare("SELECT t.id, t.id_usuario, u.session_version FROM admin_magic_tokens t JOIN admin_usuarios u ON u.id = t.id_usuario WHERE t.token_hash = ? AND t.usado_em IS NULL AND t.expira_em > UTC_TIMESTAMP() AND u.papel = 'admin' AND u.ativo = 1 FOR UPDATE");
        $stmt->bind_param('s', $hash);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        if (!$row) { $db->rollback(); return false; }
        $stmt = $db->prepare('UPDATE admin_magic_tokens SET usado_em = UTC_TIMESTAMP() WHERE id = ?');
        $stmt->bind_param('i', $row['id']);
        $stmt->execute();
        admin_evento($db, (int)$row['id_usuario'], 'login', true);
        $db->commit();
    } catch (Throwable $error) { $db->rollback(); throw $error; }
    session_regenerate_id(true);
    $_SESSION = ['admin_id' => (int)$row['id_usuario'], 'admin_version' => (int)$row['session_version'],
        'autenticado_em' => time(), 'ultimo_acesso' => time(), 'csrf' => bin2hex(random_bytes(32))];
    return true;
}

function admin_cabecalho(string $title, ?string $aba = null): void
{
    echo '<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex,nofollow"><title>' . admin_html($title) . ' — BaboRace</title>'
        . '<link rel="icon" href="../favicon.ico"><link rel="stylesheet" href="./admin.css"><script src="./admin.js" defer></script></head><body>'
        . '<header class="cabecalho_admin"><div><span class="marca">BaboRace · Administração</span>'
        . '<a class="botao_voltar" href="./laboratorio.html" aria-label="Voltar à escolha de labirintos">← Escolher labirinto</a></div>';
    if ($aba !== null) {
        $abas = [
            'camera' => ['admin.php', 'Câmera', 'Configurações da câmera'],
            'fisica' => ['admin_fisica.php', 'Física e perfis', 'Física compartilhada e perfis dos objetos'],
            'labirintos' => ['admin_labirintos.php', 'Labirintos e objetos', 'Labirintos, objetos, eventos e partidas'],
            'editor' => ['admin_editor.php', 'Programação', 'Aparência da Programação'],
        ];
        echo '<nav class="abas_admin" aria-label="Seções da administração">';
        foreach ($abas as $key => [$url, $label, $description]) {
            echo '<a href="./' . $url . '" aria-label="' . admin_html($description) . '"'
                . ($aba === $key ? ' aria-current="page"' : '') . '>' . admin_html($label) . '</a>';
        }
        echo '</nav>';
    }
    echo '</header><main><h1>' . admin_html($title) . '</h1>';
}

function admin_rodape(): void { echo '</main></body></html>'; }
