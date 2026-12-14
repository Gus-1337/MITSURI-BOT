<div align="center">

<img src="img/mitsuri-titulo.svg" alt="MITSURI-MD" width="100%">

**WhatsApp Multi-Device · 67 comandos · menú por categorías · config plano**

<a href="#-arrancar"><img src="https://img.shields.io/badge/Node-20%2B-34d399?style=for-the-badge&labelColor=0d0d10" alt="Node 20+"></a>
<a href="#-menú"><img src="https://img.shields.io/badge/menú-texto%20limpio-f472b6?style=for-the-badge&labelColor=0d0d10" alt="Menú"></a>
<a href="#-apis"><img src="https://img.shields.io/badge/APIs-2%20vivas-34d399?style=for-the-badge&labelColor=0d0d10" alt="APIs"></a>
<a href="#-licencia"><img src="https://img.shields.io/badge/licencia-MIT-fbbf24?style=for-the-badge&labelColor=0d0d10" alt="MIT"></a>

</div>

## ⚡ Arrancar

```bash
git clone https://github.com/Gus-1337/MITSURI-BOT.git
cd MITSURI-BOT && npm install && npm start
```

Requiere **Node 20 o más**. En Android usá Termux de **F-Droid o GitHub** (el de Play Store está muerto). Atajo para Termux: `bash install-termux.sh` — instala Node, git, **yt-dlp y ffmpeg**, y arranca.

**Descargas de YouTube:** `.play` y `.ytmp4` usan **yt-dlp** en tu propia máquina, sin depender de ninguna API.

```bash
pkg install -y yt-dlp ffmpeg      # Termux (lo hace install-termux.sh)
pip install -U yt-dlp             # PC  (+ ffmpeg de tu sistema)
```

Desde WhatsApp: el dueño manda **`.fixdeps`** y el bot instala yt-dlp + ffmpeg solo (en Termux
usa `pkg`, en PC `pip`) y avisa cuando ya puede descargar, sin reiniciar. Si falta, al arrancar
la consola lo dice.

<div align="center">

<img src="img/flujo.svg" alt="Instalar · Vincular · Usar" width="100%">

</div>

## 🔗 Vincular

<div align="center">

<img src="https://img.shields.io/badge/1%20QR-2%20C%C3%B3digo%20de%208%20d%C3%ADgitos-0d0d10?style=flat-square&labelColor=f472b6" alt="">

</div>

Al iniciar el bot pregunta **QR** (`1`) o **código** (`2`). Con código te pide el número y a los 3 s imprime:

```text
 CODIGO DE VINCULACION  : 7493-6258
   Escribí así : 7 4 9 3 6 2 5 8
   Vence en 2 minutos · escribí "nuevo" para pedir otro
```

Los códigos son **sólo números del 2 al 9**: se acabó el «código incorrecto» por confundir la `W` con dos `V` o el `1` con la `I`. El código vence a los 2 min y se renueva solo, sin reiniciar.

```bash
AUTH_METHOD=code PAIRING_NUMBER=51926519334 npm start   # sin preguntar
PAIRING_CODE=24682468                                    # código fijo tuyo
```

## 🌸 Menú

<div align="center">

<img src="img/menu.svg" alt="Ejemplo del menú" width="100%">

</div>

`.menu` muestra el encabezado y las categorías con su cantidad. `.menu <categoría>` lista los comandos **numerados y en orden alfabético**, uno por línea con su descripción debajo — **sin botones**. `.help <comando>` da el detalle, `.comandos` la lista completa sin repetidos (cada comando aparece una sola vez aunque comparta carpeta).

`formato:` cajas parejas con separadores, nada de marcos que se desalinean en el celular.

## 🔌 APIs

Dos, las que responden hoy: **Stellar Labs** (IA, descargas, stickers y herramientas) y **SiputzX** (búsqueda de YouTube). Cada comando pide un nombre lógico (`download.tiktok`) y el bot prueba las rutas en orden: si una falla, sigue la siguiente.

`lib/endpoints.ts` es una lista de una línea por comando. Agregar una API nueva = su URL en `global.APIs` + una ruta ahí.

## 🩹 Problemas frecuentes

