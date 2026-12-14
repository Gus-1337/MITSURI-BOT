/**
 * ╔═══════════════════════════════════════════════════════════╗
 * ║  🌸 MITSURI-MD · Punto de entrada                           ║
 * ║  WhatsApp Multi-Device (Baileys beta) · QR o Pairing Code   ║
 * ║  Conexión basada en el flujo que sí entrega el código        ║
 * ╚═══════════════════════════════════════════════════════════╝
 */
import 'dotenv/config';
import './lib/quiet.js';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';
import chalk from 'chalk';
import P from 'pino';
import qrcode from 'qrcode-terminal';
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers,
} from '@whiskeysockets/baileys';

import { config, bot, theme } from './config.js';
import { handleMessage, handleGroupParticipants, invalidateGroupCache } from './handler.js';
import { adquirirLock, liberarLock } from './lib/instance.js';
import { loadCommands, commandCount } from './lib/loader.js';
import { pedirCodigoVinculacion } from './lib/pairing.js';
import { avisosCodigo, desglosarCodigo, esSoloNumerosSeguros, formatearCodigo, generarCodigoSeguro, normalizarCodigo } from './lib/paircode.js';
import { registrarCierre, calcularEspera, hayTormenta } from './lib/reconnect.js';
import { applySettings } from './lib/settings.js';
import { setMainSocket } from './lib/runtime.js';
import { restoreSubs, setSubMessageHandler, setSubWaVersion } from './lib/subbot.js';
import { sleep } from './lib/utils.js';
import { ytdlpDisponible } from './lib/ytdl.js';

const logger = P({ level: process.env.LOG_LEVEL || 'silent' });
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sessionDir = path.resolve(process.cwd(), bot.sessionDir);
let archivoLock = '';
const CODE_TTL_MS = Math.max(5_000, Number(process.env.PAIRING_TTL_MS) || 120_000);
const TTL_TEXTO = CODE_TTL_MS >= 60_000
  ? `${Math.round(CODE_TTL_MS / 60_000)} minuto${Math.round(CODE_TTL_MS / 60_000) === 1 ? '' : 's'}`
  : `${Math.round(CODE_TTL_MS / 1000)} segundos`;
const PAIRING_DELAY_MS = Math.max(1_000, Number(process.env.PAIRING_DELAY_MS) || 3_000);
const ESTILO_CODIGO = (process.env.PAIRING_CODE_STYLE || 'seguro').trim().toLowerCase();
const CODIGO_LEGIBLE = !['aleatorio', 'crockford', 'original', 'off', '0'].includes(ESTILO_CODIGO);

const httpAgent = new https.Agent({ keepAlive: true, maxSockets: 100, keepAliveMsecs: 15000, scheduling: 'fifo' });

const methodCodeQR = process.argv.includes('--qr');
const methodCode = process.argv.includes('code') || process.argv.includes('--code');

let waVersion: number[] | undefined;
let reconnectTimer: NodeJS.Timeout | null = null;
let pairTimer: NodeJS.Timeout | null = null;
let codeRequested = false;
let codeInFlight = false;
let connected = false;
let reiniciando = false;
let pairSuccess = false;
let activeSock: any = null;
let numeroVinculacion = '';
let onNuevoCodigo: (() => void) | null = null;
const cierres: number[] = [];

function normalizePhone(input: any): string {
  let s = String(input ?? '').replace(/\D/g, '');
  if (!s) return '';
  s = s.replace(/^0+/, '');
  if (s.length === 10 && s.startsWith('3')) s = '57' + s;
  if (process.env.PAIRING_LEGACY_PREFIX === '1') {
    if (s.startsWith('52') && !s.startsWith('521') && s.length >= 12) s = '521' + s.slice(2);
    if (s.startsWith('54') && !s.startsWith('549') && s.length >= 11) s = '549' + s.slice(2);
  }
  return s;
}

