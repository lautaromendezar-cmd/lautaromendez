import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import fs from 'node:fs/promises';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = 'file:///C:/Users/Lautaro/Desktop/Claude/lautaromendezv3/index.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

let pass = 0, fail = 0;
const ok  = (n, extra = '') => { pass++; console.log(`  OK   ${n}${extra ? '  — ' + extra : ''}`); };
const bad = (n, extra = '') => { fail++; console.log(`  FAIL ${n}${extra ? '  — ' + extra : ''}`); };
const is  = (cond, n, extra) => cond ? ok(n, extra) : bad(n, extra);

/* Cuántos proyectos hay. La verdad la tiene SIEMPRE el array de
   portfolio/portfolio.js: acá no se escribe el número a mano ni una vez, o el
   día que se suma un proyecto este archivo falla por sí mismo. */
const TOTAL = (await fs.readFile('portfolio/portfolio.js', 'utf8'))
  .match(/^\s*\{ img: '/gm)?.length ?? 0;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars'] });

async function open(w = 1440, h = 900, opts = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h });
  if (opts.rm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  /* /_vercel/insights/ sólo existe servido por Vercel: abierto como archivo
     siempre da "not found", y eso no es un error del sitio */
  page.on('console', m => {
    if (m.type() !== 'error' || /_vercel\/insights/.test(m.location()?.url || '')) return;
    errs.push(m.text());
  });
  await page.goto(URL, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  page.__errs = errs;
  return page;
}

/* ── 1. Preloader ─────────────────────────────────────────────────────── */
console.log('\n[1] Preloader');
{
  const page = await open();
  const alInicio = await page.$('#pre');
  is(!!alInicio, 'aparece en la primera visita');

  await sleep(2000);
  const sigue = await page.$('#pre');
  is(!sigue, 'se removió del DOM antes de los 2s');

  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(120);
  const enRecarga = await page.$('#pre');
  is(!enRecarga, 'NO reaparece en la segunda visita de la sesión (sessionStorage)');

  await sleep(2200);   // que la intro cierre del todo antes de medir
  const h1 = await page.evaluate(() =>
    [...document.querySelectorAll('.hero__h1 .ln > span')].map(s => {
      const m = getComputedStyle(s).transform;
      return m === 'none' ? 0 : Math.abs(parseFloat(m.split(',')[5]));
    }));
  is(h1.every(ty => ty < 1), 'el H1 queda en su lugar tras la intro',
     `desvío máx ${Math.max(...h1).toFixed(2)}px`);
  await page.close();
}

/* ── 2. prefers-reduced-motion + hero estático ────────────────────────── */
console.log('\n[2] Hero estático y prefers-reduced-motion');
{
  const page = await open(1440, 900, { rm: true });
  await sleep(700);
  is(!(await page.$('#pre')), 'el preloader no existe');

  const r = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const z = (s) => +getComputedStyle(q(s)).zIndex;
    const imgs = [...document.querySelectorAll('.hero__layer img')];
    const wa = q('.hero__acts [data-wa]');
    return {
      h1: q('.hero__h1').innerText.trim(),
      sobra: ['.hero__brow', '.hero__sub', '.hero__meta'].filter(s => q(s)).join(' '),
      viejo: !!q('#heroVideo') || !!q('.hero__still'),
      capas: imgs.length,
      capasOk: imgs.every(i => i.complete && i.naturalWidth > 0),
      z: { titulo: z('.hero__h1'), medio: z('.hero__layer--medio'), escritor: z('.hero__layer--escritor') },
      sceneTransform: getComputedStyle(q('#scene')).transform,
      bodyZ: getComputedStyle(q('.hero__body')).zIndex,
      wa: { visible: +getComputedStyle(wa).opacity === 1 && wa.getBoundingClientRect().width > 0, href: wa.href },
      ops: ['.hero__h1', '.hero__h2', '.hero__acts', '.hero__timer'].map(s => +getComputedStyle(q(s)).opacity),
      h2: [...document.querySelectorAll('.hero h2')].map(e => e.innerText.trim()),
      fs: [parseFloat(getComputedStyle(q('.hero__h1')).fontSize), parseFloat(getComputedStyle(q('.hero__h2')).fontSize)],
    };
  });
  is(r.h1 === 'Diseño sitios web\nque convencen\nen siete segundos.', 'h1 con el texto nuevo en tres líneas', JSON.stringify(r.h1));
  is(r.sobra === '', 'el hero queda en título, bajada y botones: sin línea chica ni datos', r.sobra);
  is(r.h2.length === 1 && /Buenos Aires/.test(r.h2[0]), 'un h2 en el hero, que nombra Buenos Aires', r.h2.join(' | '));
  is(r.fs[0] <= 150 && r.fs[0] >= r.fs[1] * 3, 'el título no pasa de 150px y sigue mandando sobre la bajada', r.fs.join(' / '));
  is(!r.viejo, 'no queda video ni imagen fija');
  is(r.capas === 4 && r.capasOk, 'las cuatro capas cargaron (naturalWidth > 0)');
  is(r.z.titulo > r.z.medio && r.z.titulo < r.z.escritor, 'el título queda entre el bloque y el que escribe');
  is(r.sceneTransform === 'none' && r.bodyZ === 'auto', 'ni la escena ni el cuerpo crean contexto de apilado');
  is(r.wa.visible && r.wa.href.startsWith('https://wa.me/5491130011145'), 'botón de WhatsApp visible con su link');
  is(r.ops.every(o => o === 1), 'hero completo y visible (opacity 1)');
  await page.close();

  for (const [w, h] of [[1366, 600], [1440, 900], [1920, 1080], [2560, 1080], [390, 844]]) {
    const p = await open(w, h, { rm: true });
    const m = await p.evaluate(() => {
      const rc = (s) => document.querySelector(s).getBoundingClientRect();
      const t = rc('.hero__h1'), l1 = rc('.hero__h1 .ln'), box = rc('#heroBox'), hero = rc('.hero'), hd = rc('.hd');
      const cruzaV = l1.bottom > box.top && l1.top < box.bottom;
      const viejo = rc('.hero__layer--medio');
      return {
        titulo: { top: t.top, bottom: t.bottom }, header: hd.bottom, hero: hero.bottom,
        tapado: cruzaV ? Math.max(0, l1.right - box.left) / l1.width : 0,
        cabeza: viejo.top,
        sinScrollX: document.documentElement.scrollWidth <= innerWidth,
        botones: [...document.querySelectorAll('.hero__acts .btn')].filter(b => getComputedStyle(b).display !== 'none').length,
      };
    });
    is(m.titulo.top >= m.header && m.titulo.bottom <= m.hero, `${w}×${h}: el título no pisa el menú ni se sale`);
    is(m.tapado <= .22, `${w}×${h}: la figura tapa como mucho el final de la primera línea`, (m.tapado * 100).toFixed(0) + ' %');
    is(m.cabeza >= -1, `${w}×${h}: la escena entra entera, sin cabezas cortadas`, Math.round(m.cabeza) + ' px');
    is(m.sinScrollX, `${w}×${h}: sin scroll horizontal`);
    if (w === 390) is(m.botones === 1, 'en celular queda solo el botón de WhatsApp', m.botones + ' botones');
    await p.close();
  }
}

