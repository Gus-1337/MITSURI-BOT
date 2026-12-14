<div align="center">

<img src="img/mitsuri-titulo.svg" alt="MITSURI-MD" width="100%">

**WhatsApp Multi-Device · 85 comandos · menú por categorías · config plano**

<a href="#-arrancar"><img src="https://img.shields.io/badge/Node-20%2B-34d399?style=for-the-badge&labelColor=0d0d10" alt="Node 20+"></a>
<a href="#-menú"><img src="https://img.shields.io/badge/menú-texto%20limpio-f472b6?style=for-the-badge&labelColor=0d0d10" alt="Menú"></a>
<a href="#-panel-hidencloud--pterodactyl"><img src="https://img.shields.io/badge/panel-HidenCloud-a78bfa?style=for-the-badge&labelColor=0d0d10" alt="Panel"></a>
<a href="#-licencia"><img src="https://img.shields.io/badge/licencia-MIT-fbbf24?style=for-the-badge&labelColor=0d0d10" alt="MIT"></a>

</div>

## ⚡ Arrancar

```bash
git clone https://github.com/Gus-1337/MITSURI-BOT.git
cd MITSURI-BOT && npm install && npm start
```

Requiere **Node 20 o más**. En Android usá Termux de **F-Droid o GitHub** (el de Play Store está muerto). Atajo para Termux: `bash install-termux.sh` — instala Node, git y ffmpeg, y arranca.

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

## 🖥️ Panel HidenCloud / Pterodactyl

Si ves `ERR_MODULE_NOT_FOUND: Cannot find module '/home/container/config.js'` **no falta ningún archivo**: el egg usa `ts-node --esm` con Node 23 y no traduce los imports `.js` → `.ts`. Ya está resuelto: `index.ts` es una entrada mínima (sólo `node:`) que lanza `bot.ts` con `tsx`.

| `MAIN_FILE` | Qué corre el egg | |
|---|---|---|
| `index.ts` | `ts-node --esm index.ts` | ✅ |
| `main.js` | `node main.js` | ✅ |
| `main.cjs` | `ts-node --esm main.cjs` | ✅ |
| — (Startup = `npm start`) | `tsx bot.ts` | ✅ |

Sólo poné **`AUTO_UPDATE=1`** y dale **Restart**. `NODE_PACKAGES` y `NODE_ARGS` vacíos. En Node 20 usá `MAIN_FILE=main.js`.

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

Desde WhatsApp, el dueño tiene `.fix`, `.pull` o `.update`: trae los cambios **sin reiniciar**, respalda tus commits locales, recarga los 85 comandos en caliente y sólo pide reinicio si se tocó el motor (`lib/`, `bot.ts`, `handler.ts`).

## 📁 Estructura

<div align="center">

<img src="img/arquitectura.svg" alt="Estructura del proyecto" width="100%">

</div>

<details>
<summary><b>Árbol completo</b></summary>

```text
MITSURI-BOT/
├── commands/     85 comandos · admin anime download economy fun ia
│                 logomaker main nsfw owner perfil stickers subbot tools
├── lib/          loader · menu · api · buttons · cmd · config-engine
│                 pairing · subbot · respond · db · sharp · quiet
├── config.ts     dueño, prefijo, banners, APIs, categorías
├── bot.ts        socket, vinculación, lock de instancia
├── handler.ts    mensajes, permisos, cooldown, grupos
├── index.ts      entrada mínima para el panel
├── main.js/.cjs  entradas alternativas (PM2 / egg)
└── install-termux.sh · update.sh
```

</details>

<details>
<summary><b>config.ts (ejemplo)</b></summary>

```ts
global.APIs = { stellar: { url: 'https://api.stellarwa.xyz', key: 'proyectsV2' } };

export const config = {
  botName: 'MITSURI-MD', devName: 'GUS', prefix: '.',
  mode: 'public', auth: 'qr', menuStyle: 'text', cooldown: 3, autoReact: '🌸',
};

export const endpoints = {
  'download.ytmp3': ['delirius:/download/ytmp3?url={url}', 'stellar:/dl/ytmp3?url={url}'],
};

export const CATEGORIAS = {
  main: { e: '🌸', n: 'Principal', d: 'Menú e info', f: 'main', o: 1 },
  game: { e: '🎲', n: 'Juegos', d: 'Dados', f: 'fun', o: 10, only: ['dado', 'moneda'] },
};
```

Al guardar el archivo se recarga solo (`fs.watch`), sin reiniciar. `.setprefix`, `.setbanner`, `.setlink` y `.setbotname` persisten en `database/`.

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

La carpeta define la categoría; `.reload` recarga sin reiniciar.

</details>

## 🤖 Sub-bots

Cada sub-bot es **un socket más dentro del mismo proceso**: comparte comandos, `sharp` y handler. En reposo suma ~2 MB, con sesión real **15–40 MB**. Lo que limita no es la RAM sino **CPU** (un solo event loop) y el rate-limit de WhatsApp por IP.

| Escenario | Sub-bots |
|---|---|
| Uso ligero, un proceso | **20–40** (`MAX_SUBBOTS=40`) |
| Stickers, descargas e IA a full | **10–15** |
| Varios procesos con PM2 | **100–150** |

`.serbot`, `.subbots` (activos/límite + RSS), `.delsubbot`. Mismo código de 8 dígitos que el principal.

## 🔒 Seguridad

`session/`, `.env` y `database/` van en `.gitignore` · las keys de `config.ts` conviene moverlas a `.env` · una sola instancia por sesión (lock automático).

## 📄 Licencia

MIT · hecho por **GUS** 🌸
