<?php
header('Content-Type: application/json; charset=utf-8');
$file = $_GET['arquivo'] ?? 'mapa_aristeu_percentual.json';
$allowed = ['mapa_aristeu_percentual.json', 'mapa_gigante_percentual.json', 'mapa_astros.json'];
if (!in_array($file, $allowed, true)) {
    http_response_code(404);
    echo json_encode(['erro' => 'Mapa não encontrado.']);
    exit;
}
readfile(__DIR__ . '/' . $file);
