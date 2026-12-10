<?php
// Usuário: abre ou edita um chamado. O STATUS não pode ser alterado aqui.
require_once 'database.php';

header('Content-Type: application/json; charset=utf-8');

$pdo   = Database::conectar();
$dados = json_decode(file_get_contents('php://input'), true);

require_once 'verificarToken.php';

// Confere se os campos vieram preenchidos
if (empty($dados['titulo']) || empty($dados['descricao']) || empty($dados['categoria'])
    || empty($dados['setor']) || empty($dados['prioridade'])) {
    http_response_code(422);
    echo json_encode(['erro' => 'Preencha todos os campos']);
    exit;
}

// Se veio um ID, edita o chamado
if (!empty($dados['id'])) {
    $stmt = $pdo->prepare("UPDATE chamados SET titulo = :titulo, descricao = :descricao, categoria = :categoria,
                           setor = :setor, prioridade = :prioridade, data_atualizacao = CURRENT_TIMESTAMP
                           WHERE id = :id AND usuario_uid = :uid AND status = 'aberto'");
    $stmt->execute([
        ':titulo'     => $dados['titulo'],
        ':descricao'  => $dados['descricao'],
        ':categoria'  => $dados['categoria'],
        ':setor'      => $dados['setor'],
        ':prioridade' => $dados['prioridade'],
        ':id'         => $dados['id'],
        ':uid'        => $usuario['uid']
    ]);

    // Nenhuma linha alterada: o chamado não está mais aberto (ou não é seu)
    if ($stmt->rowCount() === 0) {
        http_response_code(409);
        echo json_encode(['erro' => 'Só é possível editar chamados abertos']);
        exit;
    }

    echo json_encode(['sucesso' => true]);
    exit;
}

// Senão, insere um novo chamado (o status começa como "aberto")
$stmt = $pdo->prepare("INSERT INTO chamados (titulo, descricao, categoria, setor, prioridade, usuario_uid, usuario_email)
                       VALUES (:titulo, :descricao, :categoria, :setor, :prioridade, :uid, :email)");
$stmt->execute([
    ':titulo'     => $dados['titulo'],
    ':descricao'  => $dados['descricao'],
    ':categoria'  => $dados['categoria'],
    ':setor'      => $dados['setor'],
    ':prioridade' => $dados['prioridade'],
    ':uid'        => $usuario['uid'],
    ':email'      => $usuario['email']
]);

echo json_encode(['sucesso' => true, 'id' => $pdo->lastInsertId()]);