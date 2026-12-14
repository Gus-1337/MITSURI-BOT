import { bot, categories, menu, theme } from '../config.js';
import { sendButtons, sendList } from './buttons.js';
import { commandCount, getCommandsByCategory, allCommands } from './loader.js';
import { getPrefixes } from './db.js';
import { truncate } from './utils.js';
import type { Message, Socket, Command } from './types.js';
import type { CategoryConfig } from './config-types.js';

export interface MenuOptions { quoted?: Message | boolean; page?: number }

const ANCHO = 24;
const LINEA = '─'.repeat(ANCHO);

/** Caja pareja: abre, contenido y cierra con el mismo ancho. */
export function caja(titulo: string, lineas: string[], pie?: string): string {
  const cuerpo = lineas
    .filter((l) => l !== null && l !== undefined && l !== '')
    .map((l) => (l.startsWith('│') ? l : `│ ${l}`));
  const salida = [`╭${LINEA}╮`, `│ ${titulo}`, ...cuerpo, `╰${LINEA}╯`];
  if (pie) salida.push('', `_${pie}_`);
  return salida.join('\n');
}

const ordenados = (cmds: Command[]): Command[] =>
  [...cmds].sort((a, b) => a.name.localeCompare(b.name, 'es'));

/** Categorías activas, ordenadas por `order`. */
export function enabledCategories(): CategoryConfig[] {
  return Object.values(categories).filter((c) => c.enabled).sort((a, b) => a.order - b.order);
}

/** Comandos visibles de una categoría (respeta `folder` y `only` del config). */
export function categoryCommands(cat: CategoryConfig): Command[] {
  let cmds = getCommandsByCategory(cat.folder ?? cat.id).filter((c) => !c.hidden && c.enabled !== false);
  if (cat.only?.length) cmds = cmds.filter((c) => cat.only!.includes(c.name));
  return ordenados(cmds);
}

/** Categorías activas que además tienen comandos para mostrar. */
export function categoriasConComandos(): CategoryConfig[] {
  return enabledCategories().filter((c) => categoryCommands(c).length > 0);
}

export function resolveCategory(input: string): string | null {
  const key = (input || '').trim().toLowerCase();
  if (!key) return null;
  if (categories[key]) return key;
  return Object.values(categories).find((c) =>
    c.name.toLowerCase() === key || c.emoji === input.trim(),
  )?.id ?? null;
}

/** Encabezado del menú: datos del bot, sin relleno. */
export function header(): string {
  const prefijos = getPrefixes();
  return caja(`${theme.menuTitle}`, [
    theme.menuSubtitle,
    '',
    `👑 Dueño: *${bot.owner.name}*${bot.owner.number ? ` (+${bot.owner.number})` : ''}`,
    `🔣 Prefijos: ${prefijos.length ? prefijos.join(' ') : '—'}`,
    `📜 Comandos: ${commandCount()}`,
  ]);
}

/** Menú completo en texto, para cuando no hay botones. */
export function mainMenuText(page = 1, perPage = 8): string {
  const cats = categoriasConComandos();
  const pages = Math.max(1, Math.ceil(cats.length / perPage));
  const p = Math.min(Math.max(1, page), pages);
  const slice = cats.slice((p - 1) * perPage, p * perPage);
  const lista = slice.map((c) => {
    const n = categoryCommands(c).length;
    return `│ ${c.emoji} *${c.name}* · ${n} · \`${bot.prefix}menu ${c.id}\``;
  });
  return [
    header(),
    '',
    caja(`📂 CATEGORÍAS · ${p}/${pages}`, lista),
    '',
    `_Ejemplo: \`${bot.prefix}menu anime\`_`,
  ].join('\n');
}

