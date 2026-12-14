import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import chalk from 'chalk';
import { mountConfig } from './lib/config-engine.js';
import { endpoints } from './lib/endpoints.js';

export { endpoints };
import type { EndpointDef } from './lib/config-types.js';

export type { ApiConfig, ApiName, EndpointDef, EndpointProvider, CategoryConfig } from './lib/config-types.js';

/* ════════════════════════════════════════════════════════════════════════
   MITSURI-MD · CONFIG
   Acá se cambia todo: nombre, prefijo, dueño, banners, links, menú y APIs.
   Guardás el archivo y se aplica solo, sin reiniciar.
   Los endpoints de las APIs viven en `lib/endpoints.ts`.
   ════════════════════════════════════════════════════════════════════════ */

/* ─── 1 · APIs ─────────────────────────────────────────────────────────── */

// Dueño del bot: número con código de país, sin + ni espacios
const ownerNumbers = new Set(['51964195554']);

// Si WhatsApp te identifica con un ID @lid (los números nuevos), ponelo acá también
// y el bot te reconoce como dueño igual. Lo ves con `.infobot`.
const ownerLids = new Set(['101907544703224']);

if (process.env.OWNER_NUMBER) ownerNumbers.add(process.env.OWNER_NUMBER.replace(/[^0-9]/g, ''));
if (process.env.OWNER_LID) ownerLids.add(process.env.OWNER_LID.replace(/[^0-9]/g, ''));

global.api = {
  url: 'https://api.stellarwa.xyz',
  key: process.env.STELLAR_API_KEY || 'proyectsV2',
};

global.APIs = {
  stellar: { url: 'https://api.stellarwa.xyz', key: process.env.STELLAR_API_KEY || 'proyectsV2' },
  siputzx: { url: 'https://api.siputzx.my.id', key: null },
};

declare global {
  var api: { url: string; key: string | null };
  var APIs: Record<string, { url: string; key: string | null }>;
}

/* ─── 2 · EL BOT ───────────────────────────────────────────────────────── */

// Imágenes de los banners (varias categorías comparten la misma)
const IMG = {
  gus:    'https://cdn.dix.lat/me/g31n_20260927-c91x-glg3-4178.jpg',
  ia:     'https://cdn.dix.lat/me/h7xu_20260927-c91x-2x9p-d0ab.jpg',
  dl:     'https://cdn.dix.lat/me/c8a7_20260927-c91x-xs62-7697.jpg',
  perfil: 'https://cdn.dix.lat/me/ellu_20260927-c91x-gnxo-633a.png',
  extra:  'https://cdn.dix.lat/me/q2se_20261008-r2x1-0f9o-f489.jpg',
  base:   'https://u.pone.rs/djdhfkyy.jpg',
};

export const config = {
  // Identidad
  botName: process.env.BOT_NAME || 'MITSURI-MD',
  devName: process.env.OWNER_NAME || 'GUS',
  prefix: process.env.BOT_PREFIX || '.',
  owner: ownerNumbers,
  ownerLids,
  coin: 'coins',
  banner: 'https://d0mwa043ankuvadx.public.blob.vercel-storage.com/nyx/oSDc1z4.jpeg',
  icon: 'https://d0mwa043ankuvadx.public.blob.vercel-storage.com/nyx/oSDc1z4.jpeg',
  api: { url: 'https://api.stellarwa.xyz', key: process.env.STELLAR_API_KEY || 'proyectsV2' },

  // Banners de cada categoría (el que no esté usa `banner`)
  banners: {
    main: IMG.gus,      owner: IMG.gus,
    info: IMG.ia,       ia: IMG.ia,
    download: IMG.dl,
    profile: IMG.perfil, perfil: IMG.perfil,
    logo: IMG.extra,    otros: IMG.extra,   subbot: IMG.extra, logomaker: IMG.extra,
    admin: IMG.base,    stickers: IMG.base, tools: IMG.base,   utils: IMG.base,
    fun: IMG.base,      game: IMG.base,     economy: IMG.base, gacha: IMG.base,
    anime: IMG.base,    nsfw: IMG.base,
  },

  // Link de cada categoría (el que no esté usa `links.default`)
  links: {
    default:  'https://github.com/Gus-1337/MITSURI-BOT',
    download: 'https://api.delirius.online/download',
    tools:    'https://api.delirius.online/tools',
    utils:    'https://api.delirius.online/tools',
    logo:     'https://api.delirius.online/canvas',
    anime:    'https://api.delirius.online/anime',
    ia:       'https://api.stellarwa.xyz/home#endpoints',
  },

  // Textos y apariencia
  theme: {
    frase: 'Dulce por fuera, fuerte por dentro.',
    footer: '',                       // vacío = "<nombre> · Multi-Device"

    // Menú principal
    saludo: 'Hola',                       // "Hola, Gus 🌸"
    bienvenida: 'Qué bueno tenerte por aquí.',
    infoTitulo: 'BOT INFO',
    explorar: 'EXPLORA EL MENÚ',
    explorarTexto: 'Elegí una categoría y te muestro todo lo que sé hacer.',
    divisor: '✧ ─── ❀ ─── ✧',

    emojis: {
      dueno: '👑', prefijo: '🔣', comandos: '📜', menu: '📂',
      ok: '✅', error: '❌', espera: '⏳', comando: '✨', url: '🌐',
    },
    labels: {
      menu: 'MENÚ', ayuda: 'AYUDA', dueno: 'Dueño', prefijo: 'Prefijo', comandos: 'Comandos',
      categorias: 'categorías', entrar: 'Entrá con', verMas: 'Ver más', detalle: 'Detalle',
      creador: 'Creador', actividad: 'Actividad',
      siguiente: 'Siguiente', anterior: 'Anterior', volver: 'Menú principal',
      botonLista: 'categorías', enlace: 'Más info', opciones: 'Opciones', total: 'Total',
      categoria: 'Categoría', uso: 'Uso', ejemplo: 'Ejemplo', alias: 'Alias',
      acceso: 'Acceso', espera: 'Espera',
    },
  },

  // Menú
  menu: {
    porPagina: 10,        // comandos por página dentro de una categoría
    mostrarBanner: true,  // imagen de la categoría en modo lista/botones
  },
};

