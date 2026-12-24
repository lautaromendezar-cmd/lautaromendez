/* ══════════════════════════════════════════════════════════════════════════
   LAS CAPTURAS DE LA GRILLA DE /portfolio

   Después de sumar un proyecto al array de portfolio.js y de sacar su captura
   de portada con cap-portfolio.mjs:

       node tools/gen-pilas.mjs nombre            interior + celular de ese sitio
       node tools/gen-pilas.mjs nombre:1800       lo mismo, bajando 1800px
       node tools/gen-pilas.mjs                   sólo portadas chicas y atlas

   Siempre rehace el atlas (las portadas juntas que usan el número gigante y
   la pila del pie): va en el orden del array, así que también hay que
   correrlo si se cambia el orden.

   Bloquea la medición de los sitios: entrar 50 veces no puede ensuciarle las
   estadísticas a ningún cliente.
   ══════════════════════════════════════════════════════════════════════════ */
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..', 'portfolio');
const PILA = path.join(RAIZ, 'trabajos', 'pila');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIDE = /facebook\.(net|com)|google-analytics|googletagmanager|doubleclick|googleadservices|clarity\.ms|hotjar|_vercel\/(insights|speed)|tiktok/;

const lista = [...fs.readFileSync(path.join(RAIZ, 'portfolio.js'), 'utf8')
  .matchAll(/^\s*\{ img: 'port-(.+?)\.webp'.*?url: '(.+?)'/gm)].map(([, k, url]) => ({ k, url }));
fs.mkdirSync(PILA, { recursive: true });

const pedidos = process.argv.slice(2).map((a) => a.split(':'));
if (pedidos.length) {
  const b = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
    args: ['--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']
  });
  const abrir = async (url, w, h) => {
    const g = await (await b.createBrowserContext()).newPage();
    await g.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 500 });
    await g.setRequestInterception(true);
    g.on('request', (r) => (MIDE.test(r.url()) ? r.abort() : r.continue()));
    await g.goto(url, { waitUntil: 'domcontentloaded', timeout: 25_000 });
    await sleep(6500);
    for (let i = 0; i < 2; i++) {   /* carteles que se abren solos */
      await g.keyboard.press('Escape');
      await g.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
      await sleep(400);
    }
    return g;
  };
  await Promise.all(pedidos.map(async ([k, y]) => {
    const p = lista.find((x) => x.k === k);
    if (!p) return console.error(`  ${k}: no está en portfolio.js`);
    try {
      const m = await abrir(p.url, 390, 844);
      await sharp(await m.screenshot()).resize(300).webp({ quality: 78 }).toFile(path.join(PILA, `${k}-m.webp`));
      const g = await abrir(p.url, 1440, 810);
      const meta = +y || Math.min(await g.evaluate(() => document.documentElement.scrollHeight) * .4, 3200);
      await g.mouse.move(700, 400);
      for (let v = 0; v < meta; v += 300) { await g.mouse.wheel({ deltaY: 300 }); await sleep(170); }
      await sleep(2400);
      await sharp(await g.screenshot()).resize(900, 506).webp({ quality: 80 }).toFile(path.join(PILA, `${k}-b.webp`));
      console.log(`  ${k}: listo`);
    } catch (e) { console.error(`  ${k}: ${e.message}`); }
  }));
  await b.close();
}

const COLS = 10;
const fichas = await Promise.all(lista.map(async ({ k }, i) => {
  const src = path.join(RAIZ, 'trabajos', `port-${k}.webp`);
  await sharp(src).resize(900, 506).webp({ quality: 80 }).toFile(path.join(PILA, `${k}-a.webp`));
  return { input: await sharp(src).resize(320, 180).toBuffer(), left: (i % COLS) * 320, top: Math.floor(i / COLS) * 180 };
}));
await sharp({ create: { width: COLS * 320, height: Math.ceil(lista.length / COLS) * 180, channels: 3, background: '#101217' } })
  .composite(fichas).webp({ quality: 80 }).toFile(path.join(RAIZ, 'trabajos', 'atlas.webp'));
console.log(`  atlas con ${lista.length} portadas`);
