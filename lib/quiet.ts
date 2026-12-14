/**
 * Consola limpia.
 *
 * Las librerías imprimen cosas al importarse: el fork de Baileys escribe un
 * logo en braille con `process.stdout.write` y otro módulo avisa de
 * `fluent-ffmpeg`. Eso ensucia el arranque, así que acá se descartan esas
 * líneas y al iniciar sólo se ve el banner de MITSURI-MD.
 *
 * Con DEBUG=1 se ve todo tal cual.
 */
const ANSI = /\u001b\[[0-9;]*m/g;

const RUIDO: RegExp[] = [
  /YO SOY YO BAILEYS/i,
  /fork de Baileys/i,
  /ourin-baileys/i,
  /fluent-ffmpeg/i,
  /^\s*👉/,
  /[\u2800-\u28FF]/,          // logo en braille
  /^[\s╔╚║╗╝═]*[╔╚][\s╔╚║╗╝═]*$/, // marcos del cartel
];

const limpio = (texto: string): string => texto.replace(ANSI, '');
const esRuido = (texto: string): boolean => RUIDO.some((r) => r.test(limpio(texto)));

if (process.env.DEBUG !== '1') {
  // console.log / console.warn
  const log = console.log.bind(console);
  const warn = console.warn.bind(console);
  console.log = (...args: unknown[]) => {
    if (!esRuido(args.map(String).join(' '))) log(...args);
  };
  console.warn = (...args: unknown[]) => {
    if (!esRuido(args.map(String).join(' '))) warn(...args);
  };

  // process.stdout.write: el cartel se escribe línea por línea saltándose console.
  const escribir = process.stdout.write.bind(process.stdout);
  let pendienteRuido = false;

  process.stdout.write = ((chunk: any, encoding?: any, cb?: any) => {
    if (typeof chunk !== 'string' || !chunk.endsWith('\n')) return escribir(chunk, encoding, cb);
    const lineas = chunk.split('\n');
    lineas.pop(); // el '' que queda después del último \n
    const salida: string[] = [];
    for (const linea of lineas) {
      if (esRuido(linea)) { pendienteRuido = true; continue; }
      if (linea.trim() === '') {
        if (pendienteRuido) continue;
        salida.push(linea);
        continue;
      }
      pendienteRuido = false;
      salida.push(linea);
    }
    if (!salida.length) return true;
    return escribir(salida.join('\n') + '\n', encoding, cb);
  }) as typeof process.stdout.write;
}