function limpiarSesion(): void {
  if (fs.existsSync(sessionDir)) {
    try { fs.rmSync(sessionDir, { recursive: true, force: true }); } catch { /* ignorar */ }
  }
  fs.mkdirSync(sessionDir, { recursive: true });
}

function banner(): void {
  console.log(`\n  🌸  ${bot.name} v${bot.version}`);
  console.log(`  ${'─'.repeat(40)}`);
  const em = (theme as any).emojis || {};
  const et = (theme as any).labels || {};
  const linea = (icono: string, etiqueta: string, valor: string): void =>
    console.log(`   ${icono} ${String(etiqueta).padEnd(11)}: ${valor}`);
  linea(em.dueno ?? '👑', et.dueno ?? 'Dueño', `${bot.owner.name}${bot.owner.number ? ` (+${bot.owner.number})` : ''}`);
  linea(em.prefijo ?? '🔣', et.prefijo ?? 'Prefijo', bot.prefixes.join(' '));
  linea(em.comandos ?? '🧩', et.comandos ?? 'Comandos', String(commandCount()));
  linea('📲', 'Vinculación', bot.auth === 'code' ? `código de 8 dígitos (+${numeroVinculacion || bot.owner.number})` : 'QR en terminal');
  ytdlpDisponible().then((ok) => {
    if (!ok) console.log('   ⚠️  yt-dlp no instalado: `.play` y `.ytmp4` no van a bajar de YouTube.');
    if (!ok) console.log('       Termux: pkg install -y yt-dlp ffmpeg   ·   o desde WhatsApp: .fixdeps');
  }).catch(() => {});
  console.log(`  ${'─'.repeat(40)}\n`);
}

let consola: readline.Interface | null = null;
let pendiente: ((valor: string) => void) | null = null;
const colaLineas: string[] = [];

function initConsola(): void {
  if (consola) return;
  consola = readline.createInterface({ input: process.stdin, output: process.stdout });
  consola.on('line', linea => {
    if (pendiente) { const fn = pendiente; pendiente = null; fn(linea); return; }
    const comando = linea.trim().toLowerCase();
    if (['nuevo', 'new', 'code', 'codigo', 'otro', 'reintentar'].includes(comando)) {
      if (onNuevoCodigo) onNuevoCodigo();
      else console.log(chalk.yellow('   ⏳ Todavía no hay un código para renovar.'));
      return;
    }
    colaLineas.push(linea);
  });
  consola.on('close', () => {
    if (pendiente) { const fn = pendiente; pendiente = null; fn(''); }
    consola = null;
  });
}

const askQuestion = async (query: string): Promise<string> => {
  initConsola();
  process.stdout.write(query);
  const enCola = colaLineas.shift();
  if (enCola !== undefined) return enCola.trim();
  return new Promise<string>(resolve => {
    let cerrado = false;
    const timer = setTimeout(() => responder(''), 60_000);
    timer.unref();
    function responder(valor: string): void {
      if (cerrado) return;
      cerrado = true;
      clearTimeout(timer);
      if (pendiente === responder) pendiente = null;
      resolve(valor.trim());
    }
    pendiente = responder;
  });
};

function displayLoadingMessage(): void {
  console.log(chalk.bold.white(`\nPor favor, ingresa tu número de WhatsApp.\n` +
    `${chalk.bold.cyan('Ejemplo: +52 1 33 1916 4806  /  +51 926 519 334')}\n` +
    `${chalk.bold.white('---> ')} `));
}

