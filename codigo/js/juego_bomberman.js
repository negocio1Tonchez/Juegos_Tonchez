function iniciarBomberman(canvas) {
    const ctx = canvas.getContext('2d');
    const tituloEl = document.getElementById('titulo-juego-activo');
    const barraJuegoEl = document.querySelector('.barra-juego');
    const hudExtraEl = document.getElementById('hud-extra');

    if (tituloEl) {
        tituloEl.textContent = '🎄 Tonchez Bomber Navideño';
        tituloEl.style.setProperty('font-size', '1.35rem', 'important');
        tituloEl.style.setProperty('font-weight', '900', 'important');
        tituloEl.style.setProperty('color', '#f8fafc', 'important');
    }
    if (typeof refrescarVisibilidadPad === 'function') refrescarVisibilidadPad();
    if (typeof reiniciarPreguntasSinRepetir === 'function') {
        reiniciarPreguntasSinRepetir('bomberman');
    }

    const TOTAL_MAPAS = 3;
    const COLS = 15;
    const ROWS = 11;
    const TILE = 40;
    const GRID_W = COLS * TILE; // 600
    const GRID_H = ROWS * TILE; // 440
    const OFFSET_X = Math.floor((canvas.width - GRID_W) / 2); // 150
    const OFFSET_Y = 58;

    // 0: suelo | 1: muro sólido | 2: caja regalo destructible | 3: cubo pregunta [?]
    let mapaActual = 1;
    let grid = [];
    let portal = { x: COLS - 2, y: ROWS - 2, descubierto: false };
    let bombas = [];
    let llamas = [];
    let powerUps = [];
    let enemigos = [];
    let particulas = [];
    let coposNieve = [];

    let rangoExplosion = 1;
    let maxBombas = 2;
    let velJugador = 2.9;
    let bombaPlusActiva = false;
    let buenas = 0;
    let malas = 0;
    let vidas = 3;
    let invulnerable = 0;
    let teclas = {};
    let frame = 0;
    let terminado = false;
    let transicionMapa = false;
    let loopBomberId = null;

    let player = {
        gx: 1,
        gy: 1,
        x: OFFSET_X + TILE + 6,
        y: OFFSET_Y + TILE + 6,
        w: 28,
        h: 28,
        dirX: 0,
        dirY: 1
    };

    const temasNavidad = {
        1: {
            headerBg: 'rgba(15, 23, 42, 0.96)',
            bgTop: '#0f2942',
            bgBottom: '#1d4e6e',
            panelBg: '#163853',
            borde: '#38bdf8',
            suelo: '#e2f1f8',
            sueloAlt: '#cbe4f2',
            cajaColor: '#dc2626',
            cajaCinta: '#fbbf24'
        },
        2: {
            headerBg: 'rgba(18, 42, 34, 0.96)',
            bgTop: '#143d29',
            bgBottom: '#1f5c3d',
            panelBg: '#123524',
            borde: '#f87171',
            suelo: '#dcfce7',
            sueloAlt: '#bbf7d0',
            cajaColor: '#eab308',
            cajaCinta: '#ef4444'
        },
        3: {
            headerBg: 'rgba(38, 14, 34, 0.96)',
            bgTop: '#3b0d2c',
            bgBottom: '#6d1643',
            panelBg: '#2e0922',
            borde: '#fde047',
            suelo: '#fce7f3',
            sueloAlt: '#fbcfe8',
            cajaColor: '#16a34a',
            cajaCinta: '#facc15'
        }
    };

    for (let i = 0; i < 65; i++) {
        coposNieve.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: 1.5 + Math.random() * 2.5,
            vy: 0.7 + Math.random() * 1.4,
            vx: -0.4 + Math.random() * 0.8
        });
    }

    function estaPausado() {
        return Boolean(typeof ESTADO !== 'undefined' && ESTADO.pausado);
    }

    function teclaActiva(codigo) {
        return Boolean(teclas[codigo] || (window.PAD_MOVIL && PAD_MOVIL.teclas && PAD_MOVIL.teclas[codigo]));
    }

    function aplicarTemaMapa(num) {
        const t = temasNavidad[num] || temasNavidad[1];
        if (barraJuegoEl) {
            barraJuegoEl.style.setProperty('background', t.headerBg, 'important');
            barraJuegoEl.style.setProperty('border-bottom-color', t.borde, 'important');
        }
        canvas.style.setProperty('border', `3px solid ${t.borde}`, 'important');
    }

    function actualizarHUDBomber() {
        const tipoBomba = bombaPlusActiva ? '⭐ PLUS' : '🎄 NORMAL';
        if (hudExtraEl) {
            hudExtraEl.textContent =
                `🗺️ Mapa ${mapaActual}/${TOTAL_MAPAS} • ❤️${vidas} • 💥Rango ${rangoExplosion} • 💣x${maxBombas} • ${tipoBomba}`;
        }
    }

    function dispararPreguntaCubo(callbackResultado) {
        if (typeof lanzarPreguntaPoder === 'function') {
            lanzarPreguntaPoder(callbackResultado);
            return;
        }
        if (typeof mostrarPregunta === 'function') {
            mostrarPregunta((correcta) => callbackResultado(Boolean(correcta)));
            return;
        }
        callbackResultado(true);
    }

    function crearParticulas(px, py, color, cantidad = 10) {
        for (let i = 0; i < cantidad; i++) {
            const ang = (Math.PI * 2 * i) / cantidad + Math.random() * 0.4;
            const spd = 1.4 + Math.random() * 3.1;
            particulas.push({
                x: px,
                y: py,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                vida: 20 + Math.floor(Math.random() * 12),
                color
            });
        }
    }

    function construirMapa(num) {
        transicionMapa = false;
        invulnerable = 45;
        aplicarTemaMapa(num);

        grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        bombas = [];
        llamas = [];
        powerUps = [];
        enemigos = [];
        particulas = [];
        portal = { x: COLS - 2, y: ROWS - 2, descubierto: false };

        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) {
                    grid[r][c] = 1;
                }
            }
        }

        if (num === 1) {
            for (let r = 2; r < ROWS - 1; r += 2) {
                for (let c = 2; c < COLS - 1; c += 2) {
                    grid[r][c] = 1;
                }
            }
        } else if (num === 2) {
            for (let r = 2; r < ROWS - 1; r += 2) {
                for (let c = 2; c < COLS - 1; c += 2) {
                    grid[r][c] = 1;
                }
            }
            grid[3][5] = 1; grid[3][9] = 1;
            grid[7][5] = 1; grid[7][9] = 1;
            grid[5][3] = 1; grid[5][11] = 1;
        } else {
            for (let r = 2; r < ROWS - 1; r += 2) {
                for (let c = 2; c < COLS - 1; c += 2) {
                    grid[r][c] = 1;
                }
            }
            for (let c = 3; c <= 11; c += 2) {
                grid[2][c] = 1;
                grid[8][c] = 1;
            }
            grid[4][7] = 1;
            grid[6][7] = 1;
        }

        player.gx = 1;
        player.gy = 1;
        player.x = OFFSET_X + 1 * TILE + 6;
        player.y = OFFSET_Y + 1 * TILE + 6;

        const probCaja = num === 1 ? 0.46 : (num === 2 ? 0.54 : 0.6);
        for (let r = 1; r < ROWS - 1; r++) {
            for (let c = 1; c < COLS - 1; c++) {
                const zonaSegura = (r <= 2 && c <= 2);
                if (!zonaSegura && grid[r][c] === 0 && Math.random() < probCaja) {
                    grid[r][c] = 2;
                }
            }
        }

        grid[portal.y][portal.x] = 2;

        const coordsCubos = num === 1
            ? [[4, 3], [10, 5]]
            : (num === 2 ? [[3, 5], [11, 3], [7, 7]] : [[4, 2], [10, 4], [5, 8], [11, 7]]);

        coordsCubos.forEach(([cc, rc]) => {
            if (grid[rc] && grid[rc][cc] !== 1 && !(rc === 1 && cc === 1)) {
                grid[rc][cc] = 3;
            }
        });

        const spawnsEnemigos = num === 1
            ? [
                { c: 9, r: 1, vx: 1.25, vy: 0, tipo: 'duende' },
                { c: 12, r: 5, vx: 0, vy: 1.3, tipo: 'muñeco' },
                { c: 6, r: 8, vx: -1.35, vy: 0, tipo: 'duende' }
            ]
            : (num === 2
                ? [
                    { c: 8, r: 1, vx: 1.55, vy: 0, tipo: 'duende' },
                    { c: 13, r: 3, vx: 0, vy: 1.55, tipo: 'muñeco' },
                    { c: 5, r: 7, vx: -1.6, vy: 0, tipo: 'grinch' },
                    { c: 11, r: 8, vx: 1.5, vy: 0, tipo: 'muñeco' }
                ]
                : [
                    { c: 8, r: 1, vx: 1.8, vy: 0, tipo: 'grinch' },
                    { c: 13, r: 3, vx: 0, vy: 1.8, tipo: 'muñeco' },
                    { c: 3, r: 7, vx: 0, vy: -1.75, tipo: 'duende' },
                    { c: 8, r: 9, vx: -1.85, vy: 0, tipo: 'grinch' },
                    { c: 12, r: 7, vx: 1.8, vy: 0, tipo: 'muñeco' }
                ]);

        spawnsEnemigos.forEach((sp) => {
            if (grid[sp.r] && grid[sp.r][sp.c] === 1) grid[sp.r][sp.c] = 0;
            enemigos.push({
                x: OFFSET_X + sp.c * TILE + 6,
                y: OFFSET_Y + sp.r * TILE + 6,
                w: 28,
                h: 28,
                vx: sp.vx,
                vy: sp.vy,
                tipo: sp.tipo,
                vivo: true
            });
        });

        actualizarHUDBomber();
    }

    function celdaBloqueadaParaEntidad(rx, ry, rw, rh, atraviesaCajas = false) {
        const puntos = [
            [rx, ry],
            [rx + rw, ry],
            [rx, ry + rh],
            [rx + rw, ry + rh]
        ];

        for (const [px, py] of puntos) {
            const c = Math.floor((px - OFFSET_X) / TILE);
            const r = Math.floor((py - OFFSET_Y) / TILE);
            if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
            const celda = grid[r][c];
            if (celda === 1 || celda === 3) return true;
            if (!atraviesaCajas && celda === 2) return true;
        }

        for (const b of bombas) {
            if (!b.jugadorSalio) continue;
            const bx = OFFSET_X + b.c * TILE + 4;
            const by = OFFSET_Y + b.r * TILE + 4;
            const bw = TILE - 8;
            const bh = TILE - 8;
            if (rx < bx + bw && rx + rw > bx && ry < by + bh && ry + rh > by) {
                return true;
            }
        }

        return false;
    }

    function colocarBomba() {
        if (terminado || estaPausado() || transicionMapa) return;
        if (bombas.length >= maxBombas) return;

        const c = Math.max(1, Math.min(COLS - 2, Math.floor((player.x + player.w / 2 - OFFSET_X) / TILE)));
        const r = Math.max(1, Math.min(ROWS - 2, Math.floor((player.y + player.h / 2 - OFFSET_Y) / TILE)));

        if (bombas.some(b => b.c === c && b.r === r)) return;

        bombas.push({
            c,
            r,
            timer: 105,
            rango: bombaPlusActiva ? rangoExplosion + 2 : rangoExplosion,
            jugadorSalio: false
        });
    }
    window._bomberColocarBomba = colocarBomba;
    window._marioDisparar = colocarBomba;

    function detonarBomba(b) {
        const bx = OFFSET_X + b.c * TILE + TILE / 2;
        const by = OFFSET_Y + b.r * TILE + TILE / 2;
        crearParticulas(bx, by, '#fbbf24', 14);
        crearParticulas(bx, by, '#ef4444', 10);

        const direcciones = [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
        ];

        direcciones.forEach(([dc, dr]) => {
            const pasos = (dc === 0 && dr === 0) ? 0 : b.rango;
            for (let p = (dc === 0 && dr === 0 ? 0 : 1); p <= pasos; p++) {
                const nc = b.c + dc * p;
                const nr = b.r + dr * p;
                if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;

                const celda = grid[nr][nc];
                if (celda === 1) break;

                llamas.push({
                    c: nc,
                    r: nr,
                    vida: 24,
                    esCentro: (dc === 0 && dr === 0),
                    esPunta: (p === pasos && !(dc === 0 && dr === 0)),
                    dc,
                    dr
                });

                if (celda === 2) {
                    grid[nr][nc] = 0;
                    crearParticulas(
                        OFFSET_X + nc * TILE + TILE / 2,
                        OFFSET_Y + nr * TILE + TILE / 2,
                        '#f87171',
                        9
                    );

                    if (nc === portal.x && nr === portal.y) {
                        portal.descubierto = true;
                    } else if (Math.random() < 0.34) {
                        const tipos = ['rango', 'bomba', 'velocidad'];
                        const tipoElegido = tipos[Math.floor(Math.random() * tipos.length)];
                        powerUps.push({ c: nc, r: nr, tipo: tipoElegido });
                    }
                    break;
                }

                if (celda === 3) {
                    grid[nr][nc] = 0;
                    dispararPreguntaCubo((correcta) => {
                        if (correcta) {
                            buenas++;
                            bombaPlusActiva = true;
                            rangoExplosion = Math.min(5, rangoExplosion + 1);
                            if (typeof ESTADO !== 'undefined') {
                                ESTADO.aciertos = (ESTADO.aciertos || 0) + 1;
                                if (typeof actualizarHUD === 'function') actualizarHUD();
                            }
                        } else {
                            malas++;
                        }
                        actualizarHUDBomber();
                    });
                    break;
                }
            }
        });
    }

    function recibirGolpeJugador() {
        if (invulnerable > 0 || terminado || transicionMapa) return;
        vidas--;
        invulnerable = 85;
        bombaPlusActiva = false;
        crearParticulas(player.x + player.w / 2, player.y + player.h / 2, '#ef4444', 16);
        actualizarHUDBomber();

        if (vidas <= 0) {
            terminado = true;
            window._bomberColocarBomba = null;
            if (window._marioDisparar === colocarBomba) window._marioDisparar = null;
            if (loopBomberId) cancelAnimationFrame(loopBomberId);
            if (typeof finalizarPartida === 'function') {
                finalizarPartida(`🎄 ¡Se acabaron tus vidas en Tonchez Bomber! Score: ✅ ${buenas} buenas / ❌ ${malas} malas.`);
            }
        } else {
            player.x = OFFSET_X + TILE + 6;
            player.y = OFFSET_Y + TILE + 6;
        }
    }

    window.onkeydown = (e) => {
        teclas[e.code] = true;
        if ((e.code === 'Space' || e.code === 'KeyX' || e.code === 'Enter') && !estaPausado()) {
            e.preventDefault();
            colocarBomba();
        }
    };
    window.onkeyup = (e) => {
        teclas[e.code] = false;
    };

    function actualizar() {
        if (terminado) return;
        if (typeof ESTADO !== 'undefined' && ESTADO.juegoActual && ESTADO.juegoActual !== 'bomberman') {
            if (loopBomberId) cancelAnimationFrame(loopBomberId);
            return;
        }

        if (estaPausado()) {
            dibujar();
            loopBomberId = requestAnimationFrame(actualizar);
            return;
        }

        frame++;
        if (invulnerable > 0) invulnerable--;

        coposNieve.forEach((cp) => {
            cp.y += cp.vy;
            cp.x += cp.vx + Math.sin(frame * 0.02 + cp.y * 0.02) * 0.25;
            if (cp.y > canvas.height) {
                cp.y = -6;
                cp.x = Math.random() * canvas.width;
            }
            if (cp.x < 0) cp.x = canvas.width;
            if (cp.x > canvas.width) cp.x = 0;
        });

        particulas.forEach((pt, idx) => {
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.vida--;
            if (pt.vida <= 0) particulas.splice(idx, 1);
        });

        if (!transicionMapa) {
            let mvx = 0;
            let mvy = 0;
            if (teclaActiva('ArrowLeft') || teclaActiva('KeyA')) mvx -= 1;
            if (teclaActiva('ArrowRight') || teclaActiva('KeyD')) mvx += 1;
            if (teclaActiva('ArrowUp') || teclaActiva('KeyW')) mvy -= 1;
            if (teclaActiva('ArrowDown') || teclaActiva('KeyS')) mvy += 1;

            if (mvx !== 0 && mvy !== 0) {
                mvx *= 0.7071;
                mvy *= 0.7071;
            }

            if (mvx !== 0 || mvy !== 0) {
                player.dirX = mvx;
                player.dirY = mvy;
            }

            const nextX = player.x + mvx * velJugador;
            if (!celdaBloqueadaParaEntidad(nextX, player.y, player.w, player.h, false)) {
                player.x = nextX;
            }

            const nextY = player.y + mvy * velJugador;
            if (!celdaBloqueadaParaEntidad(player.x, nextY, player.w, player.h, false)) {
                player.y = nextY;
            }
        }

        bombas.forEach((b) => {
            if (!b.jugadorSalio) {
                const bx = OFFSET_X + b.c * TILE;
                const by = OFFSET_Y + b.r * TILE;
                const solapa = player.x < bx + TILE && player.x + player.w > bx &&
                               player.y < by + TILE && player.y + player.h > by;
                if (!solapa) b.jugadorSalio = true;
            }
            b.timer--;
        });

        const listasParaExplotar = bombas.filter(b => b.timer <= 0);
        if (listasParaExplotar.length > 0) {
            bombas = bombas.filter(b => b.timer > 0);
            listasParaExplotar.forEach(detonarBomba);
        }

        llamas.forEach((ll, idx) => {
            ll.vida--;
            const lx = OFFSET_X + ll.c * TILE + 5;
            const ly = OFFSET_Y + ll.r * TILE + 5;
            const lw = TILE - 10;
            const lh = TILE - 10;

            if (player.x < lx + lw && player.x + player.w > lx &&
                player.y < ly + lh && player.y + player.h > ly) {
                recibirGolpeJugador();
            }

            enemigos.forEach((en) => {
                if (en.vivo && en.x < lx + lw && en.x + en.w > lx &&
                    en.y < ly + lh && en.y + en.h > ly) {
                    en.vivo = false;
                    crearParticulas(en.x + en.w / 2, en.y + en.h / 2, '#facc15', 14);
                }
            });

            if (ll.vida <= 0) llamas.splice(idx, 1);
        });

        enemigos = enemigos.filter(en => en.vivo);

        powerUps = powerUps.filter((pu) => {
            const px = OFFSET_X + pu.c * TILE + 6;
            const py = OFFSET_Y + pu.r * TILE + 6;
            const pw = TILE - 12;
            const ph = TILE - 12;
            const toca = player.x < px + pw && player.x + player.w > px &&
                         player.y < py + ph && player.y + player.h > py;
            if (toca) {
                if (pu.tipo === 'rango') rangoExplosion = Math.min(5, rangoExplosion + 1);
                if (pu.tipo === 'bomba') maxBombas = Math.min(5, maxBombas + 1);
                if (pu.tipo === 'velocidad') velJugador = Math.min(4.4, velJugador + 0.35);
                crearParticulas(px + pw / 2, py + ph / 2, '#22c55e', 10);
                actualizarHUDBomber();
                return false;
            }
            return true;
        });

        enemigos.forEach((en) => {
            if (transicionMapa) return;
            const nx = en.x + en.vx;
            const ny = en.y + en.vy;

            if (en.vx !== 0) {
                if (celdaBloqueadaParaEntidad(nx, en.y, en.w, en.h, false)) {
                    en.vx *= -1;
                } else {
                    en.x = nx;
                }
            }

            if (en.vy !== 0) {
                if (celdaBloqueadaParaEntidad(en.x, ny, en.w, en.h, false)) {
                    en.vy *= -1;
                } else {
                    en.y = ny;
                }
            }

            if (player.x < en.x + en.w && player.x + player.w > en.x &&
                player.y < en.y + en.h && player.y + player.h > en.y) {
                recibirGolpeJugador();
            }
        });

        const pcx = OFFSET_X + portal.x * TILE + 8;
        const pcy = OFFSET_Y + portal.y * TILE + 8;
        const entraPortal = portal.descubierto &&
            player.x + player.w > pcx && player.x < pcx + TILE - 16 &&
            player.y + player.h > pcy && player.y < pcy + TILE - 16;

        if (entraPortal && !transicionMapa) {
            transicionMapa = true;
            crearParticulas(pcx + 12, pcy + 12, '#fde047', 18);
            setTimeout(() => {
                if (mapaActual < TOTAL_MAPAS) {
                    mapaActual++;
                    construirMapa(mapaActual);
                } else {
                    terminado = true;
                    if (typeof finalizarPartida === 'function') {
                        finalizarPartida(`🎄 ¡Completaste los 3 mapas navideños de Tonchez Bomber! Score: ✅ ${buenas} buenas / ❌ ${malas} malas.`);
                    }
                }
            }, 600);
        }

        dibujar();
        loopBomberId = requestAnimationFrame(actualizar);
    }

    function dibujar() {
        const t = temasNavidad[mapaActual] || temasNavidad[1];
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, t.bgTop);
        grad.addColorStop(1, t.bgBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 14);
        for (let x = 0; x <= canvas.width; x += 60) {
            ctx.quadraticCurveTo(x + 30, 26, x + 60, 14);
        }
        ctx.stroke();

        const coloresLuces = ['#ef4444', '#facc15', '#38bdf8', '#22c55e'];
        for (let x = 30; x < canvas.width; x += 60) {
            const idxLuz = Math.floor(x / 60) % coloresLuces.length;
            ctx.fillStyle = coloresLuces[idxLuz];
            ctx.beginPath();
            ctx.arc(x, 21, 5, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(OFFSET_X, 30, GRID_W, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(
            `🎄 MAPA ${mapaActual}/${TOTAL_MAPAS}   |   👾 ENEMIGOS: ${enemigos.length}   |   ✅ ${buenas}  ❌ ${malas}`,
            OFFSET_X + 12,
            45
        );

        ctx.fillStyle = t.panelBg;
        ctx.strokeStyle = t.borde;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(OFFSET_X - 8, OFFSET_Y - 8, GRID_W + 16, GRID_H + 16, 12);
        ctx.fill();
        ctx.stroke();

        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const x = OFFSET_X + c * TILE;
                const y = OFFSET_Y + r * TILE;
                const celda = grid[r][c];

                ctx.fillStyle = (r + c) % 2 === 0 ? t.suelo : t.sueloAlt;
                ctx.fillRect(x, y, TILE, TILE);

                if (portal.descubierto && portal.x === c && portal.y === r) {
                    const pulso = 11 + Math.sin(frame * 0.16) * 2.5;
                    ctx.fillStyle = '#0284c7';
                    ctx.beginPath();
                    ctx.arc(x + TILE / 2, y + TILE / 2, pulso + 4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath();
                    ctx.arc(x + TILE / 2, y + TILE / 2, pulso * 0.55, 0, Math.PI * 2);
                    ctx.fill();
                }

                if (celda === 1) {
                    ctx.fillStyle = '#475569';
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 2;
                    ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
                    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
                    ctx.fillStyle = '#f8fafc';
                    ctx.fillRect(x + 2, y + 1, TILE - 4, 6);
                } else if (celda === 2) {
                    ctx.fillStyle = t.cajaColor;
                    ctx.strokeStyle = '#111827';
                    ctx.lineWidth = 2;
                    ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
                    ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
                    ctx.fillStyle = t.cajaCinta;
                    ctx.fillRect(x + TILE / 2 - 3, y + 3, 6, TILE - 6);
                    ctx.fillRect(x + 3, y + TILE / 2 - 3, TILE - 6, 6);
                } else if (celda === 3) {
                    ctx.fillStyle = '#f59e0b';
                    ctx.strokeStyle = '#111827';
                    ctx.lineWidth = 2;
                    ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
                    ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 18px sans-serif';
                    ctx.fillText('?', x + TILE / 2 - 5, y + TILE / 2 + 6);
                }
            }
        }

        powerUps.forEach((pu) => {
            const x = OFFSET_X + pu.c * TILE + TILE / 2;
            const y = OFFSET_Y + pu.r * TILE + TILE / 2;
            ctx.fillStyle = pu.tipo === 'rango' ? '#ef4444' : (pu.tipo === 'bomba' ? '#3b82f6' : '#10b981');
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px sans-serif';
            const letra = pu.tipo === 'rango' ? 'R' : (pu.tipo === 'bomba' ? '+B' : '⚡');
            ctx.fillText(letra, x - 6, y + 4);
        });

        bombas.forEach((b) => {
            const cx = OFFSET_X + b.c * TILE + TILE / 2;
            const cy = OFFSET_Y + b.r * TILE + TILE / 2 + 2;
            const radio = 13 + Math.sin(frame * 0.35) * 1.5;

            ctx.fillStyle = bombaPlusActiva ? '#b91c1c' : '#1e293b';
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, radio, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(cx + 5, cy - radio + 2);
            ctx.lineTo(cx + 11, cy - radio - 6);
            ctx.stroke();

            ctx.fillStyle = frame % 8 < 4 ? '#f97316' : '#facc15';
            ctx.beginPath();
            ctx.arc(cx + 12, cy - radio - 7, 4, 0, Math.PI * 2);
            ctx.fill();
        });

        llamas.forEach((ll) => {
            const x = OFFSET_X + ll.c * TILE;
            const y = OFFSET_Y + ll.r * TILE;
            ctx.fillStyle = '#ea580c';
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(x + 7, y + 7, TILE - 14, TILE - 14);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x + 12, y + 12, TILE - 24, TILE - 24);
        });

        enemigos.forEach((en) => {
            const cx = en.x + en.w / 2;
            const cy = en.y + en.h / 2;
            const colorCuerpo = en.tipo === 'grinch' ? '#16a34a' : (en.tipo === 'muñeco' ? '#f1f5f9' : '#e11d48');

            ctx.fillStyle = colorCuerpo;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.moveTo(cx - 10, cy - 8);
            ctx.lineTo(cx, cy - 20);
            ctx.lineTo(cx + 10, cy - 8);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(cx - 4, cy - 1, 2.2, 0, Math.PI * 2);
            ctx.arc(cx + 4, cy - 1, 2.2, 0, Math.PI * 2);
            ctx.fill();
        });

        if (!(invulnerable > 0 && frame % 6 < 3)) {
            const cx = player.x + player.w / 2;
            const cy = player.y + player.h / 2 + 2;

            ctx.fillStyle = '#ffedd5';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.moveTo(cx - 12, cy - 7);
            ctx.lineTo(cx - 2, cy - 22);
            ctx.lineTo(cx + 12, cy - 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cx - 2, cy - 22, 4.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(cx - 4, cy, 2.2, 0, Math.PI * 2);
            ctx.arc(cx + 4, cy, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }

        particulas.forEach((pt) => {
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
        });

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        coposNieve.forEach((cp) => {
            ctx.beginPath();
            ctx.arc(cp.x, cp.y, cp.r, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    construirMapa(mapaActual);
    actualizar();
}