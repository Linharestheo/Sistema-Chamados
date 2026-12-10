<?php
// php/funcionario.php
// Só permite o acesso aos funcionários autorizados, exceto se $permiteUsuario = true.
// Deve ser incluído depois do verificarToken.php

//Adicione o ID do Funcionaerio
$funcionarios = [
    "xxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
];

$ehFuncionario = !empty($usuario['verificado']) && in_array($usuario['uid'], $funcionarios, true);

if (!$ehFuncionario && empty($permiteUsuario)) {
    http_response_code(403);
    echo json_encode(['erro' => 'Acesso somente para funcionarios']);
    exit;
}