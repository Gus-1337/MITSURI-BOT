import type { Command } from '../../lib/types.js';

const command: Command = {
  name: 'restart', aliases: ['reiniciar', 'reboot', 'reinicio'], category: 'owner', access: 'owner',
  description: 'Reiniciar el bot (vuelve solo con PM2 o panel)', cooldown: 15,
  async execute(ctx) {
    await ctx.reply('♻️ Reiniciando el bot… vuelvo en unos segundos.\n_Si no vuelvo, arrancalo de nuevo con_ `npm start`.');
    setTimeout(() => process.exit(0), 1500);
  },
};
export default command;
