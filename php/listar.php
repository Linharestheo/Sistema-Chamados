<?php
// php/listar.php - sem parâmetro: chamados de quem está logado.
// Com ?todos=1: todos os chamados (somente funcionário).
require_once 'database.php';

header('Content-Type: application/json; charset=utf-8');

require_once 'verificarToken.php';
$pdo = Database::conectar();

if (isset($_GET['todos'])) {
    require_once 'funcionario.php'; // responde 403 para quem não é funcionário
    $stmt = $pdo->query("SELECT * FROM chamados ORDER BY id DESC");
} else {
    $stmt = $pdo->prepare("SELECT * FROM chamados WHERE usuario_uid = :uid ORDER BY id DESC");
    $stmt->execute([':uid' => $usuario['uid']]);
}

echo json_encode($stmt->fetchAll());