/* ─── 3 · CATEGORÍAS DEL MENÚ ──────────────────────────────────────────── */
/* e = emoji · n = nombre · d = descripción · f = carpeta · o = orden
   only = qué comandos entran (para las que comparten carpeta)              */

export const CATEGORIAS: Record<string, { e: string; n: string; d: string; f: string; o: number; only?: string[] }> = {
  main:      { e: '🌸', n: 'Principal',    d: 'Menú, ayuda e información',       f: 'main',      o: 1 },
  info:      { e: 'ℹ️', n: 'Información',  d: 'Estado y comandos del bot',       f: 'main',      o: 2,  only: ['ping', 'infobot', 'comandos', 'help'] },
  download:  { e: '📥', n: 'Descargas',    d: 'YouTube, TikTok, IG, Spotify…',    f: 'download',  o: 3 },
  profile:   { e: '👤', n: 'Perfil',       d: 'Registro, nivel y perfil',        f: 'perfil',    o: 4 },
  ia:        { e: '🤖', n: 'Inteligencia', d: 'ChatGPT, Gemini y más IA',        f: 'ia',        o: 5 },
  anime:     { e: '🎏', n: 'Anime',        d: 'Waifus, nekos e interacciones',    f: 'anime',     o: 6 },
  gacha:     { e: '🎴', n: 'Gacha',        d: 'Personajes aleatorios',            f: 'anime',     o: 7,  only: ['waifu'] },
  stickers:  { e: '🖼️', n: 'Stickers',     d: 'Convierte imágenes y crea citas',  f: 'stickers',  o: 8 },
  fun:       { e: '🎮', n: 'Diversión',    d: 'Juegos, retos y generadores',      f: 'fun',       o: 9 },
  game:      { e: '🎲', n: 'Juegos',       d: 'Dados, monedas y apuestas',        f: 'fun',       o: 10, only: ['dado', 'moneda'] },
  economy:   { e: '💰', n: 'Economía',     d: 'Monedas, daily, work y ranking',   f: 'economy',   o: 11 },
  tools:     { e: '🛠️', n: 'Herramientas', d: 'Traductor, capturas, QR, clima',   f: 'tools',     o: 12 },
  utils:     { e: '🧰', n: 'Utilidades',   d: 'Búsquedas y utilidades',           f: 'tools',     o: 13, only: ['traducir', 'ssweb', 'acortar', 'github', 'ytsearch', 'spotifysearch', 'letra', 'pinterest'] },
  logo:      { e: '✒️', n: 'Logomaker',    d: 'Crea logos y efectos de texto',    f: 'logomaker', o: 14 },
  admin:     { e: '👑', n: 'Grupos',       d: 'Administración de grupos',         f: 'admin',     o: 15 },
  owner:     { e: '⚙️', n: 'Dueño',        d: 'Solo para los dueños del bot',     f: 'owner',     o: 16 },
  subbot:    { e: '🤖', n: 'Sub-Bots',     d: 'Vincula números secundarios',      f: 'subbot',    o: 17 },
  otros:     { e: '📦', n: 'Otros',        d: 'Extras y moderación',              f: 'subbot',    o: 18, only: ['serbot', 'subbots', 'delsubbot'] },
  nsfw:      { e: '🔞', n: 'NSFW',         d: 'Bloqueado por defecto',            f: 'nsfw',      o: 19 },
};

/* ─── 4 · MOTOR (no hace falta tocar nada de acá para abajo) ───────────── */

const engine = mountConfig({ config, endpoints, categorias: CATEGORIAS, APIs: global.APIs });

export const apis = engine.apis;
export const bot = engine.bot;
export const categories = engine.categories;
export const menu = engine.menu;
export const limits = engine.limits;
export const theme = engine.theme;
export const syncConfig = engine.sync;
export const globalAPIs = global.APIs;

const __filename = fileURLToPath(import.meta.url);
let watcher: fs.FSWatcher | null = null;
let reloading = false;

function watchConfig(): void {
  if (reloading || process.env.CONFIG_WATCH === '0') return;
  try {
    watcher?.close();
    watcher = fs.watch(__filename, async (event) => {
      if (event !== 'change' || reloading) return;
      reloading = true;
      watcher?.close();
      console.log(chalk.gray(`Updated ${path.basename(__filename)}`));
      try {
        const fresh = await import(`${import.meta.url}?update=${Date.now()}`);
        Object.assign(config, fresh.config);
        global.api = fresh.config.api;
        global.APIs = fresh.globalAPIs;
        Object.assign(CATEGORIAS, fresh.CATEGORIAS);
        Object.assign(endpoints, fresh.endpoints);
        for (const k of Object.keys(endpoints)) if (!(k in fresh.endpoints)) delete endpoints[k];
        syncConfig();
        console.log(chalk.green('✔ Config recargada en caliente'));
      } catch (error) {
        console.error(chalk.red('✖ Error al recargar config.ts:'), error);
      }
      reloading = false;
      setTimeout(watchConfig, 800);
    });
    watcher.unref?.();
  } catch {
    return;
  }
}

if (!import.meta.url.includes('?update=')) watchConfig();

export default config;