/* ── 2c. Capas del hero: tamaño, transparencia, peso y silueta ─────────── */
console.log('\n[2c] Capas del hero');
{
  const dir = 'assets/hero/capas/';
  const juegos = { '': [1920, 1080, 450e3], 'm-': [1280, 720, 250e3] };
  for (const [pre, [w, h, tope]] of Object.entries(juegos)) {
    let peso = 0;
    for (const n of ['fondo', 'medio', 'escritor-rojo', 'escritor-gris']) {
      const f = dir + pre + n + '.webp';
      const m = await sharp(f).metadata().catch(() => null);
      if (!m) { bad(`${pre}${n} existe`); continue; }
      peso += (await fs.stat(f)).size;
      is(m.width === w && m.height === h, `${pre}${n} mide ${w}×${h}`);
      is(n === 'fondo' ? !m.hasAlpha : m.hasAlpha, `${pre}${n} ${n === 'fondo' ? 'es opaco' : 'tiene transparencia'}`);
    }
    is(peso > 0 && peso <= tope, `juego "${pre || 'compu'}" pesa ≤ ${tope / 1e3} KB`, Math.round(peso / 1e3) + ' KB');
  }
  const alfa = (f) => sharp(dir + f).ensureAlpha().extractChannel(3).raw().toBuffer().catch(() => null);
  const a = await alfa('escritor-rojo.webp'), b = await alfa('escritor-gris.webp');
  let dif = 0;
  if (a && b) for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 24) dif++;
  is(a && b && dif / a.length < .002, 'gris y rojo comparten silueta');
}

