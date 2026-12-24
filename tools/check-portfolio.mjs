/* ══════════════════════════════════════════════════════════════════════════
   CHEQUEO DEL PORTFOLIO

   Lo mismo que tools/check.mjs pero para /portfolio: verifica lo que NO se ve
   mirando la pantalla. Se sirve por HTTP para que las rutas sean las reales.

       npm i puppeteer-core
       node tools/check-portfolio.mjs
   ══════════════════════════════════════════════════════════════════════════ */
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const RAIZ   = path.resolve(import.meta.dirname, '..');
const sleep  = (ms) => new Promise((r) => setTimeout(r, ms));

/* El total no se escribe acá: sale del mismo array que arma la página, que es
   la única fuente. Con el número a mano, sumar un proyecto rompía siete
   aserciones que no tenían nada de malo y había que ir a corregirlas de a una. */
const FUENTE = fs.readFileSync(path.join(RAIZ, 'portfolio/portfolio.js'), 'utf8');
const CATS   = [...FUENTE.matchAll(/^\s*\{ img: .*?cat: '([a-z]+)'/gm)].map((m) => m[1]);
const TOTAL  = CATS.length;
const porCat = (c) => CATS.filter((x) => x === c).length;

let pass = 0, fail = 0;
const ok  = (n, x = '') => { pass++; console.log(`  OK   ${n}${x ? '  — ' + x : ''}`); };
const bad = (n, x = '') => { fail++; console.log(`  FAIL ${n}${x ? '  — ' + x : ''}`); };
const is  = (c, n, x) => (c ? ok(n, x) : bad(n, x));

/* ── servidor mínimo sobre la carpeta del proyecto ─────────────────────── */
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
               '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RAIZ, p);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404); return res.end('no');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const URL_PF = `${BASE}/portfolio/index.html`;

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader']
});

async function open(w = 1440, h = 900, opts = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 500 });
  if (opts.rm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    const u = r.url();
    if (opts.sin && opts.sin.test(u)) return r.abort();
    /* nada de medición: ni hits reales ni el 404 local de /_vercel */
    if (/facebook|googletagmanager|google-analytics|_vercel/.test(u)) return r.respond({ status: 200, contentType: 'text/javascript', body: '' });
    if (/favicon\.ico/.test(u)) return r.respond({ status: 204 });
    r.continue();
  });
  await page.goto(URL_PF, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  page.__errs = errs;
  return page;
}

const ir = (page, y) => page.evaluate((y) => scrollTo({ top: y < 0 ? 1e6 : y, behavior: 'instant' }), y);
const visibles = (page) => page.$$eval('.p', (c) => c.filter((x) => x.offsetParent).map((x) => x.dataset.cat));
const DECENA = Math.floor(TOTAL / 10) * 10;

const armado = async () => {
  const page = await open();
  await sleep(1500);
  is(page.__errs.length === 0, 'sin errores de consola', page.__errs[0] || '');
  is((await visibles(page)).length === TOTAL, `la grilla tiene ${TOTAL} proyectos`);
  /* pedir todas las capturas, estén o no en pantalla */
  const rotas = await page.evaluate(async () => {
    const u = [...new Set([...document.querySelectorAll('.pila img')].map((i) => i.src))];
    const r = await Promise.all(u.map((s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(0); i.onerror = () => ok(s); i.src = s; })));
    return r.filter(Boolean);
  });
  is(!rotas.length, 'todas las capturas de las pilas existen', rotas.join(' '));
  const at = await page.evaluate(async () => { const i = new Image(); i.src = 'trabajos/atlas.webp'; await i.decode(); return [i.naturalWidth, i.naturalHeight]; });
  is(at[0] === 3200 && at[1] === Math.ceil(TOTAL / 10) * 180, 'el atlas tiene lugar para todos', at.join('×'));
  is((await page.$eval('#total', (e) => e.textContent)) === String(TOTAL), `la barra dice ${TOTAL}`);
  is((await page.$eval('#cantidad', (e) => e.textContent)).includes(String(DECENA)), `el título lleva la decena (${DECENA}) para lectores y buscadores`);
  const l = await page.evaluate(() => ({ logo: document.querySelector('.mark').getAttribute('href'), nav: [...document.querySelectorAll('.hd__nav a')].map((a) => a.getAttribute('href')),
    pie: [...document.querySelectorAll('.pie__bar a')].map((a) => a.getAttribute('href')), css: !!document.querySelector('link[href="../css/style.css"]'),
    js: [...document.scripts].map((s) => s.getAttribute('src') || '').join(' ') }));
  is(l.logo === '/' && l.nav.every((h) => h.startsWith('/#')) && l.pie.includes('/'), 'el menú y el pie vuelven a la home');
  is(l.css && /pixel\.js/.test(l.js) && /ga\.js/.test(l.js) && /origen\.js/.test(l.js), 'usa la hoja de la home y conserva píxel, GA4 y origen');
  await page.close();
};

