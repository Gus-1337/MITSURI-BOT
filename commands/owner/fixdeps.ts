import { instalarYtDlp, ytdlpDisponible, ffmpegDisponible, esTermux } from '../../lib/ytdl.js';
import type { Command } from '../../lib/types.js';

const command: Command = {
  name: 'fixdeps', aliases: ['deps', 'ytdlp', 'instalarytdlp', 'arreglardeps'], category: 'owner', access: 'owner',
  description: 'Instalar yt-dlp y ffmpeg (descargas de YouTube)', cooldown: 30,
  async execute(ctx) {
    const yt = await ytdlpDisponible();
    const ff = await ffmpegDisponible();
    if (yt && ff) return ctx.reply('✅ *yt-dlp* y *ffmpeg* ya están instalados.\n_Probá_ `.play <canción>`.');

    await ctx.reply(`⏳ Instalando ${yt ? 'ffmpeg' : 'yt-dlp'}…\n_Esto puede tardar un minuto._`);
    await ctx.react('⏳');
    const r = await instalarYtDlp();
    const ahora = await ytdlpDisponible();
    const ffAhora = await ffmpegDisponible();

    const lineas = [
      ahora ? '✅ *yt-dlp*: OK' : '❌ *yt-dlp*: no se pudo instalar',
      ffAhora ? '✅ *ffmpeg*: OK' : '⚠️ *ffmpeg*: falta (video sin unir)',
      '',
      ahora
        ? '_Ya podés usar_ `.play <canción>` *sin reiniciar*.'
        : (esTermux()
            ? '_Probá a mano:_ `pkg install -y yt-dlp ffmpeg`'
            : '_Probá a mano:_ `pip install -U yt-dlp`'),
    ];
    if (!r.ok) {
      lineas.push(
        '',
        '*Qué se intentó:*',
        '`pkg install -y yt-dlp` · `apt-get install -y yt-dlp` · `pip install -U yt-dlp` · descarga del binario oficial',
        '',
        '_A mano, lo más rápido:_',
        '`pkg install -y yt-dlp ffmpeg`  _(Termux)_',
        '`pip install -U yt-dlp`  _(PC)_',
      );
      if (r.salida) lineas.push('', `\`\`\`${r.salida.slice(-300)}\`\`\``);
    }
    await ctx.react(ahora ? '✅' : '❌');
    return ctx.reply(lineas.join('\n'));
  },
};
export default command;
