CREATE DATABASE IF NOT EXISTS juegos_tonchez CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE juegos_tonchez;

CREATE TABLE jugadores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE partidas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jugador_id INT NOT NULL,
    juego ENUM('mario', 'bomberman', 'kart', 'tycoon') NOT NULL,
    aciertos INT DEFAULT 0,
    tiempo_segundos INT NOT NULL,
    puntaje_extra INT DEFAULT 0,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (jugador_id) REFERENCES jugadores(id) ON DELETE CASCADE
);

CREATE TABLE preguntas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    materia ENUM('Historia', 'Español', 'Matemáticas', 'Geografía') NOT NULL,
    pregunta TEXT NOT NULL,
    opcion_a VARCHAR(255) NOT NULL,
    opcion_b VARCHAR(255) NOT NULL,
    correcta ENUM('A', 'B') NOT NULL
);

-- 10 PREGUNTAS DE HISTORIA
INSERT INTO preguntas (materia, pregunta, opcion_a, opcion_b, correcta) VALUES
('Historia', '¿En qué año llegó Cristóbal Colón a América?', '1492', '1521', 'A'),
('Historia', '¿Quién inició el movimiento de Independencia de México?', 'Miguel Hidalgo', 'Benito Juárez', 'A'),
('Historia', '¿Cuál civilización construyó las pirámides de Teotihuacán?', 'Teotihuacana', 'Inca', 'A'),
('Historia', '¿En qué fecha se celebra la Independencia de México?', '16 de septiembre', '5 de mayo', 'A'),
('Historia', '¿Quién fue conocido como el Benemérito de las Américas?', 'Benito Juárez', 'Emiliano Zapata', 'A'),
('Historia', '¿Qué cultura mesoamericana talló cabezas colosales de piedra?', 'Olmeca', 'Maya', 'A'),
('Historia', '¿En qué año inició la Revolución Mexicana?', '1910', '1810', 'A'),
('Historia', '¿Cuál era la capital del Imperio Mexica (Azteca)?', 'Tenochtitlán', 'Palenque', 'A'),
('Historia', '¿Quién dijo "La tierra es de quien la trabaja"?', 'Emiliano Zapata', 'Francisco Villa', 'A'),
('Historia', '¿Qué evento ocurrió el 5 de mayo de 1862?', 'Batalla de Puebla', 'Caída de Tenochtitlán', 'A');

-- 10 PREGUNTAS DE ESPAÑOL
INSERT INTO preguntas (materia, pregunta, opcion_a, opcion_b, correcta) VALUES
('Español', '¿Cuál es el sinónimo de la palabra "feliz"?', 'Alegre', 'Triste', 'A'),
('Español', '¿Qué tipo de palabra es "correr"?', 'Verbo', 'Sustantivo', 'A'),
('Español', '¿Cuántas sílabas tiene la palabra "mariposa"?', '4 sílabas', '3 sílabas', 'A'),
('Español', '¿Cuál palabra está escrita correctamente?', 'Árbol', 'Árvol', 'A'),
('Español', '¿Cómo se llama la palabra que describe al sustantivo?', 'Adjetivo', 'Adverbio', 'A'),
('Español', '¿Qué signo se usa al final de una pregunta?', '?', '!', 'A'),
('Español', '¿Cuál es el antónimo de "grande"?', 'Pequeño', 'Enorme', 'A'),
('Español', '¿Qué palabra es aguda?', 'Camión', 'Mesa', 'A'),
('Español', '¿Cuál es el plural de la palabra "lápiz"?', 'Lápices', 'Lápizes', 'A'),
('Español', '¿Cómo se llaman las palabras que tienen el mismo significado?', 'Sinónimos', 'Antónimos', 'A');

-- 10 PREGUNTAS DE MATEMÁTICAS
INSERT INTO preguntas (materia, pregunta, opcion_a, opcion_b, correcta) VALUES
('Matemáticas', '¿Cuánto es 7 x 8?', '56', '54', 'A'),
('Matemáticas', '¿Cuánto es 125 + 75?', '200', '190', 'A'),
('Matemáticas', '¿Cuántos lados tiene un hexágono?', '6 lados', '5 lados', 'A'),
('Matemáticas', '¿Cuánto es la mitad de 150?', '75', '65', 'A'),
('Matemáticas', '¿Cuánto es 9 x 6?', '54', '45', 'A'),
('Matemáticas', '¿Cuánto es 100 - 37?', '63', '73', 'A'),
('Matemáticas', '¿Cuántos minutos tiene una hora y media?', '90 minutos', '80 minutos', 'A'),
('Matemáticas', '¿Cuánto es 81 dividido entre 9?', '9', '8', 'A'),
('Matemáticas', '¿Cuál es el perímetro de un cuadrado de lado 5 cm?', '20 cm', '25 cm', 'A'),
('Matemáticas', '¿Cuánto es 12 x 5?', '60', '50', 'A');

-- 10 PREGUNTAS DE GEOGRAFÍA
INSERT INTO preguntas (materia, pregunta, opcion_a, opcion_b, correcta) VALUES
('Geografía', '¿Cuál es el océano más grande del mundo?', 'Océano Pacífico', 'Océano Atlántico', 'A'),
('Geografía', '¿En qué continente se encuentra México?', 'América', 'Europa', 'A'),
('Geografía', '¿Cuál es el río más largo de América del Sur?', 'Río Amazonas', 'Río Bravo', 'A'),
('Geografía', '¿Cuál es la capital de Oaxaca?', 'Oaxaca de Juárez', 'Puebla', 'A'),
('Geografía', '¿Cómo se llama el planeta más cercano al Sol?', 'Mercurio', 'Marte', 'A'),
('Geografía', '¿Qué país tiene forma de bota en Europa?', 'Italia', 'España', 'A'),
('Geografía', '¿Cuál es el desierto cálido más grande del mundo?', 'Sahara', 'Sonora', 'A'),
('Geografía', '¿Cuántos continentes tiene la Tierra (modelo tradicional)?', '5 continentes', '3 continentes', 'A'),
('Geografía', '¿Qué línea imaginaria divide la Tierra en Norte y Sur?', 'Ecuador', 'Meridiano de Greenwich', 'A'),
('Geografía', '¿Cuál es la montaña más alta del mundo?', 'Monte Everest', 'Pico de Orizaba', 'A');

select*from jugadores;