/* ── 2d. Entrada del hero: siete segundos, una vez por sesión ─────────── */
console.log('\n[2d] Entrada del hero');
{
  const leer = (page) => page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const cp = getComputedStyle(q('.hero__layer--escritor .is-rojo')).clipPath;
    const m = /inset\(([^)]+)\)/.exec(cp);
    const partes = m ? m[1].trim().split(/\s+/) : null;
    const abajo = partes ? (partes[2] ?? partes[0]) : '0';
    const box = q('#heroBox').getBoundingClientRect();
    const tag = q('#heroTag').textContent;
    const wa = q('.hero__acts [data-wa]');
    const fill = new DOMMatrix(getComputedStyle(q('#heroFill')).transform).a;
    return {
      tl: window.__heroTl === null ? null : typeof window.__heroTl,
      clock: q('#heroClock').textContent,
      rojoRecorte: abajo.endsWith('%') ? parseFloat(abajo) / 100 : 0,
      fill,
      tag,
      tagCoincide: tag === `figura_01 · ${Math.round(box.width)} × ${Math.round(box.height)}`,
      h1Visible: +getComputedStyle(q('.hero__h1')).opacity === 1 && getComputedStyle(q('.hero__h1 .ln > span')).transform === 'none',
      waVisible: +getComputedStyle(wa).opacity === 1 && +getComputedStyle(q('.hero__acts')).opacity === 1,
      capaOp: Math.min(...[...document.querySelectorAll('.hero__layer img')].map(i => +getComputedStyle(i).opacity)),
      pre: !!q('#pre'),
    };
  });
  const sinPre = (page) => page.waitForFunction(() => !document.querySelector('#pre') || document.querySelector('#pre').getBoundingClientRect().bottom <= 0, { timeout: 8000 });

  const page = await open(1440, 900);
  await sinPre(page);
  await page.evaluate(() => { window.__heroTl?.pause(); });
  const r0 = await leer(page);
  is(r0.tl === 'object', 'primera carga: la entrada corre');
  is(r0.h1Visible && r0.waVisible, 'a los 0 s se leen el título y el botón');
  await page.evaluate(() => { window.__heroTl.time(3.5); });
  const r1 = await leer(page);
  is(/^00:03\.\d\d$/.test(r1.clock) && r1.rojoRecorte > .9, 'a los 3,5 s el reloj marca 00:03 y la túnica sigue gris', `${r1.clock} · recorte ${r1.rojoRecorte}`);
  const dur = await page.evaluate(() => window.__heroTl.duration());
  is(Math.abs(dur - 7) < .01, 'la entrada dura siete segundos', dur + ' s');
  await page.evaluate(() => { window.__heroTl.progress(1); });
  await sleep(80);
  const r2 = await leer(page);
  is(r2.clock === '00:07.00' && r2.rojoRecorte === 0 && Math.abs(r2.fill - 1) < .001, 'termina en 00:07.00 con la túnica roja y la barra llena', `${r2.clock} · ${r2.rojoRecorte} · ${r2.fill}`);
  is(/^figura_01 · \d+ × \d+$/.test(r2.tag) && r2.tagCoincide, 'la etiqueta muestra las medidas reales de la caja', r2.tag);
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(300);
  const r3 = await leer(page);
  is(r3.tl === null && r3.clock === '00:07.00' && r3.rojoRecorte === 0, 'segunda carga: estado final directo, sin entrada');
  is(r3.tagCoincide, 'segunda carga: la etiqueta igual trae las medidas', r3.tag);
  await page.close();

  const rm = await open(1440, 900, { rm: true });
  const r4 = await leer(rm);
  is(r4.tl === null && r4.rojoRecorte === 0 && r4.clock === '00:07.00', 'reduced-motion: estado final');
  await rm.close();

  /* f) sin GSAP */
  const sg = await browser.newPage();
  await sg.setViewport({ width: 1440, height: 900 });
  await sg.setRequestInterception(true);
  sg.on('request', (q) => /cdn\.jsdelivr\.net/.test(q.url()) ? q.abort() : q.continue());
  await sg.goto(URL, { waitUntil: 'load' });
  await sleep(500);
  const r5 = await leer(sg);
  is(r5.h1Visible && r5.waVisible && r5.rojoRecorte === 0 && r5.clock === '00:07.00' && r5.capaOp === 1, 'sin GSAP: hero completo en estado final');
  await sg.close();

  /* g) capas demoradas */
  const lenta = await browser.newPage();
  await lenta.setViewport({ width: 1440, height: 900 });
  await lenta.setRequestInterception(true);
  lenta.on('request', (q) => /assets\/hero\/capas\//.test(q.url()) ? setTimeout(() => q.continue().catch(() => {}), 3500) : q.continue());
  await lenta.goto(URL, { waitUntil: 'domcontentloaded' });
  await sinPre(lenta);
  await sleep(300);
  const r6 = await leer(lenta);
  is(r6.h1Visible && r6.waVisible, 'con las imágenes demoradas igual se lee el título y anda el botón');
  is(r6.capaOp === 0, 'una capa que no bajó no se muestra a medias', 'opacidad ' + r6.capaOp);
  await sleep(4500);
  const r6b = await leer(lenta);
  is(r6b.capaOp === 1, 'cuando la capa baja, aparece', 'opacidad ' + r6b.capaOp);
  await lenta.close();

  /* h) pestaña oculta durante la entrada */
  const oc = await open(1440, 900);
  await sinPre(oc);
  await sleep(600);
  await oc.evaluate(() => {
    Object.defineProperty(document, 'hidden', { get: () => true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await sleep(120);
  const r7 = await leer(oc);
  is(r7.clock === '00:07.00' && r7.rojoRecorte === 0, 'si la pestaña se oculta durante la entrada, queda en estado final', r7.clock);
  await oc.close();

  /* celular: también siete segundos */
  const mob = await open(390, 844);
  await sinPre(mob);
  const dm = await mob.evaluate(() => window.__heroTl ? window.__heroTl.duration() : -1);
  is(Math.abs(dm - 7) < .01, 'en celular la entrada también dura siete segundos', dm + ' s');
  await mob.close();
}

/* ── 2e. Scroll del hero: profundidad por capas y empalme ─────────────── */
console.log('\n[2e] Scroll del hero');
{
  const estado = (page) => page.evaluate(() => {
    const g = (s) => +gsap.getProperty(s, 'scale');
    return {
      pins: ScrollTrigger.getAll().filter(t => t.pin && t.pin.matches('.hero')).length,
      fondo: g('.hero__layer--fondo'), medio: g('.hero__layer--medio'), escritor: g('.hero__layer--escritor'), ui: g('.hero__layer--ui'),
      velo: +getComputedStyle(document.querySelector('#heroVeil')).opacity,
      tf: ['#scene', '.hero__layer--fondo', '.hero__layer--medio', '.hero__layer--escritor', '.hero__layer--ui', '.hero__h1']
        .map(s => getComputedStyle(document.querySelector(s)).transform).join('|'),
    };
  });
  const ir = async (page, y) => { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await sleep(350); };
  /* contraste del título contra lo que tiene detrás: se esconde el texto, se
     saca la captura y se compara --bone con el percentil 90 de luminancia del
     fondo bajo cada línea (sólo la parte que la figura no tapa) */
  const contraste = async (page) => {
    const zonas = await page.evaluate(() => {
      const box = document.querySelector('#heroBox').getBoundingClientRect();
      document.querySelector('.hero__h1').style.visibility = 'hidden';
      return [...document.querySelectorAll('.hero__h1 .ln > span')].map(l => {
        const r = l.getBoundingClientRect();
        const x2 = Math.min(r.right, box.left, innerWidth);
        return { x: Math.round(r.left), y: Math.round(r.top + r.height * .2), width: Math.round(x2 - r.left), height: Math.round(r.height * .6) };
      }).filter(z => z.width > 4 && z.y >= 0 && z.y + z.height <= innerHeight);
    });
    const lum = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
    const L = (r, g, b) => .2126 * lum(r) + .7152 * lum(g) + .0722 * lum(b);
    const hueso = L(0xED, 0xEB, 0xE8);
    let peor = 99;
    for (const z of zonas) {
      const buf = await page.screenshot({ clip: z });
      const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const ls = [];
      for (let i = 0; i < data.length; i += info.channels) ls.push(L(data[i], data[i + 1], data[i + 2]));
      ls.sort((a, b) => a - b);
      peor = Math.min(peor, (hueso + .05) / (ls[Math.floor(ls.length * .9)] + .05));
    }
    await page.evaluate(() => { document.querySelector('.hero__h1').style.visibility = ''; });
    return +peor.toFixed(2);
  };

  const page = await open(1440, 900);
  /* la entrada arranca cuando sale el preloader: hay que esperarla antes de
     darla por terminada, o las capas siguen entrando mientras se mide */
  await page.waitForFunction(() => window.__heroTl, { timeout: 8000 });
  await page.evaluate(() => { window.__heroTl?.progress(1); });
  await sleep(200);
  const a = await estado(page);
  is(a.pins === 1, 'compu: el hero se fija un tramo', a.pins + ' pin');
  const cReposo = await contraste(page);

  await page.mouse.move(100, 100);
  for (let i = 0; i < 20; i++) await page.mouse.move(80 + i * 65, 120 + (i % 5) * 150);
  await sleep(500);
  const b = await estado(page);
  is(a.tf === b.tf, 'el mouse no mueve la escena', a.tf === b.tf ? '' : a.tf + '  →  ' + b.tf);

  await ir(page, 450);
  const c = await estado(page);
  is(c.escritor > c.medio && c.medio > c.fondo && c.fondo > 1, 'a mitad del tramo cada capa creció distinto', `${c.fondo.toFixed(2)} · ${c.medio.toFixed(2)} · ${c.escritor.toFixed(2)}`);
  is(Math.abs(c.ui - c.escritor) < .001, 'la caja de selección crece pegada al que escribe');
  const fijo = await page.evaluate(() => Math.round(document.querySelector('.hero').getBoundingClientRect().top));
  is(fijo === 0, 'a mitad del tramo el hero sigue en su lugar', fijo + ' px');
  const cMitad = await contraste(page);
  is(cReposo >= 4.5 && cMitad >= 3, 'contraste del título sobre el cuadro compuesto', `${cReposo} / ${cMitad}`);

  /* Nunca una pantalla vacía entre el hero y lo que sigue: en cada punto del
     recorrido, o se ve la escena o ya subió contenido que la tapa. `lleno`
     es la parte de la ventana con algo: lo que tapó la franja más lo que
     queda del hero sin velar. */
  let peor = 9, donde = 0;
  for (let y = 0; y <= 1350; y += 90) {
    await ir(page, y);
    const v = await page.evaluate(() => {
      const top = Math.max(0, Math.min(innerHeight, document.querySelector('.strip').getBoundingClientRect().top));
      const tapado = 1 - top / innerHeight;
      const velo = +getComputedStyle(document.querySelector('#heroVeil')).opacity;
      return tapado + (1 - tapado) * (1 - velo);
    });
    if (v < peor) { peor = v; donde = y; }
  }
  is(peor >= .6, 'entre el hero y la franja nunca queda la pantalla en negro', `mínimo ${peor.toFixed(2)} a los ${donde}px`);
  await ir(page, 900);
  const franjaTop = await page.evaluate(() => Math.round(document.querySelector('.strip').getBoundingClientRect().top));
  is(franjaTop <= 10, 'cuando el hero se suelta, la franja ya lo tapó entero', franjaTop + ' px');

  await ir(page, 0);
  const e = await estado(page);
  is(e.velo === 0 && e.escritor === 1 && e.fondo === 1, 'al volver arriba el hero queda como al principio');
  is((page.__errs || []).length === 0, 'sin errores de consola', (page.__errs || []).join(' | '));

  /* redimensionar a angosto: matchMedia desarma el pin y las escalas */
  await page.setViewport({ width: 600, height: 900 });
  await sleep(900);
  const rz = await estado(page);
  is(rz.pins === 0 && [rz.fondo, rz.medio, rz.escritor, rz.ui].every(v => v === 1), 'al pasar a angosto no queda pin ni capas escaladas', JSON.stringify([rz.pins, rz.fondo, rz.medio, rz.escritor]));
  await page.setViewport({ width: 1440, height: 900 });
  await sleep(900);
  const rz2 = await estado(page);
  is(rz2.pins === 1, 'y al volver a ancho se fija otra vez');
  await page.close();

  /* ancla */
  const anc = await browser.newPage();
  await anc.setViewport({ width: 1440, height: 900 });
  await anc.goto(URL + '#contacto', { waitUntil: 'networkidle0' });
  await sleep(2500);
  const top = await anc.evaluate(() => Math.round(document.querySelector('#contacto').getBoundingClientRect().top));
  is(Math.abs(top) < 120, 'entrar con #contacto cae en Contacto', top + ' px');
  await anc.close();

  /* celular */
  const mob = await open(390, 844);
  await mob.waitForFunction(() => window.__heroTl, { timeout: 8000 });
  await mob.evaluate(() => { window.__heroTl?.progress(1); });
  const m0 = await estado(mob);
  is(m0.pins === 0, 'celular: nada fijo');
  await ir(mob, 420);
  const m1 = await mob.evaluate(() => {
    const rc = (s) => document.querySelector(s).getBoundingClientRect();
    const t = rc('.hero__h1'), box = rc('#heroBox');
    const z = (s) => +getComputedStyle(document.querySelector(s)).zIndex;
    return { cruza: t.bottom > box.top + 10, detras: z('.hero__h1') < z('.hero__layer--medio') && z('.hero__h1') < z('.hero__layer--escritor'), sx: document.documentElement.scrollWidth <= innerWidth };
  });
  is(m1.cruza && m1.detras, 'celular: a mitad del scroll el título queda parcialmente detrás de las figuras');
  is(m1.sx, 'celular: sin scroll horizontal a mitad del scroll');
  const m2 = await estado(mob);
  is(m2.escritor > m2.medio && m2.medio > 1, 'celular: las figuras crecen un poco', `${m2.medio.toFixed(2)} · ${m2.escritor.toFixed(2)}`);
  await mob.close();
}

/* ── 3. CTA de servicio → select + WhatsApp ───────────────────────────── */
console.log('\n[3] CTA de servicios');
{
  const page = await open();
  await sleep(1800);
  const antes = await page.evaluate(() => document.querySelector('[data-wa]').href);

  await page.evaluate(() => document.querySelector('[data-servicio="a-medida"]').click());
  await sleep(200);

  const r = await page.evaluate(() => ({
    select: document.querySelector('#f-svc').value,
    was: [...document.querySelectorAll('[data-wa]')].map(a => a.href),
  }));
  is(r.select === 'a-medida', 'preselecciona el servicio en el <select>', r.select);
  is(r.was.length === 3 && r.was.every(h => decodeURIComponent(h).includes('un desarrollo a medida')),
     `reescribe el ?text= de los ${r.was.length} links de WhatsApp`);
  is(r.was[0] !== antes, 'el link cambió respecto del inicial');
  await page.close();
}

/* ── 3c. Formulario → mensaje de WhatsApp ─────────────────────────────── */
console.log('\n[3c] Formulario');
{
  const page = await open();
  await sleep(1800);

  /* No depende de ningún servicio de formularios: si algún día alguien vuelve
     a meter un endpoint de terceros, esto lo caza. */
  const accion = await page.$eval('#form', (f) => f.getAttribute('action'));
  is(/^https:\/\/wa\.me\//.test(accion), 'el form apunta a wa.me, no a un servicio externo', accion);
  is(await page.$eval('#form', (f) => f.method) === 'get',
     'con method=get, que es el camino sin JS');
  is(await page.$eval('#f-msg', (t) => t.name) === 'text',
     'el textarea se llama `text`: es el parámetro que lee wa.me sin JS');
  is((await page.$$('#form input[type=hidden]')).length === 0,
     'no quedaron campos ocultos de ningún servicio de formularios');

  /* Se intercepta window.open para leer la URL sin abrir nada */
  await page.evaluate(() => {
    window.__abierto = null;
    window.open = (u) => { window.__abierto = u; return {}; };
  });
  await page.evaluate(() => {
    document.querySelector('#f-svc').value = 'institucional';
    document.querySelector('#f-name').value = 'Ana Gómez';
    document.querySelector('#f-mail').value = 'ana@correo.com';
    document.querySelector('#f-msg').value  = 'Tengo un estudio y necesito web.';
    document.querySelector('#form').requestSubmit();
  });
  await sleep(300);

  const abierto = await page.evaluate(() => window.__abierto);
  is(!!abierto, 'al enviarse abre WhatsApp');
  /* a mano y no con new URL(): en este archivo `URL` es la constante de más
     arriba con la ruta de la página, que tapa al constructor global */
  const msg = abierto ? decodeURIComponent((abierto.split('?text=')[1] || '')) : '';
  is(msg.includes('Un sitio institucional'),
     'el mensaje trae la ETIQUETA del servicio, no el value', msg.split('\n')[2]);
  is(msg.includes('Ana Gómez') && msg.includes('ana@correo.com'),
     'y el nombre y el contacto');
  is(msg.includes('Tengo un estudio y necesito web.'), 'y lo que la persona escribió');

  is(await page.$eval('#f-name', (i) => i.value) === '', 'el formulario se limpia después');
  is(/whatsapp/i.test(await page.$eval('#formNote', (n) => n.textContent)),
     'y avisa en pantalla que se abrió WhatsApp',
     await page.$eval('#formNote', (n) => n.textContent));

  /* honeypot: se descarta en silencio y sin abrir nada */
  await page.evaluate(() => {
    window.__abierto = null;
    document.querySelector('[name=botcheck]').checked = true;
    document.querySelector('#f-name').value = 'bot';
    document.querySelector('#f-mail').value = 'bot';
    document.querySelector('#f-msg').value  = 'bot';
    document.querySelector('#form').requestSubmit();
  });
  await sleep(250);
  is(await page.evaluate(() => window.__abierto) === null,
     'con el honeypot marcado NO abre nada');
  await page.close();
}

/* ── 3b. Slider de servicios ──────────────────────────────────────────── */
console.log('\n[3b] Slider de servicios');
{
  const page = await open(1440, 900);
  await sleep(2200);

  const enc = await page.evaluate(() =>
    document.querySelector('#svcStage').classList.contains('is-slider'));
  is(enc, 'en escritorio se enciende el modo pantalla completa');

  const st = await page.evaluate(() => {
    const t = ScrollTrigger.getAll().find(x => x.pin && x.trigger.id === 'svcStage');
    return t ? { start: Math.round(t.start), end: Math.round(t.end) } : null;
  });
  is(!!st, 'quedó pinneado', st ? `${st.start}→${st.end}px` : 'sin trigger');

  /* rueda de a poco, como una persona: el snap usa la velocidad */
  const rueda = async (destino) => {
    let y = await page.evaluate(() => window.scrollY);
    let vueltas = 0;
    while (Math.abs(destino - y) > 6 && vueltas++ < 400) {
      await page.mouse.wheel({ deltaY: Math.sign(destino - y) * Math.min(90, Math.abs(destino - y)) });
      await sleep(24);
      y = await page.evaluate(() => window.scrollY);
    }
    await sleep(1200);
  };
  await page.mouse.move(700, 450);

  const leer = () => page.evaluate(() => {
    const t = ScrollTrigger.getAll().find(x => x.pin && x.trigger.id === 'svcStage');
    return {
      prog: +t.progress.toFixed(2),
      yp: [...document.querySelectorAll('.panel__outer')].map(e => Math.round(gsap.getProperty(e, 'yPercent'))),
      activo: [...document.querySelectorAll('#svcNav button')]
        .findIndex(b => b.getAttribute('aria-current') === 'true'),
    };
  });

  const esperado = [[0, 100, 100], [-100, 0, 100], [-100, -100, 0]];
  const lum = [];
  for (let i = 0; i < 3; i++) {
    await rueda(st.start + (st.end - st.start) * (i / 2));
    const r = await leer();
    is(JSON.stringify(r.yp) === JSON.stringify(esperado[i]),
       `panel ${i + 1} llega entero`, `yPercent=[${r.yp}]`);
    is(r.activo === i, `el índice marca el panel ${i + 1}`, `activo=${r.activo}`);

    /* Luminancia media del panel. Es la forma honesta de comprobar que el
       fondo "cambia": mirarlo no alcanza, dos negros distintos se parecen. */
    const shot = await page.screenshot();
    const { data, info } = await sharp(shot).removeAlpha().resize(220).raw()
      .toBuffer({ resolveWithObject: true });
    let s = 0;
    for (let k = 0; k < data.length; k += 3) s += .2126 * data[k] + .7152 * data[k + 1] + .0722 * data[k + 2];
    lum.push(s / (info.width * info.height));
  }
  const saltos = lum.slice(1).map((l, i) => Math.abs(l - lum[i]));
  is(Math.min(...saltos) >= 8, 'el cambio de fondo entre paneles se percibe',
     `luminancias ${lum.map(l => l.toFixed(1)).join(' → ')} · saltos ${saltos.map(s => s.toFixed(1)).join(', ')}`);

  /* ── Títulos partidos y animados ─────────────────────────────────────── */
  const t = await page.evaluate(() => {
    const h = document.querySelector('.panel--a .panel__t');
    return { chars: h.querySelectorAll('.c').length, aria: h.getAttribute('aria-label'),
             oculto: h.querySelector('.w').getAttribute('aria-hidden') };
  });
  is(t.chars === 11, 'el título se parte en letras', `${t.chars} letras`);
  is(t.aria === 'Landing Page', 'el <h3> conserva el texto para lectores de pantalla', t.aria);
  is(t.oculto === 'true', 'las esquirlas van con aria-hidden (si no se deletrea)');

  await page.close();

  /* La entrada se mide en una pestaña LIMPIA, bajando por primera vez.
     `activar()` no repite si el índice no cambió —a propósito, para no
     reanimar cada vez que alguien pasa por encima— así que salir y volver no
     sirve para observarla: hay que verla la primera vez.
     Y se muestrea sin pausa de cortesía: la entrada dura ~1s y esperar a que
     asiente mediría siempre el estado final, que es el que no prueba nada. */
  const fresca = await open(1440, 900);
  await sleep(2200);
  await fresca.mouse.move(700, 450);

  const paso = [];
  for (let k = 0; k < 80; k++) {
    await fresca.mouse.wheel({ deltaY: 70 });
    paso.push(await fresca.evaluate(() => {
      const cs = document.querySelectorAll('.panel--a .panel__t .c');
      const u = cs[cs.length - 1];
      return { y: Math.round(gsap.getProperty(u, 'yPercent')), color: getComputedStyle(cs[0]).color };
    }));
    await sleep(26);
  }
  const yMax = Math.max(...paso.map((x) => x.y));
  is(yMax > 20, 'las letras entran desde abajo', `desplazamiento máx ${yMax}%`);

  const acento = paso.filter((x) => {
    const [r, g] = x.color.match(/\d+/g).map(Number);
    return r > 200 && g < 200;          // tirando a rojo, no a hueso
  });
  is(acento.length > 0, 'y pasan por el acento antes de asentarse',
     acento.length ? `${acento.length} muestras, ej ${acento[0].color}` : paso.slice(-1)[0].color);
  await fresca.close();

  const mob = await open(390, 844);
  await sleep(2000);
  const m = await mob.evaluate(() => {
    const st = document.querySelector('#svcStage');
    const p = [...document.querySelectorAll('.panel')];
    const tops = p.map(e => Math.round(e.getBoundingClientRect().top));
    return {
      slider: st.classList.contains('is-slider'),
      apilados: tops[0] < tops[1] && tops[1] < tops[2],
      pinned: ScrollTrigger.getAll().some(x => x.pin && x.trigger.id === 'svcStage'),
    };
  });
  is(!m.slider, 'en mobile NO se enciende el slider');
  is(!m.pinned, 'en mobile no queda nada pinneado');
  is(m.apilados, 'en mobile los tres paneles quedan apilados y legibles');
  await mob.close();
}

/* ── 4. Scramble ──────────────────────────────────────────────────────── */
console.log('\n[4] Franja scramble');
{
  const page = await open();
  await sleep(1800);
  const inicial = await page.evaluate(() => document.querySelector('#scramble').textContent);
  const antesDeScroll = await page.evaluate(() => document.querySelector('#scramble').textContent);
  is(inicial === antesDeScroll, 'no arranca al cargar la página', `"${inicial}"`);

  await page.evaluate(() => document.querySelector('.strip').scrollIntoView({ block: 'center' }));
  await sleep(1200);
  const durante = await page.evaluate(() => document.querySelector('#scramble').textContent);
  is(durante !== inicial, 'arranca al entrar en pantalla', `"${durante}"`);

  const mono = await page.evaluate(() =>
    getComputedStyle(document.querySelector('#scramble')).fontFamily);
  is(/JetBrains Mono/.test(mono), 'el elemento que se scramblea es monoespaciado');
  await page.close();
}

/* ── 5. Trabajos: filas con tres capturas, cinta y contador ───────────── */
console.log('\n[5] Trabajos');
{
  const page = await open(1440, 900);
  await sleep(2400);
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('.work img')];
    imgs.forEach((i) => { i.loading = 'eager'; });
    await Promise.all(imgs.map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
    ScrollTrigger.refresh();
  });
  await sleep(400);

  const d = await page.evaluate(() => {
    const filas = [...document.querySelectorAll('.caso')];
    return {
      filas: filas.length,
      caps: filas.map(f => f.querySelectorAll('.cap img').length),
      rotas: [...document.querySelectorAll('.work img')].filter(i => !i.naturalWidth).map(i => i.getAttribute('src')),
      sinAlt: [...document.querySelectorAll('.caso img')].filter(i => !i.alt.trim()).length,
      afuera: filas.map(f => f.querySelector('.caps').href),
      nums: filas.map(f => f.querySelector('.caso__n').textContent.trim()),
      fin: document.querySelector('#finN').textContent.trim(),
      aria: document.querySelector('.cinta').getAttribute('aria-label'),
      cinta: document.querySelector('.cinta').getAttribute('href'),
      pin: ScrollTrigger.getAll().some(t => t.pin && document.querySelector('.work').contains(t.trigger)),
      ejemplo: /texto de ejemplo/i.test(document.querySelector('.work').textContent)
    };
  });
  is(d.filas === 3, 'hay tres trabajos en fila', `${d.filas}`);
  is(d.caps.every(n => n === 3), 'cada fila trae tres capturas', d.caps.join('/'));
  is(d.rotas.length === 0, 'todas las imágenes de Trabajos cargan', d.rotas.slice(0, 3).join(', '));
  is(d.sinAlt === 0, 'las capturas tienen texto alternativo');
  is(d.afuera.every(h => /^https:\/\//.test(h)) && new Set(d.afuera).size === 3, 'cada fila lleva a su sitio');
  is(!d.ejemplo, 'no queda ningún texto de ejemplo');
  /* El total está escrito a mano en el HTML, pero la verdad la tiene el array
     de portfolio/portfolio.js. Se compara contra ese array y no contra un
     número fijo: el día que se agregue un proyecto, este chequeo avisa. */
  is(d.fin === String(TOTAL), 'el contador coincide con el portfolio', `la home dice ${d.fin} y el portfolio tiene ${TOTAL}`);
  is(d.nums.every(n => n.endsWith('/ ' + TOTAL)), 'y la numeración de las filas también', d.nums.join(' · '));
  is(new RegExp('\\b' + TOTAL + '\\b').test(d.aria), 'y el nombre accesible de la cinta', d.aria);
  is(/portfolio/.test(d.cinta), 'la cinta lleva al portfolio', d.cinta);
  is(!d.pin, 'nada queda pinneado en Trabajos: se scrollea normal');

  /* cada captura viaja a su velocidad: el teléfono se corre respecto de la portada */
  const fila = (f) => page.evaluate(async (f) => {
    const el = document.querySelectorAll('.caso')[1];
    const y0 = scrollY + el.getBoundingClientRect().top;
    scrollTo({ top: y0 - innerHeight * (1 - f) + el.offsetHeight * f * 0, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 300));
    const a = el.querySelector('.cap--a').getBoundingClientRect(), m = el.querySelector('.cap--m').getBoundingClientRect();
    return Math.round(m.top - a.top);
  }, f);
  const d1 = await fila(.5), d2 = await fila(1.4);
  is(Math.abs(d1 - d2) > 20, 'las capturas viajan a distinta velocidad', `desfase ${d1}px → ${d2}px`);

  /* la cinta: las dos filas se corren con el scroll, una para cada lado */
  const cintaX = async (f) => page.evaluate(async (f) => {
    const c = document.querySelector('.cinta');
    const y0 = scrollY + c.getBoundingClientRect().top;
    scrollTo({ top: y0 - innerHeight + (c.offsetHeight + innerHeight) * f, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 300));
    return ['.cinta__f--a', '.cinta__f--b'].map(q => Math.round(gsap.getProperty(q, 'x')));
  }, f);
  const c1 = await cintaX(.2), c2 = await cintaX(.8);
  is(c2[0] < c1[0] - 50 && c2[1] > c1[1] + 50, 'la cinta se corre con el scroll, una fila para cada lado',
     `a: ${c1[0]}→${c2[0]}  b: ${c1[1]}→${c2[1]}`);

  /* recorrer y verificar que nada de Trabajos quedó escondido */
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < alto; y += 450) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
    await sleep(90);
  }
  await sleep(1800);
  const esc = await page.evaluate(() => [...document.querySelectorAll('.caso__info > *, .cap, .work__intro, #finN')]
    .filter(el => { const cs = getComputedStyle(el); return +cs.opacity < .95 || (cs.clipPath !== 'none' && !/inset\(0(px|%)?( 0(px|%)?)*\)/.test(cs.clipPath)); })
    .map(el => el.className));
  is(esc.length === 0, 'después de recorrer, texto y capturas quedan a la vista', esc.slice(0, 3).join(', '));
  is(await page.evaluate((t) => document.querySelector('#finN').textContent === t, String(TOTAL)), 'el contador termina en ' + TOTAL);
  is(page.__errs.length === 0, 'sin errores de consola', page.__errs.slice(0, 2).join(' | '));
  await page.close();

  const mob = await open(390, 844);
  await sleep(2000);
  const m = await mob.evaluate(() => ({
    cols: getComputedStyle(document.querySelector('.caso')).gridTemplateColumns.split(' ').length,
    ancho: Math.round(document.querySelector('.caps').getBoundingClientRect().width)
  }));
  is(m.cols === 1, 'a 390px la fila queda en una columna: texto arriba, capturas abajo', `${m.cols} columnas`);
  is(m.ancho <= 390 && m.ancho > 300, 'y las capturas entran en el ancho', `${m.ancho}px`);
  await mob.close();
}

/* ── 5c. Ambiente: color de fondo, tinta y figura que viaja ───────────── */
console.log('\n[5c] Ambiente y figura');
{
  const page = await open(1440, 900);
  await sleep(2400);
  const en = (sel, f = .3) => page.evaluate(async (sel, f) => {
    const el = document.querySelector(sel);
    scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * f, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 450));
    const cs = getComputedStyle(document.documentElement);
    const n = (v) => v.match(/\d+/g).map(Number);
    const cv = document.querySelector('#viaje'), x = cv.getContext('2d');
    const px = x.getImageData(0, 0, cv.width, cv.height).data;
    let puntos = 0; for (let i = 3; i < px.length; i += 16) if (px[i] > 8) puntos++;
    return { bg: n(cs.getPropertyValue('--bg')), ink: n(cs.getPropertyValue('--ink')), puntos };
  }, sel, f);

  const idea = await en('.mani'), svc = await en('#svcStage', 0), c1 = await en('.caso', .2);
  const c2 = await en('.caso:nth-of-type(2)', .2), faq = await en('.faq', .1), ct = await en('.ct', .1);
  const claro = (c) => c.bg[0] > 200 && c.ink[0] < 60, oscuro = (c) => c.bg[0] < 40 && c.ink[0] > 200;
  is(claro(idea), '«La idea» va sobre fondo claro con tinta oscura', `fondo ${idea.bg} · tinta ${idea.ink}`);
  is(oscuro(svc), 'Servicios vuelve a oscuro', `fondo ${svc.bg}`);
  is(oscuro(c1) && oscuro(c2) && c1.bg.join() !== c2.bg.join(), 'cada fila de Trabajos tiene su tinte', `${c1.bg} · ${c2.bg}`);
  is(claro(faq), 'Preguntas va sobre papel claro', `fondo ${faq.bg}`);
  is(oscuro(ct), 'Contacto cierra en oscuro', `fondo ${ct.bg}`);
  is(idea.puntos > 300 && c1.puntos > 300 && faq.puntos > 150, 'la figura de puntos está dibujada en cada tramo',
     `${idea.puntos} / ${c1.puntos} / ${faq.puntos}`);
  is(svc.puntos === 0, 'y no se dibuja mientras los paneles de Servicios la tapan');

  /* el modo de falla que no se ve mirando una captura: a mitad de un cambio de
     color, que el texto quede del mismo tono que el fondo */
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  let peor = { r: 99 };
  for (let y = 600; y < alto - 900; y += 140) {
    const r = await page.evaluate(async (y) => {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const n = (v) => v.match(/[\d.]+/g).slice(0, 3).map(Number);
      const L = (c) => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
      const bg = L(n(getComputedStyle(document.documentElement).getPropertyValue('--bg')));
      let peor = { r: 99 };
      document.querySelectorAll('.mani__t, .mani__d, .svc__intro .shead__t, .svc__intro .shead__d, .faq__t, .faq__d, .qa__q, .qa__a, .ct__t, .ct__d, .caso__t, .caso__d, .work__intro .shead__t').forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.bottom < 80 || b.top > innerHeight) return;
        const t = L(n(getComputedStyle(el).color));
        const r = (Math.max(t, bg) + .05) / (Math.min(t, bg) + .05);
        if (r < peor.r) peor = { r: +r.toFixed(2), el: el.className, y };
      });
      return peor;
    }, y);
    if (r.r < peor.r) peor = r;
  }
  is(peor.r >= 3, 'en ningún punto del recorrido el texto queda sin contraste contra el fondo',
     `peor caso ${peor.r}:1 en .${peor.el} a ${peor.y}px`);

  /* el pie tiene que quedar por encima de la capa de fondo */
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await sleep(500);
  const pie = await page.evaluate(() => {
    const l = document.querySelector('.ft__lock').getBoundingClientRect();
    const el = document.elementFromPoint(l.left + l.width / 2, l.top + l.height / 2);
    return !!el && !!el.closest('.ft');
  });
  is(pie, 'el pie no queda tapado por la capa de fondo');

  /* las palabras de «La idea» se encienden con el scroll */
  const pal = async (f) => page.evaluate(async (f) => {
    const el = document.querySelector('.mani__t');
    scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * f, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 350));
    return [...el.querySelectorAll('.pal__i')].map(p => +getComputedStyle(p).opacity);
  }, f);
  const antes = await pal(.95), despues = await pal(.1);
  is(antes.length >= 10 && antes[antes.length - 1] < .3 && despues.every(o => o > .95),
     'las palabras de «La idea» arrancan apagadas y terminan todas encendidas',
     `${antes.length} palabras · última ${antes[antes.length - 1]} → ${despues[despues.length - 1]}`);
  is(page.__errs.length === 0, 'sin errores de consola', page.__errs.slice(0, 2).join(' | '));
  await page.close();

  /* con reduced-motion no hay ambiente: todo oscuro, todo legible, líneas dibujadas */
  const rm = await open(1440, 900, { rm: true });
  await sleep(900);
  const q = await rm.evaluate(() => ({
    faq: getComputedStyle(document.querySelector('.faq__t')).color,
    bg: getComputedStyle(document.querySelector('.amb')).backgroundColor,
    trazo: getComputedStyle(document.querySelector('.geo path')).strokeDashoffset,
    op: [...document.querySelectorAll('.mani__t, .caso__info > *, .cap')].filter(e => +getComputedStyle(e).opacity < .95).length
  }));
  is(/237, 235, 232/.test(q.faq) && /10, 11, 13/.test(q.bg), 'con reduced-motion queda todo en oscuro y legible', `${q.faq} sobre ${q.bg}`);
  is(parseFloat(q.trazo) === 0, 'y los dibujos de líneas ya están trazados');
  is(q.op === 0, 'y nada queda escondido');
  await rm.close();
}

