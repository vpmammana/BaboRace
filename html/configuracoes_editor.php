<?php
declare(strict_types=1);
require_once __DIR__ . '/../php/configuracao_editor.php';
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) {
    header('Allow: GET, HEAD');
    baborace_error(405, 'Esta consulta permite apenas leitura.');
}
echo json_encode(baborace_editor(baborace_db()), JSON_UNESCAPED_UNICODE);
