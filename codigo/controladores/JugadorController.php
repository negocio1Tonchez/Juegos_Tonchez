<?php
require_once __DIR__ . '/../../configuracion/conexion.php';

class JugadorController {
    public static function registrarOIniciar($nombre) {
        global $conn;
        $nombre = trim($nombre);
        if (empty($nombre)) return ["status" => "error", "mensaje" => "El nombre es obligatorio"];

        $stmt = $conn->prepare("SELECT id, nombre FROM jugadores WHERE nombre = ?");
        $stmt->bind_param("s", $nombre);
        $stmt->execute();
        $res = $stmt->get_result();

        if ($row = $res->fetch_assoc()) {
            return ["status" => "ok", "jugador" => $row];
        }

        $stmtIns = $conn->prepare("INSERT INTO jugadores (nombre) VALUES (?)");
        $stmtIns->bind_param("s", $nombre);
        $stmtIns->execute();
        return [
            "status" => "ok",
            "jugador" => ["id" => $conn->insert_id, "nombre" => $nombre]
        ];
    }
}
?>