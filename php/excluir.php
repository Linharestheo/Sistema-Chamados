<?php
// Funcionário exclui qualquer chamado. Usuário, só o dele e se estiver aberto.
require_once 'database.php';

header('Content-Type: application/json; charset=utf-8');

$pdo   = Database::conectar();
$dados = json_decode(file_get_contents('php://input'), true);

require_once 'verificarToken.php';

$permiteUsuario = true; // este arquivo atende os dois tipos de conta
require_once 'funcionario.php';

if ($ehFuncionario) {
    $stmt = $pdo->prepare("DELETE FROM chamados WHERE id = :id");
    $stmt->execute([':id' => $dados['id'] ?? 0]);
} else {
    $stmt = $pdo->prepare("DELETE FROM chamados WHERE id = :id AND usuario_uid = :uid AND status = 'aberto'");
    $stmt->execute([
        ':id'  => $dados['id'] ?? 0,
        ':uid' => $usuario['uid']
    ]);
}

if ($stmt->rowCount() === 0) {
    http_response_code(409);
    echo json_encode(['erro' => 'Não foi possível excluir este chamado']);
    exit;
}

echo json_encode(['sucesso' => true]);