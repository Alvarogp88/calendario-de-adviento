# Calendario de Adviento

Web estática (HTML, CSS y JS, sin servidor). Cada casilla se abre a partir del día N de diciembre, hora de España, y el navegador recuerda qué casillas ya se abrieron.

## Cambiar las sorpresas

Edita `dias.json`:

- `anio`: el año del calendario.
- `titulo`, `subtitulo`, `firma`: textos de la portada.
- `dias`: un apartado por día con `titulo` y `mensaje`. Opcionales: `imagen` (por ejemplo `./img/foto1.jpg`, guarda la foto en `img/`), `enlace` y `textoEnlace`.

## Audios y vídeos dentro de la carta

Si `enlace` es un audio o un vídeo, se reproduce dentro de la carta en vez de mostrar un botón:

- Archivo propio: súbelo a `media/` y pon `"enlace": "./media/dia5.mp3"` (audio: mp3, m4a, wav, ogg) o `"./media/dia20.mp4"` (vídeo: mp4, webm, mov). Para el móvil, mejor mp3/m4a y mp4. Máximo 25 MB por archivo si lo subes desde la web de GitHub.
- YouTube (también "no listado"), Google Drive (compartido como "cualquiera con el enlace") o Spotify: pega el enlace tal cual.
- Para Drive, añade `"tipo": "audio"` o `"tipo": "video"` para que el reproductor tenga el tamaño correcto.
- Mientras el enlace sea un hueco `{{ASÍ}}` no se muestra nada. Otros enlaces siguen saliendo como botón.

## Probar

- `?fecha=2026-12-10` al final de la dirección simula ese día.
- `?todo=1` abre todas las casillas.
- Para verla en local: `python3 -m http.server` y abre http://localhost:8000 (con doble clic sobre `index.html` no carga `dias.json`).
