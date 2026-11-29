<?php
header('Content-Type: text/plain; charset=utf-8');
require_once __DIR__ . '/conexion.php';

$preguntas = [
    1  => ['Historia', '¿En qué año llegó Cristóbal Colón a América?', '1492', '1521', 'A'],
    2  => ['Historia', '¿Quién inició el movimiento de Independencia de México?', 'Miguel Hidalgo', 'Benito Juárez', 'A'],
    3  => ['Historia', '¿Cuál civilización construyó las pirámides de Teotihuacán?', 'Teotihuacana', 'Inca', 'A'],
    4  => ['Historia', '¿En qué fecha se celebra la Independencia de México?', '16 de septiembre', '5 de mayo', 'A'],
    5  => ['Historia', '¿Quién fue conocido como el Benemérito de las Américas?', 'Benito Juárez', 'Emiliano Zapata', 'A'],
    6  => ['Historia', '¿Qué cultura mesoamericana talló cabezas colosales de piedra?', 'Olmeca', 'Maya', 'A'],
    7  => ['Historia', '¿En qué año inició la Revolución Mexicana?', '1910', '1810', 'A'],
    8  => ['Historia', '¿Cuál era la capital del Imperio Mexica (Azteca)?', 'Tenochtitlán', 'Palenque', 'A'],
    9  => ['Historia', '¿Quién dijo "La tierra es de quien la trabaja"?', 'Emiliano Zapata', 'Francisco Villa', 'A'],
    10 => ['Historia', '¿Qué evento ocurrió el 5 de mayo de 1862?', 'Batalla de Puebla', 'Caída de Tenochtitlán', 'A'],

    11 => ['Español', '¿Cuál es el sinónimo de la palabra "feliz"?', 'Alegre', 'Triste', 'A'],
    12 => ['Español', '¿Qué tipo de palabra es "correr"?', 'Verbo', 'Sustantivo', 'A'],
    13 => ['Español', '¿Cuántas sílabas tiene la palabra "mariposa"?', '4 sílabas', '3 sílabas', 'A'],
    14 => ['Español', '¿Cuál palabra está escrita correctamente?', 'Árbol', 'Arbol', 'A'],
    15 => ['Español', '¿Cómo se llama la palabra que describe al sustantivo?', 'Adjetivo', 'Adverbio', 'A'],
    16 => ['Español', '¿Qué signo se usa al final de una pregunta?', '?', '!', 'A'],
    17 => ['Español', '¿Cuál es el antónimo de "grande"?', 'Pequeño', 'Enorme', 'A'],
    18 => ['Español', '¿Qué palabra es aguda?', 'Camión', 'Mesa', 'A'],
    19 => ['Español', '¿Cuál es el plural de la palabra "lápiz"?', 'Lápices', 'Lápizes', 'A'],
    20 => ['Español', '¿Cómo se llaman las palabras que tienen el mismo significado?', 'Sinónimos', 'Antónimos', 'A'],

    21 => ['Matemáticas', '¿Cuánto es 7 x 8?', '56', '54', 'A'],
    22 => ['Matemáticas', '¿Cuánto es 125 + 75?', '200', '190', 'A'],
    23 => ['Matemáticas', '¿Cuántos lados tiene un hexágono?', '6 lados', '5 lados', 'A'],
    24 => ['Matemáticas', '¿Cuánto es la mitad de 150?', '75', '65', 'A'],
    25 => ['Matemáticas', '¿Cuánto es 9 x 6?', '54', '45', 'A'],
    26 => ['Matemáticas', '¿Cuánto es 100 - 37?', '63', '73', 'A'],
    27 => ['Matemáticas', '¿Cuántos minutos tiene una hora y media?', '90 minutos', '80 minutos', 'A'],
    28 => ['Matemáticas', '¿Cuánto es 81 dividido entre 9?', '9', '8', 'A'],
    29 => ['Matemáticas', '¿Cuál es el perímetro de un cuadrado de lado 5 cm?', '20 cm', '25 cm', 'A'],
    30 => ['Matemáticas', '¿Cuánto es 12 x 5?', '60', '50', 'A'],

    31 => ['Geografía', '¿Cuál es el océano más grande del mundo?', 'Océano Pacífico', 'Océano Atlántico', 'A'],
    32 => ['Geografía', '¿En qué continente se encuentra México?', 'América', 'Europa', 'A'],
    33 => ['Geografía', '¿Cuál es el río más largo de América del Sur?', 'Río Amazonas', 'Río Bravo', 'A'],
    34 => ['Geografía', '¿Cuál es la capital de Oaxaca?', 'Oaxaca de Juárez', 'Puebla', 'A'],
    35 => ['Geografía', '¿Cómo se llama el planeta más cercano al Sol?', 'Mercurio', 'Marte', 'A'],
    36 => ['Geografía', '¿Qué país tiene forma de bota en Europa?', 'Italia', 'España', 'A'],
    37 => ['Geografía', '¿Cuál es el desierto cálido más grande del mundo?', 'Sahara', 'Sonora', 'A'],
    38 => ['Geografía', '¿Cuántos continentes tiene la Tierra (modelo tradicional)?', '5 continentes', '3 continentes', 'A'],
    39 => ['Geografía', '¿Qué línea imaginaria divide la Tierra en Norte y Sur?', 'Ecuador', 'Meridiano de Greenwich', 'A'],
    40 => ['Geografía', '¿Cuál es la montaña más alta del mundo?', 'Monte Everest', 'Pico de Orizaba', 'A'],
];

$stmt = $conn->prepare(
    "UPDATE preguntas SET materia = ?, pregunta = ?, opcion_a = ?, opcion_b = ?, correcta = ? WHERE id = ?"
);

$actualizadas = 0;
foreach ($preguntas as $id => $datos) {
    [$materia, $pregunta, $opcionA, $opcionB, $correcta] = $datos;
    $stmt->bind_param("sssssi", $materia, $pregunta, $opcionA, $opcionB, $correcta, $id);
    $stmt->execute();
    $actualizadas += $stmt->affected_rows;
}

echo "Listo. Registros actualizados: " . $actualizadas . PHP_EOL;
