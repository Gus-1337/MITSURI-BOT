import { bot } from '../../config.js';
import { getCommand } from '../../lib/loader.js';
import { SEP, categoriasConComandos, categoryCommands } from '../../lib/menu.js';
import type { Command } from '../../lib/types.js';

const command: Command = {
  name: 'help', aliases: ['ayuda', 'info'], category: 'main',
  description: 'Ver los detalles de un comando', usage: '<comando>', example: '.help play',
  async execute(ctx) {
    const name = (ctx.args[0] || '').replace(/^[.#!\/]/, '').toLowerCase();

    if (!name) {
      const bloques = categoriasConComandos().map((c) =>
        `${c.emoji} *${c.name}* · ${categoryCommands(c).length} · \`${bot.prefix}menu ${c.id}\``,
      );
      return ctx.reply([
        `🌸 *${bot.name} · AYUDA*`,
        SEP,
        ...bloques,
        SEP,
        `_Detalle de un comando:_ \`${bot.prefix}help <comando>\``,
      ].join('\n'));
    }

    const cmd = getCommand(name);
    if (!cmd) return ctx.reply(`❌ El comando *${name}* no existe.\nPrueba con \`${bot.prefix}menu\`.`);

    const uso = `${bot.prefix}${cmd.name}${cmd.usage ? ` ${cmd.usage}` : ''}`;
    const filas = [
      `_${cmd.description}_`,
      SEP,
      `📂 Categoría · *${cmd.category}*`,
      `🔣 Uso · \`${uso}\``,
      cmd.example ? `💡 Ejemplo · \`${cmd.example}\`` : '',
      cmd.aliases?.length ? `🔁 Alias · ${cmd.aliases.map(a => `\`${a}\``).join(' · ')}` : '',
      `🔒 Acceso · *${cmd.access ?? 'all'}*`,
      `⏳ Espera · *${cmd.cooldown ?? 3}s*`,
      SEP,
      `_Ver la categoría:_ \`${bot.prefix}menu ${cmd.category}\``,
    ].filter(l => l !== '');

    return ctx.reply([`✨ *${cmd.name.toUpperCase()}*`, ...filas].join('\n'));
  },
};
export default command;
