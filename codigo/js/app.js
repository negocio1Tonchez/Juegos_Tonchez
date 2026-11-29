const ESTADO = {
    jugador: null,
    juegoActual: null,
    tiempo: 0,
    aciertos: 0,
    timerInterval: null,
    loopId: null,
    preguntaActual: null,
    callbackPoder: null,
    pausado: false,
    musicaActiva: true
};

const MUSICAS = {
    menu: 'audio/menu.mp3',
    mario: 'audio/mario.mp3',
    bomberman: 'audio/bomberman.mp3',
    kart: 'audio/kart.mp3',
    tycoon: 'audio/tycoon.mp3'
};

const INSTRUCCIONES = {
    mario: [
        '⬅️➡️ / A-D: Mover',
        '⬆️ / W / Espacio: Saltar',
        'X / Shift: Fuego',
        '🍄 Crecer • ⭐ Estrella • Tubos seguros'
    ],
    bomberman: [
        'WASD / Flechas: Caminar',
        'Espacio: Bomba',
        '👾 Enemigos desde Nivel 2'
    ],
    kart: [
        '⬆️ / W: Acelerar',
        '⬅️➡️ / A-D: Curvas',
        '❓ Cajas: Turbo',
        '🤖 5 Bots en 3 Pistas'
    ],
    tycoon: [
        '🕹️ Mover: Flechas / W A S D',
        '🎯 Disparar: Clic o Espacio',
        '🔫 Armas: 1 2 3 • Lanzar: X',
        '❓ Pregunta: F (y al caer a 0 HP)'
    ]
};

function reproducirMusica(clave) {
    const audio = document.getElementById('bg-music');
    if (!audio) return;
    audio.src = MUSICAS[clave] || '';
    if (ESTADO.musicaActiva && audio.src) {
        audio.play().catch(() => {});
    }
}

document.getElementById('btn-mute').addEventListener('click', () => {
    const audio = document.getElementById('bg-music');
    ESTADO.musicaActiva = !ESTADO.musicaActiva;
    document.getElementById('btn-mute').textContent = ESTADO.musicaActiva ? '🔊 Música ON' : '🔇 Música OFF';
    if (ESTADO.musicaActiva && audio) audio.play().catch(() => {});
    else if (audio) audio.pause();
});

document.getElementById('btn-entrar').addEventListener('click', async () => {
    const nombre = document.getElementById('input-nombre').value.trim();
    if (!nombre) return alert('Por favor escribe tu nombre.');

    const res = await fetch('api/jugador.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre })
    });
    const data = await res.json();
    if (data.status === 'ok') {
        ESTADO.jugador = data.jugador;
        document.getElementById('lbl-jugador').textContent = ESTADO.jugador.nombre;
        cambiarPantalla('pantalla-menu');
        cargarTodosLosTop5();
        reproducirMusica('menu');
    }
});

function cambiarPantalla(id) {
    document.querySelectorAll('.pantalla').forEach(p => p.classList.remove('activa'));
    document.getElementById(id).classList.add('activa');
}

async function cargarTodosLosTop5() {
    const juegos = ['mario', 'bomberman', 'kart', 'tycoon'];
    const medallas = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    for (const j of juegos) {
        const res = await fetch(`api/ranking.php?juego=${j}`);
        const lista = await res.json();
        const box = document.getElementById(`top-${j}`);
        if (!box) continue;
        if (!Array.isArray(lista) || !lista.length) {
            box.innerHTML = '<em>✨ Sin récords aún. ¡Sé el primero!</em>';
        } else {
            box.innerHTML = '<strong>🏆 Top 5 Mejores:</strong>' + lista.slice(0, 5).map((item, idx) =>
                `<div>${medallas[idx] || '#' + (idx + 1)} <b>${item.nombre}</b> • ⭐${item.aciertos} • ⏱️${item.tiempo_segundos}s</div>`
            ).join('');
        }
    }
}

// Alias por si algún archivo externo llama cargarTodosLosTop3
const cargarTodosLosTop3 = cargarTodosLosTop5;

