import { bot, theme } from '../../config.js';
import type { Command } from '../../lib/types.js';

const command: Command = {
  name: 'owner', aliases: ['dueno', 'dueño', 'creador', 'contacto'], category: 'main',
  description: 'Muestra el contacto del dueño del bot', cooldown: 5,
  async execute(ctx) {
    const numero = bot.owner.number;
    const nombre = bot.owner.name;
    const t = (theme as any).labels || {};

    const texto = [
      `🌸 *${bot.name}*`,
      `👑 ${t.dueno ?? 'Dueño'} · *${nombre}*`,
      numero ? `📞 *+${numero}*` : '',
      '',
      `_¿Dudas, pedidos o problemas? Escribile._`,
    ].filter(Boolean).join('\n');

    if (!numero) return ctx.reply(texto);

    try {
      const vcard = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${nombre}`,
        `N:${nombre};;;;`,
        `TEL;type=CELL;type=VOICE;waid=${numero}:+${numero}`,
        'END:VCARD',
      ].join('\n');
      await ctx.send({
        contacts: { displayName: nombre, contacts: [{ vcard }] },
      });
      return ctx.reply(texto);
    } catch {
      return ctx.reply(texto);
    }
  },
};
export default command;
