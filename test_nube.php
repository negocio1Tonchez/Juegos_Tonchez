<?php
header('Content-Type: application/json; charset=utf-8');

$baseUrl = getenv('APP_URL') ?: 'https://juegostonchez-production.up.railway.app';
$baseUrl = rtrim($baseUrl, '/');

$endpoints = [
    'inicio'   => $baseUrl . '/',
    'pregunta' => $baseUrl . '/api/pregunta.php',
    'ranking'  => $baseUrl . '/api/ranking.php?juego=mario',
];

$resultados = [];
$todoOk = true;

foreach ($endpoints as $nombre => $url) {
    $ctx = stream_context_create([
        'http' => [
            'method'  => 'GET',
            'timeout' => 15,
            'ignore_errors' => true,
            'header'  => "User-Agent: JuegosTonchez-TestNube/1.0\r\n"
        ]
    ]);

    $cuerpo = @file_get_contents($url, false, $ctx);
    $statusCode = 0;

    if (!empty($http_response_header) && is_array($http_response_header)) {
        foreach ($http_response_header as $linea) {
            if (preg_match('#^HTTP/\S+\s+(\d{3})#', $linea, $m)) {
                $statusCode = (int)$m[1];
            }
        }
    }

    $ok = ($cuerpo !== false && $statusCode >= 200 && $statusCode < 400);
    if (!$ok) {
        $todoOk = false;
    }

    $resultados[$nombre] = [
        'url'         => $url,
        'http_status' => $statusCode,
        'ok'          => $ok,
        'muestra'     => $cuerpo !== false ? mb_substr(trim($cuerpo), 0, 180) : 'Sin respuesta'
    ];
}

if (!$todoOk) {
    http_response_code(500);
}

echo json_encode([
    'status'     => $todoOk ? 'ok' : 'error',
    'base_url'   => $baseUrl,
    'resultados' => $resultados
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

exit($todoOk ? 0 : 1);
