<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Juegos Tonchez - Arcade Educativo</title>
    <link rel="stylesheet" href="codigo/estilos/estilos.css">
    <link rel="stylesheet" href="codigo/estilos/movil_controles.css">
</head>
<body>

    <!-- PANTALLA DE INICIO DE JUGADOR -->
    <div id="pantalla-login" class="pantalla activa">
        <div class="card-login">
            <div class="burbuja-mascota">🎮</div>
            <div class="logo-tonchez">JUEGOS TONCHEZ</div>
            <p class="subtitulo-ninos">Aprende, compite y diviértete en la nube</p>
            <input type="text" id="input-nombre" placeholder="Escribe tu nombre de jugador..." maxlength="25">
            <button type="button" id="btn-entrar" class="btn-principal">¡A Jugar!</button>
        </div>
    </div>

    <!-- MENÚ PRINCIPAL DE 4 CUADROS -->
    <div id="pantalla-menu" class="pantalla">
        <header class="barra-superior">
            <div class="marca">🎮 JUEGOS TONCHEZ</div>
            <div class="info-jugador">Jugador: <strong id="lbl-jugador">---</strong></div>
            <button type="button" id="btn-mute" class="btn-secundario">🔊 Música ON</button>
        </header>

        <main class="grid-juegos">
            <!-- JUEGO 1: MARIO -->
            <div class="card-juego tema-mario" data-juego="mario">
                <div class="icono-juego">🍄</div>
                <h2>Super Tonchez Bros</h2>
                <p>3 Niveles • Tortugas, Plantas, Tubos y Cubos de Poder.</p>
                <div class="top3-box" id="top-mario">Cargando Top 3...</div>
                <button type="button" class="btn-jugar" data-juego="mario" onclick="iniciarJuego('mario')">Jugar Ahora</button>
            </div>

            <!-- JUEGO 2: BOMBERMAN -->
            <div class="card-juego tema-bomber" data-juego="bomberman">
                <div class="icono-juego">💣</div>
                <h2>Tonchez Bomber</h2>
                <p>3 Mapas • Destruye bloques y responde para bombas Plus.</p>
                <div class="top3-box" id="top-bomberman">Cargando Top 3...</div>
                <button type="button" class="btn-jugar" data-juego="bomberman" onclick="iniciarJuego('bomberman')">Jugar Ahora</button>
            </div>

            <!-- JUEGO 3: MARIO KART -->
            <div class="card-juego tema-kart" data-juego="kart">
                <div class="icono-juego">🏎️</div>
                <h2>Tonchez Kart 3 Pistas</h2>
                <p>Compite contra 5 bots y obtén turbos con preguntas.</p>
                <div class="top3-box" id="top-kart">Cargando Top 3...</div>
                <button type="button" class="btn-jugar" data-juego="kart" onclick="iniciarJuego('kart')">Jugar Ahora</button>
            </div>

            <!-- JUEGO 4: GUERRA DE PINGÜINOS -->
            <div class="card-juego tema-tycoon" data-juego="tycoon">
                <div class="icono-juego">🐧</div>
                <h2>Guerra de Pingüinos</h2>
                <p>Duelo en el hielo • Armas, poderes y pregunta para revivir.</p>
                <div class="top3-box" id="top-tycoon">Cargando Top 3...</div>
                <button type="button" class="btn-jugar" data-juego="tycoon" onclick="iniciarJuego('tycoon')">Jugar Ahora</button>
            </div>
        </main>
    </div>

    <!-- CONTENEDOR DINÁMICO DEL JUEGO ACTIVO (SIN RECARGAR) -->
    <div id="pantalla-juego" class="pantalla">
        <header class="barra-juego">
            <button type="button" onclick="volverAlMenu()" class="btn-volver">⬅ Volver al Menú</button>
            <h3 id="titulo-juego-activo">Juego</h3>
            <div class="hud-stats">
                <span class="pill-hud">⏱️ Tiempo: <strong id="hud-tiempo">0</strong>s</span>
                <span class="pill-hud">✅ Aciertos: <strong id="hud-aciertos">0</strong></span>
                <span class="pill-hud" id="hud-extra"></span>
                <button type="button" id="btn-toggle-controles" class="btn-controles-pad">
                    🎮 Controles: AUTO
                </button>
            </div>
        </header>

        <!-- AVISO PARA PONER EL CELULAR EN HORIZONTAL EN TODOS LOS JUEGOS -->
        <div id="aviso-rotar-celular" class="aviso-rotar-celular" role="status">
            📱 Para mejorar la experiencia y usar los controles adecuadamente, pon de lado (horizontal) el celular.
        </div>

        <!-- INSTRUCCIONES DE CONTROLES PARA COMPUTADORA -->
        <div id="instrucciones-pc" class="barra-controles-pc" aria-label="Controles de computadora">
            <span class="chip-tecla">⌨️ Mover: Flechas / A S D</span>
            <span class="chip-tecla">🔼 Saltar: W / Espacio</span>
            <span class="chip-tecla">💣 / 🔥 Acción: X / Shift / Espacio</span>
        </div>

        <div id="area-canvas-contenedor">
            <canvas id="gameCanvas" width="900" height="520"></canvas>
            <div id="tycoon-ui" style="display:none;"></div>
        </div>

        <!-- CONTROLES TÁCTILES (DEBAJO EN VERTICAL / FLOTANTES EN HORIZONTAL) -->
        <div id="controles-moviles" class="controles-moviles" aria-label="Controles táctiles">
            <div class="grupo-dpad">
                <button type="button" id="btn-izq" class="btn-control-movil" aria-label="Izquierda">◀</button>
                <div class="grupo-vertical-dpad" id="grupo-vertical-dpad">
                    <button type="button" id="btn-arriba" class="btn-control-movil btn-mini-dpad" aria-label="Arriba">▲</button>
                    <button type="button" id="btn-abajo" class="btn-control-movil btn-mini-dpad" aria-label="Abajo">▼</button>
                </div>
                <button type="button" id="btn-der" class="btn-control-movil" aria-label="Derecha">▶</button>
            </div>
            <div class="grupo-acciones">
                <button type="button" id="btn-saltar" class="btn-control-movil" aria-label="Saltar">▲ SALTAR</button>
                <button type="button" id="btn-fuego" class="btn-control-movil btn-fuego-movil" aria-label="Acción o Fuego">🔥</button>
            </div>
        </div>
    </div>

    <!-- MODAL DE PREGUNTAS PARA OBTENER PODERES -->
    <div id="modal-pregunta" class="modal">
        <div class="modal-contenido">
            <span class="badge-materia" id="preg-materia">MATERIA</span>
            <h3>¡Responde para activar tu Poder!</h3>
            <p class="texto-pregunta" id="preg-texto">¿Pregunta?</p>
            <div class="opciones-pregunta">
                <button type="button" id="btn-op-a" class="btn-opcion" onclick="responderPregunta('A')">Opción A</button>
                <button type="button" id="btn-op-b" class="btn-opcion" onclick="responderPregunta('B')">Opción B</button>
            </div>
            <small>Respuesta correcta = <strong>Ventaja / Continuar ⭐</strong> | Incorrecta = <strong>Sin bonificación</strong></small>
        </div>
    </div>

    <!-- MODAL DE VICTORIA / FIN DE PARTIDA -->
    <div id="modal-victoria" class="modal">
        <div class="modal-contenido">
            <h2>🏆 ¡Partida Terminada!</h2>
            <p id="resumen-final" class="resumen-texto"></p>
            <button type="button" onclick="cerrarVictoriaYMenu()" class="btn-principal">Ver Top 3 en el Menú</button>
        </div>
    </div>

    <!-- AUDIO DE FONDO -->
    <audio id="bg-music" loop></audio>

    <script src="audio/musica.js"></script>
    <script src="codigo/js/controles_movil.js"></script>
    <script src="codigo/js/app.js"></script>
    <script src="codigo/js/juego_mario.js"></script>
    <script src="codigo/js/juego_bomberman.js"></script>
    <script src="codigo/js/juego_kart.js"></script>
    <script src="codigo/js/juego_tycoon.js"></script>

    <script>
        function actualizarInstruccionesPC(juego) {
            const box = document.getElementById('instrucciones-pc');
            const dpadVert = document.getElementById('grupo-vertical-dpad');
            const btnSaltar = document.getElementById('btn-saltar');
            const btnFuego = document.getElementById('btn-fuego');

            if (dpadVert) {
                dpadVert.style.display = (juego === 'bomberman' || juego === 'kart') ? 'flex' : 'none';
            }
            if (btnSaltar) {
                if (juego === 'bomberman') btnSaltar.textContent = '💣 BOMBA';
                else if (juego === 'kart') btnSaltar.textContent = '▲ ACELERAR';
                else btnSaltar.textContent = '▲ SALTAR';
            }
            if (btnFuego) {
                if (juego === 'bomberman') btnFuego.textContent = '💥';
                else if (juego === 'kart') btnFuego.textContent = '⚡';
                else btnFuego.textContent = '🔥';
            }

            if (!box) return;
            const guias = {
                mario: [
                    '⌨️ Mover: ◀ ▶ o A / D',
                    '🔼 Saltar: ▲ / W / Espacio',
                    '🔥 Bola de fuego: X o Shift'
                ],
                bomberman: [
                    '⌨️ Moverse: Flechas o W A S D',
                    '💣 Poner bomba: Espacio / X / Enter',
                    '❓ Cubo [?]: Responde para Bomba PLUS'
                ],
                kart: [
                    '🏎️ Acelerar / Frenar: ▲ ▼ o W / S',
                    '↩️ Girar: ◀ ▶ o A / D',
                    '⚡ Turbo: X o Shift'
                ],
                tycoon: [
                    '🕹️ Mover: Flechas / W A S D',
                    '🎯 Disparar: Clic o Espacio',
                    '🔫 Armas: 1 2 3 • Lanzar: X',
                    '❓ Pregunta: F (y al caer a 0 HP)'
                ]
            };

            const items = guias[juego] || guias.mario;
            box.innerHTML = items.map(txt => `<span class="chip-tecla">${txt}</span>`).join('');
        }

        function desbloquearBotonesJugar() {
            document.querySelectorAll('.btn-jugar').forEach((btn) => {
                btn.disabled = false;
                btn.removeAttribute('disabled');
                btn.style.pointerEvents = 'auto';
                btn.style.opacity = '1';
            });
        }

        const PISTAS_MUSICA_JUEGO = {
            mario: 'mario',
            bomberman: 'bomberman',
            kart: 'mariokart',
            tycoon: 'pinguinos'
        };

        // Pista: Charlie's Here - Pizza Parlor Club Penguin OST
        const RUTAS_CHARLIE_PINGUINOS = [
            "audio/Charlie's Here - Pizza Parlor Club Penguin OST.mp3",
            "audio/Charlies Here - Pizza Parlor Club Penguin OST.mp3",
            "audio/Charlie's Here - Pizza Parlor Club Penguin OST.ogg",
            "audio/Charlies Here - Pizza Parlor Club Penguin OST.ogg",
            "audio/Charlie's Here.mp3",
            "audio/Charlies Here.mp3",
            "audio/charlies_here.mp3",
            "audio/charlie.mp3",
            "audio/charle.mp3",
            "audio/pinguinos.mp3",
            "codigo/audio/Charlie's Here - Pizza Parlor Club Penguin OST.mp3",
            "codigo/audio/Charlies Here - Pizza Parlor Club Penguin OST.mp3",
            "codigo/audio/charlie.mp3",
            "codigo/audio/pinguinos.mp3"
        ];

        let _rutaCharlieEncontrada = null;

        function estaSilenciadoModo() {
            if (window.MusicaTonchez && typeof MusicaTonchez.estaSilenciado === 'function') {
                return MusicaTonchez.estaSilenciado();
            }
            if (typeof ESTADO !== 'undefined' && typeof ESTADO.musicaActiva === 'boolean') {
                return !ESTADO.musicaActiva;
            }
            const audio = document.getElementById('bg-music');
            return audio ? audio.muted : false;
        }

        function reproducirPistaCharlieEnBgMusic() {
            const audio = document.getElementById('bg-music');
            if (!audio || estaSilenciadoModo()) return;

            const reproducirUrl = (ruta) => {
                const urlCodificada = encodeURI(ruta);
                audio.src = urlCodificada;
                audio.load();
                const promesa = audio.play();
                if (promesa && typeof promesa.catch === 'function') {
                    promesa.catch(() => {});
                }
            };

            if (_rutaCharlieEncontrada) {
                audio.onerror = null;
                reproducirUrl(_rutaCharlieEncontrada);
                return;
            }

            let idx = 0;
            const probarSiguiente = () => {
                if (idx >= RUTAS_CHARLIE_PINGUINOS.length) {
                    audio.onerror = null;
                    return;
                }
                const candidata = RUTAS_CHARLIE_PINGUINOS[idx++];
                audio.oncanplay = () => {
                    _rutaCharlieEncontrada = candidata;
                    audio.oncanplay = null;
                    audio.onerror = null;
                };
                audio.onerror = () => {
                    probarSiguiente();
                };
                reproducirUrl(candidata);
            };

            probarSiguiente();
        }

        function sincronizarTextoMute() {
            const btnMute = document.getElementById('btn-mute');
            if (!btnMute) return;
            btnMute.textContent = estaSilenciadoModo() ? '🔇 Música OFF' : '🔊 Música ON';
        }

        function reproducirMusicaDeModo(modo) {
            const audio = document.getElementById('bg-music');
            if (audio) {
                audio.onerror = null;
                audio.oncanplay = null;
            }

            if (modo === 'tycoon' || modo === 'pinguinos') {
                if (window.MusicaTonchez && typeof MusicaTonchez.reproducir === 'function') {
                    MusicaTonchez.reproducir('pinguinos');
                }
                if (!estaSilenciadoModo()) {
                    reproducirPistaCharlieEnBgMusic();
                }
                return;
            }

            if (!window.MusicaTonchez) return;
            if (!modo || modo === 'menu') {
                MusicaTonchez.reproducir('menu');
                return;
            }
            const clavePista = PISTAS_MUSICA_JUEGO[modo] || modo;
            MusicaTonchez.reproducir(clavePista);
        }

        document.addEventListener('DOMContentLoaded', () => {
            desbloquearBotonesJugar();
            actualizarInstruccionesPC('mario');
            setTimeout(desbloquearBotonesJugar, 300);

            const btnMute = document.getElementById('btn-mute');
            if (btnMute) {
                btnMute.addEventListener('click', () => {
                    if (window.MusicaTonchez) {
                        MusicaTonchez.toggleSilencio();
                        sincronizarTextoMute();
                    }
                });
            }

            document.querySelectorAll('.btn-jugar').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const juego = btn.dataset.juego;
                    actualizarInstruccionesPC(juego);
                    reproducirMusicaDeModo(juego);
                });
            });

            const btnEntrar = document.getElementById('btn-entrar');
            if (btnEntrar) {
                btnEntrar.addEventListener('click', () => {
                    reproducirMusicaDeModo('menu');
                });
            }

            document.querySelectorAll('.btn-volver').forEach((btn) => {
                btn.addEventListener('click', () => {
                    reproducirMusicaDeModo('menu');
                });
            });

            if (typeof window.iniciarJuego === 'function') {
                const origIniciarJuego = window.iniciarJuego;
                window.iniciarJuego = function(juego, ...args) {
                    actualizarInstruccionesPC(juego);
                    const res = origIniciarJuego.apply(this, [juego, ...args]);
                    reproducirMusicaDeModo(juego);
                    return res;
                };
            }

            if (typeof window.volverAlMenu === 'function') {
                const origVolverAlMenu = window.volverAlMenu;
                window.volverAlMenu = function(...args) {
                    const res = origVolverAlMenu.apply(this, args);
                    reproducirMusicaDeModo('menu');
                    return res;
                };
            }

            if (typeof window.cerrarVictoriaYMenu === 'function') {
                const origCerrarVictoriaYMenu = window.cerrarVictoriaYMenu;
                window.cerrarVictoriaYMenu = function(...args) {
                    const res = origCerrarVictoriaYMenu.apply(this, args);
                    reproducirMusicaDeModo('menu');
                    return res;
                };
            }

            sincronizarTextoMute();
            reproducirMusicaDeModo('menu');
        });
    </script>
</body>
</html>