function iniciarJuego(juego) {
    cancelAnimationFrame(ESTADO.loopId);
    clearInterval(ESTADO.timerInterval);
    if (typeof window._tycoonCleanup === 'function') {
        window._tycoonCleanup();
    }
    if (typeof window._pinguDueloCleanup === 'function') {
        window._pinguDueloCleanup();
    }

    ESTADO.juegoActual = juego;
    ESTADO.tiempo = 0;
    ESTADO.aciertos = 0;
    ESTADO.pausado = false;
    actualizarHUD();

    if (typeof actualizarInstruccionesPC === 'function') {
        actualizarInstruccionesPC(juego);
    } else {
        const listaChips = INSTRUCCIONES[juego] || [];
        document.getElementById('instrucciones-juego').innerHTML = listaChips
            .map(txt => `<span class="chip-tecla">${txt}</span>`)
            .join('');
    }

    cambiarPantalla('pantalla-juego');
    reproducirMusica(juego);

    ESTADO.timerInterval = setInterval(() => {
        if (!ESTADO.pausado) {
            ESTADO.tiempo++;
            actualizarHUD();
        }
    }, 1000);

    const canvas = document.getElementById('gameCanvas');
    const tycoonUI = document.getElementById('tycoon-ui');
    const cont = document.getElementById('area-canvas-contenedor');

    if (cont) {
        cont.style.display = 'flex';
        cont.style.flexDirection = 'column';
        cont.style.justifyContent = 'flex-start';
        cont.style.alignItems = 'center';
        cont.style.padding = '10px 16px 14px';
    }

    if (juego === 'tycoon') {
        if (tycoonUI) tycoonUI.style.display = 'none';
        if (canvas) {
            canvas.style.display = 'block';
            canvas.style.margin = '0 auto';
        }
        if (typeof iniciarTycoon === 'function') iniciarTycoon(canvas);
    } else {
        if (tycoonUI) tycoonUI.style.display = 'none';
        if (canvas) {
            canvas.style.display = 'block';
            canvas.style.margin = '0 auto';
        }
        if (juego === 'mario' && typeof iniciarMario === 'function') iniciarMario(canvas);
        if (juego === 'bomberman' && typeof iniciarBomberman === 'function') iniciarBomberman(canvas);
        if (juego === 'kart' && typeof iniciarKart === 'function') iniciarKart(canvas);
    }

    if (typeof refrescarVisibilidadPad === 'function') {
        refrescarVisibilidadPad();
    }
}

function actualizarHUD() {
    document.getElementById('hud-tiempo').textContent = ESTADO.tiempo;
    document.getElementById('hud-aciertos').textContent = ESTADO.aciertos;
}

const POOL_API_PREGUNTAS_KEY = 'tonchez_api_preguntas_pool_v1';

function prepararPreguntaAleatoria(rawPreg) {
    if (!rawPreg) return null;
    const textoCorrecto = rawPreg.correcta === 'B' ? rawPreg.opcion_b : rawPreg.opcion_a;
    const textoIncorrecto = rawPreg.correcta === 'B' ? rawPreg.opcion_a : rawPreg.opcion_b;

    const correctaEnB = Math.random() < 0.5;
    return {
        materia: rawPreg.materia || 'RETO',
        pregunta: rawPreg.pregunta || '¿Cuál es la respuesta correcta?',
        opcion_a: correctaEnB ? textoIncorrecto : textoCorrecto,
        opcion_b: correctaEnB ? textoCorrecto : textoIncorrecto,
        correcta: correctaEnB ? 'B' : 'A'
    };
}

