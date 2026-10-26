<?php

if(isset($_GET["usuario"])){
  $usuario = $_GET["usuario"];
} else {$usuario="victor";}

require __DIR__ . '/conexao.php';
$database="baboracex";

$conn = baborace_db();


$sql="select id_chave_registrado as id, nome_registrado, x_inicial, y_inicial, cookie, nome_fantasia, ordem as ordem_fantasia, nome_movel, nome_on_line as on_line from registrados as r, moveis as m, fantasias as f, moveis_fantasias as mf, tipos_operacoes_on_line  where id_on_line=id_chave_tipo_operacao_on_line and r.id_movel = id_chave_movel and mf.id_movel = id_chave_movel and mf.id_fantasia = id_chave_fantasia and apelido = ? order by ordem limit 1";


$query = $conn->prepare($sql);
$query->bind_param('s', $usuario);
$query->execute();
$result = $query->get_result();


if ($result->num_rows == 1) {
  while($row=$result->fetch_assoc())
    {
      $on_line=$row["on_line"];
      $id=$row["id"];
      $nome=$row["nome_registrado"];
      $fantasia=$row["nome_fantasia"];
      $movel=$row["nome_movel"];
      $ordem_fantasia=$row["ordem_fantasia"];
      $x_inicial = $row["x_inicial"];
      $y_inicial = $row["y_inicial"];
      $cookie = '';
    }
   $arr = array('id' => $id, 'nome' => $nome, 'movel' => $movel,'fantasia' => $fantasia, 'on_line' => $on_line, 'ordem_fantasia' => $ordem_fantasia, 'x_inicial' => $x_inicial, 'y_inicial' => $y_inicial, 'cookie' => $cookie );
echo json_encode($arr);
} else { baborace_error(404, 'Carrinho não encontrado.'); }
?>
