<?php
$host = "localhost";
$user = "root";
$pass = "";
$db   = "juegos_tonchez";

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    die(json_encode(["status" => "error", "mensaje" => "Error de conexión: " . $conn->connect_error]));
}
$conn->set_charset("utf8mb4");
?>