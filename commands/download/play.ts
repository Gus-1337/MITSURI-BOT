import { extractUrl } from '../../lib/utils.js';
import { descargarAudio, ytdlpDisponible, AYUDA_YTDLP } from '../../lib/ytdl.js';
import type { Command } from '../../lib/types.js';

const command: Command = {
  name: 'play', aliases: ['ytmp3', 'musica', 'song', 'audio'], category: 'download',
  description: 'Descargar audio de YouTube por URL o por nombre', usage: '<url o búsqueda>',
  example: '.play https://youtu.be/...', cooldown: 10,
  async execute(ctx) {
    const raw = (ctx.text || ctx.quotedText || '').trim();
    if (!raw) return ctx.reply(`❌ Pásame un enlace o el nombre de la canción.\n_Ejemplo:_ \`${ctx.prefix}play Mitsuri AMV\``);

    // 1) Directo con yt-dlp (rápido y sin depender de APIs).
    if (await ytdlpDisponible()) {
      try {
        await ctx.react('⏳');
        const d = await descargarAudio(raw);
        await ctx.reply(`🎵 *${d.titulo}*\n│ ${(d.tamaño / 1048576).toFixed(1)} MB · ${d.ext.toUpperCase()}`);
        await ctx.react('✅');
        return ctx.send({ audio: d.buffer, mimetype: d.mimetype, ptt: false });
      } catch (error) {
        console.warn('[PLAY] yt-dlp falló, pruebo la API:', (error as Error).message);
      }
    }

    // Sin yt-dlp no hay de dónde bajar: la API de YouTube está caída. Aviso claro.
    if (!(await ytdlpDisponible())) return ctx.reply(AYUDA_YTDLP);

    // 2) La API de siempre (por si yt-dlp falla con ese video puntual).
    const url = extractUrl(raw);
    if (url) {
      const result = await ctx.api('download.ytmp3', { url });
      return ctx.sendApiResult(result, { as: 'audio', caption: '🎵 *MITSURI-MD* · Audio' });
    }
    const search = await ctx.api('search.youtube', { text: raw });
    const filas: any[] = Array.isArray(search.json?.data) ? search.json.data
      : Array.isArray(search.json?.result) ? search.json.result : [];
    const primera = filas.find((r) => r?.url || r?.link);
    if (!primera) return ctx.reply(`🔎 No encontré *${raw}*.\n\n${AYUDA_YTDLP}`);
    const result = await ctx.api('download.ytmp3', { url: primera.url ?? primera.link });
    return ctx.sendApiResult(result, { as: 'audio', caption: `🎵 ${String(primera.title ?? raw).slice(0, 80)}` });
  },
};
export default command;
