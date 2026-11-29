<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../codigo/controladores/JugadorController.php';

$data = json_decode(file_get_contents("php://input"), true);
$nombre = $data['nombre'] ?? '';
echo json_encode(JugadorController::registrarOIniciar($nombre));
?>