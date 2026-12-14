<?php
declare(strict_types=1);
require_once __DIR__ . '/admin.php';

function lab_query(mysqli $db,string $sql,array $values=[]): mysqli_stmt {
    $stmt=$db->prepare($sql);
    if ($values) $stmt->bind_param(str_repeat('s',count($values)),...$values);
    $stmt->execute();return $stmt;
}
function lab_number(mixed $value,float $min,float $max): float {
    $n=filter_var($value,FILTER_VALIDATE_FLOAT);
    if ($n===false||!is_finite($n)||$n<$min||$n>$max) throw new InvalidArgumentException("Use um número entre $min e $max.");
    return $n;
}
function lab_nome(mixed $value,int $max=100): string {
    if (!is_string($value)) throw new InvalidArgumentException('Informe um nome válido.');
    $nome=trim($value);$length=preg_match_all('/./us',$nome);
    if ($nome===''||$length===false||$length>$max||preg_match('/[\x00-\x1F\x7F]/u',$nome)) throw new InvalidArgumentException('Informe um nome válido, com até '.$max.' caracteres.');
    return $nome;
}
function lab_mapas(): array {
    $files=glob(__DIR__.'/../html/mapa_*.json');
    return array_values(array_filter(array_map('basename',$files?:[]),fn($f)=>preg_match('/^mapa_[a-z0-9_]+\.json$/D',$f)));
}
function lab_geometria(mysqli $db,int $id,array $map): void {
    if (!isset($map['pontos'])||!is_array($map['pontos'])||count($map['pontos'])>2000) throw new InvalidArgumentException('Mapa inválido.');
    foreach ($map['pontos'] as $order=>$wall) {
        $coords=[];
        foreach (['left_percentual','top_percentual','right_percentual','bottom_percentual'] as $key) $coords[]=lab_number($wall[$key]??null,-1,101);
        if ($coords[2]<=$coords[0]||$coords[3]<=$coords[1]) throw new InvalidArgumentException('Parede com dimensões inválidas.');
        lab_query($db,'INSERT INTO paredes_labirinto (labirinto_id,ordem,esquerda,topo,direita,baixo) VALUES (?,?,?,?,?,?)',[$id,$order,...$coords]);
    }
}
// Optional map metadata is imported in the same transaction as the walls.
function lab_largadas_chegada(mysqli $db,int $id,array $map): void {
    if (array_key_exists('largadas',$map)) {
        $starts=$map['largadas'];
        if (!is_array($starts)||!array_is_list($starts)||!$starts||count($starts)>128) throw new InvalidArgumentException('Use de 1 a 128 posições de largada.');
        foreach ($starts as $order=>$start) {
            if (!is_array($start)) throw new InvalidArgumentException('Posição de largada inválida.');
            lab_query($db,'INSERT INTO largadas_labirinto (labirinto_id,ordem,x,y) VALUES (?,?,?,?)',[$id,$order,lab_number($start['x']??null,0,100),lab_number($start['y']??null,0,100)]);
        }
    }
    if (array_key_exists('chegada',$map)) {
        $finish=$map['chegada'];
        if (!is_array($finish)) throw new InvalidArgumentException('Chegada inválida.');
        $model=$db->query("SELECT o.*,p.forma,p.largura,p.altura FROM objetos o JOIN perfis_fisicos p ON p.id=o.perfil_fisico_id WHERE o.aparencia='chegada' AND o.corpo='estatico' AND o.comportamento='objetivo' AND p.forma='retangulo' ORDER BY o.id LIMIT 1")->fetch_assoc();
        if (!$model) throw new InvalidArgumentException('Cadastre um modelo de chegada estática retangular antes de importar este mapa.');
        [$width,$height]=lab_dimensoes_chegada($finish,$model);
        lab_query($db,'INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo,largura,altura) VALUES (?,?,?,?,?,?,?)',[$id,$model['id'],lab_number($finish['x']??null,0,100),lab_number($finish['y']??null,0,100),lab_number($finish['angulo']??0,-6.284,6.284),$width,$height]);
        lab_query($db,"INSERT INTO eventos_labirinto (labirinto_id,origem_objeto_id,tipo_codigo) VALUES (?,?,'concluir')",[$id,$db->insert_id]);
    }
}
function lab_carrinhos_rascunho(mysqli $db,int $id): array {
    $cars=$db->query('SELECT p.*,m.perfil_fisico_id AS perfil_origem_id,c.id AS actor_id,m.nome_movel AS actor_nome,m.x_inicial AS x,m.y_inicial AS y,(SELECT f.photo_filename_fantasia FROM moveis_fantasias mf JOIN fantasias f ON f.id_chave_fantasia=mf.id_fantasia WHERE mf.id_movel=m.id_chave_movel ORDER BY mf.ordem LIMIT 1) AS imagem FROM carrinhos c JOIN moveis m ON m.id_chave_movel=c.movel_id JOIN perfis_fisicos p ON p.id=m.perfil_fisico_id ORDER BY c.id')->fetch_all(MYSQLI_ASSOC);
    $starts=lab_query($db,'SELECT x,y FROM largadas_labirinto WHERE labirinto_id=? ORDER BY ordem',[$id])->get_result()->fetch_all(MYSQLI_ASSOC);
    if ($starts) {
        // Slot order maps to stable car-ID order. Extra models have no slot in this maze.
        $cars=array_slice($cars,0,count($starts));
        foreach ($cars as $index=>&$car) { $car['x']=$starts[$index]['x'];$car['y']=$starts[$index]['y']; }
        unset($car);
    }
    return $cars;
}
function lab_dimensoes_chegada(array $input,array $model): array {
    if ($model['aparencia']!=='chegada') return [null,null];
    if ($model['forma']!=='retangulo') throw new InvalidArgumentException('Use um perfil retangular para a chegada.');
    $w=lab_number($input['largura']??$model['largura'],.2,15);
    $ratio=(string)($input['proporcao']??'livre');
    $ratios=['1:1'=>1,'2:1'=>2,'3:1'=>3,'4:1'=>4,'1:2'=>.5,'1:3'=>1/3,'1:4'=>.25];
    if ($ratio==='livre') $h=lab_number($input['altura']??$model['altura'],.2,15);
    elseif (isset($ratios[$ratio])) $h=lab_number(round($w/$ratios[$ratio],12),.2,15);
    else throw new InvalidArgumentException('Escolha uma proporção válida para a chegada.');
    return [$w,$h];
}

