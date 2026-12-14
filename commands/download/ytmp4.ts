import { extractUrl } from '../../lib/utils.js';
import { descargarVideo, ytdlpDisponible, AYUDA_YTDLP } from '../../lib/ytdl.js';
import type { Command } from '../../lib/types.js';

const command: Command = {
  name: 'ytmp4', aliases: ['ytvideo', 'ytv', 'video'], category: 'download',
  description: 'Descargar video de YouTube', usage: '<url>',
  example: '.ytmp4 https://youtube.com/watch?v=...', cooldown: 10,
  async execute(ctx) {
    const url = extractUrl(ctx.text || '') || extractUrl(ctx.quotedText || '');
    if (!url) return ctx.reply(`❌ Necesito el enlace del video.\n_Ejemplo:_ \`${ctx.prefix}ytmp4 https://youtu.be/...\``);

    if (await ytdlpDisponible()) {
      try {
        await ctx.react('⏳');
        const d = await descargarVideo(url);
        await ctx.react('✅');
        return ctx.send({
          video: d.buffer, mimetype: 'video/mp4',
          caption: `🎬 *${d.titulo}*\n│ ${(d.tamaño / 1048576).toFixed(1)} MB`,
        });
      } catch (error) {
        console.warn('[YTMP4] yt-dlp falló, pruebo la API:', (error as Error).message);
      }
    }

    if (!(await ytdlpDisponible())) return ctx.reply(AYUDA_YTDLP);

    const result = await ctx.api('download.ytmp4', { url });
    return ctx.sendApiResult(result, { as: 'video', caption: '🎬 *MITSURI-MD* · Video' });
  },
};
export default command;
