<?php
require_once __DIR__ . '/../../configuracion/conexion.php';

class JuegoController {
    public static function obtenerPreguntaAleatoria() {
        global $conn;
        $res = $conn->query("SELECT id, materia, pregunta, opcion_a, opcion_b, correcta FROM preguntas ORDER BY RAND() LIMIT 1");
        return $res->fetch_assoc();
    }

    public static function guardarPartida($jugador_id, $juego, $aciertos, $tiempo, $extra = 0) {
        global $conn;
        $stmt = $conn->prepare("INSERT INTO partidas (jugador_id, juego, aciertos, tiempo_segundos, puntaje_extra) VALUES (?, ?, ?, ?, ?)");
        $stmt->bind_param("isiii", $jugador_id, $juego, $aciertos, $tiempo, $extra);
        $ok = $stmt->execute();
        return ["status" => $ok ? "ok" : "error"];
    }

    public static function obtenerTop3($juego) {
        global $conn;
        // Ordena por mayor cantidad de aciertos y menor tiempo
        $stmt = $conn->prepare("
            SELECT j.nombre, p.aciertos, p.tiempo_segundos, p.puntaje_extra
            FROM partidas p
            INNER JOIN jugadores j ON p.jugador_id = j.id
            WHERE p.juego = ?
            ORDER BY p.aciertos DESC, p.tiempo_segundos ASC
            LIMIT 3
        ");
        $stmt->bind_param("s", $juego);
        $stmt->execute();
        $res = $stmt->get_result();
        $top = [];
        while ($row = $res->fetch_assoc()) {
            $top[] = $row;
        }
        return $top;
    }
}
?>