async function lanzarPreguntaPoder(callbackResultado) {
    ESTADO.pausado = true;
    ESTADO.callbackPoder = callbackResultado;

    let preg = null;
    try {
        const res = await fetch('api/pregunta.php');
        preg = await res.json();
    } catch (_) {
        preg = null;
    }

    if (preg && preg.pregunta && typeof elegirPreguntaSinRepetir === 'function') {
        let pool = [];
        try {
            pool = JSON.parse(localStorage.getItem(POOL_API_PREGUNTAS_KEY) || '[]');
            if (!Array.isArray(pool)) pool = [];
        } catch (_) {
            pool = [];
        }
        if (!pool.some(p => p && p.pregunta === preg.pregunta)) {
            pool.push(preg);
            try { localStorage.setItem(POOL_API_PREGUNTAS_KEY, JSON.stringify(pool)); } catch (_) {}
        }
        const seleccionada = elegirPreguntaSinRepetir(pool);
        if (seleccionada) preg = seleccionada;
    }

    const pregMezclada = prepararPreguntaAleatoria(preg);
    ESTADO.preguntaActual = pregMezclada;

    document.getElementById('preg-materia').textContent = `📚 ${pregMezclada.materia}`;
    document.getElementById('preg-texto').textContent = pregMezclada.pregunta;
    document.getElementById('btn-op-a').textContent = `A) ${pregMezclada.opcion_a}`;
    document.getElementById('btn-op-b').textContent = `B) ${pregMezclada.opcion_b}`;
    document.getElementById('modal-pregunta').classList.add('activo');
}

function responderPregunta(opcionElegida) {
    document.getElementById('modal-pregunta').classList.remove('activo');
    const esCorrecta = Boolean(ESTADO.preguntaActual && opcionElegida === ESTADO.preguntaActual.correcta);
    if (esCorrecta) {
        ESTADO.aciertos++;
        actualizarHUD();
    }
    ESTADO.pausado = false;
    if (ESTADO.callbackPoder) {
        const cb = ESTADO.callbackPoder;
        ESTADO.callbackPoder = null;
        cb(esCorrecta);
    }
}

async function finalizarPartida(mensajeExtra = '') {
    ESTADO.pausado = true;
    clearInterval(ESTADO.timerInterval);
    cancelAnimationFrame(ESTADO.loopId);

    let avisoRanking = '';
    try {
        const res = await fetch('api/ranking.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jugador_id: ESTADO.jugador.id,
                juego: ESTADO.juegoActual,
                aciertos: ESTADO.aciertos,
                tiempo: ESTADO.tiempo
            })
        });
        const dataRanking = await res.json();
        if (dataRanking && dataRanking.guardado === false) {
            avisoRanking = `<br><span style="color:#ffb703;">⚠️ ${dataRanking.mensaje || 'No superaste el Top 5; la partida no se guardó.'}</span>`;
        } else if (dataRanking && dataRanking.guardado === true) {
            avisoRanking = `<br><span style="color:#4cc9f0;">🏆 ¡Entraste al Top 5! Partida guardada.</span>`;
        }
    } catch (_) {
        avisoRanking = '';
    }

    document.getElementById('resumen-final').innerHTML = `
        Jugador: <strong>${ESTADO.jugador.nombre}</strong><br>
        Aciertos: <strong>${ESTADO.aciertos}</strong><br>
        Tiempo total: <strong>${ESTADO.tiempo} segundos</strong>
        ${avisoRanking}
        ${mensajeExtra ? `<br>${mensajeExtra}` : ''}
    `;
    document.getElementById('modal-victoria').classList.add('activo');
}

function seguirJugandoActual() {
    document.getElementById('modal-victoria').classList.remove('activo');
    iniciarJuego(ESTADO.juegoActual);
}

function cerrarVictoriaYMenu() {
    document.getElementById('modal-victoria').classList.remove('activo');
    volverAlMenu();
}

function volverAlMenu() {
    clearInterval(ESTADO.timerInterval);
    cancelAnimationFrame(ESTADO.loopId);
    if (typeof window._tycoonCleanup === 'function') {
        window._tycoonCleanup();
    }
    if (typeof window._pinguDueloCleanup === 'function') {
        window._pinguDueloCleanup();
    }
    cambiarPantalla('pantalla-menu');
    cargarTodosLosTop5();
    reproducirMusica('menu');
}