// Published previews read the same frozen profiles as the game. Drafts use current models.
function lab_previa(mysqli $db,int $id,bool $published): array {
    $walls=lab_query($db,'SELECT esquerda AS left_percentual,topo AS top_percentual,direita AS right_percentual,baixo AS bottom_percentual FROM paredes_labirinto WHERE labirinto_id=? ORDER BY ordem',[$id])->get_result()->fetch_all(MYSQLI_ASSOC);
    if ($published) {
        $cars=lab_query($db,'SELECT p.*,c.carrinho_id AS actor_id,c.nome AS actor_nome,c.imagem,c.x,c.y FROM carrinhos_labirinto c JOIN perfis_labirinto p ON p.labirinto_id=c.labirinto_id AND p.perfil_origem_id=c.perfil_origem_id WHERE c.labirinto_id=? ORDER BY c.carrinho_id',[$id])->get_result()->fetch_all(MYSQLI_ASSOC);
        $objects=lab_query($db,'SELECT p.*,COALESCE(lo.largura,p.largura) AS largura,COALESCE(lo.altura,p.altura) AS altura,-lo.id AS actor_id,lo.x,lo.y,lo.angulo,o.nome AS actor_nome,o.imagem,o.corpo,o.comportamento,o.aparencia FROM labirinto_objetos lo JOIN modelos_objetos_labirinto o ON o.labirinto_id=lo.labirinto_id AND o.objeto_id=lo.objeto_id JOIN perfis_labirinto p ON p.labirinto_id=o.labirinto_id AND p.perfil_origem_id=o.perfil_origem_id WHERE lo.labirinto_id=? ORDER BY lo.id',[$id])->get_result()->fetch_all(MYSQLI_ASSOC);
    } else {
        $cars=lab_carrinhos_rascunho($db,$id);
        $objects=lab_query($db,'SELECT p.*,COALESCE(lo.largura,p.largura) AS largura,COALESCE(lo.altura,p.altura) AS altura,-lo.id AS actor_id,lo.x,lo.y,lo.angulo,o.nome AS actor_nome,o.imagem,o.corpo,o.comportamento,o.aparencia FROM labirinto_objetos lo JOIN objetos o ON o.id=lo.objeto_id JOIN perfis_fisicos p ON p.id=o.perfil_fisico_id WHERE lo.labirinto_id=? ORDER BY lo.id',[$id])->get_result()->fetch_all(MYSQLI_ASSOC);
    }
    $actor=function(array $r): array {
        $profile=array_intersect_key($r,array_flip(['forma','largura','altura','vertices']));
        if ($profile['forma']==='circulo') $profile['altura']=$profile['largura'];
        return ['id'=>(int)$r['actor_id'],'nome'=>$r['actor_nome'],'kind'=>(int)$r['actor_id']>0?'carrinho':'objeto',
            'x'=>(float)$r['x'],'y'=>(float)$r['y'],'angulo'=>(float)($r['angulo']??0),'imagem'=>$r['imagem'],
            'comportamento'=>$r['comportamento']??'solido','aparencia'=>$r['aparencia']??'padrao','profile'=>$profile];
    };
    return ['mapa'=>['pontos'=>$walls],'carrinhos'=>array_map($actor,$cars),'objetos'=>array_map($actor,$objects)];
}
function lab_snapshot(mysqli $db,int $id): void {
    lab_query($db,'INSERT INTO perfis_labirinto (labirinto_id,perfil_origem_id,nome,forma,largura,altura,massa,amortecimento,atrito,elasticidade,rotacao,vertices)
        SELECT ?,id,nome,forma,largura,altura,massa,amortecimento,atrito,elasticidade,rotacao,vertices FROM perfis_fisicos',[$id]);
    foreach (lab_carrinhos_rascunho($db,$id) as $car) {
        lab_query($db,'INSERT INTO carrinhos_labirinto (labirinto_id,carrinho_id,perfil_origem_id,nome,imagem,x,y) VALUES (?,?,?,?,?,?,?)',[$id,$car['actor_id'],$car['perfil_origem_id'],$car['actor_nome'],$car['imagem'],$car['x'],$car['y']]);
    }
    lab_query($db,'INSERT INTO modelos_objetos_labirinto (labirinto_id,objeto_id,perfil_origem_id,nome,corpo,comportamento,imagem,deformacao,aparencia)
        SELECT DISTINCT lo.labirinto_id,o.id,o.perfil_fisico_id,o.nome,o.corpo,o.comportamento,o.imagem,o.deformacao,o.aparencia FROM labirinto_objetos lo JOIN objetos o ON o.id=lo.objeto_id WHERE lo.labirinto_id=?',[$id]);
}
function lab_valida_fisica(mysqli $db,int $id): void {
    $walls=lab_query($db,'SELECT esquerda AS left_percentual,topo AS top_percentual,direita AS right_percentual,baixo AS bottom_percentual FROM paredes_labirinto WHERE labirinto_id=? ORDER BY ordem',[$id])->get_result()->fetch_all(MYSQLI_ASSOC);
    $cars=lab_query($db,'SELECT p.*,c.carrinho_id AS actor_id,c.x,c.y FROM carrinhos_labirinto c JOIN perfis_labirinto p ON p.labirinto_id=c.labirinto_id AND p.perfil_origem_id=c.perfil_origem_id WHERE c.labirinto_id=?',[$id])->get_result()->fetch_all(MYSQLI_ASSOC);
    $objects=lab_query($db,'SELECT p.*,COALESCE(lo.largura,p.largura) AS largura,COALESCE(lo.altura,p.altura) AS altura,-lo.id AS actor_id,lo.x,lo.y,lo.angulo,o.corpo,o.comportamento,o.aparencia FROM labirinto_objetos lo JOIN modelos_objetos_labirinto o ON o.labirinto_id=lo.labirinto_id AND o.objeto_id=lo.objeto_id JOIN perfis_labirinto p ON p.labirinto_id=o.labirinto_id AND p.perfil_origem_id=o.perfil_origem_id WHERE lo.labirinto_id=?',[$id])->get_result()->fetch_all(MYSQLI_ASSOC);
    foreach ($objects as $o) if ($o['aparencia']==='chegada'&&($o['forma']!=='retangulo'||$o['corpo']!=='estatico'||$o['comportamento']!=='objetivo')) throw new InvalidArgumentException('A chegada precisa ser um objetivo estático com perfil retangular.');
    if (!$cars||count($cars)+count($objects)>128) throw new InvalidArgumentException('Use de 1 a 128 corpos no labirinto, incluindo os carrinhos.');
    $actors=[];
    foreach (array_merge($cars,$objects) as $row) $actors[]=['id'=>(int)$row['actor_id'],'kind'=>(int)$row['actor_id']>0?'carrinho':'objeto','x'=>(float)$row['x'],'y'=>(float)$row['y'],'angulo'=>(float)($row['angulo']??0),'corpo'=>$row['corpo']??'dinamico','comportamento'=>$row['comportamento']??'solido','profile'=>$row];
    $body=json_encode(['mapa'=>['pontos'=>$walls],'atores'=>$actors],JSON_THROW_ON_ERROR);
    $token=getenv('BABORACE_CONFIG_NOTIFY_TOKEN')?:'';
    if (!$token) throw new RuntimeException('Configure a comunicação interna antes de publicar labirintos.');
    $ctx=stream_context_create(['http'=>['method'=>'POST','timeout'=>5,'ignore_errors'=>true,'header'=>"Authorization: Bearer $token\r\nContent-Type: application/json\r\n",'content'=>$body]]);
    $result=@file_get_contents('http://websocket:9980/internal/labirinto',false,$ctx);
    if ($result===false||!preg_match('~^HTTP/\S+ 204\b~',$http_response_header[0]??'')) {
        $error=json_decode($result?:'{}',true);
        throw new InvalidArgumentException($error['erro']??'O servidor não confirmou a validação física. Tente novamente.');
    }
}