const controles = async () => {
  const page = await open();
  await sleep(900);
  await ir(page, await page.$eval('#dentro', (e) => e.offsetTop + 1200)); await sleep(500);
  await page.click('#btnRubro'); await sleep(150);
  const suma = await page.$$eval('#rubrosIn small', (n) => n.map((x) => +x.textContent));
  is(suma[0] === TOTAL && suma.slice(1).reduce((a, b) => a + b, 0) === TOTAL, 'las cuentas de los rubros suman el total', suma.join(' '));
  await page.click('#rubrosIn [data-cat="turismo"]'); await sleep(700);
  let v = await visibles(page);
  is(v.length === porCat('turismo') && v.every((c) => c === 'turismo'), 'filtrar por turismo deja sólo turismo', String(v.length));
  const top = await page.$eval('#pf', (e) => e.getBoundingClientRect().top);
  is(top > 0 && top < 500, 'al filtrar, los resultados quedan a la vista', `a ${Math.round(top)}px`);
  await page.click('#btnRubro'); await sleep(150); await page.click('#rubrosIn [data-cat=""]'); await sleep(500);
  await page.type('#buscar', 'ailin'); await sleep(200);
  is((await visibles(page)).length === 1, 'el buscador encuentra sin acentos');
  await page.type('#buscar', 'zzz'); await sleep(200);
  is(await page.$eval('#nada', (e) => !e.hidden), 'sin resultados, avisa');
  await page.click('#limpiar'); await sleep(500);
  is((await visibles(page)).length === TOTAL, '"Ver todos" los trae de vuelta');
  await page.click('[data-vista=lista].ctl__v button, .ctl__v [data-vista=lista]'); await sleep(600);
  await page.mouse.move(400, 500); await page.mouse.move(410, 505); await sleep(500);
  is(await page.$eval('#vuela', (e) => e.classList.contains('on')), 'en la lista, la captura aparece con el mouse');
  await page.close();
};

const escenas = async () => {
  const page = await open();
  await page.waitForFunction(() => document.querySelector('#portal').classList.contains('lista'), { timeout: 8000 }).catch(() => {});
  await sleep(400);
  const px = (sel, x, y) => page.evaluate((s, x, y) => { const c = document.querySelector(s), k = c.width / c.clientWidth; return [...c.getContext('2d').getImageData(x * k, y * k, 1, 1).data]; }, sel, x, y);
  is(await page.$eval('#portal', (e) => e.classList.contains('lista')), 'el número se dibuja');
  is((await px('#cifra', 20, 450))[3] === 255, 'el fondo de la cabecera es opaco');
  is(await page.$eval('#hd', (e) => e.classList.contains('es-clara')), 'el menú va oscuro sobre lo claro');
  await ir(page, await page.$eval('#dentro', (e) => e.offsetTop)); await sleep(700);
  is((await px('#cifra', 720, 450))[3] === 0, 'bajando se entra por el cero: el centro queda transparente');
  const h2 = await page.$eval('.cab__t', (e) => e.getBoundingClientRect().top);
  is(h2 > 60 && h2 < 300, 'y del otro lado ya está la barra', `a ${Math.round(h2)}px`);
  await ir(page, -1); await sleep(6500);
  is(await page.$eval('#hd', (e) => e.classList.contains('es-oculta')), 'en el pie el menú se corre');
  /* la roja y las demás cayeron: hay píxeles pintados justo arriba de la firma */
  const y = await page.evaluate(() => document.querySelector('#firma').getBoundingClientRect().top - document.querySelector('#pila').getBoundingClientRect().top - 20);
  let llenos = 0; for (let x = 60; x < 1400; x += 60) llenos += (await px('#pila', x, y))[3] > 200;
  is(llenos > 12, 'las portadas caen sobre la firma', `${llenos} de 23`);
  await page.evaluate(() => { window.open = (u) => { window.__u = u; }; });
  const vy = await page.evaluate(() => document.querySelector('#firma').getBoundingClientRect().top - 20);
  let u = ''; for (let x = 200; x < 1300 && !u; x += 60) { await page.mouse.click(x, vy); u = await page.evaluate(() => window.__u || ''); }
  is(/^https:/.test(u), 'tocar una abre ese sitio', u);
  is(page.__errs.length === 0, 'sin errores en todo el recorrido', page.__errs[0] || '');
  await page.close();
};

const respaldos = async () => {
  let page = await open(1440, 900, { rm: true });
  await sleep(1500);
  is((await visibles(page)).length === TOTAL && await page.$eval('#dentro', (e) => e.offsetTop) === 900, 'reduced-motion: sin zoom, la grilla sigue a la cabecera');
  is(await page.$$eval('.pila.espera', (e) => e.length) === 0, 'reduced-motion: ninguna pila queda esperando');
  await page.close();
  page = await open(1440, 900, { sin: /escenas\.js|matter|cifras|atlas/ });
  await sleep(600);
  is((await visibles(page)).length === TOTAL && !(await page.evaluate(() => document.documentElement.classList.contains('viva'))), 'sin las escenas, la grilla se arma igual y nada la tapa');
  is(await page.$eval('.portal__fijo', (e) => getComputedStyle(e).backgroundColor) === 'rgb(237, 235, 232)', 'sin las escenas, el título se lee sobre hueso');
  await page.close();
};

const anchos = async () => {
  for (const w of [360, 390, 768, 861, 1024, 1920]) {
    const page = await open(w, 900);
    await sleep(500);
    const d = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    is(d <= 0, `${w}px sin scroll horizontal`, d > 0 ? `se pasa ${d}px` : '');
    await page.close();
  }
};

console.log('');
await Promise.all([armado(), controles(), escenas(), respaldos(), anchos()]);
console.log(`\n${pass} OK · ${fail} FAIL\n`);
await browser.close(); server.close();
process.exit(fail ? 1 : 0);
