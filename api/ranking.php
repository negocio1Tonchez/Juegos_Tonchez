<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../codigo/controladores/JuegoController.php';

$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    $juego = $_GET['juego'] ?? 'mario';
    echo json_encode(JuegoController::obtenerTop3($juego));
} elseif ($metodo === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    echo json_encode(JuegoController::guardarPartida(
        intval($data['jugador_id']),
        $data['juego'],
        intval($data['aciertos']),
        intval($data['tiempo']),
        intval($data['extra'] ?? 0)
    ));
}
?>