| Síntoma | Arreglo |
|---|---|
| `428` / `[ RECONNECT ]` en bucle, «conectado» sin parar | **Dos procesos con la misma `session/`**. `pkill -f "tsx bot.ts"` (o `pm2 delete mitsuri`); si sigue, `rm -rf session && npm start`. El bot bloquea la 2ª instancia con un lock y avisa el PID. |
| No sale el código / sesión cerrada desde el teléfono | `cd ~/MITSURI-BOT && bash update.sh` → opción `2`, tu número, 3–10 s. Sin VPN. |
| `405` al conectar | Versión vieja de WA Web o red bloqueada. `bash update.sh`; el bot consulta `fetchLatestBaileysVersion()`. |
| `sharp` en Android | `npm install --force --no-save @img/sharp-wasm32`. El bot arranca igual; sólo avisan `.sticker` y `.toimg`. |
| Se corta al apagar la pantalla | `termux-wake-lock` + desactivar la optimización de batería. |

## 🔄 Actualizar

```bash
bash update.sh      # git pull + npm install + sesión limpia + arrancar
```

Desde WhatsApp, el dueño tiene `.fix`, `.pull` o `.update`: trae los cambios **sin reiniciar**, respalda tus commits locales, recarga los 67 comandos en caliente y sólo pide reinicio si se tocó el motor (`lib/`, `bot.ts`, `handler.ts`).

## ✏️ Editar el bot

**Todo se maneja desde `config.ts`**, y se aplica **al guardar**, sin reiniciar. No hace falta tocar el motor ni buscar textos por el código:

| Querés cambiar | Dónde |
|---|---|
| Nombre, dueño, prefijo, moneda | `config` |
| Dueño cuando WhatsApp te da un ID `@lid` | `config.owner` (número) y `config.ownerLids` |
| La frase del menú y el pie de los mensajes | `config.theme.frase` / `config.theme.footer` |
| El saludo, la bienvenida y el adorno del menú | `config.theme.saludo` / `bienvenida` / `divisor` |
| Los títulos «BOT INFO» y «EXPLORA EL MENÚ» | `config.theme.infoTitulo` / `explorar` / `explorarTexto` |
| Cualquier palabra o título del menú | `config.theme.labels` |
| Los emojis (dueño, prefijo, comandos, ok, error…) | `config.theme.emojis` |
| Cuántos comandos por página | `config.menu.porPagina` |
| Categorías (nombre, emoji, orden, qué comandos entran) | `CATEGORIAS` |
| Banners y enlaces de cada categoría | `banners` / `links` |
| APIs (url + key) | `global.APIs` |
| Endpoints de las APIs (rutas y fallback) | `lib/endpoints.ts` |
| Prefijo, banner o nombre sin abrir archivos | `.setprefix`, `.setbanner`, `.setbotname` |

```ts
theme: {
  frase: 'Dulce por fuera, fuerte por dentro.',
  footer: '',                        // vacío = "MITSURI-MD · Multi-Device"
  saludo: 'Hola',                    // "Hola, Gus 🌸"
  bienvenida: 'Qué bueno tenerte por aquí.',
  infoTitulo: 'BOT INFO',
  explorar: 'EXPLORA EL MENÚ',
  explorarTexto: 'Elegí una categoría y te muestro todo lo que sé hacer.',
  divisor: '✧ ─── ❀ ─── ✧',
  labels: { menu: 'MENÚ', dueno: 'Dueño', comandos: 'Comandos', total: 'Total' },
  emojis: { dueno: '👑', prefijo: '🔣', comandos: '📜', ok: '✅', error: '❌' },
},
menu: {
  porPagina: 10,
  mostrarBanner: true,
},
```

Con `menuStyle: 'text'` el menú va sin lista desplegable (todo en el mensaje); con `'buttons'` salen botones. Por defecto es la lista con la imagen del bot arriba.

Cambiás `menu: 'CATEGORÍAS'` y el menú dice CATEGORÍAS. Cambiás `dueno: 'Creador'` y el encabezado, el banner de arranque y `.help` lo dicen también.

`config.ts` queda en tres bloques: **APIs**, **el bot** (identidad, banners, links, textos y menú) y **categorías**. Los endpoints de las APIs van aparte, en `lib/endpoints.ts`, para que el config no se llene de rutas.

**Ajustes finos** (cooldown, XP, monedas, límite de sub-bots, modo público/privado) ya tienen un valor sensato por defecto: si querés cambiarlos, agregás la clave al config (`cooldown: 5`, `maxSubbots: 80`, `mode: 'private'`…) y listo.

