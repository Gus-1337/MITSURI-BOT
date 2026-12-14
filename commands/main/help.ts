import { bot, theme } from '../../config.js';
import { getCommand } from '../../lib/loader.js';
import { SEP, categoriasConComandos, categoryCommands } from '../../lib/menu.js';
import type { Command } from '../../lib/types.js';

const command: Command = {
  name: 'help', aliases: ['ayuda', 'info'], category: 'main',
  description: 'Ver los detalles de un comando', usage: '<comando>', example: '.help play',
  async execute(ctx) {
    const t = (theme as any).labels || {};
    const name = (ctx.args[0] || '').replace(/^[.#!\/]/, '').toLowerCase();

    if (!name) {
      const bloques = categoriasConComandos().map((c) =>
        `${c.emoji} *${c.name}* · ${categoryCommands(c).length} · \`${bot.prefix}menu ${c.id}\``,
      );
      return ctx.reply([
        `🌸 *${bot.name} · ${t.ayuda ?? 'AYUDA'}*`,
        SEP,
        ...bloques,
        SEP,
        `_${t.detalle ?? 'Detalle'}:_ \`${bot.prefix}help <comando>\``,
      ].join('\n'));
    }

    const cmd = getCommand(name);
    if (!cmd) return ctx.reply(`❌ El comando *${name}* no existe.\nPrueba con \`${bot.prefix}menu\`.`);

    const uso = `${bot.prefix}${cmd.name}${cmd.usage ? ` ${cmd.usage}` : ''}`;
    const filas = [
      `_${cmd.description}_`,
      SEP,
      `📂 ${t.categoria ?? 'Categoría'} · *${cmd.category}*`,
      `🔣 ${t.uso ?? 'Uso'} · \`${uso}\``,
      cmd.example ? `💡 ${t.ejemplo ?? 'Ejemplo'} · \`${cmd.example}\`` : '',
      cmd.aliases?.length ? `🔁 ${t.alias ?? 'Alias'} · ${cmd.aliases.map(a => `\`${a}\``).join(' · ')}` : '',
      `🔒 ${t.acceso ?? 'Acceso'} · *${cmd.access ?? 'all'}*`,
      `⏳ ${t.espera ?? 'Espera'} · *${cmd.cooldown ?? 3}s*`,
      SEP,
      `_Ver la categoría:_ \`${bot.prefix}menu ${cmd.category}\``,
    ].filter(l => l !== '');

    return ctx.reply([`✨ *${cmd.name.toUpperCase()}*`, ...filas].join('\n'));
  },
};
export default command;
