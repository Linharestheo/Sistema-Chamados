<?php
// php/atender.php - muda o status de qualquer chamado (somente funcionário)
require_once 'database.php';

header('Content-Type: application/json; charset=utf-8');

require_once 'verificarToken.php';
require_once 'funcionario.php';

$dados = json_decode(file_get_contents('php://input'), true);

if (empty($dados['id']) || !in_array($dados['status'] ?? '', ['aberto', 'em_andamento', 'resolvido', 'fechado'])) {
    http_response_code(422);
    echo json_encode(['erro' => 'Dados inválidos']);
    exit;
}

$pdo  = Database::conectar();
$stmt = $pdo->prepare("UPDATE chamados SET status = :status, data_atualizacao = CURRENT_TIMESTAMP WHERE id = :id");
$stmt->execute([
    ':status' => $dados['status'],
    ':id'     => $dados['id']
]);

echo json_encode(['sucesso' => true]);