<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

set_exception_handler(function (Throwable $error): void {
    error_log('BaboRace: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['erro' => 'Não foi possível acessar o jogo.']);
});

function baborace_db(): mysqli
{
    $connection = new mysqli(
        getenv('BABORACE_DB_HOST') ?: 'localhost',
        getenv('BABORACE_DB_USER') ?: 'baborace',
        getenv('BABORACE_DB_PASSWORD') ?: '',
        getenv('BABORACE_DB_NAME') ?: 'baboracex'
    );
    $connection->set_charset('utf8mb4');
    return $connection;
}

function baborace_error(int $status, string $message): never
{
    http_response_code($status);
    echo json_encode(['erro' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}
