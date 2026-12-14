/**
 * Menú de MITSURI-MD · texto limpio, sin botones.
 *
 * Reglas del diseño:
 *  · Una sola línea divisoria (╌) separa bloques: no hay cajas de bordes
 *    que se desalinean cuando la línea es larga.
 *  · Las categorías van con su emoji, su nombre y su cantidad de comandos.
 *  · Los comandos van numerados: `01  *.play* `canción`` y debajo la
 *    descripción, así siempre se lee de arriba a abajo y en orden.
 */
import { bot, categories, menu, theme } from '../config.js';
import { sendButtons, sendList } from './buttons.js';
import { commandCount, getCommandsByCategory, allCommands } from './loader.js';
import { getPrefixes } from './db.js';
import { truncate } from './utils.js';
import type { Message, Socket, Command } from './types.js';
import type { CategoryConfig } from './config-types.js';

export interface MenuOptions { quoted?: Message | boolean; page?: number }

/** Línea divisoria única de todo el menú. */
export const SEP = '╌'.repeat(18);
/** Comandos por página, desde `config.menu.porPagina`. */
export const porPagina = (): number => (Number(menu.perPage) > 0 ? Number(menu.perPage) : 10);

/** Atajos a los textos de `config.theme`. */
const E = (): any => (theme as any).emojis || {};
const T = (): any => (theme as any).labels || {};

const ordenados = (cmds: Command[]): Command[] =>
  [...cmds].sort((a, b) => a.name.localeCompare(b.name, 'es'));

const num = (n: number): string => String(n).padStart(2, '0');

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

/** Encabezado: nombre, frase y los tres datos que importan. */
export function header(): string {
  const prefijos = getPrefixes();
  const e = E();
  const t = T();
  return [
    theme.menuTitle,
    `_${theme.menuSubtitle}_`,
    SEP,
    `${e.dueno} ${t.dueno} · *${bot.owner.name}*${bot.owner.number ? ` (+${bot.owner.number})` : ''}`,
    `${e.prefijo} ${t.prefijo} · *${prefijos.join(' ') || '—'}*`,
    `${e.comandos} ${t.comandos} · *${commandCount()}*`,
    SEP,
  ].join('\n');
}

/** Una categoría en el menú principal. */
function filaCategoria(cat: CategoryConfig): string {
  return `${cat.emoji} *${cat.name}* · ${categoryCommands(cat).length}`;
}

/** Un comando dentro de su categoría: número, uso y descripción. */
function filaComando(n: number, cmd: Command): string {
  const uso = `${bot.prefix}${cmd.name}${cmd.usage ? ` ${cmd.usage}` : ''}`;
  return [`${num(n)}  \`${uso}\``, `      ↳ ${cmd.description}`].join('\n');
}

/** Menú principal en texto. */
export function mainMenuText(page = 1, perPage = porPagina()): string {
  const e = E();
  const t = T();
  const cats = categoriasConComandos();
  const pages = Math.max(1, Math.ceil(cats.length / perPage));
  const p = Math.min(Math.max(1, page), pages);
  const slice = cats.slice((p - 1) * perPage, p * perPage);

  const cuerpo = slice.map(filaCategoria).join('\n');
  const pie = [`_${cats.length} ${t.categorias} · página ${p}/${pages}_`];
  if (pages > 1) pie.push(`_${t.verMas}:_ \`${bot.prefix}menu ${p < pages ? p + 1 : 1}\``);
  pie.push(`_${t.entrar}_ \`${bot.prefix}menu <categoría>\``);

  return [
    header(),
    `${e.menu} *${t.menu}*`,
    '',
    cuerpo,
    '',
    ...pie,
  ].join('\n');
}

/** Menú principal: texto (por defecto), lista desplegable o botones. */
export async function sendMainMenu(sock: Socket, jid: string, opts: MenuOptions = {}): Promise<any> {
  const cats = categoriasConComandos();
  const main = categories.main;
  const page = Math.max(1, opts.page ?? 1);

  if (menu.style === 'text') {
    return sock.sendMessage(jid, { text: truncate(mainMenuText(page), 4000) }, { quoted: opts.quoted });
  }

  const text = mainMenuText(page);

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

  return sendList(sock, jid, {
    text, title: `${bot.name} · Menú`, buttonLabel: menu.listButtonLabel,
    sections: [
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
    ],
    image: menu.showBanner ? main.banner : undefined,
    footer: theme.footer, link: { label: main.linkLabel, url: main.link },
    quoted: opts.quoted,
  });
}

/** Menú de una categoría: sólo los comandos, numerados y en orden. */
export async function sendCategoryMenu(sock: Socket, jid: string, categoryId: string, opts: MenuOptions = {}): Promise<any> {
  const cat = categories[categoryId];
  if (!cat) {
    return sock.sendMessage(jid, { text: `${E().error} La categoría *${categoryId}* no existe.` }, { quoted: opts.quoted });
  }

  const e = E();
  const t = T();
  const perPage = porPagina();
  const cmds = categoryCommands(cat);
  const pages = Math.max(1, Math.ceil(cmds.length / perPage));
  const page = Math.min(Math.max(1, opts.page ?? 1), pages);
  const desde = (page - 1) * perPage;
  const slice = cmds.slice(desde, desde + perPage);

  const bloques = slice.length
    ? slice.map((c, i) => filaComando(desde + i + 1, c)).join('\n\n')
    : '_Esta categoría no tiene comandos ahora._';

  const pie = [`_${cmds.length} ${t.comandos} · página ${page}/${pages}_`];
  if (page < pages) pie.push(`_${t.siguiente}:_ \`${bot.prefix}menu ${cat.id} ${page + 1}\``);
  if (page > 1) pie.push(`_${t.anterior}:_ \`${bot.prefix}menu ${cat.id} ${page - 1}\``);
  pie.push(`_${t.detalle}:_ \`${bot.prefix}help <comando>\``);

  const text = [
    `${cat.emoji} *${cat.name.toUpperCase()}*`,
    `_${cat.description}_`,
    SEP,
    '',
    bloques,
    '',
    SEP,
    ...pie,
  ].join('\n');

  return sock.sendMessage(jid, { text: truncate(text, 4000) }, { quoted: opts.quoted });
}

/** Lista completa (`.comandos`): categoría por categoría, sin repetidos. */
export function allCommandsText(): string {
  const vistos = new Set<string>();
  const bloques = categoriasConComandos().map((cat) => {
    const cmds = categoryCommands(cat).filter((c) => {
      if (vistos.has(c.name)) return false;
      vistos.add(c.name);
      return true;
    });
    if (!cmds.length) return '';
    const lista = cmds.map((c) => `\`${bot.prefix}${c.name}\``).join(' · ');
    return `${cat.emoji} *${cat.name.toUpperCase()}* · ${cmds.length}\n${lista}`;
  }).filter(Boolean);

  const total = allCommands().filter((c) => !c.hidden).length;
  return [
    theme.menuTitle,
    ...bloques,
    SEP,
    `_${T().total}: ${total} ${T().comandos.toLowerCase()}_`,
  ].join('\n\n');
}

export default {
  sendMainMenu, sendCategoryMenu, mainMenuText, allCommandsText,
  resolveCategory, enabledCategories, categoriasConComandos, categoryCommands, header, SEP, porPagina,
};
