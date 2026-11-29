(() => {
    const RUTA_AUDIO = 'audio/';

    // Mapea cada clave de interfaz/juego al archivo dentro de /audio/
    // Si renombraste los archivos a nombres simples, cámbialos aquí.
    const PISTAS = {
        menu: 'CHIPTUNE MENU MUSIC ♫ Typecast.mp3',
        inicio: 'CHIPTUNE MENU MUSIC ♫ Typecast.mp3',
        mario: 'Super Mario Bros. Theme Song.mp3',
        bomberman: 'Bomberman (NES) Music - Stage Theme.mp3',
        mariokart: 'Main Theme - Mario Kart 64.mp3',
        pinguinos: "Charlie's Here - Pizza Parlor Club Penguin.mp3"
    };

    const player = new Audio();
    player.loop = true;
    player.volume = 0.45;

    let pistaActualClave = null;
    let pendienteReproducir = false;
    let silenciado = localStorage.getItem('tonchez_mute') === '1';

    function construirUrl(archivo) {
        return RUTA_AUDIO + encodeURIComponent(archivo);
    }

    async function intentarPlay() {
        if (silenciado || !player.src) return;
        try {
            await player.play();
            pendienteReproducir = false;
        } catch (err) {
            // El navegador bloqueó autoplay hasta que haya interacción del usuario
            pendienteReproducir = true;
        }
    }

    function reproducirMusica(clave) {
        const normalizada = String(clave || 'menu').toLowerCase().trim();
        const archivo = PISTAS[normalizada] || PISTAS.menu;

        if (pistaActualClave === normalizada && !player.paused) {
            return;
        }

        pistaActualClave = normalizada;
        player.pause();
        player.currentTime = 0;
        player.src = construirUrl(archivo);
        player.load();
        intentarPlay();
    }

    function detenerMusica() {
        pendienteReproducir = false;
        player.pause();
        player.currentTime = 0;
    }

    function setSilencio(estadoMute) {
        silenciado = Boolean(estadoMute);
        localStorage.setItem('tonchez_mute', silenciado ? '1' : '0');
        if (silenciado) {
            player.pause();
        } else {
            intentarPlay();
        }
    }

    function toggleSilencio() {
        setSilencio(!silenciado);
        return silenciado;
    }

    // Desbloquea reproducción automática en el primer clic o tecla del usuario
    ['pointerdown', 'keydown'].forEach((evento) => {
        window.addEventListener(evento, () => {
            if (pendienteReproducir && !silenciado) {
                intentarPlay();
            }
        }, { passive: true });
    });

    // Sincronización automática si existe un objeto global ESTADO con juegoActual
    setInterval(() => {
        if (typeof ESTADO !== 'undefined' && ESTADO && ESTADO.juegoActual) {
            const mapaEstado = {
                mario: 'mario',
                super_mario: 'mario',
                bomberman: 'bomberman',
                mariokart: 'mariokart',
                mario_kart: 'mariokart',
                pinguinos: 'pinguinos',
                guerra_pinguinos: 'pinguinos',
                menu: 'menu'
            };
            const destino = mapaEstado[String(ESTADO.juegoActual).toLowerCase()];
            if (destino && destino !== pistaActualClave) {
                reproducirMusica(destino);
            }
        }
    }, 300);

    window.MusicaTonchez = {
        reproducir: reproducirMusica,
        detener: detenerMusica,
        setSilencio,
        toggleSilencio,
        estaSilenciado: () => silenciado,
        audioElement: player
    };
})();