/** Menú principal: lista desplegable, botones paginados o texto. */
export async function sendMainMenu(sock: Socket, jid: string, opts: MenuOptions = {}): Promise<any> {
  const cats = categoriasConComandos();
  const main = categories.main;
  const page = Math.max(1, opts.page ?? 1);

  if (menu.style === 'text') {
    return sock.sendMessage(jid, { text: truncate(mainMenuText(page), 4000) }, { quoted: opts.quoted });
  }

  const text = header();

  if (menu.style === 'buttons') {
    const perPage = menu.buttonsPerPage;
    const pages = Math.max(1, Math.ceil(cats.length / perPage));
    const p = Math.min(page, pages);
    const buttons = cats.slice((p - 1) * perPage, p * perPage).map((c) => ({
      label: `${c.emoji} ${c.name} (${categoryCommands(c).length})`,
      id: `${bot.prefix}menu ${c.id}`,
    }));
    if (p > 1) buttons.push({ label: menu.prevLabel, id: `${bot.prefix}menu ${p - 1}` });
    if (p < pages) buttons.push({ label: menu.nextLabel, id: `${bot.prefix}menu ${p + 1}` });
    return sendButtons(sock, jid, {
      text, buttons,
      image: menu.showBanner ? main.banner : undefined,
      footer: theme.footer,
      link: { label: main.linkLabel, url: main.link },
      quoted: opts.quoted,
    });
  }

  const secciones = [
    {
      title: '📂 Categorías',
      rows: cats.map((c) => ({
        title: `${c.emoji} ${c.name}`,
        description: `${categoryCommands(c).length} comandos · ${c.description}`,
        id: `${bot.prefix}menu ${c.id}`,
      })),
    },
    {
      title: 'ℹ️ Accesos rápidos',
      rows: [
        { title: '📜 Comandos', description: 'Lista completa por categoría', id: `${bot.prefix}comandos` },
        { title: '🏓 Ping', description: 'Velocidad del bot', id: `${bot.prefix}ping` },
        { title: '📊 Info', description: 'Estado del bot', id: `${bot.prefix}infobot` },
      ],
    },
  ];

  return sendList(sock, jid, {
    text, title: `${bot.name} · Menú`, buttonLabel: menu.listButtonLabel,
    sections: secciones, image: menu.showBanner ? main.banner : undefined,
    footer: theme.footer, link: { label: main.linkLabel, url: main.link },
    quoted: opts.quoted,
  });
}

/** Menú de una categoría: comandos en orden alfabético, paginados. */
export async function sendCategoryMenu(sock: Socket, jid: string, categoryId: string, opts: MenuOptions = {}): Promise<any> {
  const cat = categories[categoryId];
  if (!cat) {
    return sock.sendMessage(jid, { text: `❌ La categoría *${categoryId}* no existe.` }, { quoted: opts.quoted });
  }

  const cmds = categoryCommands(cat);
  const perPage = 10;
  const pages = Math.max(1, Math.ceil(cmds.length / perPage));
  const page = Math.min(Math.max(1, opts.page ?? 1), pages);
  const slice = cmds.slice((page - 1) * perPage, page * perPage);

  const lineas = slice.length
    ? slice.map((c) => `│ ✧ \`${bot.prefix}${c.name}${c.usage ? ` ${c.usage}` : ''}\` — ${c.description}`)
    : ['│ _(esta categoría no tiene comandos ahora)_'];

  const text = caja(
    `${cat.emoji} *${cat.name.toUpperCase()}* · ${page}/${pages}`,
    [cat.description, '', ...lineas],
    `Para el detalle: ${bot.prefix}help <comando>`,
  );

  const buttons: { label: string; id: string }[] = slice.slice(0, 2).map((c) => ({
    label: `ℹ️ ${c.name}`,
    id: `${bot.prefix}help ${c.name}`,
  }));
  if (page > 1) buttons.push({ label: menu.prevLabel, id: `${bot.prefix}menu ${cat.id} ${page - 1}` });
  if (page < pages) buttons.push({ label: menu.nextLabel, id: `${bot.prefix}menu ${cat.id} ${page + 1}` });
  buttons.push({ label: menu.backLabel, id: `${bot.prefix}menu` });

  return sendButtons(sock, jid, {
    text, buttons,
    title: `${cat.emoji} ${cat.name}`,
    image: menu.showBanner ? cat.banner : undefined,
    footer: `${theme.footer} · ${cmds.length} comandos`,
    link: { label: cat.linkLabel, url: cat.link },
    quoted: opts.quoted,
  });
}

/** Lista completa de comandos (`.comandos`): sin repetidos y con totales. */
export function allCommandsText(): string {
  const vistos = new Set<string>();
  const bloques = categoriasConComandos().map((cat) => {
    const cmds = categoryCommands(cat).filter((c) => {
      if (vistos.has(c.name)) return false;
      vistos.add(c.name);
      return true;
    });
    if (!cmds.length) return '';
    return [
      `${cat.emoji} *${cat.name.toUpperCase()}* _(${cmds.length})_`,
      ...cmds.map((c) => `│ ${bot.prefix}${c.name}${c.usage ? ` ${c.usage}` : ''}`),
    ].join('\n');
  }).filter(Boolean);

  const total = allCommands().filter((c) => !c.hidden).length;
  return `${header()}\n\n${bloques.join('\n\n')}\n\n_Total: ${total} comandos_`;
}

export default { sendMainMenu, sendCategoryMenu, mainMenuText, allCommandsText, resolveCategory, enabledCategories, categoriasConComandos, categoryCommands, caja, header };