async function elegirVinculacion(): Promise<void> {
  const metodo = (process.env.AUTH_METHOD || '').trim().toLowerCase();
  const forzarQR = methodCodeQR || metodo === 'qr' || metodo === '1';
  const forzarCodigo = methodCode || metodo === 'code' || metodo === 'pairing' || metodo === '2';

  let opcion = '';
  let usarCodigo = false;

  if (forzarQR) {
    opcion = '1';
    console.log(chalk.gray('   → Código QR, sin preguntar.'));
  } else if (forzarCodigo) {
    opcion = '2';
    usarCodigo = true;
    console.log(chalk.gray('   → Código de 8 dígitos, sin preguntar.'));
  } else if (!process.stdin.isTTY) {
    opcion = '1';
    console.log(chalk.gray('   Sin terminal interactiva → QR. Usa AUTH_METHOD=qr|code o --qr/code.'));
  } else {
    const lineM = '⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ 》';
    console.log(chalk.white(`╭${lineM}`));
    opcion = await askQuestion(
      `┊ ${chalk.bold.cyan(' METODO DE VINCULACION ')}\n` +
      `┊ ${chalk.bold.white('⇢ Opcion 1:')} ${chalk.cyan('Codigo QR.')}\n` +
      `┊ ${chalk.bold.white('⇢ Opcion 2:')} ${chalk.cyan('Codigo de 8 digitos.')}\n` +
      `╰${lineM}\n${chalk.bold.white('---> ')}`
    );
    usarCodigo = opcion === '2';
  }

  if (opcion !== '1' && opcion !== '2') {
    console.log(chalk.yellow('   Opción no válida → se usa el Código QR.'));
    opcion = '1';
    usarCodigo = false;
  }

  process.env.AUTH_METHOD = usarCodigo ? 'code' : 'qr';
  (config as any).auth = usarCodigo ? 'code' : 'qr';
  bot.auth = (config as any).auth;
  console.log(chalk.green(`   ✔ ${usarCodigo ? 'Opción 2 · Código de 8 dígitos' : 'Opción 1 · Código QR'}\n`));

  if (!usarCodigo) return;

  if (bot.pairingCode) {
    const limpio = normalizarCodigo(bot.pairingCode);
    if (limpio.length !== 8) {
      console.log(chalk.yellow(`   PAIRING_CODE debe tener 8 caracteres (tiene ${limpio.length}), se genera uno automático.`));
      bot.pairingCode = '';
    } else {
      bot.pairingCode = limpio;
      const avisos = avisosCodigo(limpio);
      if (avisos.length) console.log(chalk.yellow(`   ⚠️  Tu PAIRING_CODE tiene caracteres confusos: ${avisos.join(' · ')}`));
    }
  }

  let numero = normalizePhone(process.env.PAIRING_NUMBER || '');
  if (process.stdin.isTTY) {
    displayLoadingMessage();
    const respuesta = await askQuestion('');
    numero = normalizePhone(respuesta || numero || bot.owner.number);
  }
  if (!numero) numero = normalizePhone(bot.owner.number);
  if (!numero) {
    console.error('❌ Para el código define PAIRING_NUMBER en .env o un número en config.ts.');
    process.env.AUTH_METHOD = 'qr';
    (config as any).auth = 'qr';
    bot.auth = 'qr';
    return;
  }

  numeroVinculacion = numero;
  config.owner.add(numero);
  bot.owner.numbers.add(numero);
  const jid = `${numero}@s.whatsapp.net`;
  if (!bot.owner.extraJids.includes(jid)) bot.owner.extraJids.push(jid);
  process.env.OWNER_NUMBER = numero;
  console.log(chalk.cyan(`   📞 Se vinculará +${numero}\n`));
}

/** Cierra y desactiva el socket anterior antes de crear otro (evita dos sockets vivos). */
function cerrarSocketAnterior(): void {
  if (!activeSock) return;
  try { activeSock.ev?.removeAllListeners?.('connection.update'); } catch { /*noop*/ }
  try { activeSock.ev?.removeAllListeners?.('creds.update'); } catch { /*noop*/ }
  try { activeSock.ws?.close?.(); } catch { /*noop*/ }
  activeSock = null;
}

