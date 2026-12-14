/**
 * Endpoints de las APIs: nombre lógico → ruta.
 *
 *   {text}      lo que escribe el usuario
 *   {url}       un enlace (http…)
 *   {language}  el idioma destino
 *
 * "proveedor:/ruta" usa la URL y la key de `global.APIs` en config.ts.
 * Si una ruta falla, se prueba la siguiente de la lista.
 *
 * Revisado el 31/10/2026: Stellar Labs responde en todo lo que hay acá.
 * SiputzX se usa sólo para la búsqueda de YouTube.
 */
import type { EndpointDef } from './config-types.js';

const STELLAR = 'stellar';

export const endpoints: Record<string, string[] | EndpointDef> = {
  // ── Anime ──────────────────────────────────────────────────────────────
  'anime.waifu': [`${STELLAR}:/anime/waifu`],

  // ── Descargas ──────────────────────────────────────────────────────────
  'download.ytmp3':      [`${STELLAR}:/dl/ytmp3?url={url}`],
  'download.ytmp4':      [`${STELLAR}:/dl/ytmp4?url={url}`],
  'download.tiktok':     [`${STELLAR}:/dl/tiktok?url={url}`],
  'download.instagram':  [`${STELLAR}:/dl/instagram?url={url}`],
  'download.facebook':   [`${STELLAR}:/dl/facebook?url={url}`],
  'download.twitter':    [`${STELLAR}:/dl/twitter?url={url}`],
  'download.spotify':    [`${STELLAR}:/dl/spotify?url={url}`],
  'download.soundcloud': [`${STELLAR}:/dl/soundcloud?url={url}`],
  'download.mediafire':  [`${STELLAR}:/dl/mediafire?url={url}`],

  // ── Búsquedas ──────────────────────────────────────────────────────────
  'search.youtube':   ['siputzx:/api/s/youtube?query={text}'],
  'search.spotify':   [`${STELLAR}:/search/spotify?q={text}&limit=5`],
  'search.pinterest': [`${STELLAR}:/search/pinterest?query={text}`],
  'search.lyrics':    [`${STELLAR}:/tools/lyrics?query={text}`],

  // ── Inteligencia artificial ────────────────────────────────────────────
  'ia.chatgpt':  [`${STELLAR}:/ai/chatgpt?text={text}`],
  'ia.gemini':   [`${STELLAR}:/ai/chatgpt?text={text}`],
  'ia.deepseek': [`${STELLAR}:/ai/chatgpt?text={text}`],
  'ia.llama':    [`${STELLAR}:/ai/chatgpt?text={text}`],

  // ── Stickers y canvas ──────────────────────────────────────────────────
  'canvas.brat': [`${STELLAR}:/tools/brat?text={text}`],

  // ── Herramientas ───────────────────────────────────────────────────────
  'tools.translate': [`${STELLAR}:/tools/translate?text={text}&to={language}`],
  'tools.ssweb':     [`${STELLAR}:/tools/ssweb?url={url}`],
  'tools.short':     [`${STELLAR}:/short/tinyurl?url={url}`],
  'tools.github':    [`${STELLAR}:/stalking/github?username={text}`],
};
