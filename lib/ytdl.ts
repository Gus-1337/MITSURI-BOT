/**
 * Descargas de YouTube sin depender de APIs: usa **yt-dlp** si está instalado.
 *
 *   Termux:  pkg install -y yt-dlp ffmpeg
 *   PC:      pip install -U yt-dlp      (o winget install yt-dlp)
 *
 * Si no está, los comandos caen a la API de `lib/endpoints.ts` como siempre.
 * Así `.play` y `.ytmp4` funcionan aunque el servicio de la API esté caído.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { limits } from '../config.js';

export interface Descarga {
  buffer: Buffer;
  titulo: string;
  ext: string;
  mimetype: string;
  duracion?: number;
  tamaño: number;
}

/** Carpeta del bot, para dejar ahí el binario descargado. */
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const RUTA_LOCAL = path.join(RAIZ, 'bin', 'yt-dlp');

const BINARIOS = [
  RUTA_LOCAL,
  'yt-dlp',
  process.env.PREFIX ? path.join(process.env.PREFIX, 'bin', 'yt-dlp') : '/data/data/com.termux/files/usr/bin/yt-dlp',
  '/usr/local/bin/yt-dlp',
  '/usr/bin/yt-dlp',
  'yt-dlp.exe',
  'youtube-dl',
];
const ESPERA_MAX = 240_000;

let disponible: boolean | null = null;
let binario: string | null = null;

function correr(bin: string, args: string[], timeoutMs = ESPERA_MAX): Promise<string> {
  return new Promise((resolve, reject) => {
    const hijo = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = '';
    let errores = '';
    const reloj = setTimeout(() => {
      hijo.kill('SIGKILL');
      reject(new Error('La descarga tardó demasiado.'));
    }, timeoutMs);
    hijo.stdout.on('data', (d) => { salida += d; });
    hijo.stderr.on('data', (d) => { errores += d; });
    hijo.on('error', (e) => { clearTimeout(reloj); reject(e); });
    hijo.on('close', (code) => {
      clearTimeout(reloj);
      if (code === 0) return resolve(salida);
      const ultima = errores.trim().split('\n').filter(Boolean).pop();
      reject(new Error(ultima || `yt-dlp terminó con código ${code}`));
    });
  });
}

/** ¿Hay yt-dlp? Se pregunta una sola vez por proceso. */
export async function ytdlpDisponible(): Promise<boolean> {
  if (disponible !== null) return disponible;
  for (const bin of BINARIOS) {
    try {
      await correr(bin, ['--version'], 15_000);
      binario = bin;
      disponible = true;
      return true;
    } catch { /* probar el siguiente */ }
  }
  disponible = false;
  return false;
}

let conFfmpeg: boolean | null = null;

/** ffmpeg hace falta para pegar video + audio (y para los stickers de video). */
export async function ffmpegDisponible(): Promise<boolean> {
  if (conFfmpeg !== null) return conFfmpeg;
  try {
    await correr('ffmpeg', ['-version'], 10_000);
    conFfmpeg = true;
  } catch {
    conFfmpeg = false;
  }
  return conFfmpeg;
}

/** ¿Estamos en Termux? (Android) */
export function esTermux(): boolean {
  return Boolean(process.env.TERMUX_VERSION || process.env.PREFIX?.includes('com.termux'));
}

/** Binario estático que corresponde a esta máquina (para el plan B). */
function binarioEstatico(): string {
  const arch = process.arch;
  const plataforma = process.platform;
  if (plataforma === 'android' || esTermux()) {
    return arch === 'arm64' ? 'yt-dlp_linux_aarch64' : 'yt-dlp_linux_armv7l';
  }
  if (plataforma === 'linux') return arch === 'arm64' ? 'yt-dlp_linux_aarch64' : 'yt-dlp_linux';
  if (plataforma === 'darwin') return 'yt-dlp_macos';
  return 'yt-dlp.exe';
}

