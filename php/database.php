<?php

class Database
{
    public static function conectar(): PDO
    {
        // Caminho onde o banco de dados será armazenado
        $caminhoBanco = __DIR__ . '/../database/sistemachamados.db';

        try {
            // Criando a conexão com o SQLite usando PDO
            $pdo = new PDO('sqlite:' . $caminhoBanco);

            // Configurando o PDO para apresentar erros
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

            // Definindo o retorno das consultas como arrays associativos
            $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

            self::criarTabelas($pdo);

            return $pdo;
        } catch (PDOException $e) {
            // Registra o detalhe no log, sem mostrar ao usuário
            error_log($e->getMessage());
            http_response_code(500);
            die(json_encode(['erro' => 'Erro ao conectar com o banco de dados.']));
        }
    }

    private static function criarTabelas(PDO $pdo): void
    {
        // usuario_uid é o identificador do usuário no Firebase Authentication
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS chamados (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                titulo TEXT NOT NULL,
                descricao TEXT NOT NULL,
                categoria TEXT NOT NULL,
                setor TEXT NOT NULL,
                prioridade TEXT NOT NULL DEFAULT 'media',
                status TEXT NOT NULL DEFAULT 'aberto',
                usuario_uid TEXT NOT NULL,
                usuario_email TEXT NOT NULL,
                data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
                data_atualizacao DATETIME
            )
        ");
    }
}