/* ── 5b. Trama del pie ─────────────────────────────────────────────────── */
console.log('\n[5b] Trama del pie');
{
  const alPie = async (page) => {
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await sleep(2600);
  };
  const pintados = (page, rojo) => page.evaluate((soloRojo) => {
    const c = document.querySelector('#ftArt');
    const im = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < im.length; i += 4) {
      if (im[i + 3] < 8) continue;
      if (soloRojo) { if (im[i] > 150 && im[i + 1] < 110) n++; }
      else n++;
    }
    return n;
  }, rojo);

  const page = await open(1440, 900);
  await sleep(2200);
  const datos = await page.evaluate(() => {
    const A = window.ARTE;
    if (!A) return null;
    const unos = A.rojo ? A.rojo.split('1').length - 1 : 0;
    return { cols: A.cols, rows: A.rows, largo: A.celdas.length, rojoLargo: A.rojo ? A.rojo.length : -1, fraccionRoja: unos / A.celdas.length };
  });
  is(!!datos, 'los datos de la obra cargan', datos ? `${datos.cols}×${datos.rows}` : 'sin window.ARTE');
  is(datos && datos.largo === datos.cols * datos.rows, 'la grilla está completa', `${datos?.largo} celdas`);

  is(datos && datos.rojoLargo === datos.largo, 'la máscara roja tiene una celda por celda', `${datos?.rojoLargo}`);
  is(datos && datos.fraccionRoja > .01 && datos.fraccionRoja < .08, 'el que escribe ocupa entre 1 % y 8 % del pie', (datos?.fraccionRoja * 100).toFixed(1) + ' %');

  await alPie(page);
  const quieto = await pintados(page, false);
  is(quieto > 5000, 'la trama se dibuja al llegar al pie', `${quieto} píxeles con tinta`);

  /* con el puntero lejos: 30 celdas del que escribe y 30 del resto, todas con
     bastante tinta, leídas del canvas en el centro de cada celda */
  const color = await page.evaluate(() => {
    const A = window.ARTE, c = document.querySelector('#ftArt');
    const ctx = c.getContext('2d'), paso = c.width / A.cols;
    const elegir = (bit) => {
      const idx = [];
      for (let i = 0; i < A.celdas.length; i++) if (A.rojo[i] === bit && parseInt(A.celdas[i], 16) >= 8) idx.push(i);
      const cada = Math.max(1, Math.floor(idx.length / 30));
      return idx.filter((_, k) => k % cada === 0).slice(0, 30);
    };
    const leer = (i) => ctx.getImageData(Math.floor((i % A.cols + .5) * paso), Math.floor((Math.floor(i / A.cols) + .5) * paso), 1, 1).data;
    const esSignal = (d) => d[3] > 8 && d[0] > 200 && d[1] < 90 && d[2] < 120;
    const esBone = (d) => d[3] > 8 && Math.abs(d[0] - d[1]) < 12 && Math.abs(d[1] - d[2]) < 12 && d[0] > 200;
    return { rojas: elegir('1').map(leer).filter(esSignal).length, resto: elegir('0').map(leer).filter(esBone).length };
  });
  is(color.rojas >= 27, 'las celdas del que escribe se dibujan en el acento sin acercar el mouse', `${color.rojas}/30`);
  is(color.resto >= 27, 'el resto del pie sigue en hueso', `${color.resto}/30`);

  const rojoAntes = await pintados(page, true);
  const c = await page.evaluate(() => {
    const r = document.querySelector('#ftArt').getBoundingClientRect();
    /* lejos del que escribe (que está en el centro y ya es rojo) */
    return { x: Math.round(r.left + r.width * .62), y: Math.round(r.top + r.height * .45) };
  });
  await page.mouse.move(c.x, c.y);
  await sleep(700);
  const rojoDespues = await pintados(page, true);
  is(rojoAntes > 400, 'sin puntero el único rojo es el que escribe', `${rojoAntes} px`);
  is(rojoDespues > rojoAntes + 400, 'con el puntero encima se enciende el acento', `${rojoAntes} → ${rojoDespues} px`);

  /* el bucle no puede quedar corriendo cuando el pie no está a la vista */
  const fps = await page.evaluate(() => new Promise((ok) => {
    let n = 0; const t0 = performance.now();
    const f = () => { n++; performance.now() - t0 < 1000 ? requestAnimationFrame(f) : ok(n); };
    requestAnimationFrame(f);
  }));
  is(fps >= 50, 'el pie anima sin comerse los cuadros', `${fps} fps`);
  await page.close();

  const mob = await open(390, 844);
  await sleep(2000);
  await alPie(mob);
  const enMob = await pintados(mob, false);
  is(enMob > 1000, 'en mobile también se dibuja', `${enMob} píxeles`);
  await mob.close();

  const rm = await open(1440, 900, { rm: true });
  await sleep(1800);
  await alPie(rm);
  const enRm = await pintados(rm, false);
  is(enRm > 5000, 'con reduced-motion se dibuja entero y quieto', `${enRm} píxeles`);
  await rm.close();
}