/** Plan B: baja el ejecutable oficial a `bin/` (no necesita python ni permisos). */
async function descargarBinario(): Promise<string> {
  const destino = RUTA_LOCAL;
  await fs.mkdir(path.dirname(destino), { recursive: true });
  const url = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${binarioEstatico()}`;
  const nombre = binarioEstatico() === 'yt-dlp.exe' ? 'yt-dlp.exe' : 'yt-dlp';
  const ruta = path.join(path.dirname(destino), nombre);
  const intentos: [string, string[]][] = [
    ['curl', ['-L', '--fail', '--max-time', '180', '-o', ruta, url]],
    ['wget', ['-O', ruta, url]],
  ];
  for (const [bin, args] of intentos) {
    try {
      await correr(bin, args, 200_000);
      await fs.chmod(ruta, 0o755).catch(() => {});
      const prueba = await fs.stat(ruta).catch(() => null);
      if (prueba && prueba.size > 1_000_000) return ruta;
    } catch { /* siguiente */ }
  }
  throw new Error('No se pudo descargar el binario (¿sin curl/wget?).');
}

/**
 * Instala yt-dlp desde el propio bot, probando todo lo que puede existir:
 * pkg (Termux) → apt (Linux) → pip → binario estático en `bin/`.
 */
export async function instalarYtDlp(): Promise<{ ok: boolean; salida: string }> {
  // En Termux el PATH puede venir vacío (PM2, otros lanzadores): se prueba
  // también la ruta absoluta de `pkg`.
  const pkgTermux = process.env.PREFIX ? path.join(process.env.PREFIX, 'bin', 'pkg') : '/data/data/com.termux/files/usr/bin/pkg';
  const ordenes: [string, string[]][] = [
    ['pkg', ['install', '-y', 'yt-dlp', 'ffmpeg']],
    [pkgTermux, ['install', '-y', 'yt-dlp', 'ffmpeg']],
    ['apt-get', ['install', '-y', 'yt-dlp']],
    ['pip3', ['install', '-U', 'yt-dlp']],
    ['pip', ['install', '-U', 'yt-dlp']],
    ['python3', ['-m', 'pip', 'install', '-U', '--break-system-packages', 'yt-dlp']],
  ];
  const errores: string[] = [];
  for (const [bin, args] of ordenes) {
    try {
      const salida = await correr(bin, args, 240_000);
      reiniciarCache();
      if (await ytdlpDisponible()) return { ok: true, salida: salida.slice(-600) };
      errores.push(`${bin}: se ejecutó pero yt-dlp no quedó disponible`);
    } catch (error) {
      errores.push(`${bin}: ${(error as Error).message.slice(0, 90)}`);
    }
  }
  // Plan B: el binario oficial dentro de la carpeta del bot.
  try {
    const ruta = await descargarBinario();
    reiniciarCache();
    if (await ytdlpDisponible()) return { ok: true, salida: `Descargado en ${ruta}` };
    errores.push('binario: se descargó pero no se pudo ejecutar');
  } catch (error) {
    errores.push(`binario: ${(error as Error).message.slice(0, 90)}`);
  }
  reiniciarCache();
  return { ok: false, salida: errores.join('\n') };
}

function reiniciarCache(): void {
  disponible = null;
  binario = null;
  conFfmpeg = null;
}

/** yt-dlp no viene con el bot: mensaje claro para quien lo instala. */
export const AYUDA_YTDLP = [
  '📥 *Falta yt-dlp para bajar de YouTube*',
  '',
  'La API pública de YouTube está caída, así que el bot baja con **yt-dlp**:',
  '',
  '_Termux:_ `pkg install -y yt-dlp ffmpeg`',
  '_PC:_ `pip install -U yt-dlp`',
  '',
  '⚡ El dueño puede hacerlo desde acá con `.fixdeps`.',
].join('\n');

export const AYUDA_FFMPEG = [
  '⚠️ *Falta ffmpeg*',
  '',
  'YouTube ya no entrega el video y el audio en un solo archivo: hay que unirlos.',
  '',
  '_Termux:_ `pkg install -y ffmpeg`',
  '_PC:_ `sudo apt install ffmpeg`',
  '',
  '_Después reiniciá el bot._',
].join('\n');

interface Meta { title?: string; duration?: number; webpage_url?: string }

async function metadatos(bin: string, entrada: string): Promise<Meta> {
  try {
    const crudo = await correr(bin, ['-J', '--no-playlist', '--no-warnings', entrada], 90_000);
    const json = JSON.parse(crudo);
    // Con `ytsearch1:` viene como lista: el video está en entries[0].
    const item = json?.entries?.[0] ?? json;
    return { title: item?.title, duration: item?.duration, webpage_url: item?.webpage_url };
  } catch {
    return {};
  }
}

async function bajar(entrada: string, tipo: 'audio' | 'video'): Promise<Descarga> {
  if (!(await ytdlpDisponible()) || !binario) throw new Error('yt-dlp no está instalado');

  const comun = ['--no-playlist', '--no-warnings', '--no-progress', '--restrict-filenames'];
  const meta = await metadatos(binario, entrada);

  // Audio: un solo archivo (m4a/webm). Video: primero mezcla video+audio (necesita
  // ffmpeg) y, si no hay, un mp4 progresivo; si tampoco, se avisa qué instalar.
  const hayFfmpeg = await ffmpegDisponible();
  const intentos = tipo === 'audio'
    ? [['-f', 'bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio']]
    : [
        ...(hayFfmpeg ? [['-f', 'bv*[height<=480][ext=mp4]+ba[ext=m4a]/bv*[height<=480]+ba/b[ext=mp4]/b', '--merge-output-format', 'mp4']] : []),
        ['-f', 'b[ext=mp4][height<=480]/b[ext=mp4]/b[height<=480]/b'],
      ];

  let ultimoError = '';
  for (const intento of intentos) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mitsuri-'));
    try {
      await correr(binario, [...intento, ...comun, '-o', path.join(dir, 'media.%(ext)s'), entrada]);
      const archivos = await fs.readdir(dir);
      const video = archivos.find((a) => /\.(mp4|mkv|webm|m4a)$/i.test(a)) ?? archivos[0];
      if (!video) { ultimoError = 'yt-dlp no dejó ningún archivo'; continue; }
      const ruta = path.join(dir, video);
      const buffer = await fs.readFile(ruta);
      const ext = path.extname(ruta).slice(1).toLowerCase() || (tipo === 'audio' ? 'm4a' : 'mp4');
      if (buffer.length > limits.maxMediaBytes) {
        throw new Error(`El archivo pesa ${(buffer.length / 1048576).toFixed(1)} MB y el límite es ${(limits.maxMediaBytes / 1048576).toFixed(0)} MB`);
      }
      return {
        buffer, ext,
        titulo: meta.title || 'YouTube',
        mimetype: tipo === 'audio' ? (ext === 'webm' ? 'audio/webm' : 'audio/mp4') : 'video/mp4',
        duracion: meta.duration,
        tamaño: buffer.length,
      };
    } catch (error) {
      ultimoError = (error as Error).message;
      if (/pesa .* MB/.test(ultimoError)) throw error;
    } finally {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }
  if (!hayFfmpeg) throw new Error(AYUDA_FFMPEG);
  throw new Error(ultimoError || 'No se pudo descargar el video');
}

/** Audio: acepta una URL de YouTube o un texto para buscar. */
export function descargarAudio(entrada: string): Promise<Descarga> {
  const esUrl = /^https?:\/\//i.test(entrada.trim());
  return bajar(esUrl ? entrada.trim() : `ytsearch1:${entrada.trim()}`, 'audio');
}

/** Video de YouTube (máx. 480p para que entre en WhatsApp). */
export function descargarVideo(url: string): Promise<Descarga> {
  return bajar(url.trim(), 'video');
}
