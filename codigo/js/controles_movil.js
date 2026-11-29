window.PAD_MOVIL = {
    modo: 'auto', // 'auto' | 'on' | 'off'
    teclas: {}
};

const STORAGE_PREGUNTAS_KEY = 'tonchez_preguntas_global_usadas_v1';

function cargarHistorialGlobalPreguntas() {
    try {
        const raw = localStorage.getItem(STORAGE_PREGUNTAS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function guardarHistorialGlobalPreguntas(lista) {
    try {
        localStorage.setItem(STORAGE_PREGUNTAS_KEY, JSON.stringify(lista));
    } catch (e) {
        // Ignorar si el almacenamiento está lleno o bloqueado
    }
}

window.PREGUNTAS_SIN_REPETIR = {
    globalUsadas: cargarHistorialGlobalPreguntas()
};

function obtenerClaveUnicaPregunta(item, idxFallback = 0) {
    if (!item) return `idx_${idxFallback}`;
    if (typeof item === 'string') return item.trim().toLowerCase();
    const texto = item.pregunta || item.texto || item.enunciado || item.question || item.q || '';
    const opA = item.opcionA || item.a || (Array.isArray(item.opciones) ? item.opciones[0] : '') || '';
    if (texto) {
        return `${String(texto).trim().toLowerCase()}|${String(opA).trim().toLowerCase()}`;
    }
    return JSON.stringify(item);
}

// Al cambiar de juego ya NO se borra el historial global para evitar repeticiones entre juegos
function reiniciarPreguntasSinRepetir() {
    // Mantiene el historial global intacto hasta que pasen todas las preguntas
}

function elegirPreguntaSinRepetir(listaPreguntas) {
    if (!Array.isArray(listaPreguntas) || listaPreguntas.length === 0) {
        return null;
    }

    let usadas = window.PREGUNTAS_SIN_REPETIR.globalUsadas;
    let disponibles = listaPreguntas.filter((item, idx) => {
        const clave = obtenerClaveUnicaPregunta(item, idx);
        return !usadas.includes(clave);
    });

    if (disponibles.length === 0) {
        const clavesBancoActual = new Set(
            listaPreguntas.map((item, idx) => obtenerClaveUnicaPregunta(item, idx))
        );
        usadas = usadas.filter(clave => !clavesBancoActual.has(clave));
        window.PREGUNTAS_SIN_REPETIR.globalUsadas = usadas;
        guardarHistorialGlobalPreguntas(usadas);
        disponibles = [...listaPreguntas];
    }

    const elegida = disponibles[Math.floor(Math.random() * disponibles.length)];
    const claveElegida = obtenerClaveUnicaPregunta(elegida, 0);

    if (!window.PREGUNTAS_SIN_REPETIR.globalUsadas.includes(claveElegida)) {
        window.PREGUNTAS_SIN_REPETIR.globalUsadas.push(claveElegida);
        guardarHistorialGlobalPreguntas(window.PREGUNTAS_SIN_REPETIR.globalUsadas);
    }

    return elegida;
}

function esPantallaTactil() {
    return ('ontouchstart' in window) ||
           (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
           window.innerWidth <= 920;
}

function refrescarVisibilidadPad() {
    const pad = document.getElementById('controles-moviles');
    const btn = document.getElementById('btn-toggle-controles');
    if (!pad) return;

    let mostrar = false;
    if (PAD_MOVIL.modo === 'on') mostrar = true;
    else if (PAD_MOVIL.modo === 'off') mostrar = false;
    else mostrar = esPantallaTactil();

    pad.classList.toggle('activo', mostrar);

    if (btn) {
        const etiquetas = {
            auto: '🎮 Controles: AUTO',
            on: '🎮 Controles: ON',
            off: '🎮 Controles: OFF'
        };
        btn.textContent = etiquetas[PAD_MOVIL.modo] || '🎮 Controles: AUTO';
    }
}

// Dispara eventos keydown/keyup sintéticos para que juegos como Kart respondan siempre
function emitirEventoTeclado(tipo, code, key) {
    const ev = new KeyboardEvent(tipo, {
        code,
        key,
        bubbles: true,
        cancelable: true
    });
    window.dispatchEvent(ev);
    document.dispatchEvent(ev);
}

function vincularBotonHold(idBoton, infoTecla, onPressExtra = null) {
    const btn = document.getElementById(idBoton);
    if (!btn) return;

    const activar = (e) => {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        if (btn.setPointerCapture && e.pointerId !== undefined) {
            try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        }
        btn.classList.add('presionado');
        if (infoTecla) {
            PAD_MOVIL.teclas[infoTecla.code] = true;
            emitirEventoTeclado('keydown', infoTecla.code, infoTecla.key);
        }
        if (typeof onPressExtra === 'function') onPressExtra();
    };

    const desactivar = (e) => {
        if (e && e.cancelable) e.preventDefault();
        btn.classList.remove('presionado');
        if (infoTecla) {
            PAD_MOVIL.teclas[infoTecla.code] = false;
            emitirEventoTeclado('keyup', infoTecla.code, infoTecla.key);
        }
    };

    btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        return false;
    });
    btn.addEventListener('selectstart', (e) => e.preventDefault());

    btn.addEventListener('pointerdown', activar, { passive: false });
    btn.addEventListener('pointerup', desactivar, { passive: false });
    btn.addEventListener('pointercancel', desactivar, { passive: false });
    btn.addEventListener('lostpointercapture', desactivar);
}

function instalarObservadorModalPregunta() {
    const pregEl = document.getElementById('preg-texto');
    const modalEl = document.getElementById('modal-pregunta');
    if (!pregEl || !modalEl) return;

    const registrarTextoActual = () => {
        const txt = (pregEl.textContent || '').trim();
        if (!txt || txt === '¿Pregunta?') return;
        const opA = (document.getElementById('btn-op-a')?.textContent || '').trim();
        const clave = `${txt.toLowerCase()}|${opA.toLowerCase()}`;
        if (!window.PREGUNTAS_SIN_REPETIR.globalUsadas.includes(clave)) {
            window.PREGUNTAS_SIN_REPETIR.globalUsadas.push(clave);
            guardarHistorialGlobalPreguntas(window.PREGUNTAS_SIN_REPETIR.globalUsadas);
        }
    };

    const obs = new MutationObserver(registrarTextoActual);
    obs.observe(pregEl, { childList: true, characterData: true, subtree: true });
}

(function inicializarControlesMoviles() {
    const pad = document.getElementById('controles-moviles');
    if (pad) {
        pad.addEventListener('contextmenu', (e) => e.preventDefault());
        pad.addEventListener('selectstart', (e) => e.preventDefault());
    }

    const btnToggle = document.getElementById('btn-toggle-controles');
    if (btnToggle) {
        btnToggle.addEventListener('click', () => {
            const orden = ['auto', 'on', 'off'];
            const idx = orden.indexOf(PAD_MOVIL.modo);
            PAD_MOVIL.modo = orden[(idx + 1) % orden.length];
            refrescarVisibilidadPad();
        });
    }

    vincularBotonHold('btn-izq', { code: 'ArrowLeft', key: 'ArrowLeft' });
    vincularBotonHold('btn-der', { code: 'ArrowRight', key: 'ArrowRight' });
    vincularBotonHold('btn-arriba', { code: 'ArrowUp', key: 'ArrowUp' });
    vincularBotonHold('btn-abajo', { code: 'ArrowDown', key: 'ArrowDown' });
    vincularBotonHold('btn-saltar', { code: 'Space', key: ' ' }, () => {
        if (typeof window._bomberColocarBomba === 'function') {
            window._bomberColocarBomba();
        }
        if (typeof window._kartAcelerar === 'function') {
            window._kartAcelerar();
        }
    });
    vincularBotonHold('btn-fuego', { code: 'ShiftLeft', key: 'Shift' }, () => {
        if (typeof window._marioDisparar === 'function') {
            window._marioDisparar();
        }
        if (typeof window._kartTurbo === 'function') {
            window._kartTurbo();
        }
    });

    window.addEventListener('blur', () => {
        PAD_MOVIL.teclas = {};
        document.querySelectorAll('.btn-control-movil.presionado').forEach(b => b.classList.remove('presionado'));
    });

    window.addEventListener('resize', refrescarVisibilidadPad);
    window.addEventListener('orientationchange', () => {
        setTimeout(refrescarVisibilidadPad, 120);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', instalarObservadorModalPregunta);
    } else {
        instalarObservadorModalPregunta();
    }

    refrescarVisibilidadPad();
})();