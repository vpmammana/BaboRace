<?php
declare(strict_types=1);
require_once __DIR__ . '/conexao.php';

function baborace_camera(mysqli $db): array
{
    $row = $db->query('SELECT movimento, limite, margem_x, margem_y, revisao FROM configuracoes_camera WHERE id = 1')->fetch_assoc();
    if (!$row) throw new RuntimeException('Configuração da câmera ausente; execute as migrações.');
    return ['movimento' => $row['movimento'], 'limite' => $row['limite'],
        'margem_x' => (int)$row['margem_x'], 'margem_y' => (int)$row['margem_y'], 'revisao' => (int)$row['revisao']];
}

function baborace_valida_camera(array $input): ?array
{
    if (!in_array($input['movimento'] ?? null, ['acompanhar', 'margem'], true) ||
        !in_array($input['limite'] ?? null, ['labirinto', 'carrinho', 'adaptativo'], true)) return null;
    $x = filter_var($input['margem_x'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 40]]);
    $y = filter_var($input['margem_y'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 40]]);
    if ($x === false || $y === false) return null;
    return ['movimento' => $input['movimento'], 'limite' => $input['limite'], 'margem_x' => $x, 'margem_y' => $y];
}

function baborace_notifica_camera(): bool
{
    $token = getenv('BABORACE_CONFIG_NOTIFY_TOKEN') ?: '';
    if (!$token) return false;
    // The internal service reads the committed database state; no configuration
    // or administrator credential is accepted from a game client.
    $context = stream_context_create(['http' => [
        'method' => 'POST', 'timeout' => 2, 'ignore_errors' => true,
        'header' => "Authorization: Bearer " . $token . "\r\nContent-Length: 0\r\n",
        'content' => '',
    ]]);
    $result = @file_get_contents('http://websocket:9980/internal/camera', false, $context);
    $ok = $result !== false && preg_match('~^HTTP/\S+ 204\b~', $http_response_header[0] ?? '');
    if (!$ok) error_log('BaboRace: aviso da câmera pendente; o WebSocket recuperará a revisão salva.');
    return (bool)$ok;
}
