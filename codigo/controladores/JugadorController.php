<?php
require_once __DIR__ . '/../../configuracion/conexion.php';

class JugadorController {
    public static function registrarOIniciar($nombre) {
        global $conn;
        $nombre = trim((string)$nombre);
        if ($nombre === '') {
            return ["status" => "error", "mensaje" => "El nombre es obligatorio"];
        }

        if (!$conn || $conn->connect_errno) {
            return [
                "status" => "error",
                "mensaje" => "Sin conexión a MySQL: " . ($conn ? $conn->connect_error : "objeto de conexión nulo")
            ];
        }

        try {
            $stmt = $conn->prepare("SELECT id, nombre FROM jugadores WHERE nombre = ? LIMIT 1");
            if (!$stmt) {
                return ["status" => "error", "mensaje" => "Error al preparar consulta: " . $conn->error];
            }
            $stmt->bind_param("s", $nombre);
            $stmt->execute();
            $res = $stmt->get_result();

            if ($row = $res->fetch_assoc()) {
                $row["id"] = (int)$row["id"];
                $stmt->close();
                return ["status" => "ok", "jugador" => $row];
            }
            $stmt->close();

            $stmtIns = $conn->prepare("INSERT INTO jugadores (nombre) VALUES (?)");
            if (!$stmtIns) {
                return ["status" => "error", "mensaje" => "Error al preparar inserción: " . $conn->error];
            }
            $stmtIns->bind_param("s", $nombre);
            $stmtIns->execute();
            $nuevoId = (int)$conn->insert_id;
            $stmtIns->close();

            return [
                "status" => "ok",
                "jugador" => ["id" => $nuevoId, "nombre" => $nombre]
            ];
        } catch (Throwable $e) {
            return [
                "status" => "error",
                "mensaje" => "Error en JugadorController: " . $e->getMessage()
            ];
        }
    }
}