/* ── 6. Header pegajoso ───────────────────────────────────────────────── */
console.log('\n[6] Header');
{
  const page = await open();
  await sleep(1600);
  const arriba = await page.evaluate(() => document.querySelector('.hd').classList.contains('is-stuck'));
  is(!arriba, 'arranca transparente');
  await page.evaluate(() => window.scrollTo(0, 300));
  await sleep(500);
  const abajo = await page.evaluate(() => {
    const hd = document.querySelector('.hd');
    return { stuck: hd.classList.contains('is-stuck'), blur: getComputedStyle(hd).backdropFilter };
  });
  is(abajo.stuck, 'gana la clase is-stuck pasados los 80px');
  is(/blur/.test(abajo.blur), 'aplica el blur de fondo', abajo.blur);

  const prog = await page.evaluate(() => getComputedStyle(document.querySelector('#hdProg')).transform);
  is(prog !== 'matrix(1, 0, 0, 1, 0, 0)' && prog !== 'none', 'la barra de progreso avanzó', prog);
  await page.close();
}

/* ── 7. Sin scroll horizontal ─────────────────────────────────────────── */
console.log('\n[7] Overflow horizontal');
for (const w of [360, 390, 560, 768, 860, 1080, 1440, 1920]) {
  const page = await open(w, 800);
  await sleep(1500);
  const r = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
    culpable: [...document.querySelectorAll('body *')]
      .filter(el => el.getBoundingClientRect().right > window.innerWidth + 1)
      .slice(0, 3).map(el => el.className || el.tagName),
  }));
  is(r.doc <= r.win + 1, `${w}px sin desborde`, r.doc > r.win + 1 ? `${r.doc}>${r.win} · ${r.culpable}` : '');
  await page.close();
}