/** Reconexión con backoff: si llueven cierres, avisa de la causa más común. */
function programarReconexion(base: number, nuevaSesion: boolean): void {
  if (reconnectTimer) return;
  const n = registrarCierre(cierres);
  const espera = calcularEspera(base, n);
  if (hayTormenta(n)) {
    console.log(chalk.red(`\n⚠️ ${n} desconexiones en 1 minuto: casi siempre es OTRO bot usando la misma sesión.`));
    console.log(chalk.red('   Termux: pkill -f "tsx bot.ts"   ·   PM2: pm2 delete mitsuri'));
    console.log(chalk.red('   y si sigue: rm -rf session && npm start\n'));
  }
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    cerrarSocketAnterior();
    start(nuevaSesion).catch(e => console.error('[RECONNECT]', e));
  }, espera);
}

function reiniciarVinculacion(motivo: string, ms = 2000): void {
  if (reiniciando || connected || bot.auth !== 'code') return;
  reiniciando = true;
  console.log(chalk.yellow(`\n${motivo}\n`));
  if (pairTimer) { clearTimeout(pairTimer); pairTimer = null; }
  cerrarSocketAnterior();
  limpiarSesion();
  codeRequested = false;
  codeInFlight = false;
  pairSuccess = false;
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    reiniciando = false;
    start(true).catch(e => console.error('[RECONNECT]', e));
  }, ms);
}

function programarVencimiento(): void {
  if (pairTimer) clearTimeout(pairTimer);
  pairTimer = setTimeout(() => {
    pairTimer = null;
    if (connected) return;
    reiniciarVinculacion(`⏱️  El código venció (${TTL_TEXTO}). Generando uno nuevo…`);
  }, CODE_TTL_MS);
  pairTimer.unref?.();
}

