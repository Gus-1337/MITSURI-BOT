import type { ApiConfig, EndpointDef, CategoryConfig } from './config-types.js';

export interface ConfigState {
  config: any;
  endpoints: Record<string, string[] | EndpointDef>;
  categorias: Record<string, { e: string; n: string; d: string; f: string; o: number; only?: string[] }>;
  APIs: Record<string, { url: string; key: string | null }>;
}

const KEY_PARAMS: Record<string, string> = {
  stellar: 'apikey',
};
const API_LABELS: Record<string, string> = {
  stellar: 'Stellar Labs',
  siputzx: 'SiputzX',
};

export function mountConfig(state: ConfigState) {
  const apis: Record<string, ApiConfig> = {};
  const bot: any = {};
  const categories: Record<string, CategoryConfig> = {};
  const menu: any = {};
  const limits: any = {};
  const theme: any = {};

  const cfg = () => state.config;

  function currentApis(): Record<string, { url: string; key: string | null }> {
    return (globalThis as any).APIs || state.APIs;
  }

  function buildApis(): Record<string, ApiConfig> {
    return Object.fromEntries(Object.entries(currentApis()).map(([id, a]) => [id, {
      label: API_LABELS[id] || id,
      baseUrl: a.url.replace(/\/+$/, ''),
      key: a.key || undefined,
      keyParam: a.key ? (KEY_PARAMS[id] || 'apikey') : undefined,
      enabled: true,
      timeoutMs: 35_000,
      docs: a.url,
    }]));
  }

  function buildBot() {
    const c = cfg();
    return {
      name: c.botName,
      shortName: String(c.botName).split('-')[0],
      version: '1.0.0',
      prefixes: (process.env.BOT_PREFIXES || c.prefix).split(''),
      prefix: c.prefix,
      owner: {
        number: [...c.owner][0] ?? '',
        name: c.devName,
        extraJids: [...c.owner].map((n: string) => `${n}@s.whatsapp.net`),
        numbers: new Set(c.owner),
        lids: new Set(c.ownerLids ?? []),
      },
      mode: c.mode ?? (process.env.BOT_MODE || 'public'),
      auth: c.auth ?? (process.env.AUTH_METHOD || 'qr'),
      pairingCode: c.pairingCode ?? process.env.PAIRING_CODE ?? '',
      sessionDir: c.sessionDir ?? (process.env.SESSION_DIR || './session'),
      timezone: c.timezone ?? 'America/Lima',
      language: 'es',
      handleFromMe: c.handleFromMe ?? true,
      ignoreOldMessagesSeconds: c.ignoreOldMessagesSeconds ?? 90,
      rejectCalls: c.rejectCalls ?? true,
      autoReact: c.autoReact ?? '🌸',
    };
  }

  function buildCategories(): Record<string, CategoryConfig> {
    const c = cfg();
    const out: Record<string, CategoryConfig> = {};
    for (const [id, cat] of Object.entries(state.categorias)) {
      out[id] = {
        id,
        name: cat.n,
        emoji: cat.e,
        description: cat.d,
        banner: (c.banners as Record<string, string>)[id] || c.banner,
        link: (c.links as Record<string, string>)[id] || c.links.default,
        linkLabel: '🌐 Más info',
        enabled: true,
        order: cat.o,
        folder: cat.f,
        only: cat.only,
      };
    }
    for (const [alias, target] of Object.entries({ perfil: 'profile', logomaker: 'logo', principal: 'main' })) {
      if (out[target]) out[alias] = { ...out[target], id: alias, enabled: false };
    }
    return out;
  }

  function buildMenu() {
    const c = cfg();
    const m = c.menu || {};
    const t = buildTheme();
    return {
      style: c.menuStyle ?? (process.env.MENU_STYLE || 'list'),
      perPage: Number(m.porPagina) > 0 ? Number(m.porPagina) : 10,
      showBanner: m.mostrarBanner !== false,
      buttonsPerPage: 3,
      listButtonLabel: `${t.emojis.menu} ${t.labels.botonLista}`,
      backLabel: `⬅️ ${t.labels.volver}`,
      nextLabel: `➡️ ${t.labels.siguiente}`,
      prevLabel: `⬅️ ${t.labels.anterior}`,
    };
  }

  function buildLimits() {
    const c = cfg();
    return {
      cooldown: c.cooldown ?? 3,
      maxMediaBytes: c.maxMediaBytes ?? 30 * 1024 * 1024,
      maxTextLength: 4000,
      xpPerMessage: c.xpPerMessage ?? 2,
      xpPerLevel: c.xpPerLevel ?? 100,
      workMin: c.workMin ?? 50,
      workMax: c.workMax ?? 250,
      dailyReward: c.dailyReward ?? 500,
      nsfwEnabled: c.nsfwEnabled ?? false,
    };
  }

  function buildTheme() {
    const c = cfg();
    const t = c.theme || {};
    const emojis = {
      dueno: '👑', prefijo: '🔣', comandos: '📜', menu: '📂',
      ok: '✅', error: '❌', espera: '⏳', comando: '✨', url: '🌐',
      ...(t.emojis || {}),
    };
    const labels = {
      menu: 'MENÚ', ayuda: 'AYUDA',
      dueno: 'Dueño', prefijo: 'Prefijo', comandos: 'Comandos', categorias: 'categorías',
      entrar: 'Entrá con', verMas: 'Ver más', detalle: 'Detalle',
      siguiente: 'Siguiente', anterior: 'Anterior', volver: 'Menú principal',
      botonLista: 'Ver categorías', enlace: 'Más info', opciones: 'Opciones',
      categoria: 'Categoría', uso: 'Uso', ejemplo: 'Ejemplo', alias: 'Alias',
      acceso: 'Acceso', espera: 'Espera', total: 'Total',
      creador: 'Creador', actividad: 'Actividad',
      ...(t.labels || {}),
    };
    return {
      footer: t.footer || `${c.botName} · Multi-Device 💖`,
      saludo: t.saludo || 'Hola',
      bienvenida: t.bienvenida || 'Qué bueno tenerte por aquí.',
      infoTitulo: t.infoTitulo || 'BOT INFO',
      explorar: t.explorar || 'EXPLORA EL MENÚ',
      explorarTexto: t.explorarTexto || 'Elegí una categoría y te muestro todo lo que sé hacer.',
      divisor: t.divisor || '✧ ─── ❀ ─── ✧',
      menuTitle: `🌸 *${c.botName}*`,
      menuSubtitle: t.frase || 'Dulce por fuera, fuerte por dentro.',
      emojis,
      labels,
      errorEmoji: emojis.error,
      loadingEmoji: emojis.espera,
      successEmoji: emojis.ok,
      lines: '╭───────────────╮\n│ {text}\n╰───────────────╯',
    };
  }

  function sync(): void {
    const freshApis = buildApis();
    for (const k of Object.keys(apis)) if (!(k in freshApis)) delete apis[k];
    Object.assign(apis, freshApis);
    Object.assign(bot, buildBot());
    Object.assign(menu, buildMenu());
    Object.assign(limits, buildLimits());
    Object.assign(theme, buildTheme());
    const freshCats = buildCategories();
    for (const k of Object.keys(categories)) if (!(k in freshCats)) delete categories[k];
    Object.assign(categories, freshCats);
  }

  sync();
  return { apis, bot, categories, menu, limits, theme, sync };
}
