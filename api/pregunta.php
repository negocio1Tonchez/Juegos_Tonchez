<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../codigo/controladores/JuegoController.php';

echo json_encode(JuegoController::obtenerPreguntaAleatoria());
?>