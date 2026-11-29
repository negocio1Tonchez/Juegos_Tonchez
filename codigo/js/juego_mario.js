function iniciarMario(canvas) {
    const ctx = canvas.getContext('2d');
    const tituloEl = document.getElementById('titulo-juego-activo');
    const barraJuegoEl = document.querySelector('.barra-juego');
    const hudExtraEl = document.getElementById('hud-extra');

    if (tituloEl) {
        tituloEl.textContent = '🍄 Super Tonchez Bros';
        tituloEl.style.fontSize = '1.35rem';
        tituloEl.style.fontWeight = '900';
        tituloEl.style.color = '#f8fafc';
    }
    if (typeof refrescarVisibilidadPad === 'function') refrescarVisibilidadPad();
    if (typeof reiniciarPreguntasSinRepetir === 'function') {
        reiniciarPreguntasSinRepetir('mario');
    }

    const TOTAL_NIVELES = 3;
    const SUELO_Y = 465;
    const DURACION_FUEGO_SEG = 18;
    const VIDAS_EXTRA_RESCATE = 3;

    let nivel = 1;
    let vidas = 3;
    let pidiendoVidaExtra = false;
    let buenas = 0;
    let malas = 0;
    let fuegoRestante = 0;
    let teclas = {};
    let disparoCooldown = 0;
    let invulnerableFrames = 0;
    let frameAnim = 0;
    let camaraX = 0;
    let nivelCompletadoAnim = false;
    let terminado = false;
    let loopMarioId = null;

    let player = {
        x: 65,
        y: SUELO_Y - 40,
        w: 36,
        h: 40,
        vx: 0,
        vy: 0,
        dir: 1,
        enSuelo: false,
        grande: false,
        tieneFuego: false
    };

    let largoNivel = 3400;
    let castilloX = 3150;
    let plataformas = [];
    let cubos = [];
    let tubos = [];
    let tortugas = [];
    let voladores = [];
    let proyectilesEnemigos = [];
    let monedas = [];
    let itemsPoder = [];
    let bolasFuego = [];
    let chispas = [];

    const temasNivel = {
        1: { headerBg: 'rgba(15, 23, 42, 0.94)', headerBorder: '#38bdf8' },
        2: { headerBg: 'rgba(23, 19, 58, 0.94)', headerBorder: '#a855f7' },
        3: { headerBg: 'rgba(28, 20, 42, 0.94)', headerBorder: '#f59e0b' }
    };

    const PREGUNTAS_RESPALDO = [
        {
            materia: 'VIDAS EXTRA',
            pregunta: '¿Qué estructura de datos funciona bajo el principio LIFO (último en entrar, primero en salir)?',
            opcion_a: 'Pila (Stack)',
            opcion_b: 'Cola (Queue)',
            correcta: 'A'
        },
        {
            materia: 'VIDAS EXTRA',
            pregunta: '¿Qué puerto estándar utiliza el protocolo HTTP?',
            opcion_a: '80',
            opcion_b: '21',
            correcta: 'A'
        },
        {
            materia: 'VIDAS EXTRA',
            pregunta: 'En SQL, ¿qué cláusula se utiliza para filtrar filas según una condición?',
            opcion_a: 'WHERE',
            opcion_b: 'GROUP BY',
            correcta: 'A'
        }
    ];

    function estaPausado() {
        return Boolean((typeof ESTADO !== 'undefined' && ESTADO.pausado) || pidiendoVidaExtra);
    }

    function teclaActiva(codigo) {
        return Boolean(teclas[codigo] || (window.PAD_MOVIL && PAD_MOVIL.teclas && PAD_MOVIL.teclas[codigo]));
    }

    function aplicarTemaInterfaz(n) {
        const t = temasNivel[n] || temasNivel[1];
        if (barraJuegoEl) {
            barraJuegoEl.style.background = t.headerBg;
            barraJuegoEl.style.borderBottomColor = t.headerBorder;
        }
        canvas.style.borderColor = t.headerBorder;
    }

    function ajustarTamanoJugador(esGrande) {
        const bottomActual = player.y + player.h;
        player.grande = esGrande;
        player.w = esGrande ? 40 : 36;
        player.h = esGrande ? 54 : 40;
        player.y = bottomActual - player.h;
    }

    function actualizarHUDMario() {
        const estadoFuego = player.tieneFuego
            ? `🔥 FUEGO (${Math.ceil(fuegoRestante)}s)`
            : (player.grande ? '🍄 GRANDE' : 'Normal');

        if (hudExtraEl) {
            hudExtraEl.textContent =
                `🚩 Nv.${nivel}/${TOTAL_NIVELES} • ❤️${vidas} • ✅${buenas} ❌${malas} • ${estadoFuego}`;
        }
    }

    if (window._marioFuegoInterval) clearInterval(window._marioFuegoInterval);
    window._marioFuegoInterval = setInterval(() => {
        if (terminado || estaPausado() || nivelCompletadoAnim) return;
        if (player.tieneFuego) {
            fuegoRestante -= 0.25;
            if (fuegoRestante <= 0) {
                fuegoRestante = 0;
                player.tieneFuego = false;
            }
            actualizarHUDMario();
        }
    }, 250);

    window.onkeydown = e => {
        teclas[e.code] = true;
        if ((e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !estaPausado()) {
            intentarDisparo();
        }
    };
    window.onkeyup = e => {
        teclas[e.code] = false;
    };

    function intentarDisparo() {
        if (terminado || estaPausado() || !player.tieneFuego || disparoCooldown > 0 || nivelCompletadoAnim) return;
        disparoCooldown = 14;
        bolasFuego.push({
            x: player.x + (player.dir > 0 ? player.w + 4 : -10),
            y: player.y + player.h * 0.5,
            vx: player.dir * 9.5,
            vy: -2.4,
            r: 8,
            rebotes: 0
        });
    }
    window._marioDisparar = intentarDisparo;

    function crearParticulas(x, y, color, cantidad = 9) {
        for (let i = 0; i < cantidad; i++) {
            const ang = (Math.PI * 2 * i) / cantidad + Math.random() * 0.4;
            const vel = 1.8 + Math.random() * 3.2;
            chispas.push({
                x, y,
                vx: Math.cos(ang) * vel,
                vy: Math.sin(ang) * vel - 1.5,
                vida: 24 + Math.floor(Math.random() * 12),
                color
            });
        }
    }

    function detenerBucleMario() {
        terminado = true;
        window._marioDisparar = null;
        if (window.PAD_MOVIL) PAD_MOVIL.teclas = {};
        if (window._marioFuegoInterval) {
            clearInterval(window._marioFuegoInterval);
            window._marioFuegoInterval = null;
        }
        if (loopMarioId) {
            cancelAnimationFrame(loopMarioId);
            loopMarioId = null;
        }
    }

    function cerrarMarioYFinalizar(mensaje) {
        detenerBucleMario();
        if (typeof finalizarPartida === 'function') {
            finalizarPartida(mensaje);
        }
    }

    function mezclarPregunta(rawPreg) {
        const base = (rawPreg && rawPreg.pregunta && rawPreg.opcion_a && rawPreg.opcion_b)
            ? rawPreg
            : PREGUNTAS_RESPALDO[Math.floor(Math.random() * PREGUNTAS_RESPALDO.length)];

        const correctaOriginal = String(base.correcta || 'A').toUpperCase();
        const textoCorrecto = correctaOriginal === 'B' ? base.opcion_b : base.opcion_a;
        const textoIncorrecto = correctaOriginal === 'B' ? base.opcion_a : base.opcion_b;
        const ponerEnB = Math.random() < 0.5;

        return {
            materia: base.materia || 'VIDAS EXTRA',
            pregunta: base.pregunta,
            opcion_a: ponerEnB ? textoIncorrecto : textoCorrecto,
            opcion_b: ponerEnB ? textoCorrecto : textoIncorrecto,
            correcta: ponerEnB ? 'B' : 'A'
        };
    }

    function pintarPreguntaEnModal(pregLista, callbackResultado) {
        const modalEl = document.getElementById('modal-pregunta');
        const matEl = document.getElementById('preg-materia');
        const txtEl = document.getElementById('preg-texto');
        const btnA = document.getElementById('btn-op-a');
        const btnB = document.getElementById('btn-op-b');

        if (typeof ESTADO !== 'undefined') {
            ESTADO.pausado = true;
            ESTADO.preguntaActual = pregLista;
            ESTADO.callbackPoder = callbackResultado;
        }

        if (modalEl && matEl && txtEl && btnA && btnB) {
            matEl.textContent = `📚 ${pregLista.materia}`;
            txtEl.textContent = pregLista.pregunta;
            btnA.textContent = `A) ${pregLista.opcion_a}`;
            btnB.textContent = `B) ${pregLista.opcion_b}`;
            modalEl.classList.add('activo');
            return true;
        }
        return false;
    }

    function lanzarPreguntaDesdeBD(callbackResultado, esVidaExtra = false) {
        const pregInicial = mezclarPregunta(null);
        pintarPreguntaEnModal(pregInicial, callbackResultado);

        fetch('api/pregunta.php', { cache: 'no-store' })
            .then(r => r.json())
            .then(pregBD => {
                if (terminado) return;
                if (esVidaExtra && !pidiendoVidaExtra) return;
                const pregActualizada = mezclarPregunta(pregBD);
                pintarPreguntaEnModal(pregActualizada, callbackResultado);
            })
            .catch(() => {});
    }

    function aplicarRescateVidasExtra() {
        buenas++;
        if (typeof ESTADO !== 'undefined') {
            ESTADO.aciertos = (ESTADO.aciertos || 0) + 1;
            if (typeof actualizarHUD === 'function') actualizarHUD();
        }
        vidas = VIDAS_EXTRA_RESCATE;
        invulnerableFrames = 180;
        player.x = 65;
        player.vx = 0;
        player.vy = 0;
        player.y = SUELO_Y - player.h;
        camaraX = 0;
        proyectilesEnemigos = [];
        bolasFuego = [];
        itemsPoder = [];
        teclas = {};
        if (window.PAD_MOVIL) PAD_MOVIL.teclas = {};

        tortugas.forEach((t, idx) => {
            if (t.x < 260) {
                t.x = 320 + idx * 90;
                t.vx = Math.abs(t.vx);
            }
        });
        voladores.forEach((v, idx) => {
            if (v.x < 260) {
                v.x = 420 + idx * 120;
                v.vx = Math.abs(v.vx);
            }
        });

        crearParticulas(player.x + player.w / 2, player.y + player.h / 2, '#4ade80', 20);
        actualizarHUDMario();
    }

    function pedirPreguntaVidasExtra() {
        if (terminado || pidiendoVidaExtra) return;
        pidiendoVidaExtra = true;
        teclas = {};
        if (window.PAD_MOVIL) PAD_MOVIL.teclas = {};

        lanzarPreguntaDesdeBD((correcta) => {
            pidiendoVidaExtra = false;
            if (typeof ESTADO !== 'undefined') ESTADO.pausado = false;
            if (terminado) return;

            if (correcta) {
                aplicarRescateVidasExtra();
            } else {
                malas++;
                actualizarHUDMario();
                cerrarMarioYFinalizar(`¡Se agotaron tus vidas! Score: ✅ ${buenas} buenas / ❌ ${malas} malas.`);
            }
        }, true);
    }

    function cargarNivel(n, conservarEstado = false) {
        nivelCompletadoAnim = false;
        invulnerableFrames = 45;
        camaraX = 0;
        aplicarTemaInterfaz(n);

        largoNivel = 3400 + (n - 1) * 450;
        castilloX = largoNivel - 210;

        const mantenerGrande = conservarEstado ? player.grande : false;
        const mantenerFuego = conservarEstado ? player.tieneFuego : false;

        player.x = 65;
        player.vx = 0;
        player.vy = 0;
        player.dir = 1;
        player.enSuelo = true;
        player.tieneFuego = mantenerFuego;
        if (!mantenerFuego) fuegoRestante = 0;
        ajustarTamanoJugador(mantenerGrande);
        player.y = SUELO_Y - player.h;

        bolasFuego = [];
        chispas = [];
        itemsPoder = [];
        proyectilesEnemigos = [];
        tubos = [];
        tortugas = [];
        voladores = [];

        plataformas = [
            { x: 220, y: 365, w: 108, h: 28 },
            { x: 540, y: 325, w: 144, h: 28 },
            { x: 920, y: 360, w: 108, h: 28 },
            { x: 1300, y: 315, w: 144, h: 28 },
            { x: 1690, y: 355, w: 144, h: 28 },
            { x: 2090, y: 310, w: 144, h: 28 },
            { x: 2500, y: 345, w: 144, h: 28 },
            { x: 2880, y: 305, w: 144, h: 28 }
        ];

        cubos = [
            { x: 256, y: 265, w: 36, h: 36, usada: false, rebote: 0 },
            { x: 2144, y: 205, w: 36, h: 36, usada: false, rebote: 0 }
        ];

        const tienePlantaFuego = (n >= 2);
        const coordsTubos = [
            { x: 430, h: 74 },
            { x: 760, h: 88 },
            { x: 1140, h: 82 },
            { x: 1520, h: 96 },
            { x: 1920, h: 86 },
            { x: 2330, h: 94 },
            { x: 2720, h: 84 }
        ];

        tubos = coordsTubos.map((ct, idx) => ({
            x: ct.x,
            y: SUELO_Y - ct.h,
            w: 56,
            h: ct.h,
            plantaY: SUELO_Y - ct.h,
            dir: -1,
            viva: tienePlantaFuego,
            lanzaFuego: tienePlantaFuego,
            cdFuego: 50 + idx * 24
        }));

        const velBase = 1.85 + n * 0.35;

        tortugas = [
            { x: 310, y: SUELO_Y - 32, w: 36, h: 32, vx: -velBase, minX: 150, maxX: 420, tipo: 'rapida' },
            { x: 610, y: SUELO_Y - 32, w: 36, h: 32, vx: velBase * 1.15, minX: 495, maxX: 750, tipo: 'rapida' },
            { x: 960, y: SUELO_Y - 32, w: 36, h: 32, vx: -velBase * 1.15, minX: 825, maxX: 1130, tipo: 'normal' },
            { x: 1360, y: SUELO_Y - 32, w: 36, h: 32, vx: velBase * 1.2, minX: 1205, maxX: 1510, tipo: 'rapida' },
            { x: 1740, y: SUELO_Y - 32, w: 36, h: 32, vx: -velBase * 1.25, minX: 1585, maxX: 1910, tipo: 'rapida' },
            { x: 2140, y: SUELO_Y - 32, w: 36, h: 32, vx: velBase * 1.25, minX: 1985, maxX: 2320, tipo: 'rapida' },
            { x: 2540, y: SUELO_Y - 32, w: 36, h: 32, vx: -velBase * 1.25, minX: 2395, maxX: 2710, tipo: 'rapida' },
            { x: 2920, y: SUELO_Y - 32, w: 36, h: 32, vx: -velBase * 1.3, minX: 2785, maxX: castilloX - 20, tipo: 'rapida' }
        ];

        if (n >= 3) {
            voladores = [
                { x: 720, y: 180, baseY: 180, w: 42, h: 34, vx: -1.8, minX: 500, maxX: 1050, cd: 55, fase: 0 },
                { x: 1440, y: 165, baseY: 165, w: 42, h: 34, vx: 1.9, minX: 1200, maxX: 1850, cd: 65, fase: 2 },
                { x: 2200, y: 175, baseY: 175, w: 42, h: 34, vx: -2.0, minX: 1960, maxX: 2680, cd: 50, fase: 4 },
                { x: 2900, y: 175, baseY: 175, w: 42, h: 34, vx: -2.2, minX: 2700, maxX: castilloX - 25, cd: 45, fase: 1 }
            ];
        }

        monedas = [
            { x: 255, y: 325, r: 9, tomada: false },
            { x: 290, y: 325, r: 9, tomada: false },
            { x: 585, y: 285, r: 9, tomada: false },
            { x: 625, y: 285, r: 9, tomada: false },
            { x: 955, y: 320, r: 9, tomada: false },
            { x: 1345, y: 275, r: 9, tomada: false },
            { x: 1385, y: 275, r: 9, tomada: false },
            { x: 1735, y: 315, r: 9, tomada: false },
            { x: 2135, y: 270, r: 9, tomada: false },
            { x: 2545, y: 305, r: 9, tomada: false },
            { x: 2925, y: 265, r: 9, tomada: false }
        ];

        actualizarHUDMario();
    }

    function recibirImpactoEnemigo() {
        if (invulnerableFrames > 0 || nivelCompletadoAnim || terminado || pidiendoVidaExtra) return;

        if (player.tieneFuego) {
            player.tieneFuego = false;
            fuegoRestante = 0;
            invulnerableFrames = 75;
            crearParticulas(player.x + player.w / 2, player.y + player.h / 2, '#ff5400', 12);
            actualizarHUDMario();
            return;
        }

        if (player.grande) {
            ajustarTamanoJugador(false);
            invulnerableFrames = 75;
            crearParticulas(player.x + player.w / 2, player.y + player.h / 2, '#ffd166', 10);
            actualizarHUDMario();
            return;
        }

        vidas--;
        crearParticulas(player.x + player.w / 2, player.y + player.h / 2, '#e63946', 14);
        actualizarHUDMario();

        if (vidas <= 0) {
            pedirPreguntaVidasExtra();
        } else {
            cargarNivel(nivel, false);
        }
    }

    function colision(a, b) {
        return a.x < b.x + b.w &&
               a.x + a.w > b.x &&
               a.y < b.y + b.h &&
               a.y + a.h > b.y;
    }

    function actualizar() {
        if (terminado) return;
        if (typeof ESTADO !== 'undefined' && ESTADO.juegoActual && ESTADO.juegoActual !== 'mario') {
            detenerBucleMario();
            return;
        }

        if (estaPausado()) {
            dibujar();
            loopMarioId = requestAnimationFrame(actualizar);
            return;
        }

        frameAnim++;
        if (disparoCooldown > 0) disparoCooldown--;
        if (invulnerableFrames > 0) invulnerableFrames--;

        cubos.forEach(c => {
            if (c.rebote > 0) c.rebote--;
        });

        chispas.forEach((p, idx) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.22;
            p.vida--;
            if (p.vida <= 0) chispas.splice(idx, 1);
        });

        if (!nivelCompletadoAnim) {
            const vel = 4.8;
            const derActiva = teclaActiva('ArrowRight') || teclaActiva('KeyD');
            const izqActiva = teclaActiva('ArrowLeft') || teclaActiva('KeyA');
            const saltarActivo = teclaActiva('Space') || teclaActiva('ArrowUp') || teclaActiva('KeyW');

            if (derActiva) {
                player.vx = vel;
                player.dir = 1;
            } else if (izqActiva) {
                player.vx = -vel;
                player.dir = -1;
            } else {
                player.vx = 0;
            }

            if (saltarActivo && player.enSuelo) {
                player.vy = -12.6;
                player.enSuelo = false;
            }
        } else {
            player.vx = 2.2;
            player.dir = 1;
        }

        player.vy += 0.56;
        player.x += player.vx;
        player.x = Math.max(10, Math.min(player.x, castilloX + 55));

        const prevY = player.y;
        player.y += player.vy;
        player.enSuelo = false;

        if (player.y + player.h >= SUELO_Y) {
            player.y = SUELO_Y - player.h;
            player.vy = 0;
            player.enSuelo = true;
        }

        plataformas.forEach(pl => {
            const dentroX = player.x + player.w > pl.x + 4 && player.x < pl.x + pl.w - 4;
            if (dentroX && player.vy >= 0 && prevY + player.h <= pl.y + 10 && player.y + player.h >= pl.y) {
                player.y = pl.y - player.h;
                player.vy = 0;
                player.enSuelo = true;
            }
        });

        tubos.forEach(tb => {
            const dentroX = player.x + player.w > tb.x && player.x < tb.x + tb.w;
            if (dentroX) {
                if (player.vy >= 0 && prevY + player.h <= tb.y + 12 && player.y + player.h >= tb.y) {
                    player.y = tb.y - player.h;
                    player.vy = 0;
                    player.enSuelo = true;
                } else if (player.y + player.h > tb.y + 10) {
                    if (player.vx > 0) player.x = tb.x - player.w;
                    if (player.vx < 0) player.x = tb.x + tb.w;
                }
            }

            if (tb.viva && !nivelCompletadoAnim) {
                tb.plantaY += tb.dir * (0.85 + nivel * 0.12);
                if (tb.plantaY < tb.y - 38 || tb.plantaY > tb.y + 4) {
                    tb.dir *= -1;
                }
                const plantaBox = { x: tb.x + 12, y: tb.plantaY, w: 32, h: 34 };
                if (colision(player, plantaBox)) {
                    recibirImpactoEnemigo();
                }

                if (tb.lanzaFuego && Math.abs(tb.x - player.x) < 520) {
                    tb.cdFuego--;
                    if (tb.cdFuego <= 0) {
                        tb.cdFuego = 115;
                        const dirX = player.x < tb.x ? -1 : 1;
                        proyectilesEnemigos.push({
                            tipo: 'fuego',
                            x: tb.x + tb.w / 2,
                            y: tb.plantaY + 10,
                            w: 16,
                            h: 16,
                            vx: dirX * 3.8,
                            vy: -1.6,
                            rot: 0
                        });
                    }
                }
            }
        });

        cubos.forEach(c => {
            if (!c.usada && !nivelCompletadoAnim) {
                const golpeaDesdeAbajo =
                    player.x + player.w > c.x + 4 &&
                    player.x < c.x + c.w - 4 &&
                    player.vy < 0 &&
                    prevY >= c.y + c.h - 6 &&
                    player.y <= c.y + c.h;

                if (golpeaDesdeAbajo) {
                    c.usada = true;
                    c.rebote = 10;
                    player.vy = 2.2;
                    lanzarPreguntaDesdeBD((correcta) => {
                        if (correcta) {
                            buenas++;
                        } else {
                            malas++;
                        }
                        actualizarHUDMario();

                        itemsPoder.push({
                            x: c.x + 4,
                            y: c.y - 34,
                            w: 28,
                            h: 28,
                            vy: -2.4,
                            daFuego: correcta
                        });
                    }, false);
                }
            }
        });

        itemsPoder.forEach((it, idx) => {
            it.vy += 0.25;
            it.y += it.vy;
            if (it.y + it.h >= SUELO_Y) {
                it.y = SUELO_Y - it.h;
                it.vy = 0;
            }
            if (colision(player, it)) {
                ajustarTamanoJugador(true);
                if (it.daFuego) {
                    player.tieneFuego = true;
                    fuegoRestante = DURACION_FUEGO_SEG;
                    crearParticulas(it.x + 14, it.y + 14, '#ff5400', 12);
                } else {
                    crearParticulas(it.x + 14, it.y + 14, '#e63946', 10);
                }
                actualizarHUDMario();
                itemsPoder.splice(idx, 1);
            }
        });

        monedas.forEach(m => {
            if (!m.tomada) {
                const dx = (player.x + player.w / 2) - m.x;
                const dy = (player.y + player.h / 2) - m.y;
                if (Math.hypot(dx, dy) < m.r + 20) {
                    m.tomada = true;
                    if (typeof ESTADO !== 'undefined') ESTADO.aciertos++;
                    if (typeof actualizarHUD === 'function') actualizarHUD();
                    crearParticulas(m.x, m.y, '#ffd166', 6);
                }
            }
        });

        voladores.forEach((v, vIdx) => {
            if (nivelCompletadoAnim) return;
            v.x += v.vx;
            if (v.x < v.minX || v.x + v.w > v.maxX) {
                v.vx *= -1;
            }
            v.y = v.baseY + Math.sin(frameAnim * 0.06 + v.fase) * 18;

            v.cd--;
            if (v.cd <= 0 && Math.abs(v.x - player.x) < 540) {
                v.cd = 85;
                const dirMartillo = player.x < v.x ? -1 : 1;
                proyectilesEnemigos.push({
                    tipo: 'martillo',
                    x: v.x + v.w / 2 - 8,
                    y: v.y + v.h,
                    w: 16,
                    h: 16,
                    vx: dirMartillo * 3.5,
                    vy: -5.2,
                    rot: 0
                });
            }

            if (colision(player, v)) {
                const pisaEncima = player.vy > 0 && prevY + player.h <= v.y + 14;
                if (pisaEncima) {
                    crearParticulas(v.x + v.w / 2, v.y + v.h / 2, '#9b5de5', 12);
                    voladores.splice(vIdx, 1);
                    player.vy = -9.5;
                } else {
                    recibirImpactoEnemigo();
                }
            }
        });

        proyectilesEnemigos.forEach((pr, pIdx) => {
            pr.x += pr.vx;
            pr.y += pr.vy;
            if (pr.tipo === 'martillo') {
                pr.vy += 0.24;
                pr.rot += 0.28;
            } else {
                pr.vy += 0.04;
            }

            if (!nivelCompletadoAnim && colision(player, pr)) {
                proyectilesEnemigos.splice(pIdx, 1);
                recibirImpactoEnemigo();
                return;
            }

            if (pr.y > SUELO_Y + 20 || pr.x < 0 || pr.x > largoNivel) {
                proyectilesEnemigos.splice(pIdx, 1);
            }
        });

        bolasFuego.forEach((b, bIdx) => {
            b.x += b.vx;
            b.y += b.vy;
            b.vy += 0.48;

            if (b.y + b.r >= SUELO_Y) {
                b.y = SUELO_Y - b.r;
                b.vy = -6.5;
                b.rebotes++;
            }

            tortugas.forEach((t, tIdx) => {
                if (colision({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, t)) {
                    crearParticulas(t.x + t.w / 2, t.y + t.h / 2, '#52b788', 10);
                    tortugas.splice(tIdx, 1);
                    b.borrar = true;
                }
            });

            tubos.forEach(tb => {
                const plantaBox = { x: tb.x + 12, y: tb.plantaY, w: 32, h: 34 };
                if (tb.viva && colision({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, plantaBox)) {
                    crearParticulas(plantaBox.x + 16, plantaBox.y + 16, '#e63946', 10);
                    tb.viva = false;
                    b.borrar = true;
                }
            });

            voladores.forEach((v, vIdx) => {
                if (colision({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, v)) {
                    crearParticulas(v.x + v.w / 2, v.y + v.h / 2, '#9b5de5', 12);
                    voladores.splice(vIdx, 1);
                    b.borrar = true;
                }
            });

            if (b.borrar || b.rebotes > 5 || b.x < camaraX - 60 || b.x > camaraX + canvas.width + 60) {
                bolasFuego.splice(bIdx, 1);
            }
        });

        tortugas.forEach((t, idx) => {
            if (!nivelCompletadoAnim) {
                t.x += t.vx;
                if (t.x < t.minX || t.x + t.w > t.maxX) {
                    t.vx *= -1;
                }

                if (colision(player, t)) {
                    const pisaEncima = player.vy > 0 && prevY + player.h <= t.y + 14;
                    if (pisaEncima) {
                        tortugas.splice(idx, 1);
                        player.vy = -9.2;
                        crearParticulas(t.x + t.w / 2, t.y + t.h / 2, '#52b788', 10);
                    } else {
                        recibirImpactoEnemigo();
                    }
                }
            }
        });

        if (!nivelCompletadoAnim && player.x + player.w >= castilloX + 42) {
            nivelCompletadoAnim = true;
            crearParticulas(castilloX + 55, SUELO_Y - 40, '#ffd166', 16);
            setTimeout(() => {
                if (nivel < TOTAL_NIVELES) {
                    nivel++;
                    cargarNivel(nivel, true);
                } else {
                    cerrarMarioYFinalizar(`¡Conquistaste el castillo final! Score: ✅ ${buenas} buenas / ❌ ${malas} malas.`);
                }
            }, 650);
        }

        const objetivoCamara = player.x - canvas.width * 0.35;
        camaraX += (Math.max(0, Math.min(objetivoCamara, largoNivel - canvas.width)) - camaraX) * 0.14;

        dibujar();
        loopMarioId = requestAnimationFrame(actualizar);
    }

    function dibujarFondoEstable() {
        const grad = ctx.createLinearGradient(0, 0, 0, SUELO_Y);
        if (nivel === 1) {
            grad.addColorStop(0, '#4ea8de');
            grad.addColorStop(1, '#caf0f8');
        } else if (nivel === 2) {
            grad.addColorStop(0, '#3a0ca3');
            grad.addColorStop(1, '#ff70a6');
        } else {
            grad.addColorStop(0, '#1d2d44');
            grad.addColorStop(1, '#f4a261');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = nivel === 3 ? '#fff3b0' : '#ffd166';
        ctx.beginPath();
        ctx.arc(760, 78, 30, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, canvas.width, SUELO_Y);
        ctx.clip();

        ctx.fillStyle = nivel === 1 ? '#52b788' : (nivel === 2 ? '#7209b7' : '#3e5c76');
        const anchoMont = 280;
        const offsetMont = -(camaraX * 0.25) % anchoMont;
        for (let x = offsetMont - anchoMont; x < canvas.width + anchoMont; x += anchoMont) {
            ctx.beginPath();
            ctx.moveTo(x, SUELO_Y);
            ctx.lineTo(x + anchoMont * 0.5, SUELO_Y - 125);
            ctx.lineTo(x + anchoMont, SUELO_Y);
            ctx.closePath();
            ctx.fill();
        }

        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        const anchoNube = 340;
        const offsetNube = -(camaraX * 0.4) % anchoNube;
        for (let x = offsetNube - anchoNube; x < canvas.width + anchoNube; x += anchoNube) {
            const ny = 68;
            ctx.beginPath();
            ctx.arc(x + 40, ny, 20, 0, Math.PI * 2);
            ctx.arc(x + 62, ny - 6, 25, 0, Math.PI * 2);
            ctx.arc(x + 85, ny, 19, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function dibujarCastillo(x) {
        const baseY = SUELO_Y;
        const w = 128;
        const h = 145;

        ctx.fillStyle = '#adb5bd';
        ctx.strokeStyle = '#1d2d44';
        ctx.lineWidth = 3;
        ctx.fillRect(x, baseY - h, w, h);
        ctx.strokeRect(x, baseY - h, w, h);

        ctx.fillRect(x + 28, baseY - h - 42, 72, 42);
        ctx.strokeRect(x + 28, baseY - h - 42, 72, 42);

        for (let ax = x; ax <= x + w - 18; ax += 26) {
            ctx.fillStyle = '#ced4da';
            ctx.fillRect(ax, baseY - h - 14, 16, 14);
            ctx.strokeRect(ax, baseY - h - 14, 16, 14);
        }

        ctx.fillStyle = '#ffd166';
        ctx.fillRect(x + 62, baseY - h - 82, 5, 40);
        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.moveTo(x + 67, baseY - h - 80);
        ctx.lineTo(x + 104, baseY - h - 68);
        ctx.lineTo(x + 67, baseY - h - 56);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#3d2c2e';
        ctx.beginPath();
        ctx.roundRect(x + 42, baseY - 58, 44, 58, [22, 22, 0, 0]);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1d2d44';
        ctx.fillRect(x + 54, baseY - h - 26, 18, 18);
    }

    function dibujarMarioPersonaje() {
        if (invulnerableFrames > 0 && frameAnim % 6 < 3) return;

        const { x, y, w, h, dir, tieneFuego, vx } = player;
        const paso = vx !== 0 ? Math.sin(frameAnim * 0.35) * 4 : 0;

        ctx.fillStyle = tieneFuego ? '#e63946' : '#1d4ed8';
        ctx.fillRect(x + 5, y + h - 12 + paso, 10, 12);
        ctx.fillRect(x + w - 15, y + h - 12 - paso, 10, 12);

        ctx.fillStyle = tieneFuego ? '#ffffff' : '#e63946';
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 12, w - 6, h - 22, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = tieneFuego ? '#e63946' : '#2563eb';
        ctx.fillRect(x + 8, y + 14, 5, 10);
        ctx.fillRect(x + w - 13, y + 14, 5, 10);

        ctx.fillStyle = '#ffcdb2';
        ctx.beginPath();
        ctx.arc(x + w / 2, y + 11, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = tieneFuego ? '#ff5400' : '#d90429';
        ctx.beginPath();
        ctx.arc(x + w / 2, y + 8, 10, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(dir > 0 ? x + 4 : x + 2, y + 6, w - 6, 4);

        const ox = dir > 0 ? x + w - 11 : x + 9;
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(ox, y + 11, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(ox - 5, y + 15, 9, 2.5);
    }

    function dibujar() {
        dibujarFondoEstable();

        ctx.save();
        ctx.translate(-Math.round(camaraX), 0);

        for (let bx = 140; bx < largoNivel - 250; bx += 360) {
            ctx.fillStyle = '#40916c';
            ctx.beginPath();
            ctx.arc(bx, SUELO_Y, 22, Math.PI, 0);
            ctx.arc(bx + 22, SUELO_Y, 28, Math.PI, 0);
            ctx.arc(bx + 44, SUELO_Y, 20, Math.PI, 0);
            ctx.fill();
        }

        const inicioTile = Math.floor(camaraX / 36) * 36;
        const finTile = Math.min(largoNivel, camaraX + canvas.width + 36);
        for (let x = inicioTile; x < finTile; x += 36) {
            ctx.fillStyle = '#c84c0c';
            ctx.fillRect(x, SUELO_Y, 35, 25);
            ctx.strokeStyle = '#7c2d12';
            ctx.strokeRect(x, SUELO_Y, 35, 25);
            ctx.fillStyle = '#9a3412';
            ctx.fillRect(x, SUELO_Y + 25, 35, canvas.height - SUELO_Y - 25);
        }

        dibujarCastillo(castilloX);

        plataformas.forEach(pl => {
            for (let lx = pl.x; lx < pl.x + pl.w; lx += 36) {
                ctx.fillStyle = '#c84c0c';
                ctx.strokeStyle = '#111827';
                ctx.lineWidth = 2;
                ctx.fillRect(lx, pl.y, 36, pl.h);
                ctx.strokeRect(lx, pl.y, 36, pl.h);
            }
        });

        monedas.forEach(m => {
            if (!m.tomada) {
                const anchoOval = Math.max(3, Math.abs(Math.cos(frameAnim * 0.12)) * m.r);
                ctx.fillStyle = '#ffd166';
                ctx.strokeStyle = '#b58300';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(m.x, m.y, anchoOval, m.r, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        });

        cubos.forEach(c => {
            const dy = c.rebote > 0 ? -Math.sin((c.rebote / 10) * Math.PI) * 8 : 0;
            ctx.fillStyle = c.usada ? '#94a3b8' : '#f59e0b';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2.5;
            ctx.fillRect(c.x, c.y + dy, c.w, c.h);
            ctx.strokeRect(c.x, c.y + dy, c.w, c.h);
            ctx.fillStyle = '#fffbeb';
            ctx.font = 'bold 20px sans-serif';
            ctx.fillText(c.usada ? '✓' : '?', c.x + 12, c.y + dy + 25);
        });

        itemsPoder.forEach(it => {
            if (it.daFuego) {
                ctx.fillStyle = '#2b9348';
                ctx.fillRect(it.x + 11, it.y + 14, 6, 14);
                ctx.fillStyle = '#ff5400';
                ctx.strokeStyle = '#111827';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(it.x + 14, it.y + 12, 11, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#ffd166';
                ctx.beginPath();
                ctx.arc(it.x + 14, it.y + 12, 5, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = '#fefae0';
                ctx.fillRect(it.x + 8, it.y + 14, 12, 14);
                ctx.fillStyle = '#e63946';
                ctx.strokeStyle = '#111827';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(it.x + 14, it.y + 14, 13, Math.PI, 0);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(it.x + 9, it.y + 8, 3, 0, Math.PI * 2);
                ctx.arc(it.x + 19, it.y + 8, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        tubos.forEach(tb => {
            if (tb.viva) {
                const bocaAbierta = Math.sin(frameAnim * 0.25) > 0;
                ctx.fillStyle = '#2b9348';
                ctx.fillRect(tb.x + 23, tb.plantaY + 12, 10, 22);

                ctx.fillStyle = '#e63946';
                ctx.beginPath();
                ctx.arc(tb.x + 28, tb.plantaY + 10, 15, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(tb.x + 22, tb.plantaY + 5, 4, 0, Math.PI * 2);
                ctx.arc(tb.x + 33, tb.plantaY + 12, 4, 0, Math.PI * 2);
                ctx.fill();

                if (bocaAbierta) {
                    ctx.fillStyle = '#111827';
                    ctx.fillRect(tb.x + 22, tb.plantaY + 8, 12, 5);
                }
            }

            ctx.fillStyle = '#2ec4b6';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 3;
            ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
            ctx.strokeRect(tb.x, tb.y, tb.w, tb.h);
            ctx.fillStyle = '#38d9c0';
            ctx.fillRect(tb.x - 4, tb.y, tb.w + 8, 18);
            ctx.strokeRect(tb.x - 4, tb.y, tb.w + 8, 18);
        });

        voladores.forEach(v => {
            const aleteo = Math.sin(frameAnim * 0.35 + v.fase) * 8;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(v.x + 6, v.y + 8 + aleteo * 0.4, 9, 5, -0.3, 0, Math.PI * 2);
            ctx.ellipse(v.x + v.w - 6, v.y + 8 - aleteo * 0.4, 9, 5, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#9b5de5';
            ctx.beginPath();
            ctx.roundRect(v.x + 4, v.y + 6, v.w - 8, v.h - 6, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#ffd166';
            ctx.beginPath();
            ctx.arc(v.x + 14, v.y + 16, 3.5, 0, Math.PI * 2);
            ctx.arc(v.x + 28, v.y + 16, 3.5, 0, Math.PI * 2);
            ctx.fill();
        });

        proyectilesEnemigos.forEach(pr => {
            if (pr.tipo === 'fuego') {
                ctx.fillStyle = '#ff5400';
                ctx.beginPath();
                ctx.arc(pr.x + pr.w / 2, pr.y + pr.h / 2, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ffd166';
                ctx.beginPath();
                ctx.arc(pr.x + pr.w / 2, pr.y + pr.h / 2, 4, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.save();
                ctx.translate(pr.x + pr.w / 2, pr.y + pr.h / 2);
                ctx.rotate(pr.rot);
                ctx.fillStyle = '#d4a373';
                ctx.fillRect(-2, -6, 4, 16);
                ctx.fillStyle = '#6c757d';
                ctx.strokeStyle = '#111827';
                ctx.lineWidth = 2;
                ctx.fillRect(-8, -9, 16, 8);
                ctx.strokeRect(-8, -9, 16, 8);
                ctx.restore();
            }
        });

        bolasFuego.forEach(b => {
            ctx.fillStyle = '#ff5400';
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffd166';
            ctx.beginPath();
            ctx.arc(b.x + Math.cos(frameAnim * 0.5) * 3, b.y + Math.sin(frameAnim * 0.5) * 3, 4, 0, Math.PI * 2);
            ctx.fill();
        });

        tortugas.forEach(t => {
            const pata = Math.sin(frameAnim * 0.25) * 3;
            ctx.fillStyle = '#80ed99';
            ctx.fillRect(t.x + 4, t.y + t.h - 6 + pata, 7, 7);
            ctx.fillRect(t.x + t.w - 11, t.y + t.h - 6 - pata, 7, 7);

            ctx.fillStyle = '#80ed99';
            ctx.beginPath();
            ctx.arc(t.vx < 0 ? t.x + 4 : t.x + t.w - 4, t.y + 12, 8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = t.tipo === 'rapida' ? '#e63946' : '#2b9348';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(t.x + t.w / 2, t.y + 16, 15, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(t.vx < 0 ? t.x + 3 : t.x + t.w - 3, t.y + 10, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(t.vx < 0 ? t.x + 2 : t.x + t.w - 2, t.y + 10, 1.8, 0, Math.PI * 2);
            ctx.fill();
        });

        chispas.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
        });

        if (!nivelCompletadoAnim) {
            dibujarMarioPersonaje();
        }

        ctx.restore();

        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(14, 12, 265, 34, 10);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(`✅ Buenas: ${buenas}   |   ❌ Malas: ${malas}`, 24, 34);

        const pct = Math.max(0, Math.min(1, (player.x - 60) / (castilloX - 60)));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.beginPath();
        ctx.roundRect(640, 14, 240, 18, 8);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(642, 16, pct * 236, 14, 6);
        ctx.fill();
    }

    cargarNivel(nivel, false);
    actualizar();
}