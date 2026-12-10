<?php
// Pergunta ao Firebase quem é o dono do token enviado pelo JavaScript

//Adicione sua api key do Firebase
$apiKey = 'adicione api'; // a mesma do arquivo js/firebase.js
$token  = $_SERVER['HTTP_X_TOKEN'] ?? '';

$curl = curl_init('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' . $apiKey);
curl_setopt_array($curl, [
    CURLOPT_POST           => true,
    CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
    CURLOPT_POSTFIELDS     => json_encode(['idToken' => $token]),
    CURLOPT_RETURNTRANSFER => true
]);
$resposta = curl_exec($curl);

// O PHP não conseguiu se comunicar com o Firebase
if ($resposta === false) {
    error_log('Erro cURL: ' . curl_error($curl)); // aparece no terminal
    http_response_code(500);
    echo json_encode(['erro' => 'Falha ao consultar o Firebase']);
    exit;
}

$conta = json_decode($resposta, true)['users'][0] ?? null;

// Token inválido: bloqueia o acesso
if (!$conta) {
    http_response_code(401);
    echo json_encode(['erro' => 'Realize o login novamente']);
    exit;
}

$usuario = ['uid' => $conta['localId'], 'email' => $conta['email'], 'verificado' => $conta['emailVerified'] ?? false];