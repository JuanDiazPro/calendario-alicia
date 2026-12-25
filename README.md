# Calendario de Adviento para Alicia

Calendario de adviento web (9–25 de diciembre) con candados por fecha, contenido
cifrado, animación de "premio gordo" y sonido. Cada día guarda una carta, una
foto, un vale o una canción.

- **Tecnología:** Vite + React + TypeScript, animaciones con Framer Motion,
  confeti con canvas-confetti, efectos de sonido sintetizados con WebAudio.
- **Sin backend:** se publica como sitio estático en GitHub Pages.
- **Contenido cifrado:** AES-GCM 256 con clave maestra envuelta para cada
  usuario mediante PBKDF2-SHA256. Quien mire el repositorio no ve las sorpresas.

## Accesos

Las credenciales **no** están en el repositorio. Viven en `content/users.json`
(carpeta ignorada por git). Hay dos usuarios:

- **alicia**: su experiencia, con los candados por fecha.
- **juan**: modo creador, ve los 17 días desbloqueados para revisar el contenido.

```json
{
  "alicia": "…",
  "juan": "…"
}
```

Cualquier cambio de contraseña exige volver a cifrar y publicar
(`npm run deploy`). Las sesiones abiertas siguen funcionando porque la clave
maestra se conserva en `content/.master.key`.

## Estructura

```
content/                 material privado (NO se sube)
  users.json             usuario -> contraseña
  config.json            qué hay en cada día
  media/                 fotos, PDFs, vídeos
  .master.key            clave maestra reutilizada entre builds
public/
  audio/theme.mp3        música ambiental
  content/               salida cifrada (generada, NO se sube a main)
scripts/encrypt-content.mjs
src/                     aplicación
tests/                   pruebas de fechas y cifrado
```

## Añadir contenido

Cada día de `content/config.json` admite uno de estos formatos:

```jsonc
// Carta (con PDF opcional)
{
  "kind": "letter",
  "title": "Tres años, tres meses",
  "subtitle": "Opcional",
  "text": "Primer párrafo.\n\nSegundo párrafo.",
  "signature": "Tuyo, siempre",
  "pdf": "carta-d09.pdf"
}

// Foto
{ "kind": "photo", "title": "Nuestro día", "text": "Pie de foto", "media": "foto.jpg" }

// Vídeo
{ "kind": "video", "title": "Un recuerdo", "media": "video.mp4" }

// Audio (nota de voz)
{ "kind": "audio", "title": "Escucha esto, mi amor", "text": "Dale play con calma.", "media": "nota.mp3" }

// Vale / cupón
{
  "kind": "coupon",
  "title": "Un abrazo de diez minutos",
  "description": "Válido cuando quieras.",
  "emoji": "🤗",
  "note": "Sin caducidad."
}

// Canción de Spotify (solo enlaces open.spotify.com)
{ "kind": "spotify", "title": "Nuestra canción", "url": "https://open.spotify.com/track/…" }

// Cuestionario con premio
{
  "kind": "quiz",
  "title": "¿Cuánto me conoces?",
  "subtitle": "Tres preguntas, un premio",
  "intro": "Acierta las tres y te llevas el premio.",
  "questions": [
    { "question": "¿Cuál es mi color favorito?", "options": ["Azul", "Verde"], "answer": 1 }
  ],
  "prize": {
    "title": "Un momento romántico",
    "description": "Un rato abrazados…",
    "emoji": "🥰"
  }
}

// Rasca y gana
{
  "kind": "scratch",
  "title": "Rasca y gana",
  "subtitle": "Hay un premio escondido debajo",
  "intro": "Rasca la tarjeta con el mouse, mi amor.",
  "prize": {
    "title": "Noche de pelis y antojos",
    "description": "Palomitas, nuggets y lo que se te antoje…",
    "emoji": "🍿"
  }
}

// Final (día 25): cuenta regresiva con fuegos artificiales, foto y carta
{
  "kind": "finale",
  "title": "Feliz Navidad, mi amor",
  "photo": "navidad.jpg",
  "text": "Primer párrafo.\n\nSegundo párrafo.",
  "signature": "De aquí al infinito, en pasos de tortuga"
}
```

Si acierta todas las preguntas, el día se convierte en el vale del premio; si falla,
puede volver a intentarlo.

Los archivos referenciados van en `content/media/`. Al cifrar se les asigna un
identificador y se copian a `public/secret/media/`.

## Comandos

```bash
npm install
npm run dev      # desarrollo (cifra antes de arrancar)
npm test         # pruebas de desbloqueo y cifrado
npm run build    # compila a dist/
npm run deploy   # compila y publica en la rama gh-pages
```

### Modo de prueba (solo local)

Con el servidor de desarrollo:

- `http://localhost:5173/?preview=1` desbloquea todos los días.
- `http://localhost:5173/?date=2026-12-20T23:59` simula una fecha concreta.

Estos atajos **no existen en la compilación de producción**.

## Publicación

GitHub Pages sirve la rama `gh-pages`:

1. `npm run deploy`
2. En el repositorio: *Settings → Pages → Source: Deploy from a branch →
   `gh-pages` / (root)*.

La URL queda como `https://<usuario>.github.io/calendario-alicia/`.

## Notas

- **Actualizaciones:** cada build genera un `version.json` y versiona los
  archivos cifrados. Si hay una versión nueva, la página se recarga sola al
  entrar o al volver a la pestaña, así nunca se queda contenido viejo.
- Las fechas se calculan con la hora local del dispositivo y se abren a las
  00:00 del día correspondiente.
- Como todo ocurre en el navegador, el cifrado protege el contenido de miradas
  casuales y del repositorio público, pero no sustituye una autenticación en
  servidor.
- Los efectos de sonido se generan por código; la música ambiental está en
  `public/audio/theme.mp3` y tiene control de volumen y silencio.
