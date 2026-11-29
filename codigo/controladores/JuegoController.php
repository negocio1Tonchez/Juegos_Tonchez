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

        // 1. Obtener el Top 5 actual del juego antes de guardar
        $top5 = self::obtenerTop5($juego);

        if (count($top5) >= 5) {
            $quinto = $top5[count($top5) - 1];
            $quintoAciertos = intval($quinto['aciertos']);
            $quintoTiempo   = intval($quinto['tiempo_segundos']);

            // Mismo criterio de tu ranking: más aciertos, y en empate menor tiempo
            $superaTop = ($aciertos > $quintoAciertos) ||
                         ($aciertos === $quintoAciertos && $tiempo < $quintoTiempo);

            if (!$superaTop) {
                return [
                    "status" => "no_superado",
                    "guardado" => false,
                    "mensaje" => "No superaste el Top 5 actual; no se guardó en la base de datos."
                ];
            }
        }

        // 2. Guardar la partida porque sí entra al Top 5
        $stmt = $conn->prepare("INSERT INTO partidas (jugador_id, juego, aciertos, tiempo_segundos, puntaje_extra) VALUES (?, ?, ?, ?, ?)");
        $stmt->bind_param("isiii", $jugador_id, $juego, $aciertos, $tiempo, $extra);
        $ok = $stmt->execute();

        return [
            "status" => $ok ? "ok" : "error",
            "guardado" => $ok
        ];
    }

    public static function obtenerTop5($juego) {
        global $conn;
        // Ordena por mayor cantidad de aciertos y menor tiempo (Top 5)
        $stmt = $conn->prepare("
            SELECT j.nombre, p.aciertos, p.tiempo_segundos, p.puntaje_extra
            FROM partidas p
            INNER JOIN jugadores j ON p.jugador_id = j.id
            WHERE p.juego = ?
            ORDER BY p.aciertos DESC, p.tiempo_segundos ASC
            LIMIT 5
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

    // Alias de respaldo por si algún archivo aún llama a obtenerTop3
    public static function obtenerTop3($juego) {
        return self::obtenerTop5($juego);
    }
}
?>