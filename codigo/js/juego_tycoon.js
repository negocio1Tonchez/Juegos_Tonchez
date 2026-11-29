function iniciarTycoon(canvas) {
    if (typeof window._pinguDueloCleanup === 'function') {
        window._pinguDueloCleanup();
    }

    const lienzo = canvas || document.getElementById('gameCanvas');
    if (!lienzo) return;

    const tycoonUI = document.getElementById('tycoon-ui');
    if (tycoonUI) tycoonUI.style.display = 'none';

    const cont = document.getElementById('area-canvas-contenedor') || lienzo.parentElement;
    if (cont) {
        cont.style.display = 'flex';
        cont.style.flexDirection = 'column';
        cont.style.justifyContent = 'flex-start';
        cont.style.alignItems = 'center';
        cont.style.width = '100%';
        cont.style.padding = '10px 16px 14px';
    }

    lienzo.width = 900;
    lienzo.height = 520;
    lienzo.style.display = 'block';
    lienzo.style.width = '100%';
    lienzo.style.maxWidth = '900px';
    lienzo.style.height = 'auto';
    lienzo.style.aspectRatio = '900 / 520';
    lienzo.style.margin = '0 auto';

    const boxPC = document.getElementById('instrucciones-pc');
    if (boxPC) {
        boxPC.innerHTML = [
            '🕹️ Mover: Flechas / W A S D',
            '🎯 Disparar: Clic o Espacio',
            '🔫 Armas: 1 2 3 o Q',
            '🐧 Lanzar/Impulso: X / Shift',
            '❓ Pregunta: F'
        ].map(t => `<span class="chip-tecla">${t}</span>`).join('');
    }

    const ctx = lienzo.getContext('2d');
    const tituloEl = document.getElementById('titulo-juego-activo');
    const hudExtraEl = document.getElementById('hud-extra');

    if (tituloEl) tituloEl.textContent = '🐧 Guerra de Pingüinos';
    if (typeof refrescarVisibilidadPad === 'function') refrescarVisibilidadPad();

    const ARMAS = [
        { id: 'nieve', nombre: '❄️ Bola Nieve', color: '#ffffff', vel: 9.0, dano: 22, cd: 20, radio: 8 },
        { id: 'hielo', nombre: '🧊 Hielo Pesado', color: '#38bdf8', vel: 7.2, dano: 34, cd: 30, radio: 12 },
        { id: 'pez',   nombre: '🐟 Pez Veloz', color: '#fb923c', vel: 11.2, dano: 28, cd: 16, radio: 9 }
    ];

    const TIPOS_PODER = [
        { tipo: 'escudo', label: '🛡️ ESCUDO', color: '#38bdf8', duracion: 420 },
        { tipo: 'turbo',  label: '⚡ TURBO',  color: '#facc15', duracion: 390 },
        { tipo: 'vida',   label: '❤️ +30 HP', color: '#4ade80', duracion: 0 },
        { tipo: 'mega',   label: '❄️ MEGA',   color: '#c084fc', duracion: 360 }
    ];

    let armaIdx = 0;
    let ronda = 1;
    let puntos = 0;
    let terminado = false;
    let pidiendoRevivir = false;
    let intentosRevivir = 0;
    let animId = null;
    let frame = 0;
    let ticksPoder = 0;

    let miraX = 720;
    let miraY = 280;
    let aviso = {
        texto: '¡Mueve con Flechas/WASD, apunta y dispara con Clic/Espacio, recoge poderes y cambia arma con 1-2-3!',
        vida: 180
    };

    const jugador = {
        x: 130,
        y: 310,
        vx: 0,
        vy: 0,
        w: 44,
        h: 52,
        hp: 100,
        maxHp: 100,
        cd: 0,
        lanzadoTimer: 0,
        escudoTimer: 0,
        turboTimer: 0,
        megaTimer: 0,
        bufanda: '#ef4444',
        gorro: '#2563eb'
    };

    let rivales = [];
    let poderesEnMapa = [];
    let proyectiles = [];
    let particulas = [];
    const teclas = {};

    function ponerAviso(texto, vida = 100) {
        aviso = { texto, vida };
    }

    function estaPausado() {
        return Boolean((typeof ESTADO !== 'undefined' && ESTADO.pausado) || pidiendoRevivir);
    }

    function crearRivalesDeRonda(numRonda) {
        const cantidad = Math.min(5, 1 + numRonda);
        const paletas = [
            { bufanda: '#facc15', gorro: '#dc2626' },
            { bufanda: '#a855f7', gorro: '#ec4899' },
            { bufanda: '#22c55e', gorro: '#0d9488' },
            { bufanda: '#fb923c', gorro: '#b91c1c' },
            { bufanda: '#38bdf8', gorro: '#1d4ed8' }
        ];
        const lista = [];
        for (let i = 0; i < cantidad; i++) {
            const pal = paletas[i % paletas.length];
            const hpBase = 75 + (numRonda - 1) * 15;
            lista.push({
                x: 540 + (i % 2) * 165,
                y: 145 + i * 52,
                w: 42,
                h: 50,
                hp: hpBase,
                maxHp: hpBase,
                cd: 35 + i * 22,
                dirY: i % 2 === 0 ? 1 : -1,
                dirX: i % 2 === 0 ? -1 : 1,
                minX: 430,
                maxX: lienzo.width - 65,
                bufanda: pal.bufanda,
                gorro: pal.gorro
            });
        }
        return lista;
    }

    function generarPoder() {
        if (poderesEnMapa.length >= 3) return;
        const def = TIPOS_PODER[Math.floor(Math.random() * TIPOS_PODER.length)];
        poderesEnMapa.push({
            x: 190 + Math.random() * 520,
            y: 155 + Math.random() * 215,
            r: 18,
            tipo: def.tipo,
            label: def.label,
            color: def.color,
            duracion: def.duracion,
            vida: 600
        });
    }

    function crearParticulas(x, y, color, n = 12) {
        for (let i = 0; i < n; i++) {
            const ang = (Math.PI * 2 * i) / n;
            const spd = 1.4 + Math.random() * 3.2;
            particulas.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.2,
                vida: 24,
                color
            });
        }
    }

    function actualizarHUDLocal() {
        if (!hudExtraEl) return;
        const estadosActivos = [];
        if (jugador.escudoTimer > 0) estadosActivos.push('🛡️Escudo');
        if (jugador.turboTimer > 0) estadosActivos.push('⚡Turbo');
        if (jugador.megaTimer > 0) estadosActivos.push('❄️Mega');
        const extraStr = estadosActivos.length ? ` [${estadosActivos.join(' ')}]` : '';
        hudExtraEl.textContent = `❤️${Math.max(0, Math.ceil(jugador.hp))} • 🐧Rival x${rivales.length} • ${ARMAS[armaIdx].nombre}${extraStr}`;
    }

    function dispararArma(origen, objX, objY, esJugador) {
        if (origen.cd > 0) return;
        const baseArma = esJugador ? ARMAS[armaIdx] : ARMAS[(ronda - 1) % ARMAS.length];
        const factorCd = (esJugador && jugador.turboTimer > 0) ? 0.55 : 1;
        const factorMega = (esJugador && jugador.megaTimer > 0) ? 1.5 : 1;

        origen.cd = esJugador
            ? Math.max(8, Math.round(baseArma.cd * factorCd))
            : Math.max(28, 52 - ronda * 3);

        const cx = origen.x + origen.w * 0.5;
        const cy = origen.y + origen.h * 0.45;
        const dx = objX - cx;
        const dy = objY - cy;
        const dist = Math.max(1, Math.hypot(dx, dy));

        proyectiles.push({
            x: cx,
            y: cy,
            vx: (dx / dist) * baseArma.vel,
            vy: (dy / dist) * baseArma.vel - 1.0,
            dano: Math.round(baseArma.dano * factorMega),
            color: (esJugador && jugador.megaTimer > 0) ? '#c084fc' : baseArma.color,
            radio: Math.round(baseArma.radio * factorMega),
            deJugador: esJugador
        });
    }

    function lanzarPingüino() {
        if (jugador.lanzadoTimer > 0) return;
        jugador.lanzadoTimer = 34;
        const objetivo = rivales[0] || { x: miraX, y: miraY };
        const dir = objetivo.x >= jugador.x ? 1 : -1;
        jugador.vx = dir * 11.5;
        jugador.vy = -8.5;
        crearParticulas(jugador.x + 22, jugador.y + 42, '#bae6fd', 12);
        ponerAviso('🐧 ¡Pingüino lanzado! Atraviesa con impulso y dispara');
    }

    function pedirPreguntaVentaja() {
        if (terminado || estaPausado()) return;
        const cb = (acerto) => {
            if (acerto) {
                jugador.hp = Math.min(jugador.maxHp, jugador.hp + 30);
                jugador.escudoTimer = 420;
                jugador.turboTimer = 390;
                puntos += 60;
                crearParticulas(jugador.x + 22, jugador.y + 20, '#4ade80', 16);
                ponerAviso('⭐ ¡Correcto! +30 Vida, 🛡️ Escudo y ⚡ Turbo activados');
            } else {
                ponerAviso('❌ Intenta otra pregunta para ganar ventajas');
            }
            actualizarHUDLocal();
        };

        if (typeof lanzarPreguntaPoder === 'function') {
            lanzarPreguntaPoder(cb);
        } else {
            cb(true);
        }
    }

    function iniciarPreguntaAlMorir() {
        if (terminado || pidiendoRevivir) return;
        pidiendoRevivir = true;
        intentosRevivir += 1;
        proyectiles = [];
        Object.keys(teclas).forEach((k) => { teclas[k] = false; });

        const alResponder = (acerto) => {
            pidiendoRevivir = false;
            if (acerto) {
                jugador.hp = 60;
                jugador.escudoTimer = 360;
                jugador.turboTimer = 240;
                jugador.x = 130;
                jugador.y = 300;
                crearParticulas(jugador.x + 22, jugador.y + 20, '#4ade80', 18);
                ponerAviso('🎉 ¡Respondiste bien y seguiste jugando! +60 HP y 🛡️ Escudo', 130);
                actualizarHUDLocal();
                dibujar();
                animId = requestAnimationFrame(actualizar);
            } else {
                terminado = true;
                if (animId) cancelAnimationFrame(animId);
                if (typeof finalizarPartida === 'function') {
                    finalizarPartida(`🐧 ¡No acertaste la pregunta de rescate! Llegaste a la Ronda ${ronda} con ${puntos} pts.`);
                }
            }
        };

        if (typeof lanzarPreguntaPoder === 'function') {
            lanzarPreguntaPoder(alResponder);
        } else {
            alResponder(true);
        }
    }

    function aplicarPoderRecogido(pod) {
        puntos += 25;
        crearParticulas(pod.x, pod.y, pod.color, 14);
        if (pod.tipo === 'escudo') {
            jugador.escudoTimer = pod.duracion;
            ponerAviso('🛡️ ¡Poder Escudo recogido! Te protege de ataques');
        } else if (pod.tipo === 'turbo') {
            jugador.turboTimer = pod.duracion;
            ponerAviso('⚡ ¡Poder Turbo recogido! Disparas y corres más rápido');
        } else if (pod.tipo === 'vida') {
            jugador.hp = Math.min(jugador.maxHp, jugador.hp + 30);
            ponerAviso('❤️ ¡Poder Curación recogido! +30 de vida');
        } else if (pod.tipo === 'mega') {
            jugador.megaTimer = pod.duracion;
            ponerAviso('❄️ ¡Poder Mega Nieve recogido! Golpes más grandes y fuertes');
        }
        actualizarHUDLocal();
    }

    const onKeyDown = (e) => {
        const k = e.key.toLowerCase();
        teclas[k] = true;
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
            e.preventDefault();
        }
        if (k === '1') armaIdx = 0;
        if (k === '2') armaIdx = 1;
        if (k === '3') armaIdx = 2;
        if (k === 'q' || k === 'e') armaIdx = (armaIdx + 1) % ARMAS.length;
        if (k === 'x' || k === 'shift') lanzarPingüino();
        if (k === 'f') pedirPreguntaVentaja();
    };

    const onKeyUp = (e) => {
        teclas[e.key.toLowerCase()] = false;
    };

    const onMouseMove = (e) => {
        const rect = lienzo.getBoundingClientRect();
        miraX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * lienzo.width;
        miraY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * lienzo.height;
    };

    const onClickLienzo = (e) => {
        if (terminado || estaPausado()) return;
        const rect = lienzo.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * lienzo.width;
        const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * lienzo.height;
        miraX = mx;
        miraY = my;

        if (my >= 454 && my <= 508) {
            if (mx >= 16 && mx <= 185) { armaIdx = (armaIdx + 1) % ARMAS.length; actualizarHUDLocal(); return; }
            if (mx >= 195 && mx <= 360) { lanzarPingüino(); return; }
            if (mx >= 370 && mx <= 555) { pedirPreguntaVentaja(); return; }
        }

        dispararArma(jugador, mx, my, true);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    lienzo.addEventListener('mousemove', onMouseMove);
    lienzo.addEventListener('click', onClickLienzo);

    window._pinguDueloCleanup = () => {
        terminado = true;
        if (animId) cancelAnimationFrame(animId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        lienzo.removeEventListener('mousemove', onMouseMove);
        lienzo.removeEventListener('click', onClickLienzo);
    };

    function leerControlesMoviles() {
        const pad = window.CONTROLES_MOVIL || window.controlesMovil || null;
        if (!pad) return;
        if (pad.izq || pad.left) teclas['arrowleft'] = true;
        if (pad.der || pad.right) teclas['arrowright'] = true;
        if (pad.arriba || pad.up || pad.saltar) teclas['arrowup'] = true;
        if (pad.abajo || pad.down) teclas['arrowdown'] = true;
        if (pad.fuego || pad.accion || pad.fire) teclas[' '] = true;
    }

    function actualizar() {
        if (terminado) return;
        if (typeof ESTADO !== 'undefined' && ESTADO.juegoActual && ESTADO.juegoActual !== 'tycoon') {
            window._pinguDueloCleanup();
            return;
        }

        if (estaPausado()) {
            dibujar();
            animId = requestAnimationFrame(actualizar);
            return;
        }

        frame += 1;
        if (aviso.vida > 0) aviso.vida -= 1;
        if (jugador.cd > 0) jugador.cd -= 1;
        if (jugador.lanzadoTimer > 0) jugador.lanzadoTimer -= 1;
        if (jugador.escudoTimer > 0) jugador.escudoTimer -= 1;
        if (jugador.turboTimer > 0) jugador.turboTimer -= 1;
        if (jugador.megaTimer > 0) jugador.megaTimer -= 1;

        ticksPoder += 1;
        if (ticksPoder >= 220) {
            ticksPoder = 0;
            generarPoder();
        }

        leerControlesMoviles();

        const velMov = jugador.turboTimer > 0 ? 6.4 : 4.6;
        if (jugador.lanzadoTimer <= 0) {
            jugador.vx = 0;
            jugador.vy = 0;
            if (teclas['arrowleft'] || teclas['a']) jugador.vx = -velMov;
            if (teclas['arrowright'] || teclas['d']) jugador.vx = velMov;
            if (teclas['arrowup'] || teclas['w']) jugador.vy = -velMov;
            if (teclas['arrowdown'] || teclas['s']) jugador.vy = velMov;
        } else {
            jugador.vy += 0.35;
        }

        jugador.x = Math.max(20, Math.min(lienzo.width - jugador.w - 20, jugador.x + jugador.vx));
        jugador.y = Math.max(115, Math.min(435 - jugador.h, jugador.y + jugador.vy));

        if (teclas[' '] || teclas['enter']) {
            const blanco = rivales[0] || { x: miraX, y: miraY, w: 10, h: 10 };
            dispararArma(jugador, blanco.x + blanco.w * 0.5, blanco.y + blanco.h * 0.5, true);
        }

        for (let i = poderesEnMapa.length - 1; i >= 0; i--) {
            const pod = poderesEnMapa[i];
            pod.vida -= 1;
            const jCx = jugador.x + jugador.w * 0.5;
            const jCy = jugador.y + jugador.h * 0.5;
            if (Math.hypot(jCx - pod.x, jCy - pod.y) <= pod.r + 24) {
                aplicarPoderRecogido(pod);
                poderesEnMapa.splice(i, 1);
                continue;
            }
            if (pod.vida <= 0) poderesEnMapa.splice(i, 1);
        }

        for (let i = rivales.length - 1; i >= 0; i--) {
            const r = rivales[i];
            if (r.cd > 0) r.cd -= 1;

            r.y += r.dirY * (1.4 + ronda * 0.22);
            r.x += r.dirX * (1.0 + i * 0.25);
            if (r.y < 120) r.dirY = 1;
            if (r.y > 425 - r.h) r.dirY = -1;
            if (r.x < r.minX) r.dirX = 1;
            if (r.x > r.maxX) r.dirX = -1;

            if (r.cd <= 0) {
                dispararArma(r, jugador.x + jugador.w * 0.5, jugador.y + jugador.h * 0.5, false);
            }

            if (r.hp <= 0) {
                puntos += 40;
                crearParticulas(r.x + r.w * 0.5, r.y + r.h * 0.5, '#fde047', 16);
                ponerAviso('🎉 ¡Derribaste un pingüino rival! +40 pts');
                rivales.splice(i, 1);
            }
        }

        for (let i = proyectiles.length - 1; i >= 0; i--) {
            const p = proyectiles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.13;

            if (p.x < 0 || p.x > lienzo.width || p.y > 445) {
                proyectiles.splice(i, 1);
                continue;
            }

            if (p.deJugador) {
                let impacto = false;
                for (let j = rivales.length - 1; j >= 0; j--) {
                    const r = rivales[j];
                    if (
                        p.x + p.radio > r.x &&
                        p.x - p.radio < r.x + r.w &&
                        p.y + p.radio > r.y &&
                        p.y - p.radio < r.y + r.h
                    ) {
                        r.hp -= p.dano;
                        puntos += 15;
                        crearParticulas(p.x, p.y, p.color, 10);
                        impacto = true;
                        if (typeof ESTADO !== 'undefined') {
                            ESTADO.aciertos = (ESTADO.aciertos || 0) + 1;
                            if (typeof actualizarHUD === 'function') actualizarHUD();
                        }
                        break;
                    }
                }
                if (impacto) {
                    proyectiles.splice(i, 1);
                    continue;
                }
            } else {
                if (
                    p.x + p.radio > jugador.x &&
                    p.x - p.radio < jugador.x + jugador.w &&
                    p.y + p.radio > jugador.y &&
                    p.y - p.radio < jugador.y + jugador.h
                ) {
                    if (jugador.escudoTimer > 0) {
                        crearParticulas(p.x, p.y, '#38bdf8', 10);
                        ponerAviso('🛡️ ¡Tu escudo bloqueó el disparo!');
                    } else {
                        jugador.hp -= Math.max(7, p.dano - 7);
                        crearParticulas(p.x, p.y, '#ef4444', 10);
                        ponerAviso('💥 ¡Te dio un pingüino rival!');
                    }
                    proyectiles.splice(i, 1);
                    continue;
                }
            }
        }

        for (let i = particulas.length - 1; i >= 0; i--) {
            const pt = particulas[i];
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.vida -= 1;
            if (pt.vida <= 0) particulas.splice(i, 1);
        }

        if (rivales.length === 0) {
            ronda += 1;
            puntos += 100;
            jugador.hp = Math.min(jugador.maxHp, jugador.hp + 25);
            rivales = crearRivalesDeRonda(ronda);
            generarPoder();
            ponerAviso(`🏆 ¡Ronda ${ronda}! Llegan ${rivales.length} pingüinos rivales y +25 vida`, 130);
        }

        actualizarHUDLocal();

        if (jugador.hp <= 0) {
            if (intentosRevivir < 2) {
                iniciarPreguntaAlMorir();
                return;
            }
            terminado = true;
            if (animId) cancelAnimationFrame(animId);
            if (typeof finalizarPartida === 'function') {
                finalizarPartida(`🐧 ¡Te derribaron en la Ronda ${ronda}! Puntos obtenidos: ${puntos}.`);
            }
            return;
        }

        dibujar();
        animId = requestAnimationFrame(actualizar);
    }

    function dibujarEscenarioInvierno() {
        const cielo = ctx.createLinearGradient(0, 0, 0, 390);
        cielo.addColorStop(0, '#7dd3fc');
        cielo.addColorStop(0.65, '#bae6fd');
        cielo.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = cielo;
        ctx.fillRect(0, 0, lienzo.width, 390);

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(800, 88, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(220, 82, 46, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(520, 74, 54, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#93c5fd';
        ctx.beginPath();
        ctx.moveTo(40, 290);
        ctx.lineTo(190, 155);
        ctx.lineTo(340, 290);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#bfdbfe';
        ctx.beginPath();
        ctx.moveTo(560, 290);
        ctx.lineTo(730, 150);
        ctx.lineTo(880, 290);
        ctx.closePath();
        ctx.fill();

        [90, 445, 815].forEach((px) => {
            ctx.fillStyle = '#0f766e';
            ctx.beginPath();
            ctx.moveTo(px, 255);
            ctx.lineTo(px + 18, 295);
            ctx.lineTo(px - 18, 295);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(px, 255);
            ctx.lineTo(px + 9, 272);
            ctx.lineTo(px - 9, 272);
            ctx.closePath();
            ctx.fill();
        });

        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 290, lienzo.width, 155);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(0, 395, lienzo.width, 50);
    }

    function dibujarPinguino(p, voltear, esJugador) {
        const rebote = Math.sin(frame * 0.14) * 3;
        ctx.save();
        ctx.translate(p.x + p.w * 0.5, p.y + p.h * 0.5 + rebote);
        if (voltear) ctx.scale(-1, 1);

        if (esJugador && p.escudoTimer > 0) {
            ctx.strokeStyle = '#0284c7';
            ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 34, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 26, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(0, 2, 18, 23, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(4, 5, 11, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.gorro;
        ctx.beginPath();
        ctx.arc(0, -17, 13, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = p.bufanda;
        ctx.fillRect(-15, -9, 30, 7);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(7, -14, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(8.5, -14, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(13, -11);
        ctx.lineTo(22, -8);
        ctx.lineTo(13, -5);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        const pct = Math.max(0, p.hp / p.maxHp);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(p.x, p.y - 22, p.w, 7);
        ctx.fillStyle = esJugador ? '#22c55e' : '#ef4444';
        ctx.fillRect(p.x, p.y - 22, p.w * pct, 7);
    }

    function dibujar() {
        ctx.clearRect(0, 0, lienzo.width, lienzo.height);
        dibujarEscenarioInvierno();

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, lienzo.width, 40);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 12.5px sans-serif';
        ctx.fillText(
            `🐧 Tú: ${Math.max(0, Math.ceil(jugador.hp))} HP  |  😈 Rivales: ${rivales.length}  |  🎯 Ronda ${ronda}  |  ⭐ Pts: ${puntos}  |  ${ARMAS[armaIdx].nombre}`,
            16,
            25
        );

        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(16, 46, lienzo.width - 32, 24, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(
            'Teclas: Flechas/WASD = Mover  •  Clic/Espacio = Disparar  •  1/2/3 = Arma  •  X = Lanzar/Impulso  •  F = Pregunta',
            26,
            62
        );

        if (aviso.vida > 0 && aviso.texto) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.beginPath();
            ctx.roundRect(110, 76, lienzo.width - 220, 26, 8);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 11.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(aviso.texto, lienzo.width * 0.5, 93);
            ctx.textAlign = 'left';
        }

        poderesEnMapa.forEach((pod) => {
            const flotar = Math.sin(frame * 0.1 + pod.x) * 4;
            ctx.fillStyle = pod.color;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(pod.x, pod.y + flotar, pod.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 9.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(pod.label, pod.x, pod.y + flotar + pod.r + 12);
            ctx.textAlign = 'left';
        });

        dibujarPinguino(jugador, false, true);
        rivales.forEach((r) => dibujarPinguino(r, true, false));

        proyectiles.forEach((p) => {
            ctx.fillStyle = p.color;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radio, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });

        particulas.forEach((pt) => {
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
        });

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(miraX, miraY, 10, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 445, lienzo.width, 75);

        const botones = [
            { x: 16,  y: 454, w: 169, h: 54, bg: '#0284c7', txt: `Arma: ${ARMAS[armaIdx].nombre}` },
            { x: 195, y: 454, w: 165, h: 54, bg: '#ea580c', txt: '🐧 Lanzar / Impulso' },
            { x: 370, y: 454, w: 185, h: 54, bg: '#9333ea', txt: '❓ Pregunta (+Ventaja)' }
        ];

        botones.forEach((b) => {
            ctx.fillStyle = b.bg;
            ctx.beginPath();
            ctx.roundRect(b.x, b.y, b.w, b.h, 10);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(b.txt, b.x + b.w * 0.5, b.y + 32);
            ctx.textAlign = 'left';
        });

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('Recoge 🛡️ Escudo, ⚡ Turbo, ❤️ Vida y ❄️ Mega en el hielo', 572, 476);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('Si caes a 0 HP, responde bien para seguir jugando', 572, 496);
    }

    rivales = crearRivalesDeRonda(ronda);
    generarPoder();
    actualizarHUDLocal();
    dibujar();
    actualizar();
}