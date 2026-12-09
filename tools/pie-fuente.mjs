/* ══════════════════════════════════════════════════════════════════════════
   Arma la imagen de la que sale la trama de puntos del pie: la MISMA escena
   del hero (assets/hero/capas), para que la página cierre con las dos figuras
   con las que abre.

   La escena es 16:9 y el pie es mucho más apaisado (208:89). En vez de
   recortarle la cabeza al hombre, se la apoya entera sobre un lienzo negro
   del formato del pie, con las dos figuras en el centro, y los costados se
   funden a negro: sin eso la piedra terminaba en un borde recto.

   Salida (no se commitean, llevan guion bajo):
     tools/_pie-fuente.png    la escena en gris, lista para MODO=luz
     tools/_pie-mascara.png   blanca donde está el que escribe → MASCARA

   Uso: node tools/pie-fuente.mjs
   ══════════════════════════════════════════════════════════════════════════ */
import sharp from 'sharp';

const DIR = 'assets/hero/capas/';
const W = 1920, H = 1080;
const ANCHO = Math.round(H * 208 / 89);          // 2524: el formato del pie
const CENTRO = .70;                              // dónde caen las figuras en la escena
const X = Math.round(ANCHO / 2 - W * CENTRO);
/* fundido lateral, en fracción del ancho de la escena */
const FUNDE = [.30, .52, .93, 1];

const escritor = await sharp(DIR + 'escritor-gris.webp').png().toBuffer();
const escena = await sharp(DIR + 'fondo.webp')
  .composite([{ input: await sharp(DIR + 'medio.webp').png().toBuffer() }, { input: escritor }])
  .png().toBuffer();

const [a, b, c, d] = FUNDE.map((f) => f * 100);
const velo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <linearGradient id="g" x1="0" x2="1" y1="0" y2="0">
    <stop offset="${a}%" stop-color="#000"/><stop offset="${b}%" stop-color="#000" stop-opacity="0"/>
    <stop offset="${c}%" stop-color="#000" stop-opacity="0"/><stop offset="${d}%" stop-color="#000"/>
  </linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
const fundida = await sharp(escena).composite([{ input: velo }]).png().toBuffer();

const negro = { create: { width: ANCHO, height: H, channels: 3, background: '#000' } };
const pegar = (input) => {
  /* si la escena se sale del lienzo por la izquierda, se le recorta esa parte */
  const corte = Math.max(0, -X);
  return sharp(input).extract({ left: corte, top: 0, width: Math.min(W - corte, ANCHO - Math.max(0, X)), height: H }).png().toBuffer()
    .then((buf) => ({ input: buf, left: Math.max(0, X), top: 0 }));
};
await sharp(negro).composite([await pegar(fundida)]).png().toFile('tools/_pie-fuente.png');

const alfa = await sharp(escritor).ensureAlpha().extractChannel(3).png().toBuffer();
await sharp(negro).composite([await pegar(alfa)]).greyscale().png().toFile('tools/_pie-mascara.png');

console.log(`tools/_pie-fuente.png y tools/_pie-mascara.png — ${ANCHO}×${H}`);