async function start(nuevaSesion = false): Promise<void> {
  fs.mkdirSync(sessionDir, { recursive: true });
  if (nuevaSesion && bot.auth === 'code') limpiarSesion();

  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);

  const sock = makeWASocket({
    logger,
    printQRInTerminal: false,
    version: (waVersion || undefined) as any,
    browser: Browsers.macOS('Safari'),
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    markOnlineOnConnect: false,
    emitOwnEvents: false,
    generateHighQualityLinkPreview: false,
    syncFullHistory: false,
    downloadHistory: false,
    fireInitQueries: false,
    keepAliveIntervalMs: 30000,
    connectTimeoutMs: 60000,
    defaultQueryTimeoutMs: undefined,
    retryRequestDelayMs: 250,
    getMessage: async () => undefined,
    fetchOpts: { agent: httpAgent } as any,
  } as any);

  activeSock = sock;
  setMainSocket(sock);
  sock.ev.on('creds.update', async () => { await saveCreds(); });

  const esQR = bot.auth === 'qr';

  function solicitarCodigo(): void {
    if (bot.auth !== 'code' || codeRequested || codeInFlight || connected || state.creds.registered || reiniciando) return;
    codeInFlight = true;
    const numero = numeroVinculacion || normalizePhone(bot.owner.number);
    const elegido = bot.pairingCode || (CODIGO_LEGIBLE ? generarCodigoSeguro() : undefined);
    console.log(chalk.cyan('   ⏳ Pidiendo el código de 8 dígitos a WhatsApp…'));
    void pedirCodigoVinculacion({
      sock,
      numero,
      customCode: elegido,
      intentos: 12,
      esperaMs: 1000,
      onAviso: (aviso: string) => console.log(chalk.yellow(`   ${aviso}`)),
      onCode: (code: string) => {
        codeRequested = true;
        const limpio = normalizarCodigo(code);
        const bonito = formatearCodigo(limpio);
        const vence = new Date(Date.now() + CODE_TTL_MS);
        const hora = vence.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: bot.timezone });
        console.log('');
        console.log(chalk.white.bgBlue(' CODIGO DE VINCULACION ') + chalk.bold.white(` : ${bonito}`));
        console.log(chalk.bold.white(`   ✍️  Escribí así : ${desglosarCodigo(limpio)}`));
        console.log(`   📋 Sin guion   : ${limpio}`);
        const avisos = avisosCodigo(limpio);
        if (esSoloNumerosSeguros(limpio)) {
          console.log(chalk.green('   ✅ Sólo números del 2 al 9: sin W/V, 1/I, 0/O ni letras que confundir'));
        } else if (avisos.length) {
          console.log(chalk.yellow('   ⚠️  Ojo, estos caracteres se confunden en la consola:'));
          for (const aviso of avisos) console.log(chalk.yellow(`        · ${aviso}`));
        }
        console.log(`   📞 Número : +${numero}`);
        console.log(`   ⏱️  Vence en ${TTL_TEXTO} (${hora}) · se genera uno nuevo al vencer o escribiendo  nuevo`);
        console.log(chalk.cyan('   ♻️  ¿Te equivocaste? Escribe  nuevo  en esta consola para pedir otro código'));
        console.log(`   WhatsApp → Ajustes → Dispositivos vinculados → Vincular con número de teléfono\n`);
        programarVencimiento();
      },
      onError: (mensaje: string) => {
        console.error(chalk.red('[ ERROR ] Falla al generar código de vinculación:'), mensaje);
        reiniciarVinculacion('♻️  Limpiando sesión y reintentando con un código nuevo…');
      },
    }).finally(() => { codeInFlight = false; });
  }

  onNuevoCodigo = () => {
    if (connected) { console.log(chalk.green('   ✅ Ya estás conectado, no hace falta otro código.')); return; }
    if (bot.auth !== 'code') { console.log(chalk.yellow('   ⚠️  Esto sólo aplica cuando vinculás con código (no con QR).')); return; }
    reiniciarVinculacion('♻️  Pidiendo un código NUEVO (el anterior ya no se usa)…', 1200);
  };

  if (!esQR && !state.creds.registered) {
    setTimeout(solicitarCodigo, PAIRING_DELAY_MS).unref?.();
  }

  sock.ev.on('connection.update', async (u: any) => {
    const { connection, lastDisconnect, qr, isNewLogin } = u;
    if (isNewLogin) pairSuccess = true;

    if (qr && !state.creds.registered) {
      if (esQR) {
        console.log('\n📲 Escanea este QR con WhatsApp → Dispositivos vinculados:\n');
        qrcode.generate(qr, { small: true });
      } else {
        solicitarCodigo();
      }
    }

    if (connection === 'open') {
      connected = true;
      cierres.length = 0;
      if (pairTimer) { clearTimeout(pairTimer); pairTimer = null; }
      console.log(`✅ ${bot.name} conectado como ${sock.user?.id ?? 'desconocido'}`);
      console.log(`   Escribe ${bot.prefix}menu en cualquier chat para empezar.\n`);
    }

    if (connection === 'close') {
      if (reiniciando) return;
      connected = false;
      const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
      const mensaje = String((lastDisconnect?.error as any)?.message ?? '');
      const isStreamError = mensaje.includes('Stream Errored');

      if (statusCode === DisconnectReason.loggedOut) {
        if (bot.auth === 'code' && !state.creds.registered && !pairSuccess) {
          reiniciarVinculacion('♻️  WhatsApp cerró la vinculación a medias. Limpiando sesión y pidiendo un código nuevo…');
          return;
        }
        console.log(chalk.red('[ SESSION ] Sesión cerrada desde el teléfono. Limpiando...'));
        limpiarSesion();
        programarReconexion(2000, true);
      } else if (statusCode === 440) {
        console.log(chalk.red('🚫 Otra conexión reemplazó esta sesión (440). ¿Quedó otro bot abierto?'));
        programarReconexion(20_000, false);
      } else if (statusCode === 500 || statusCode === 411 || statusCode === 403) {
        console.log(chalk.red(`♻️ Sesión inválida (${statusCode}). Se limpia y se vuelve a vincular.`));
        limpiarSesion();
        programarReconexion(3000, true);
      } else if (statusCode === 515 || isStreamError) {
        console.log(chalk.yellow('[ RECONNECT ] Reiniciando socket por actualización de sesión...'));
        programarReconexion(2000, false);
      } else {
        console.log(chalk.yellow(`⚠️ Conexión cerrada (${statusCode ?? 'desconocido'}: ${mensaje || 'sin detalle'}). Reconectando…`));
        programarReconexion(3000, false);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }: any) => {
    if (type !== 'notify') return;
    for (const msg of messages ?? []) {
      if (!msg?.key?.id || !msg.message) continue;
      const jid = msg.key.remoteJid || '';
      if (jid === 'status@broadcast' || jid.endsWith('@broadcast')) continue;
      await handleMessage(sock, msg);
    }
  });

  sock.ev.on('group-participants.update', async (update: any) => {
    invalidateGroupCache(update?.id);
    await handleGroupParticipants(sock, update);
  });
  sock.ev.on('groups.update', (events: any[]) => {
    for (const e of events ?? []) if (e?.id) invalidateGroupCache(e.id);
  });

  if (bot.rejectCalls) {
    sock.ev.on('call', async (calls: any[]) => {
      for (const call of calls ?? []) {
        if (call.status !== 'offer') continue;
        try {
          await (sock as any).rejectCall?.(call.id, call.from);
          await sock.sendMessage(call.from, { text: '🌸 No acepto llamadas, ¡escríbeme un mensaje! 💖' }).catch(() => {});
        } catch { /* el fork puede no exponer rejectCall */ }
      }
    });
  }
}

