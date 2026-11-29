function iniciarKart(canvas) {
    const ctx = canvas.getContext('2d');
    const tituloEl = document.getElementById('titulo-juego-activo');
    const hudExtraEl = document.getElementById('hud-extra');

    if (tituloEl) tituloEl.textContent = '🏎️ Tonchez Kart Mode 7';
    if (typeof refrescarVisibilidadPad === 'function') refrescarVisibilidadPad();

    const TOTAL_PISTAS = 3;
    const VUELTAS_META = 2;
    const TECLAS_DIR = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'ShiftLeft'];

    const HORIZON_Y = 148;
    const FOV = 240;
    const CAM_HEIGHT = 82;

    let pistaActual = 1;
    let frame = 0;
    let terminado = false;
    let transicionPista = false;
    let loopKartId = null;
    let enPregunta = false;

    let buenas = 0;
    let malas = 0;
    let monedas = 0;
    let turboTimer = 0;
    let turboPlusActivo = false;
    let teclas = {};

    let waypoints = [];
    let tramoLengths = [];
    let totalLongitud = 1;
    let anchoPista = 260;

    let jugador = null;
    let bots = [];
    let monedasPista = [];
    let tubosPista = [];
    let cajasPregunta = [];
    let particulas = [];

    const bancosPreguntasKart = [
        {
            materia: 'MATEMÁTICAS',
            pregunta: '¿Cuánto es 9 × 7?',
            opcionA: '63',
            opcionB: '56',
            correcta: 'A'
        },
        {
            materia: 'TICs',
            pregunta: '¿Qué protocolo asigna direcciones IP automáticamente en una red?',
            opcionA: 'DHCP',
            opcionB: 'FTP',
            correcta: 'A'
        },
        {
            materia: 'LÓGICA',
            pregunta: 'Si un kart avanza 120m en 6s, ¿cuál es su rapidez?',
            opcionA: '20 m/s',
            opcionB: '15 m/s',
            correcta: 'A'
        },
        {
            materia: 'REDES',
            pregunta: '¿En qué capa del modelo OSI opera un router tradicional?',
            opcionA: 'Capa 3 (Red)',
            opcionB: 'Capa 1 (Física)',
            correcta: 'A'
        },
        {
            materia: 'BASES DE DATOS',
            pregunta: '¿Qué comando SQL se usa para consultar registros?',
            opcionA: 'SELECT',
            opcionB: 'ERASE',
            correcta: 'A'
        },
        {
            materia: 'MATEMÁTICAS',
            pregunta: '¿Cuál es la raíz cuadrada de 144?',
            opcionA: '12',
            opcionB: '14',
            correcta: 'A'
        }
    ];

    const configPistas = {
        1: {
            nombre: 'Circuito Colinas',
            cieloTop: '#38bdf8',
            cieloBottom: '#fef9c3',
            montana: '#16a34a',
            seto: '#15803d',
            pasto1: '#22c55e',
            pasto2: '#16a34a',
            asfalto1: '#4b5563',
            asfalto2: '#3f4652',
            piano1: '#dc2626',
            piano2: '#f8fafc',
            ancho: 270,
            puntos: [
                { x: 0, y: 0 },
                { x: 750, y: 0 },
                { x: 1150, y: 260 },
                { x: 980, y: 650 },
                { x: 520, y: 780 },
                { x: 120, y: 590 },
                { x: -180, y: 310 }
            ]
        },
        2: {
            nombre: 'Valle Dorado',
            cieloTop: '#0284c7',
            cieloBottom: '#fde68a',
            montana: '#ca8a04',
            seto: '#65a30d',
            pasto1: '#84cc16',
            pasto2: '#65a30d',
            asfalto1: '#475569',
            asfalto2: '#334155',
            piano1: '#ea580c',
            piano2: '#fef08a',
            ancho: 250,
            puntos: [
                { x: 0, y: 0 },
                { x: 820, y: 0 },
                { x: 1280, y: 220 },
                { x: 1050, y: 520 },
                { x: 640, y: 540 },
                { x: 880, y: 860 },
                { x: 220, y: 890 },
                { x: -220, y: 520 }
            ]
        },
        3: {
            nombre: 'Copa Estelar',
            cieloTop: '#1e1b4b',
            cieloBottom: '#f472b6',
            montana: '#059669',
            seto: '#047857',
            pasto1: '#10b981',
            pasto2: '#059669',
            asfalto1: '#374151',
            asfalto2: '#1f2937',
            piano1: '#e11d48',
            piano2: '#fde047',
            ancho: 240,
            puntos: [
                { x: 0, y: 0 },
                { x: 900, y: 0 },
                { x: 1320, y: 280 },
                { x: 840, y: 480 },
                { x: 1240, y: 760 },
                { x: 760, y: 980 },
                { x: 140, y: 840 },
                { x: -240, y: 420 }
            ]
        }
    };

    function estaPausado() {
        return Boolean((typeof ESTADO !== 'undefined' && ESTADO.pausado) || enPregunta);
    }

    function teclaActiva(codigo) {
        return Boolean(teclas[codigo] || (window.PAD_MOVIL && PAD_MOVIL.teclas && PAD_MOVIL.teclas[codigo]));
    }

    function formatearTiempoArcade(framesTotal) {
        const centesimas = Math.floor((framesTotal / 60) * 100);
        const mins = Math.floor(centesimas / 6000);
        const segs = Math.floor((centesimas % 6000) / 100);
        const cent = centesimas % 100;
        const mm = String(mins).padStart(2, '0');
        const ss = String(segs).padStart(2, '0');
        const cc = String(cent).padStart(2, '0');
        return `${mm}'${ss}"${cc}`;
    }

    function calcularPosicionJugador() {
        if (!jugador) return 1;
        let adelante = 0;
        bots.forEach((b) => {
            if (b.progresoTotal > jugador.progresoTotal) {
                adelante++;
            }
        });
        return adelante + 1;
    }

    function actualizarHUDKart() {
        if (!hudExtraEl) return;
        const pos = calcularPosicionJugador();
        const estadoTurbo = turboTimer > 0
            ? (turboPlusActivo ? '⭐ TURBO+' : '⚡ TURBO')
            : '1P';
        hudExtraEl.textContent =
            `🏁 Pista ${pistaActual}/${TOTAL_PISTAS} • Vuelta ${Math.min(VUELTAS_META, jugador ? jugador.vuelta : 1)}/${VUELTAS_META} • #${pos}/6 • 🪙${monedas} • ${estadoTurbo}`;
    }

    function activarTurbo(esPlus = false) {
        if (terminado || transicionPista) return;
        turboPlusActivo = Boolean(esPlus);
        turboTimer = esPlus ? 120 : 75;
        if (jugador) {
            jugador.vel = Math.max(jugador.vel, esPlus ? 11.5 : 9.4);
        }
        actualizarHUDKart();
    }
    window._kartTurbo = () => activarTurbo(turboPlusActivo);
    window._kartAcelerar = () => {
        teclas['ArrowUp'] = true;
        if (window.PAD_MOVIL && window.PAD_MOVIL.teclas) {
            window.PAD_MOVIL.teclas['ArrowUp'] = true;
        }
    };

    function dispararPreguntaKart(callbackResultado) {
        enPregunta = true;
        teclas['ArrowUp'] = false;
        if (window.PAD_MOVIL && window.PAD_MOVIL.teclas) {
            window.PAD_MOVIL.teclas['ArrowUp'] = false;
        }

        const finalizarConResultado = (esCorrecta) => {
            enPregunta = false;
            callbackResultado(Boolean(esCorrecta));
        };

        if (typeof lanzarPreguntaPoder === 'function') {
            lanzarPreguntaPoder(finalizarConResultado);
            return;
        }

        const modal = document.getElementById('modal-pregunta');
        const pregTexto = document.getElementById('preg-texto');
        const pregMateria = document.getElementById('preg-materia');
        const btnA = document.getElementById('btn-op-a');
        const btnB = document.getElementById('btn-op-b');

        const elegida = typeof elegirPreguntaSinRepetir === 'function'
            ? elegirPreguntaSinRepetir(bancosPreguntasKart)
            : bancosPreguntasKart[Math.floor(Math.random() * bancosPreguntasKart.length)];

        if (modal && pregTexto && btnA && btnB && elegida) {
            if (pregMateria) pregMateria.textContent = elegida.materia || 'RETO KART';
            pregTexto.textContent = elegida.pregunta;
            btnA.textContent = elegida.opcionA;
            btnB.textContent = elegida.opcionB;
            modal.classList.add('activa');

            const limpiarYResolver = (opcionMarcada) => {
                btnA.onclick = null;
                btnB.onclick = null;
                modal.classList.remove('activa');
                finalizarConResultado(opcionMarcada === elegida.correcta);
            };

            btnA.onclick = () => limpiarYResolver('A');
            btnB.onclick = () => limpiarYResolver('B');
            return;
        }

        finalizarConResultado(true);
    }

    function construirPista(num) {
        transicionPista = false;
        enPregunta = false;
        turboTimer = 0;
        turboPlusActivo = false;
        particulas = [];

        const cfg = configPistas[num] || configPistas[1];
        waypoints = cfg.puntos.map(p => ({ x: p.x, y: p.y }));
        anchoPista = cfg.ancho;

        tramoLengths = [];
        totalLongitud = 0;
        for (let i = 0; i < waypoints.length; i++) {
            const a = waypoints[i];
            const b = waypoints[(i + 1) % waypoints.length];
            const len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
            tramoLengths.push(len);
            totalLongitud += len;
        }

        const inicio = waypoints[0];
        const sig = waypoints[1] || { x: inicio.x + 100, y: inicio.y };
        const anguloInicial = Math.atan2(sig.y - inicio.y, sig.x - inicio.x);

        jugador = {
            x: inicio.x,
            y: inicio.y - 24,
            vel: 0,
            angulo: anguloInicial,
            wpIndex: 1,
            checkpoint: false,
            vuelta: 1,
            progresoTotal: 0
        };

        const coloresBots = ['#2563eb', '#eab308', '#16a34a', '#9333ea', '#f97316'];
        const velBaseBot = num === 1 ? 6.1 : (num === 2 ? 6.7 : 7.3);

        bots = coloresBots.map((col, idx) => {
            const lateral = ((idx % 3) - 1) * 42;
            const atras = Math.floor(idx / 3) * 48;
            return {
                nombre: `Rival ${idx + 1}`,
                x: inicio.x - Math.cos(anguloInicial) * atras,
                y: inicio.y + 24 + lateral * 0.4,
                vel: velBaseBot + (idx % 2) * 0.35,
                velBase: velBaseBot + (idx % 2) * 0.35,
                angulo: anguloInicial,
                color: col,
                wpIndex: 1,
                checkpoint: false,
                vuelta: 1,
                progresoTotal: 0
            };
        });

        // Colocar monedas doradas a lo largo de la pista (estilo clásico)
        monedasPista = [];
        for (let i = 0; i < waypoints.length; i++) {
            const a = waypoints[i];
            const b = waypoints[(i + 1) % waypoints.length];
            for (const frac of [0.35, 0.7]) {
                monedasPista.push({
                    x: a.x + (b.x - a.x) * frac + ((i % 2 === 0) ? -28 : 28),
                    y: a.y + (b.y - a.y) * frac + ((i % 2 === 0) ? 24 : -24),
                    activa: true,
                    respawn: 0
                });
            }
        }

        // Colocar cajas de pregunta [?] sobre el trazado
        cajasPregunta = [];
        for (let i = 1; i < waypoints.length; i += 2) {
            const a = waypoints[i];
            const b = waypoints[(i + 1) % waypoints.length];
            cajasPregunta.push({
                x: (a.x + b.x) * 0.5,
                y: (a.y + b.y) * 0.5,
                activa: true,
                respawn: 0
            });
        }

        // Tubos verdes clásicos en los bordes de la pista
        tubosPista = [];
        for (let i = 0; i < waypoints.length; i++) {
            const a = waypoints[i];
            const b = waypoints[(i + 1) % waypoints.length];
            const ang = Math.atan2(b.y - a.y, b.x - a.x);
            const perpX = -Math.sin(ang);
            const perpY = Math.cos(ang);
            const lado = (i % 2 === 0) ? 1 : -1;
            const distBorde = anchoPista * 0.68 * lado;
            tubosPista.push({
                x: (a.x + b.x) * 0.5 + perpX * distBorde,
                y: (a.y + b.y) * 0.5 + perpY * distBorde
            });
        }

        actualizarHUDKart();
    }

    function distanciaSegmento(px, py, ax, ay, bx, by) {
        const vx = bx - ax;
        const vy = by - ay;
        const wx = px - ax;
        const wy = py - ay;
        const lenSq = vx * vx + vy * vy;
        let t = lenSq > 0 ? (wx * vx + wy * vy) / lenSq : 0;
        t = Math.max(0, Math.min(1, t));
        const cx = ax + t * vx;
        const cy = ay + t * vy;
        return Math.hypot(px - cx, py - cy);
    }

    function estaSobreAsfalto(x, y) {
        if (waypoints.length < 2) return true;
        for (let i = 0; i < waypoints.length; i++) {
            const a = waypoints[i];
            const b = waypoints[(i + 1) % waypoints.length];
            if (distanciaSegmento(x, y, a.x, a.y, b.x, b.y) <= anchoPista * 0.52) {
                return true;
            }
        }
        return false;
    }

    function crearParticulas(x, y, color, cantidad = 8) {
        for (let i = 0; i < cantidad; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1 + Math.random() * 2.6;
            particulas.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                vida: 18 + Math.floor(Math.random() * 10),
                color
            });
        }
    }

    function actualizarProgreso(entidad) {
        const wp = waypoints[entidad.wpIndex % waypoints.length];
        const dist = Math.hypot(wp.x - entidad.x, wp.y - entidad.y);
        if (dist < anchoPista * 0.78) {
            if (entidad.wpIndex >= Math.floor(waypoints.length / 2)) {
                entidad.checkpoint = true;
            }
            const anteriorWp = entidad.wpIndex;
            entidad.wpIndex = (entidad.wpIndex + 1) % waypoints.length;

            if (anteriorWp === waypoints.length - 1 && entidad.wpIndex === 0 && entidad.checkpoint) {
                entidad.vuelta++;
                entidad.checkpoint = false;
                if (entidad === jugador) {
                    crearParticulas(jugador.x, jugador.y, '#fde047', 16);
                    if (jugador.vuelta > VUELTAS_META && !transicionPista) {
                        transicionPista = true;
                        const posFinal = calcularPosicionJugador();
                        setTimeout(() => {
                            if (pistaActual < TOTAL_PISTAS) {
                                pistaActual++;
                                construirPista(pistaActual);
                            } else {
                                finalizarCarrera(`🏁 ¡Completaste las 3 pistas Mode 7! Puesto: #${posFinal}/6 • 🪙${monedas} • ✅${buenas} / ❌${malas}`);
                            }
                        }, 550);
                    }
                }
            }
        }
        entidad.progresoTotal =
            (entidad.vuelta - 1) * waypoints.length + entidad.wpIndex + (1 - Math.min(1, dist / 260));
    }

    function finalizarCarrera(mensaje) {
        if (terminado) return;
        terminado = true;
        window._kartTurbo = null;
        window._kartAcelerar = null;
        if (loopKartId) cancelAnimationFrame(loopKartId);
        if (typeof finalizarPartida === 'function') {
            finalizarPartida(mensaje);
        }
    }

    const handleKeyDown = (e) => {
        if (TECLAS_DIR.includes(e.code)) {
            e.preventDefault();
        }
        teclas[e.code] = true;
        if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') && !estaPausado()) {
            activarTurbo(turboPlusActivo);
        }
    };

    const handleKeyUp = (e) => {
        teclas[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);

    function actualizar() {
        if (terminado) return;
        if (typeof ESTADO !== 'undefined' && ESTADO.juegoActual && ESTADO.juegoActual !== 'kart') {
            if (loopKartId) cancelAnimationFrame(loopKartId);
            return;
        }

        if (estaPausado()) {
            dibujar();
            loopKartId = requestAnimationFrame(actualizar);
            return;
        }

        frame++;

        particulas.forEach((pt, idx) => {
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.vida--;
            if (pt.vida <= 0) particulas.splice(idx, 1);
        });

        if (!transicionPista && jugador) {
            const acelera = teclaActiva('ArrowUp') || teclaActiva('KeyW') || teclaActiva('Space');
            const frena = teclaActiva('ArrowDown') || teclaActiva('KeyS');
            const giraIzq = teclaActiva('ArrowLeft') || teclaActiva('KeyA');
            const giraDer = teclaActiva('ArrowRight') || teclaActiva('KeyD');

            if (turboTimer > 0) {
                turboTimer--;
                if (turboTimer === 0) turboPlusActivo = false;
            }

            const sobrePista = estaSobreAsfalto(jugador.x, jugador.y);
            const velMaxBase = sobrePista ? 8.8 : 4.9;
            const velMaxActual = turboTimer > 0 ? (turboPlusActivo ? 11.8 : 9.8) : velMaxBase;

            if (acelera) {
                jugador.vel = Math.min(velMaxActual, jugador.vel + (turboTimer > 0 ? 0.55 : 0.34));
            } else if (frena) {
                jugador.vel = Math.max(-3.6, jugador.vel - 0.38);
            } else {
                jugador.vel *= 0.94;
                if (Math.abs(jugador.vel) < 0.08) jugador.vel = 0;
            }

            if (Math.abs(jugador.vel) > 0.2) {
                const dirGiro = jugador.vel >= 0 ? 1 : -1;
                const tasaGiro = 0.048 * dirGiro;
                if (giraIzq) jugador.angulo -= tasaGiro;
                if (giraDer) jugador.angulo += tasaGiro;
            }

            jugador.x += Math.cos(jugador.angulo) * jugador.vel;
            jugador.y += Math.sin(jugador.angulo) * jugador.vel;

            // Colisión con tubos verdes
            tubosPista.forEach((tb) => {
                const dx = jugador.x - tb.x;
                const dy = jugador.y - tb.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 0 && dist < 26) {
                    jugador.x = tb.x + (dx / dist) * 27;
                    jugador.y = tb.y + (dy / dist) * 27;
                    jugador.vel *= 0.55;
                }
            });

            actualizarProgreso(jugador);
        }

        // Actualizar rivales
        bots.forEach((b) => {
            if (transicionPista) return;
            const wp = waypoints[b.wpIndex % waypoints.length];
            const osc = Math.sin(frame * 0.025 + b.x * 0.008) * 32;
            const deseado = Math.atan2((wp.y + osc) - b.y, (wp.x + osc) - b.x);

            let diff = deseado - b.angulo;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            b.angulo += Math.max(-0.055, Math.min(0.055, diff));

            b.x += Math.cos(b.angulo) * b.vel;
            b.y += Math.sin(b.angulo) * b.vel;

            if (jugador && Math.hypot(jugador.x - b.x, jugador.y - b.y) < 28) {
                jugador.vel *= 0.85;
            }

            actualizarProgreso(b);
        });

        // Recoger monedas
        monedasPista.forEach((mn) => {
            if (!mn.activa) {
                mn.respawn--;
                if (mn.respawn <= 0) mn.activa = true;
                return;
            }
            if (jugador && Math.hypot(jugador.x - mn.x, jugador.y - mn.y) < 34) {
                mn.activa = false;
                mn.respawn = 240;
                monedas++;
                crearParticulas(mn.x, mn.y, '#facc15', 8);
            }
        });

        // Recoger cajas [?] con preguntas sin repetir
        cajasPregunta.forEach((cj) => {
            if (!cj.activa) {
                cj.respawn--;
                if (cj.respawn <= 0) cj.activa = true;
                return;
            }
            if (jugador && Math.hypot(jugador.x - cj.x, jugador.y - cj.y) < 38) {
                cj.activa = false;
                cj.respawn = 280;
                dispararPreguntaKart((correcta) => {
                    if (correcta) {
                        buenas++;
                        monedas += 2;
                        activarTurbo(true);
                        if (typeof ESTADO !== 'undefined') {
                            ESTADO.aciertos = (ESTADO.aciertos || 0) + 1;
                            if (typeof actualizarHUD === 'function') actualizarHUD();
                        }
                    } else {
                        malas++;
                        activarTurbo(false);
                    }
                    actualizarHUDKart();
                });
            }
        });

        actualizarHUDKart();
        dibujar();
        loopKartId = requestAnimationFrame(actualizar);
    }

    // Proyecta un punto del mundo (x, y) a coordenadas de pantalla en vista Mode 7
    function proyectarMode7(wx, wy) {
        if (!jugador) return null;
        const dx = wx - jugador.x;
        const dy = wy - jugador.y;

        // Forward vector es jugador.angulo; right vector es jugador.angulo + PI/2
        const fwdX = Math.cos(jugador.angulo);
        const fwdY = Math.sin(jugador.angulo);
        const rightX = -fwdY;
        const rightY = fwdX;

        const z = dx * fwdX + dy * fwdY;
        const xCam = dx * rightX + dy * rightY;

        if (z <= 12 || z > 1100) return null;

        const scale = FOV / z;
        const screenX = canvas.width * 0.5 + xCam * scale;
        const screenY = HORIZON_Y + (CAM_HEIGHT * scale);

        return { screenX, screenY, scale, z };
    }

    function dibujarCieloYHorizonte(cfg) {
        const gradCielo = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
        gradCielo.addColorStop(0, cfg.cieloTop);
        gradCielo.addColorStop(1, cfg.cieloBottom);
        ctx.fillStyle = gradCielo;
        ctx.fillRect(0, 0, canvas.width, HORIZON_Y);

        // Montañas desplazándose con el ángulo del jugador
        const offsetHorizonte = ((jugador ? jugador.angulo : 0) * 260) % canvas.width;
        ctx.fillStyle = cfg.montana;
        for (let rep = -1; rep <= 1; rep++) {
            const baseX = rep * canvas.width - (offsetHorizonte % 220);
            for (let mx = baseX - 220; mx < canvas.width + 220; mx += 220) {
                ctx.beginPath();
                ctx.moveTo(mx, HORIZON_Y - 12);
                ctx.lineTo(mx + 110, HORIZON_Y - 68);
                ctx.lineTo(mx + 220, HORIZON_Y - 12);
                ctx.closePath();
                ctx.fill();
            }
        }

        // Franja de setos / árboles en el horizonte
        ctx.fillStyle = cfg.seto;
        ctx.fillRect(0, HORIZON_Y - 16, canvas.width, 16);
    }

    function dibujarSueloMode7(cfg) {
        const fwdX = Math.cos(jugador.angulo);
        const fwdY = Math.sin(jugador.angulo);
        const rightX = -fwdY;
        const rightY = fwdX;

        for (let sy = HORIZON_Y; sy < canvas.height; sy += 2) {
            const row = sy - HORIZON_Y + 1;
            const z = (CAM_HEIGHT * FOV) / row;
            if (z > 1300) continue;

            const halfW = canvas.width * 0.55;
            const leftWorldX = jugador.x + fwdX * z - rightX * (halfW / (FOV / z));
            const leftWorldY = jugador.y + fwdY * z - rightY * (halfW / (FOV / z));
            const rightWorldX = jugador.x + fwdX * z + rightX * (halfW / (FOV / z));
            const rightWorldY = jugador.y + fwdY * z + rightY * (halfW / (FOV / z));

            // Muestreamos a lo largo de la línea horizontal para pintar pasto, piano y asfalto
            const pasos = 45;
            const banda = Math.floor(z / 26) % 2;

            for (let i = 0; i < pasos; i++) {
                const t0 = i / pasos;
                const t1 = (i + 1) / pasos;
                const wx0 = leftWorldX + (rightWorldX - leftWorldX) * t0;
                const wy0 = leftWorldY + (rightWorldY - leftWorldY) * t0;
                const wx1 = leftWorldX + (rightWorldX - leftWorldX) * t1;
                const wy1 = leftWorldY + (rightWorldY - leftWorldY) * t1;

                const sx0 = i * (canvas.width / pasos);
                const sx1 = (i + 1) * (canvas.width / pasos);

                // Distancia mínima al segmento de pista
                let minDist = Infinity;
                for (let s = 0; s < waypoints.length; s++) {
                    const a = waypoints[s];
                    const b = waypoints[(s + 1) % waypoints.length];
                    const d = distanciaSegmento((wx0 + wx1) * 0.5, (wy0 + wy1) * 0.5, a.x, a.y, b.x, b.y);
                    if (d < minDist) minDist = d;
                }

                const medioAncho = anchoPista * 0.5;
                if (minDist <= medioAncho) {
                    ctx.fillStyle = banda === 0 ? cfg.asfalto1 : cfg.asfalto2;
                } else if (minDist <= medioAncho + 22) {
                    const franjaPiano = Math.floor(z / 22 + i * 0.25) % 2;
                    ctx.fillStyle = franjaPiano === 0 ? cfg.piano1 : cfg.piano2;
                } else {
                    ctx.fillStyle = banda === 0 ? cfg.pasto1 : cfg.pasto2;
                }

                ctx.fillRect(sx0, sy, Math.ceil(sx1 - sx0) + 1, 2);
            }
        }
    }

    function dibujarSpritesMode7() {
        const elementos = [];

        tubosPista.forEach((tb) => {
            const p = proyectarMode7(tb.x, tb.y);
            if (p) elementos.push({ tipo: 'tubo', ...p });
        });

        monedasPista.forEach((mn) => {
            if (!mn.activa) return;
            const p = proyectarMode7(mn.x, mn.y);
            if (p) elementos.push({ tipo: 'moneda', ...p });
        });

        cajasPregunta.forEach((cj) => {
            if (!cj.activa) return;
            const p = proyectarMode7(cj.x, cj.y);
            if (p) elementos.push({ tipo: 'caja', ...p });
        });

        bots.forEach((b) => {
            const p = proyectarMode7(b.x, b.y);
            if (p) elementos.push({ tipo: 'bot', color: b.color, ...p });
        });

        // Ordenar de más lejano a más cercano
        elementos.sort((a, b) => b.z - a.z);

        elementos.forEach((el) => {
            const size = Math.max(6, Math.min(84, el.scale * 26));
            if (el.tipo === 'tubo') {
                const h = size * 1.15;
                ctx.fillStyle = '#16a34a';
                ctx.strokeStyle = '#052e16';
                ctx.lineWidth = 2;
                ctx.fillRect(el.screenX - size * 0.45, el.screenY - h, size * 0.9, h);
                ctx.strokeRect(el.screenX - size * 0.45, el.screenY - h, size * 0.9, h);
                ctx.fillStyle = '#22c55e';
                ctx.fillRect(el.screenX - size * 0.52, el.screenY - h, size * 1.04, h * 0.25);
                ctx.strokeRect(el.screenX - size * 0.52, el.screenY - h, size * 1.04, h * 0.25);
            } else if (el.tipo === 'moneda') {
                const w = Math.max(3, size * 0.28 * Math.abs(Math.cos(frame * 0.12)));
                const h = Math.max(6, size * 0.55);
                ctx.fillStyle = '#facc15';
                ctx.strokeStyle = '#854d0e';
                ctx.lineWidth = 1.5;
                ctx.fillRect(el.screenX - w * 0.5, el.screenY - h, w, h);
                ctx.strokeRect(el.screenX - w * 0.5, el.screenY - h, w, h);
            } else if (el.tipo === 'caja') {
                const s = Math.max(8, size * 0.65);
                ctx.fillStyle = '#f59e0b';
                ctx.strokeStyle = '#111827';
                ctx.lineWidth = 2;
                ctx.fillRect(el.screenX - s * 0.5, el.screenY - s, s, s);
                ctx.strokeRect(el.screenX - s * 0.5, el.screenY - s, s, s);
                ctx.fillStyle = '#ffffff';
                ctx.font = `bold ${Math.max(10, Math.floor(s * 0.65))}px sans-serif`;
                ctx.fillText('?', el.screenX - s * 0.18, el.screenY - s * 0.28);
            } else if (el.tipo === 'bot') {
                const w = Math.max(12, size * 1.15);
                const h = Math.max(10, size * 0.85);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(el.screenX - w * 0.55, el.screenY - h * 0.35, w * 0.22, h * 0.4);
                ctx.fillRect(el.screenX + w * 0.33, el.screenY - h * 0.35, w * 0.22, h * 0.4);
                ctx.fillStyle = el.color;
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2;
                ctx.fillRect(el.screenX - w * 0.45, el.screenY - h * 0.7, w * 0.9, h * 0.55);
                ctx.strokeRect(el.screenX - w * 0.45, el.screenY - h * 0.7, w * 0.9, h * 0.55);
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.arc(el.screenX, el.screenY - h * 0.85, Math.max(4, w * 0.22), 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }

    function dibujarKartJugador() {
        const giraIzq = teclaActiva('ArrowLeft') || teclaActiva('KeyA');
        const giraDer = teclaActiva('ArrowRight') || teclaActiva('KeyD');
        const tilt = giraIzq ? -0.07 : (giraDer ? 0.07 : 0);

        const cx = canvas.width * 0.5;
        const cy = canvas.height - 64 + Math.sin(frame * 0.45) * (Math.abs(jugador.vel) * 0.18);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);

        // Estela de turbo si está activo
        if (turboTimer > 0) {
            ctx.fillStyle = turboPlusActivo ? '#fde047' : '#38bdf8';
            ctx.beginPath();
            ctx.arc(-22, 14, 10 + Math.random() * 6, 0, Math.PI * 2);
            ctx.arc(22, 14, 10 + Math.random() * 6, 0, Math.PI * 2);
            ctx.fill();
        }

        // Llantas traseras grandes estilo SNES
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-44, 2, 18, 24);
        ctx.fillRect(26, 2, 18, 24);

        // Carrocería roja del kart
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-30, -10, 60, 28, 8);
        ctx.fill();
        ctx.stroke();

        // Piloto y gorra roja
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(0, -16, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, -20, 13, Math.PI, 0);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    function dibujarHUDClasico() {
        const cfg = configPistas[pistaActual] || configPistas[1];
        const pos = calcularPosicionJugador();

        // Esquina superior derecha: Puesto + Cronómetro estilo SNES
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(canvas.width - 245, 12, 229, 34, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`#${pos}`, canvas.width - 232, 35);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(formatearTiempoArcade(frame), canvas.width - 185, 35);

        // Esquina superior izquierda: Nombre de pista y vuelta
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.beginPath();
        ctx.roundRect(16, 12, 315, 28, 8);
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(
            `${cfg.nombre.toUpperCase()} (${pistaActual}/${TOTAL_PISTAS}) • VUELTA ${Math.min(VUELTAS_META, jugador ? jugador.vuelta : 1)}/${VUELTAS_META}`,
            26,
            31
        );

        // Esquina inferior derecha: Monedas y puesto grande
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.beginPath();
        ctx.roundRect(canvas.width - 165, canvas.height - 54, 149, 42, 8);
        ctx.fill();

        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 15px monospace';
        ctx.fillText(`🪙 x${String(monedas).padStart(2, '0')}`, canvas.width - 152, canvas.height - 28);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(`${pos}°`, canvas.width - 62, canvas.height - 25);
    }

    function dibujar() {
        const cfg = configPistas[pistaActual] || configPistas[1];
        dibujarCieloYHorizonte(cfg);
        dibujarSueloMode7(cfg);
        dibujarSpritesMode7();
        dibujarKartJugador();

        particulas.forEach((pt) => {
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
        });

        dibujarHUDClasico();
    }

    construirPista(pistaActual);
    actualizar();
}