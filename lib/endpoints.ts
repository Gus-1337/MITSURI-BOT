/**
 * Endpoints de las APIs: nombre lógico → lista de rutas con fallback.
 *
 *   {text}  {url}  {language}  {effect} …  se reemplazan por lo que escribe el usuario.
 *   "proveedor:/ruta" → usa la URL y la key de `global.APIs` en config.ts.
 *
 * Vive aparte de config.ts para que ese archivo quede cortito y fácil de editar.
 * Se prueba en orden: si la primera falla, pasa a la siguiente.
 */
import type { EndpointDef } from './config-types.js';

export const endpoints: Record<string, string[] | EndpointDef> = {
  'anime.waifu':       ['delirius:/anime/waifu', 'delirius:/anime/neko', 'stellar:/anime/waifu'],
  'anime.neko':        ['delirius:/anime/neko'],
  'anime.foxgirl':     ['delirius:/anime/foxgirl'],
  'anime.interaction': ['delirius:/reactions/{text}', 'stellar:/sfw/interaction?type={text}'],
  'anime.info':        ['delirius:/anime/animeinfo?query={text}', 'delirius:/search/anilist?q={text}'],

  'download.ytmp3':      ['delirius:/download/ytmp3?url={url}', 'stellar:/dl/ytmp3?url={url}'],
  'download.ytmp4':      ['delirius:/download/ytmp4?url={url}&format=360p', 'stellar:/dl/ytmp4?url={url}'],
  'download.tiktok':     ['delirius:/download/tiktok?url={url}', 'stellar:/dl/tiktok?url={url}'],
  'download.instagram':  ['delirius:/download/instagram?url={url}', 'stellar:/dl/instagram?url={url}'],
  'download.spotify':    ['delirius:/download/spotifydl?url={url}', 'stellar:/dl/spotify?url={url}'],
  'download.facebook':   ['delirius:/download/facebook?url={url}', 'stellar:/dl/facebook?url={url}'],
  'download.twitter':    ['delirius:/download/twitter?url={url}', 'stellar:/dl/twitter?url={url}'],
  'download.mediafire':  ['delirius:/download/mediafire?url={url}', 'stellar:/dl/mediafire?url={url}'],
  'download.soundcloud': ['delirius:/download/soundcloud?url={url}', 'stellar:/dl/soundcloud?url={url}'],
  'download.gitclone':   ['delirius:/download/gitclone?url={url}'],

  'search.youtube':   ['delirius:/search/ytsearch?q={text}', 'siputzx:/api/s/youtube?query={text}'],
  'search.spotify':   ['delirius:/search/spotify?q={text}&limit=5'],
  'search.lyrics':    ['delirius:/search/lyrics?query={text}'],
  'search.pinterest': ['delirius:/search/pinterest?text={text}'],
  'search.npm':       ['delirius:/search/npm?q={text}&limit=3', 'stellar:/tools/npmjs?q={text}'],
  'search.wiki':      ['delirius:/search/wiki?q={text}&language=es'],
  'search.playstore': ['delirius:/search/playstore?q={text}&limit=5&lang=es'],

  'ia.chatgpt':  ['stellar:/ai/chatgpt?text={text}', 'delirius:/ia/chatgpt?q={text}'],
  'ia.gemini':   ['delirius:/ia/gemini?query={text}', 'stellar:/ai/chatgpt?text={text}'],
  'ia.deepseek': ['stellar:/ai/chatgpt?text={text}', 'delirius:/ia/chatgpt?q={text}'],
  'ia.llama':    ['stellar:/ai/chatgpt?text={text}', 'delirius:/ia/chatgpt?q={text}'],

  'canvas.brat':        ['stellar:/tools/brat?text={text}', 'delirius:/canvas/brat?text={text}'],
  'canvas.ttp':         ['delirius:/canvas/ttp?text={text}'],
  'canvas.attp':        ['delirius:/canvas/attp?text={text}'],
  'canvas.ephoto':      ['delirius:/tools/ephoto?effect={effect}&text={text}'],
  'canvas.createqr':    ['delirius:/canvas/createqr?text={text}'],
  'canvas.quotly':      ['delirius:/canvas/quotly?image={image}&username={name}&text={text}', 'stellar:/tools/quotesticker?text={text}'],
  'canvas.emojimix':    ['delirius:/tools/mixed?emoji1={emoji1}&emoji2={emoji2}', 'stellar:/tools/emojimix?emoji1={emoji1}&emoji2={emoji2}'],
  'canvas.ship':        ['delirius:/canvas/ship?image1={image1}&image2={image2}&name1={name1}&name2={name2}&percentage={percentage}&text={text}'],
  'canvas.book':        ['delirius:/canvas/book?text={text}&footer={footer}'],
  'canvas.bratvideo':   ['delirius:/canvas/bratvideo?text={text}'],

  'tools.translate':  ['popcat:/v2/translate?text={text}&to={language}', 'delirius:/tools/translate?text={text}&language={language}'],
  'tools.ssweb':      ['delirius:/tools/ssweb?url={url}', 'stellar:/tools/ssweb?url={url}'],
  'tools.short':      ['stellar:/short/tinyurl?url={url}', 'delirius:/shorten/tinyurl?url={url}'],
  'tools.github':     ['stellar:/stalking/github?username={text}'],
  'tools.weather':    ['delirius:/ia/weather?query={text}'],
  'tools.random':     ['delirius:/random/{type}'],
  'tools.checknsfw':  ['delirius:/tools/checknsfw?image={url}'],
};