Comandos nuevos: creás el archivo en la carpeta que corresponde y listo, el loader lo encuentra solo (`.reload` si el bot está corriendo).

## 📁 Estructura

<div align="center">

<img src="img/arquitectura.svg" alt="Estructura del proyecto" width="100%">

</div>

<details>
<summary><b>Árbol completo</b></summary>

```text
MITSURI-BOT/
├── commands/     67 comandos · admin anime download economy fun ia
│                 logomaker main nsfw owner perfil stickers subbot tools
├── lib/          loader · menu · api · buttons · cmd · config-engine
│                 pairing · subbot · respond · db · sharp · quiet
│                 endpoints.ts ← rutas de las APIs con fallback
├── config.ts     dueño, prefijo, banners, APIs, categorías
├── bot.ts        socket, vinculación, lock de instancia
├── handler.ts    mensajes, permisos, cooldown, grupos
├── index.ts      arranque alternativo (sólo node:)
├── main.js/.cjs  arranque alternativo en JavaScript
└── install-termux.sh · update.sh
```

</details>

<details>
<summary><b>config.ts (ejemplo)</b></summary>

```ts
global.APIs = { stellar: { url: 'https://api.stellarwa.xyz', key: 'proyectsV2' } };

export const config = {
  botName: 'MITSURI-MD', devName: 'GUS', prefix: '.', coin: 'coins',
  banner: 'https://.../banner.jpg',
  banners: { main: IMG.gus, download: IMG.dl },
  links:   { default: 'https://github.com/Gus-1337/MITSURI-BOT' },
  theme:   { frase: 'Dulce por fuera...', labels: { menu: 'MENÚ' } },
  menu:    { porPagina: 10, mostrarBanner: true },
};

// lib/endpoints.ts
export const endpoints = {
  'download.ytmp3': ['delirius:/download/ytmp3?url={url}', 'stellar:/dl/ytmp3?url={url}'],
};

export const CATEGORIAS = {
  main: { e: '🌸', n: 'Principal', d: 'Menú e info', f: 'main', o: 1 },
  game: { e: '🎲', n: 'Juegos', d: 'Dados', f: 'fun', o: 10, only: ['dado', 'moneda'] },
};
```

Al guardar el archivo se recarga solo (`fs.watch`), sin reiniciar. `.setprefix`, `.setbanner`, `.setlink` y `.setbotname` persisten en `database/`.

**Dueño y LID:** las cuentas nuevas de WhatsApp usan `@lid` en vez del número. El bot toma siempre el número real (`participantAlt` / `participantPn`) y, si no viene, compara contra `ownerLids`. Si un comando de dueño te dice «solo para el dueño», el bot te muestra tu ID para que lo pegues en el config.

</details>

<details>
<summary><b>Crear un comando</b></summary>

```ts
import { apiCommand } from '../../lib/cmd.js';

export default apiCommand({
  name: 'hola', aliases: ['hi'], description: 'Saluda con IA',
  usage: '<nombre>', endpoint: 'ia.chatgpt', require: true, as: 'text',
});
```

La categoría sale de la carpeta y el ejemplo se arma solo (`.hola <nombre>`). `.reload` recarga sin reiniciar.

</details>

## 🤖 Sub-bots

Cada sub-bot es **un socket más dentro del mismo proceso**: comparte comandos, `sharp` y handler. En reposo suma ~2 MB, con sesión real **15–40 MB**. Lo que limita no es la RAM sino **CPU** (un solo event loop) y el rate-limit de WhatsApp por IP.

| Escenario | Sub-bots |
|---|---|
| Uso ligero, un proceso | **20–40** (`maxSubbots: 40` en `config.ts`) |
| Stickers, descargas e IA a full | **10–15** |
| Varios procesos con PM2 | **100–150** |

`.serbot`, `.subbots` (activos/límite + RSS), `.delsubbot`. Mismo código de 8 dígitos que el principal.

## 🔒 Seguridad

`session/`, `.env` y `database/` van en `.gitignore` · las keys de `config.ts` conviene moverlas a `.env` · una sola instancia por sesión (lock automático).

## 📄 Licencia

MIT · hecho por **GUS** 🌸
