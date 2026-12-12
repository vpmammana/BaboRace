<?php
declare(strict_types=1);
require_once __DIR__ . '/../php/conexao.php';
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { header('Allow: GET'); baborace_error(405,'Método inválido.'); }
$db=baborace_db();
$token=$_COOKIE['BaboVisitante'] ?? '';
$row=null;
if (preg_match('/^[a-f0-9]{64}$/D',$token)) {
    $hash=hash('sha256',$token);
    $stmt=$db->prepare('SELECT id FROM visitantes WHERE token_hash=?');
    $stmt->bind_param('s',$hash);$stmt->execute();$row=$stmt->get_result()->fetch_assoc();
}
if (!$row) {
    $token=bin2hex(random_bytes(32));$hash=hash('sha256',$token);
    $stmt=$db->prepare('INSERT INTO visitantes (token_hash) VALUES (?)');
    $stmt->bind_param('s',$hash);$stmt->execute();$row=['id'=>$db->insert_id];
    setcookie('BaboVisitante',$token,['expires'=>time()+365*86400,'path'=>'/baborace/',
        'secure'=>(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off')||($_SERVER['HTTP_X_FORWARDED_PROTO']??'')==='https',
        'httponly'=>true,'samesite'=>'Strict']);
}
echo json_encode(['visitante'=> (int)$row['id']]);
