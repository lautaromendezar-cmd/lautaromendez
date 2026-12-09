/* ══════════════════════════════════════════════════════════════════════════
   Arma las capas del hero a partir de tres PNG alineados (mismo lienzo):
     fondo.png      opaco: negro azulado con la arcada en línea
     medio.png      transparente: piedra + el hombre apoyado
     escritor.png   transparente: el que escribe, con la túnica roja

   Escribe en assets/hero/capas/ dos juegos, compu (1920×1080) y celular
   (prefijo m-, 1280×720), con cuatro webp cada uno. El escritor gris se
   deriva del rojo conservando el canal alfa, así las dos versiones tienen
   exactamente la misma silueta y se pueden fundir una sobre otra.

   Uso: node tools/capas-hero.mjs <carpeta-con-los-tres-png>
   ══════════════════════════════════════════════════════════════════════════ */
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const SRC = process.argv[2];
if (!SRC) { console.error('Falta la carpeta con fondo.png, medio.png y escritor.png'); process.exit(1); }
const OUT = 'assets/hero/capas';
const JUEGOS = [['', 1920, 1080, 450e3], ['m-', 1280, 720, 250e3]];

const meta = await Promise.all(['fondo', 'medio', 'escritor'].map(n => sharp(path.join(SRC, n + '.png')).metadata()));
if (new Set(meta.map(m => m.width + 'x' + m.height)).size !== 1) {
  console.error('Los tres PNG no miden lo mismo:', meta.map(m => m.width + 'x' + m.height).join(', '));
  process.exit(1);
}
await fs.mkdir(OUT, { recursive: true });

/* El gris se saca del rojo: escala de grises levantada un poco, para que la
   túnica no quede como una mancha negra, y el alfa original sin tocar. */
async function gris(buf) {
  const alfa = await sharp(buf).ensureAlpha().extractChannel(3).toBuffer();
  const rgb = await sharp(buf).removeAlpha().grayscale().linear(1.08, 10).toColourspace('srgb').toBuffer();
  return sharp(rgb).joinChannel(alfa).png().toBuffer();
}

for (const [pre, w, h, tope] of JUEGOS) {
  const base = {};
  for (const n of ['fondo', 'medio', 'escritor']) {
    base[n] = await sharp(path.join(SRC, n + '.png')).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
  }
  const capas = {
    'fondo': await sharp(base.fondo).removeAlpha().png().toBuffer(),
    'medio': base.medio,
    'escritor-rojo': base.escritor,
    'escritor-gris': await gris(base.escritor),
  };
  /* baja la calidad de a poco hasta entrar en el tope del juego */
  for (let q = 86; q >= 50; q -= 6) {
    let peso = 0;
    for (const [n, buf] of Object.entries(capas)) {
      const f = path.join(OUT, pre + n + '.webp');
      await sharp(buf).webp({ quality: q, alphaQuality: 90, effort: 6 }).toFile(f);
      peso += (await fs.stat(f)).size;
    }
    if (peso <= tope) { console.log(`${pre || 'compu '} q${q}  ${Math.round(peso / 1e3)} KB`); break; }
    if (q - 6 < 50) { console.error(`${pre || 'compu'}: no entra en ${tope / 1e3} KB ni con q${q}`); process.exit(1); }
  }
}