async function main(): Promise<void> {
  const lock = adquirirLock(sessionDir, ROOT);
  if (!lock.ok) {
    console.error(chalk.red(`\n🚫 YA HAY OTRO ${bot.name} CORRIENDO (PID ${lock.pid}) con la misma sesión.`));
    console.error(chalk.red('   WhatsApp cierra una de las dos conexiones con 428 y entra en bucle de reconexión.'));
    console.error(chalk.red('   Termux : pkill -f "tsx bot.ts"'));
    console.error(chalk.red('   PM2    : pm2 delete mitsuri'));
    console.error(chalk.red('   Luego  : cd ~/MITSURI-BOT && npm start'));
    console.error(chalk.red('   (Solo si querés dos procesos a propósito: MITSURI_ALLOW_MULTI=1 con SESSION_DIR distintos)\n'));
    process.exit(1);
  }
  archivoLock = lock.file;
  process.on('exit', () => liberarLock(archivoLock));
  console.log(chalk.gray(`   🔒 Instancia única OK · PID ${process.pid}\n`));

  try {
    const r = await fetchLatestBaileysVersion();
    waVersion = r.version;
    if (!r.isLatest) console.log(chalk.yellow('   ⚠️ No se pudo consultar la versión de WA Web; se usa la del fork.'));
  } catch {
    console.log(chalk.yellow('   ⚠️ No se pudo consultar la versión de WA Web; se usa la del fork.'));
  }

  await elegirVinculacion();
  if (bot.auth === 'code') {
    try { initConsola(); } catch { /* en algunos paneles stdin no es interactivo */ }
  }
  const loaded = await loadCommands();
  banner();
  if (!loaded) console.warn('⚠️ No se cargó ningún comando. Revisa la carpeta commands/.');
  applySettings();
  setSubMessageHandler((sock, msg) => { void handleMessage(sock, msg, { isSubbot: true }); });
  setSubWaVersion(waVersion);
  await restoreSubs().catch(e => console.error('[SUBBOT] restore:', e));
  await start(true);
}

main().catch(error => {
  console.error('💥 Error fatal al iniciar:', error);
  process.exit(1);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    console.log(`\n👋 Cerrando ${bot.name}…`);
    liberarLock(archivoLock);
    await sleep(150);
    process.exit(0);
  });
}