/* ── 8. Foco visible ──────────────────────────────────────────────────── */
console.log('\n[8] Foco');
{
  const page = await open();
  await sleep(1600);
  const r = [];
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press('Tab');
    r.push(await page.evaluate(() => {
      const el = document.activeElement;
      const cs = getComputedStyle(el);
      return { tag: el.tagName, txt: (el.textContent || '').trim().slice(0, 22), color: cs.outlineColor, w: cs.outlineWidth, style: cs.outlineStyle };
    }));
  }
  const rojos = r.filter(x => x.color === 'rgb(255, 45, 70)' && parseFloat(x.w) >= 2 && x.style !== 'none');
  is(rojos.length === r.length, `los ${r.length} primeros focos tienen outline rojo de 2px`,
     rojos.length < r.length ? JSON.stringify(r.find(x => !rojos.includes(x))) : '');
  is(r[0].txt.includes('Saltar'), 'el primer tab es el link de salto', r[0].txt);
  await page.close();
}

/* ── 9. Imágenes y links ──────────────────────────────────────────────── */
console.log('\n[9] Recursos y links');
{
  const page = await open();
  await sleep(1800);
  /* Se recorre la página de a tramos y no de un salto: `loading="lazy"` sólo
     dispara cuando la imagen se acerca al viewport, y saltando al final de
     una las de Trabajos nunca llegan a asomar. */
  const alto = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < alto; y += 500) {
    await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y);
    await sleep(120);
  }
  await sleep(1500);
  const r = await page.evaluate(() => ({
    rotas: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src.split('/').pop()),
    total: document.images.length,
    lazy: [...document.images].filter(i => i.loading === 'lazy').length,
    anclas: [...document.querySelectorAll('a[href^="#"]')]
      .map(a => a.getAttribute('href'))
      .filter(h => h !== '#' && !document.querySelector(h)),
    sinAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
  }));
  is(r.rotas.length === 0, `las ${r.total} imágenes cargan`, r.rotas.join(', '));
  is(r.anclas.length === 0, 'todos los anclajes internos apuntan a un id existente', r.anclas.join(', '));
  is(r.sinAlt === 0, 'ninguna imagen sin atributo alt');
  /* Todo lo de Trabajos (capturas de las filas y miniaturas de la cinta)
     es lazy: está lejos del primer pantallazo. Lo del hero no. */
  const lz = await page.evaluate(() => ({
    work: [...document.querySelectorAll('.work img')].filter(i => i.loading !== 'lazy').length,
    hero: [...document.querySelectorAll('.hero img')].filter(i => i.loading === 'lazy').length
  }));
  is(lz.work === 0 && lz.hero === 0, 'las imágenes de Trabajos son lazy y las del hero no', `${r.lazy} lazy de ${r.total}`);
  is(page.__errs.length === 0, 'sin errores de consola', page.__errs.slice(0, 2).join(' | '));
  await page.close();
}

