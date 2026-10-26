<?php
require __DIR__ . '/conexao.php';

$id = filter_var($_GET['id_usuario'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$operation = $_GET['operacao'] ?? '';
$cookie = $_COOKIE['BaboRace'] ?? '';
if (!$id || !in_array($operation, ['in', 'out'], true) || !preg_match('/^[a-f0-9]{10}$/D', $cookie)) {
    baborace_error(400, 'Dados de entrada inválidos.');
}
$conn = baborace_db();
$conn->begin_transaction();
$query = $conn->prepare('SELECT r.cookie, t.nome_on_line FROM registrados r JOIN tipos_operacoes_on_line t ON t.id_chave_tipo_operacao_on_line = r.id_on_line WHERE r.id_chave_registrado = ? FOR UPDATE');
$query->bind_param('i', $id);
$query->execute();
$player = $query->get_result()->fetch_assoc();
if (!$player) baborace_error(404, 'Carrinho não encontrado.');
if ($player['nome_on_line'] === 'in' && $player['cookie'] !== $cookie) {
    baborace_error(409, 'Este carrinho já está em uso. Escolha outro.');
}
if ($operation === 'out' && $player['cookie'] !== $cookie) {
    $conn->rollback();
    echo json_encode(['sucesso' => true]);
    exit;
}
$newCookie = $operation === 'in' ? $cookie : 'sem_cookie';
$query = $conn->prepare('UPDATE registrados SET id_on_line = (SELECT id_chave_tipo_operacao_on_line FROM tipos_operacoes_on_line WHERE nome_on_line = ?), cookie = ? WHERE id_chave_registrado = ?');
$query->bind_param('ssi', $operation, $newCookie, $id);
$query->execute();
$query = $conn->prepare('INSERT INTO operacoes_on_line (id_registrado, id_operacao) VALUES (?, (SELECT id_chave_tipo_operacao_on_line FROM tipos_operacoes_on_line WHERE nome_on_line = ?))');
$query->bind_param('is', $id, $operation);
$query->execute();
$conn->commit();
echo json_encode(['sucesso' => true]);
