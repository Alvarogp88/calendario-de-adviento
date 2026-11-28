# Calendario de Adviento

Web estática (HTML, CSS y JS, sin servidor). Cada casilla se abre a partir del día N de diciembre, hora de España, y el navegador recuerda qué casillas ya se abrieron.

## Cambiar las sorpresas

Edita `dias.json`:

- `anio`: el año del calendario.
- `titulo`, `subtitulo`, `firma`: textos de la portada.
- `dias`: un apartado por día con `titulo` y `mensaje`. Opcionales: `imagen` (por ejemplo `./img/foto1.jpg`, guarda la foto en `img/`), `enlace` y `textoEnlace` (un botón a una canción, vídeo, etc.).

## Probar

- `?fecha=2026-12-10` al final de la dirección simula ese día.
- `?todo=1` abre todas las casillas.
- Para verla en local: `python3 -m http.server` y abre http://localhost:8000 (con doble clic sobre `index.html` no carga `dias.json`).
