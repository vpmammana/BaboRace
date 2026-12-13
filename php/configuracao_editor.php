<?php
declare(strict_types=1);
require_once __DIR__ . '/conexao.php';

function baborace_editor(mysqli $db): array
{
    $row = $db->query('SELECT cor_da_instancia_do_comando, revisao FROM configuracoes_editor WHERE id = 1')->fetch_assoc();
    if (!$row) throw new RuntimeException('Configuração do editor ausente; execute as migrações.');
    return ['cor_da_instancia_do_comando' => (bool)$row['cor_da_instancia_do_comando'], 'revisao' => (int)$row['revisao']];
}

function baborace_notifica_editor(): bool
{
    $token = getenv('BABORACE_CONFIG_NOTIFY_TOKEN') ?: '';
    if (!$token) return false;
    $context = stream_context_create(['http' => [
        'method' => 'POST', 'timeout' => 2, 'ignore_errors' => true,
        'header' => "Authorization: Bearer " . $token . "\r\nContent-Length: 0\r\n", 'content' => '',
    ]]);
    $result = @file_get_contents('http://websocket:9980/internal/editor', false, $context);
    $ok = $result !== false && preg_match('~^HTTP/\S+ 204\b~', $http_response_header[0] ?? '');
    if (!$ok) error_log('BaboRace: aviso do editor pendente; o WebSocket recuperará a revisão salva.');
    return (bool)$ok;
}