/* ── 10. Animaciones de mobile ─────────────────────────────────────────
   Abajo de 861px no hay slider ni zoom: en su lugar cada panel entra cuando
   lo alcanzás y las filas de Trabajos entran al llegar. Lo que se chequea acá
   NO es que se vea lindo —eso se mira— sino el modo de falla que NO se ve al
   mirar: que algo quede escondido en opacity 0 esperando un disparo que nunca
   llegó, o que cruzar los 861px deje restos de la otra versión.
   ─────────────────────────────────────────────────────────────────────── */
console.log('\n[10] Animaciones de mobile');
{
  const mob = await open(390, 844);
  await sleep(2200);

  /* el título del primer panel arranca escondido y termina visible.

     OJO con el scroll: la hoja trae `scroll-behavior: smooth`, así que un
     scrollTo normal PLANEA hasta el destino y el chequeo se pone a medir
     mientras todavía está viajando. Todo lo de acá abajo va con
     `behavior: 'instant'`: lo que se está probando es la animación de la
     página, no la del scroll. */
  await mob.evaluate(() => {
    const p = document.querySelector('.panel--a');
    window.scrollTo({ top: window.scrollY + p.getBoundingClientRect().top - window.innerHeight * .6, behavior: 'instant' });
  });
  const paso = [];
  for (let i = 0; i < 12; i++) {
    paso.push(await mob.evaluate(() => {
      const c = document.querySelectorAll('.panel--a .panel__t .c');
      const cs = getComputedStyle(c[Math.min(3, c.length - 1)]);
      return { op: +cs.opacity, color: cs.color };
    }));
    await sleep(90);
  }
  is(paso.some(m => m.op < .9), 'el título del panel entra animado');
  is(paso.some(m => { const [r, g] = m.color.match(/\d+/g).map(Number); return r > 200 && g < 200; }),
     'y pasa por el acento antes de asentarse');

  /* El contador del portfolio se cuenta solo cuando aparece. Se para justo
     antes de su disparador y recién ahí se cruza, de un paso corto. Antes hay
     que estabilizar la página: las imágenes son lazy y cada una que carga
     corre el disparador. */
  await mob.evaluate(async () => {
    const imgs = [...document.querySelectorAll('.work img')];
    imgs.forEach((i) => { i.loading = 'eager'; });
    await Promise.all(imgs.map((i) => i.complete ? null
      : new Promise((r) => { i.onload = i.onerror = r; })));
    ScrollTrigger.refresh();
  });
  await sleep(400);
  await mob.evaluate(() => {
    const n = document.querySelector('#finN');
    const st = ScrollTrigger.getAll().find(t => t.trigger === n);
    window.scrollTo({ top: st.start - 40, behavior: 'instant' });
  });
  await sleep(500);
  await mob.evaluate(() => window.scrollBy({ top: 60, behavior: 'instant' }));
  const cuenta = [];
  for (let i = 0; i < 14; i++) {
    cuenta.push(await mob.evaluate(() => +document.querySelector('#finN').textContent));
    await sleep(55);
  }
  is(cuenta.some(n => n < TOTAL && n > 0), 'el contador se cuenta solo',
     'valores ' + [...new Set(cuenta)].join('/'));

  /* recorrer toda la página y verificar que NADA quedó escondido */
  const alto = await mob.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < alto; y += 420) {
    await mob.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
    await sleep(110);
  }
  await sleep(1500);
  const invisibles = await mob.evaluate(() => [...document.querySelectorAll(
    '.panel__t .c, .panel__path, .panel__d, .panel__cols, .caso__info > *, .cap, .work__intro, .svc__intro')]
    .filter(el => +getComputedStyle(el).opacity < .95 || getComputedStyle(el).visibility === 'hidden')
    .map(el => el.className));
  is(invisibles.length === 0, 'nada queda invisible después de recorrer la página',
     invisibles.slice(0, 3).join(', '));
  is(await mob.evaluate((t) => document.querySelector('#finN').textContent === t, String(TOTAL)),
     'el contador termina en ' + TOTAL);
  is(mob.__errs.length === 0, 'sin errores de consola en mobile', mob.__errs.slice(0, 2).join(' | '));
  await mob.close();

  /* ── el cruce de los 861px, en los dos sentidos ────────────────────── */
  const cruce = await open(390, 844);
  await sleep(2000);
  await cruce.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' }));
  await sleep(900);
  await cruce.setViewport({ width: 1440, height: 900 });
  await sleep(1700);
  const aEscritorio = await cruce.evaluate(() => ({
    slider: document.querySelector('#svcStage').classList.contains('is-slider'),
    cols: getComputedStyle(document.querySelector('.caso')).gridTemplateColumns.split(' ').length
  }));
  is(aEscritorio.slider && aEscritorio.cols === 2, 'al pasar a 1440 se enciende el slider y las filas pasan a dos columnas');

  await cruce.setViewport({ width: 390, height: 844 });
  await sleep(1700);
  const deVuelta = await cruce.evaluate(() => ({
    slider: document.querySelector('#svcStage').classList.contains('is-slider'),
    cols: getComputedStyle(document.querySelector('.caso')).gridTemplateColumns.split(' ').length,
    n: document.querySelector('#finN').textContent,
    escondidos: [...document.querySelectorAll('.panel__t .c, .caso__info > *, .cap')]
      .filter(el => +getComputedStyle(el).opacity < .95).length
  }));
  is(!deVuelta.slider && deVuelta.cols === 1,
     'y al volver a 390 se apaga y las filas vuelven a una columna', deVuelta.cols + ' columnas');
  is(deVuelta.escondidos === 0, 'el cruce no deja nada escondido', deVuelta.escondidos + ' escondidos');
  is(deVuelta.n === String(TOTAL), 'ni el contador a medio camino', 'quedó en ' + deVuelta.n);
  is(cruce.__errs.length === 0, 'y sin errores al cruzar', cruce.__errs.slice(0, 2).join(' | '));
  await cruce.close();
}


console.log(`\n${'─'.repeat(56)}\n  ${pass} OK · ${fail} FAIL\n`);
await browser.close();
process.exit(fail ? 1 : 0);
