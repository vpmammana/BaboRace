<?php
declare(strict_types=1);
require_once __DIR__ . '/configuracao.php';

function baborace_fisica(mysqli $db): array
{
    $config = $db->query('SELECT modo, revisao FROM configuracoes_fisica WHERE id = 1')->fetch_assoc();
    if (!$config) throw new RuntimeException('Execute as migrações da física.');
    return $config;
}

function baborace_valida_perfil(array $input): array
{
    $p = ['nome' => trim((string)($input['nome'] ?? '')), 'forma' => $input['forma'] ?? ''];
    if ($p['nome'] === '' || strlen($p['nome']) > 80 || !in_array($p['forma'], ['retangulo','circulo','poligono'], true)) {
        throw new InvalidArgumentException('Informe nome e forma válidos.');
    }
    foreach (['largura'=>[.2,15], 'altura'=>[.2,15], 'massa'=>[.1,50], 'amortecimento'=>[0,10], 'atrito'=>[0,1], 'elasticidade'=>[0,1]] as $key => [$min,$max]) {
        $value = filter_var($input[$key] ?? null, FILTER_VALIDATE_FLOAT);
        if ($value === false || !is_finite($value) || $value < $min || $value > $max) throw new InvalidArgumentException("Valor inválido em $key: use de $min a $max.");
        $p[$key] = $value;
    }
    $p['rotacao'] = isset($input['rotacao']) ? 1 : 0;
    $p['vertices'] = null;
    if ($p['forma'] === 'circulo') $p['altura'] = $p['largura'];
    if ($p['forma'] === 'poligono') {
        $points = [];
        foreach (preg_split('/\R/', trim((string)($input['pontos'] ?? ''))) as $line) {
            $pair = preg_split('/[,\s]+/', trim($line));
            if (count($pair) !== 2 || !is_numeric($pair[0]) || !is_numeric($pair[1])) throw new InvalidArgumentException('Escreva um par x, y por linha.');
            $point = [(float)$pair[0],(float)$pair[1]];
            if (abs($point[0]) > .5 || abs($point[1]) > .5) throw new InvalidArgumentException('Os pontos devem ficar entre -0.5 e 0.5.');
            $points[] = $point;
        }
        $n = count($points);
        if ($n < 3 || $n > 8) throw new InvalidArgumentException('Use de 3 a 8 pontos.');
        $area = 0.0;
        for ($i=0; $i<$n; $i++) {
            [$ax,$ay] = $points[$i]; [$bx,$by] = $points[($i+1)%$n];
            $area += $ax*$by-$bx*$ay;
            for ($j=0; $j<$n; $j++) {
                if ($j===$i || $j===($i+1)%$n) continue;
                [$cx,$cy] = $points[$j];
                if (($bx-$ax)*($cy-$ay)-($by-$ay)*($cx-$ax) <= .0001) throw new InvalidArgumentException('Use um contorno convexo, sem cruzamentos, em sentido anti-horário.');
            }
        }
        if ($area < .02) throw new InvalidArgumentException('Contorno muito pequeno.');
        $p['vertices'] = json_encode($points, JSON_THROW_ON_ERROR);
    }
    return $p;
}

function baborace_notifica_fisica(): bool
{
    $token = getenv('BABORACE_CONFIG_NOTIFY_TOKEN') ?: '';
    if (!$token) return false;
    $context = stream_context_create(['http' => ['method'=>'POST', 'timeout'=>2, 'ignore_errors'=>true,
        'header'=>"Authorization: Bearer $token\r\nContent-Length: 0\r\n", 'content'=>'']]);
    $result = @file_get_contents('http://websocket:9980/internal/fisica', false, $context);
    if ($result === false || !preg_match('~^HTTP/\S+ 204\b~', $http_response_header[0] ?? '')) {
        error_log('BaboRace: aplicação da física pendente; confira os logs do WebSocket.');
        return false;
    }
    return true;
}
