/* ══════════════════════════════════════════════════════════════════════════
   LAUTARO MENDEZ — comportamiento
   Todo son funciones con nombre que llama init() al final del archivo.
   Nada corre suelto: si mañana hay que apagar el parallax, se comenta una
   línea de init() y listo.
   ══════════════════════════════════════════════════════════════════════════ */

/* Preferencias del visitante que condicionan todo lo demás */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE    = matchMedia('(pointer: fine)').matches;

const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* Lee un color del CSS: así el JS tampoco tiene hex hardcodeados */
const token = (name) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const WA_BASE = 'https://wa.me/5491130011145';

/* ══════════════════════════════════════════════════════════════════════════
   PRELOADER
   Una sola vez por sesión. Devuelve una promesa que resuelve cuando el hero
   ya puede entrar, así la intro no arranca tapada.
   ══════════════════════════════════════════════════════════════════════════ */
function preloader() {
  const pre = $('#pre');
  if (!pre) return Promise.resolve();

  const yaLoVio = sessionStorage.getItem('lm_pre') === '1';
  if (yaLoVio || REDUCED) {
    pre.remove();                       // sin animar: no existe y punto
    return Promise.resolve();
  }
  sessionStorage.setItem('lm_pre', '1');

  return new Promise((listo) => {
    const num = $('#preNum'), n = { v: 0 };
    const tl = gsap.timeline({
      onComplete: () => { pre.remove(); ScrollTrigger.refresh(); }
    });

    /* el contador llena la pantalla y sube a los saltos, no parejo; al llegar
       a 100 glitchea y las columnas del fondo suben de a una */
    tl.from('.pre__top > *, .pre__pie .pre__tag', { opacity: 0, y: -10, duration: .4, ease: 'power2.out', stagger: .06 }, 0)
      .from('.pre__num', { yPercent: 18, opacity: 0, duration: .5, ease: 'expo.out' }, 0)
      .to(n, {
        v: 100, duration: 1.1, ease: 'steps(9)',
        onUpdate: () => { const t = String(Math.round(n.v)).padStart(3, '0'); num.textContent = t; num.dataset.t = t; }
      }, .05)
      .to('.pre__fill', { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, .05)
      .call(() => num.classList.add('is-glitch'), null, 1.17)
      .to('.pre__in, .pre__bar', { opacity: 0, duration: .16, ease: 'power1.in' }, 1.5)
      .to('.pre__cols i', { yPercent: -101, duration: .72, ease: 'expo.inOut', stagger: .065, onStart: listo }, 1.46);
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   HEADER — fondo con blur a los 80px + barra de progreso de lectura
   ══════════════════════════════════════════════════════════════════════════ */
function header() {
  ScrollTrigger.create({
    start: 'top -80',
    end: 99999,
    toggleClass: { className: 'is-stuck', targets: '.hd' }
  });

  gsap.to('#hdProg', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: .25 }
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   HERO — entrada de siete segundos
   El CSS deja el hero en su estado final: título, botón y escena completos.
   Si la entrada corre, heroPrep() esconde SÓLO la escena (el texto y el botón
   se leen desde el primer cuadro: el H1 es el LCP y no se le toca nada) y
   heroIntro() la arma en siete segundos reales mientras corre el cronómetro.
   Una vez por sesión; después, estado final directo.
   ══════════════════════════════════════════════════════════════════════════ */
const HERO_SEG = 7;
const HERO_KEY = 'hero-entrada';
let heroCorre = false;

function heroMedir() {
  const box = $('#heroBox'), tag = $('#heroTag');
  if (!box || !tag) return;
  const r = box.getBoundingClientRect();
  tag.textContent = `figura_01 · ${Math.round(r.width)} × ${Math.round(r.height)}`;
}

function heroReloj(t) {
  const s = Math.min(Math.max(t, 0), HERO_SEG);
  const cs = s >= HERO_SEG ? 0 : Math.floor((s % 1) * 100);
  const dd = (n) => String(n).padStart(2, '0');
  $('#heroClock').textContent = `00:${dd(Math.floor(s))}.${dd(cs)}`;
}

/* Estados iniciales. Corre en init(), antes de que salga el preloader: si se
   pusieran recién al arrancar la entrada, se vería un destello del final. */
function heroPrep() {
  window.__heroTl = null;
  if (!$('#scene')) return;

  let yaVista = false;
  try { yaVista = sessionStorage.getItem(HERO_KEY) === '1'; } catch (e) { /* sin storage: corre siempre */ }
  heroCorre = !REDUCED && navigator.connection?.saveData !== true && !yaVista;
  if (!heroCorre) return;

  /* una capa que todavía no bajó no se muestra a medio pintar: aparece
     entera cuando el navegador terminó de decodificarla */
  $$('.hero__layer img').forEach((img) => {
    if (img.complete && img.naturalWidth) return;
    gsap.set(img, { opacity: 0 });
    img.decode().then(() => gsap.to(img, { opacity: 1, duration: .5 }), () => {});
  });

  const movil = matchMedia('(max-width: 860px)').matches;
  if (!movil) gsap.set('.hero__layer--fondo', { clipPath: 'inset(0 100% 0 0)' });
  gsap.set(['.hero__layer--medio', '.hero__layer--escritor'], { opacity: 0 });
  gsap.set('.hero__layer--escritor .is-rojo', { clipPath: 'inset(0 0 100% 0)' });
  gsap.set(['.hero__box .t', '.hero__box .b'], { scaleX: 0 });
  gsap.set(['.hero__box .l', '.hero__box .r'], { scaleY: 0 });
  gsap.set('.hero__box b', { scale: 0 });
  gsap.set('#heroTag', { opacity: 0 });
  gsap.set('#heroCursor', { opacity: 0, xPercent: -900, yPercent: 500 });
  gsap.set('#heroFill', { scaleX: 0 });
  heroReloj(0);
}

function heroIntro() {
  if (!heroCorre) { heroMedir(); heroVivo(); heroTexto(); return null; }

  const movil = matchMedia('(max-width: 860px)').matches;
  const reloj = { t: 0 };
  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => {
      heroReloj(HERO_SEG);
      heroMedir();
      try { sessionStorage.setItem(HERO_KEY, '1'); } catch (e) { /* nada */ }
      heroVivo(); heroTexto();
    }
  });

  /* reloj y barra: tiempo real, sin easing */
  tl.to(reloj, { t: HERO_SEG, duration: HERO_SEG, ease: 'none', onUpdate: () => heroReloj(reloj.t) }, 0)
    .to('#heroFill', { scaleX: 1, duration: HERO_SEG, ease: 'none' }, 0);

  /* Todo encadenado: cada paso arranca antes de que termine el anterior, así
     en los siete segundos siempre hay algo armándose. Nada espera quieto. */
  if (movil) {
    /* en el teléfono el fondo ya está y las figuras entran enseguida */
    tl.fromTo('.hero__layer--medio',    { y: 18 }, { opacity: 1, y: 0, duration: .9 }, 0)
      .fromTo('.hero__layer--escritor', { y: 26 }, { opacity: 1, y: 0, duration: .9 }, .45);
  } else {
    /* Las columnas del fondo son muy tenues: si entraran solas, el primer
       segundo parecería vacío. Por eso el bloque con el hombre arranca con
       ellas, desde el primer cuadro, y el que escribe viene pisándole. */
    tl.to('.hero__layer--fondo', { clipPath: 'inset(0 0% 0 0)', duration: 1.3, ease: 'power2.out' }, 0)
      .fromTo('.hero__layer--medio',    { y: 24 }, { opacity: 1, y: 0, duration: 1 }, .1)
      .fromTo('.hero__layer--escritor', { y: 34 }, { opacity: 1, y: 0, duration: 1 }, .75);
  }

  /* el cursor entra solo, hace clic y se arma la caja con las medidas */
  const t5 = movil ? 1.2 : 1.7;
  const clic = () => {
    const c = $('#heroCursor');
    c.classList.remove('is-clic'); void c.offsetWidth; c.classList.add('is-clic');
  };
  tl.to('#heroCursor', { opacity: 1, duration: .2 }, t5)
    .to('#heroCursor', { xPercent: 0, yPercent: 0, duration: .9, ease: 'power2.inOut' }, t5)
    .call(clic, null, t5 + .95)
    .to(['.hero__box .t', '.hero__box .b'], { scaleX: 1, duration: .45, ease: 'power2.out' }, t5 + 1)
    .to(['.hero__box .l', '.hero__box .r'], { scaleY: 1, duration: .45, ease: 'power2.out' }, t5 + 1)
    .to('.hero__box b', { scale: 1, duration: .25, stagger: .04 }, t5 + 1.3)
    .call(heroMedir, null, t5 + 1.3)
    .to('#heroTag', { opacity: 1, duration: .25 }, t5 + 1.35);

  /* apenas queda armada la caja, la túnica se va pintando de rojo de arriba
     abajo y termina justo con el reloj */
  const t6 = t5 + 1.55;
  tl.to('.hero__layer--escritor .is-rojo',
    { clipPath: 'inset(0 0 0% 0)', duration: HERO_SEG - t6, ease: 'power1.inOut' }, t6);

  /* pestaña en segundo plano: el navegador frena los cuadros y al volver se
     vería la entrada por la mitad. Se la da por vista. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && tl.progress() < 1) tl.progress(1);
  });

  window.__heroTl = tl;
  return tl;
}

/* ══════════════════════════════════════════════════════════════════════════
   HERO — la escena reacciona
   Por donde pasa el mouse la imagen se corre en la dirección del movimiento,
   como si se la empujara, con un filo de color (los canales rojo, verde y
   azul se separan mientras dura el empujón), y al soltarla vuelve sola a su
   lugar en medio segundo. No queda pintado ningún rastro: lo que se guarda es
   la velocidad del cursor en una textura chica ("flowmap") que se apaga
   rápido. Quieta, la obra no se mueve: lo que tiene vida en reposo es el
   título (heroTexto).

   Un solo contexto WebGL dibuja cada capa y la copia a un canvas 2D que vive
   DENTRO de esa capa: así hereda su z-index (el título sigue pasando entre la
   piedra y el que escribe), su máscara y el zoom del scroll. Mientras no pasa
   nada se ven las imágenes de siempre y no se dibuja ni un cuadro.
   No arranca con reduced-motion, con ahorro de datos ni si WebGL falla.
   ══════════════════════════════════════════════════════════════════════════ */
let heroVivoListo = false;
function heroVivo() {
  const scene = $('#scene');
  if (heroVivoListo || !scene || REDUCED || navigator.connection?.saveData === true) return;
  heroVivoListo = true;

  const hero = $('.hero');
  const CAPAS = [
    { el: $('.hero__layer--fondo'),    img: $('.hero__layer--fondo img') },
    { el: $('.hero__layer--medio'),    img: $('.hero__layer--medio img') },
    { el: $('.hero__layer--escritor'), img: $('.hero__layer--escritor img.is-rojo') }
  ];
  if (CAPAS.some((c) => !c.el || !c.img)) return;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;

  let gl, glc, pFlow, pImg, quad, fb = [], cual = 0, roto = false, armado = false;
  let W = 0, H = 0, activo = false, visible = true;
  const FW = 128, FH = 72;
  const m = { x: .5, y: .5, vx: 0, vy: 0, px: 0, py: 0, t: 0, hay: false, energia: 0 };
  let antes = 0;

  const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
  /* la velocidad se guarda corrida a 0..1 (0,5 = quieto) para no depender de
     texturas float, que en muchos teléfonos no se pueden usar de destino */
  const F_FLOW = `precision highp float; varying vec2 v;
    uniform sampler2D tMap; uniform vec2 uMouse, uVel; uniform float uAspect, uFalloff, uAlpha, uDis;
    void main(){
      vec3 c = (texture2D(tMap, v).rgb - vec3(.5, .5, 0.)) * uDis;
      vec2 d = v - uMouse; d.x *= uAspect;
      vec3 sello = vec3(uVel, 1. - pow(1. - min(1., length(uVel) * 2.), 3.));
      float f = smoothstep(uFalloff, 0., length(d)) * uAlpha;
      c = mix(c, sello, f);
      gl_FragColor = vec4(c + vec3(.5, .5, 0.), 1.);
    }`;
  /* se corre un área ancha y blanda (el objeto se mueve, no se raya) y el
     filo de color sale sólo de cuánto se está corriendo en ese instante */
  const F_IMG = `precision highp float; varying vec2 v;
    uniform sampler2D tMap, tFlow;
    void main(){
      vec2 uv = vec2(v.x, 1. - v.y);
      vec2 f = (texture2D(tFlow, v).xy - .5) * 2.; f.y = -f.y;
      vec2 u = uv - f * .085, sep = f * .014;
      vec4 r = texture2D(tMap, u + sep), g = texture2D(tMap, u), b = texture2D(tMap, u - sep);
      gl_FragColor = vec4(r.r, g.g, b.b, max(g.a, max(r.a, b.a)));
    }`;

  const prog = (fs) => {
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const tex = (w, h, src) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  };

  function medir() {
    const r = scene.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
    /* offsetWidth y no el rect: con el zoom del scroll el rect crece y no
       hace falta dibujar más píxeles de los que tiene la imagen */
    W = Math.min(1920, Math.round(scene.offsetWidth * d)); H = Math.round(W * 9 / 16);
    if (!W || !armado) return r;
    glc.width = W; glc.height = H;
    CAPAS.forEach((c) => { c.cv.width = W; c.cv.height = H; });
    return r;
  }

  function armar() {
    if (armado || roto) return !roto;
    try {
      glc = document.createElement('canvas');
      gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      if (!gl) throw new Error('sin webgl');
      pFlow = prog(F_FLOW); pImg = prog(F_IMG);
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.disable(gl.BLEND);
      for (let i = 0; i < 2; i++) {
        const t = tex(FW, FH), f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.clearColor(.5, .5, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        fb.push({ t, f });
      }
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      CAPAS.forEach((c) => {
        c.tex = tex(0, 0, c.img);          // tira SecurityError abriendo el archivo suelto (file://)
        c.cv = document.createElement('canvas'); c.cv.className = 'hero__gl';
        c.ctx = c.cv.getContext('2d');
        c.el.appendChild(c.cv);
      });
      glc.addEventListener('webglcontextlost', () => { roto = true; apagar(); });
      armado = true; medir();
      return true;
    } catch (e) {
      roto = true; return false;
    }
  }

  function apagar() {
    activo = false;
    scene.classList.remove('is-gl');
  }

  function cuadro(ahora) {
    if (!activo) return;
    if (roto || !visible) { apagar(); return; }
    /* todo decae por tiempo y no por cuadro: a 30 fps tiene que durar lo mismo que a 144 */
    const k = Math.min(4, antes ? (ahora - antes) / 16.67 : 1); antes = ahora;
    const dis = Math.pow(.915, k);

    /* se pinta la velocidad del cursor y todo lo anterior se apaga rápido */
    const a = fb[cual], b = fb[1 - cual]; cual = 1 - cual;
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, FW, FH);
    gl.useProgram(pFlow.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(pFlow.u.tMap, 0);
    gl.uniform2f(pFlow.u.uMouse, m.x, 1 - m.y);
    gl.uniform2f(pFlow.u.uVel, m.vx, -m.vy);
    gl.uniform1f(pFlow.u.uAspect, 16 / 9); gl.uniform1f(pFlow.u.uFalloff, .3);
    gl.uniform1f(pFlow.u.uAlpha, m.hay ? 1 : 0); gl.uniform1f(pFlow.u.uDis, dis);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    m.energia = Math.max(m.energia * dis, Math.min(1, Math.hypot(m.vx, m.vy) * 2));
    const fr = Math.pow(.82, k); m.vx *= fr; m.vy *= fr;
    if (Math.hypot(m.vx, m.vy) < .002) m.hay = false;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(pImg.p);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform1i(pImg.u.tFlow, 1);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pImg.u.tMap, 0);
    for (const c of CAPAS) {
      gl.bindTexture(gl.TEXTURE_2D, c.tex);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      c.ctx.clearRect(0, 0, W, H); c.ctx.drawImage(glc, 0, 0);
    }
    scene.classList.add('is-gl');

    /* cuando todo volvió a su lugar, vuelven las imágenes y se deja de dibujar */
    if (m.energia < .004) { apagar(); return; }
    requestAnimationFrame(cuadro);
  }

  function prender() {
    if (activo || !visible || !armar()) return;
    /* con el hero ya scrolleado no se arranca: las capas están con zoom distinto */
    if (scrollY > innerHeight * .5) return;
    activo = true; antes = 0; requestAnimationFrame(cuadro);
  }

  if (fino) {
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const r = scene.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, ahora = performance.now();
      if (m.t) {
        const dt = Math.max(8, ahora - m.t);
        /* en anchos de escena por cada 300 ms, suavizado para que un tirón no pegue un latigazo */
        const vx = (x - m.px) / dt * 300, vy = (y - m.py) / dt * 300;
        m.vx += (Math.max(-.5, Math.min(.5, vx)) - m.vx) * .5;
        m.vy += (Math.max(-.5, Math.min(.5, vy)) - m.vy) * .5;
      }
      m.px = x; m.py = y; m.t = ahora; m.x = x; m.y = y; m.hay = true;
      prender();
    }, { passive: true });
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .2 }).observe(hero);
  addEventListener('resize', () => { if (armado) medir(); }, { passive: true });
  window.__heroVivo = { estado: () => ({ activo, armado, roto }) };
}

/* ══════════════════════════════════════════════════════════════════════════
   HERO — el título respira
   En reposo, cada tantos segundos una onda recorre el título letra por letra:
   la Archivo es variable y engorda un instante. «siete segundos», en rojo,
   no entra en la onda: glitchea (clase .gx del CSS). Es lo único que se
   mueve solo en el hero.
   El texto se parte en letras recién acá (después de la entrada) y el h1
   guarda la frase entera en aria-label.
   ══════════════════════════════════════════════════════════════════════════ */
let heroTextoListo = false;
function heroTexto() {
  const h1 = $('.hero__h1');
  if (heroTextoListo || !h1 || REDUCED) return;
  heroTextoListo = true;

  h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  const letras = [];
  const partir = (nodo) => {
    [...nodo.childNodes].forEach((n) => {
      if (n.nodeType === 1) { if (n.tagName !== 'EM') partir(n); return; }   // la cursiva no se parte: glitchea entera
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((trozo) => {
        if (!trozo) return;
        if (/^\s+$/.test(trozo)) { frag.appendChild(document.createTextNode(' ')); return; }
        /* la palabra entera no se corta, aunque sus letras cambien de ancho */
        const w = document.createElement('span'); w.className = 'hero__w'; w.setAttribute('aria-hidden', 'true');
        [...trozo].forEach((ch) => {
          const l = document.createElement('span'); l.className = 'hero__l'; l.textContent = ch;
          w.appendChild(l); letras.push(l);
        });
        frag.appendChild(w);
      });
      n.replaceWith(frag);
    });
  };
  $$('.ln > span', h1).forEach((s) => partir(s));
  if (!letras.length) return;

  const FV = (w) => `'wdth' 100, 'wght' ${w}`;
  let visible = true;
  const em = $('em', h1);
  const quieto = () => !visible || document.hidden || scrollY > innerHeight * .25;
  const glitch = () => {
    if (!em || quieto()) return;
    em.classList.remove('is-glitch'); void em.offsetWidth; em.classList.add('is-glitch');
  };
  em?.addEventListener('animationend', (e) => { if (e.target === em) em.classList.remove('is-glitch'); });
  const onda = () => {
    if (quieto()) return;
    letras.forEach((el, i) => {
      gsap.timeline({ delay: i * .055 })
        .fromTo(el, { fontVariationSettings: FV(330) }, { fontVariationSettings: FV(540), duration: .16, ease: 'power2.out' })
        .to(el, { fontVariationSettings: FV(330), duration: .42, ease: 'power2.inOut', clearProps: 'fontVariationSettings' });
    });
    /* cuando la onda llega al final de la frase, «siete segundos» glitchea */
    setTimeout(glitch, letras.length * 55 + 120);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .3 }).observe(h1);
  const agendar = () => setTimeout(() => { onda(); agendar(); }, 6500 + Math.random() * 2500);
  setTimeout(() => { onda(); agendar(); }, 2200);
  /* y a veces glitchea solo, entre onda y onda */
  const suelto = () => setTimeout(() => { glitch(); suelto(); }, 3800 + Math.random() * 3200);
  suelto();
  window.__heroTexto = { onda, glitch };
}

/* ══════════════════════════════════════════════════════════════════════════
   HERO — profundidad al scrollear
   El mouse no mueve la escena de lugar. Lo que da profundidad es que cada capa crece a un
   ritmo distinto con el scroll, y el título queda en el medio.
   matchMedia arma una versión u otra y desarma la anterior al cruzar 860px.
   ══════════════════════════════════════════════════════════════════════════ */
function heroDepth() {
  if (!$('#scene')) return;
  const mm = gsap.matchMedia();

  /* Compu: el hero queda fijo un tramo y la cámara "entra" a la escena
     mientras la franja y Servicios suben y lo van tapando. */
  mm.add('(min-width: 861px)', () => {
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '.hero', start: 'top top', end: '+=100%',
        /* pinSpacing false: no se reserva un tramo vacío después del hero. Lo
           que sigue sube y lo tapa mientras la escena hace zoom */
        pin: true, pinSpacing: false, scrub: true, invalidateOnRefresh: true,
        onUpdate: heroMedir, onRefresh: heroMedir
      }
    })
      .to('.hero__layer--fondo', { scale: 1.10, transformOrigin: '62% 62%', duration: 1 }, 0)
      .to('.hero__layer--medio', { scale: 1.30, transformOrigin: '62% 64%', duration: 1 }, 0)
      .to(['.hero__layer--escritor', '.hero__layer--ui'], { scale: 1.62, transformOrigin: '60% 60%', duration: 1 }, 0)
      .to('.hero__h1', { x: () => innerWidth * .07, duration: 1 }, 0)
      .to(['.hero__under', '.hero__timer'], { opacity: 0, duration: .25 }, 0)
      /* se oscurece de a poco mientras lo tapan; nunca llega a negro pleno */
      .to('#heroVeil', { opacity: .7, duration: .65 }, .35);
  });

  /* Teléfono: nada fijo. Fondo y título bajan más lento que la página, las
     figuras crecen un poco y el título termina pasando por detrás. */
  mm.add('(max-width: 860px)', () => {
    const st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true };
    gsap.to('.hero__layer--fondo', { yPercent: 14, ease: 'none', scrollTrigger: st });
    gsap.to(['.hero__h1', '.hero__h2'], { y: () => innerHeight * .6, ease: 'none', scrollTrigger: st });
    gsap.to('.hero__layer--medio', { scale: 1.08, transformOrigin: '63% 100%', ease: 'none', scrollTrigger: st });
    gsap.to(['.hero__layer--escritor', '.hero__layer--ui'], {
      scale: 1.2, transformOrigin: '60% 100%', ease: 'none',
      scrollTrigger: { ...st, onUpdate: heroMedir, onRefresh: heroMedir }
    });
    gsap.to('#heroVeil', {
      opacity: .85, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: '55% top', end: 'bottom top', scrub: true }
    });
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   FRANJA SCRAMBLE
   Arranca cuando la franja entra en pantalla (once), no al cargar la página:
   si no, el visitante se pierde la mitad del ciclo antes de llegar.
   ══════════════════════════════════════════════════════════════════════════ */
function startScramble() {
  const el = $('#scramble');
  if (!el) return;

  /* el primer valor ya está en el HTML, así que el ciclo empieza en el segundo */
  const PALABRAS = [
    'UN SITIO INSTITUCIONAL',
    'UN DESARROLLO A MEDIDA',
    'UNA CAMPAÑA QUE FUNCIONE',
    'UNA LANDING PAGE'
  ];
  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>_';

  ScrollTrigger.create({
    trigger: '.strip',
    start: 'top 88%',
    once: true,
    onEnter: () => {
      const tl = gsap.timeline({ repeat: -1, delay: .5 });
      PALABRAS.forEach((palabra) => {
        tl.to(el, {
          duration: 1.15,
          ease: 'none',
          scrambleText: { text: palabra, chars: CHARS, speed: .42, revealDelay: .22 }
        })
        .to({}, { duration: 1.7 });   // pausa para que se lea
      });
    }
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   SERVICIOS
   El CTA de cada fila preselecciona el servicio en el <select> y reescribe
   el ?text= de todos los links de WhatsApp: el que llega desde /a-medida no
   tiene que volver a explicar qué vino a buscar.
   ══════════════════════════════════════════════════════════════════════════ */
function services() {
  const select = $('#f-svc');
  const ctas   = $$('.svc-cta');
  if (!ctas.length) return;

  const FRASE = {
    'landing':       'una landing page',
    'institucional': 'un sitio institucional',
    'a-medida':      'un desarrollo a medida'
  };

  ctas.forEach((cta) => {
    cta.addEventListener('click', () => {
      const clave = cta.dataset.servicio;
      if (!FRASE[clave]) return;

      if (select) select.value = clave;

      const msg = `Hola Lautaro, te escribo desde la web. Me interesa ${FRASE[clave]}.`;
      $$('[data-wa]').forEach((a) => {
        a.href = `${WA_BASE}?text=${encodeURIComponent(msg)}`;
      });

      /* un parpadeo del borde para que se note que el formulario cambió */
      if (select && window.gsap && !REDUCED) {
        gsap.fromTo(select,
          { borderColor: token('--signal') },
          { borderColor: token('--steel'), duration: 1.4, ease: 'power2.out', delay: .5 });
      }
    });
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   SERVICIOS — la lista a la izquierda, las capturas a la derecha

   Cada servicio trae capturas de un sitio real de ese tipo, y cada juego de
   capturas se mueve a su manera con el scroll (mover): la landing se recorre
   entera, las páginas del institucional se cruzan en dos columnas y las del
   desarrollo a medida se acomodan una contra la otra.

   En compu el escenario queda fijo: a la izquierda se abre el servicio activo
   y a la derecha una cortina destapa las capturas del siguiente. No hay snap:
   el scroll es del visitante y nada se mueve solo. Es ScrollTrigger pinneado,
   no Observer, que se queda con la rueda y no deja pasar de largo la sección.

   En el teléfono no hay nada fijo: los tres bloques van apilados y cada juego
   de capturas se mueve mientras cruza la pantalla.
   ══════════════════════════════════════════════════════════════════════════ */
function servicesSlider() {
  const stage = $('#svcStage');
  const items = $$('.sv', stage || document);
  if (!stage || items.length < 2) return;

  const n      = items.length;
  const medias = items.map((a) => $('.sv__media', a));
  const btns   = items.map((a) => $('.sv__btn', a));

  /* El movimiento propio de cada juego de capturas, puesto sobre una
     timeline que alguien atará al scroll. k achica el recorrido. */
  const mover = (tl, i, pos, dur, k) => {
    const m = medias[i];
    const larga = $('.sv__larga', m);
    if (larga) {
      tl.fromTo(larga, { y: 0 },
        { y: () => -Math.max(0, larga.offsetHeight - larga.parentNode.clientHeight) * k, duration: dur }, pos);
    }
    const cols = $$('.sv__col', m);
    if (cols.length === 2) {
      tl.fromTo(cols[0], { yPercent: 5 * k },  { yPercent: -10 * k, duration: dur }, pos)
        .fromTo(cols[1], { yPercent: -10 * k }, { yPercent: 5 * k,  duration: dur }, pos);
    }
    const ma = $('.sv__ma', m);
    if (ma) {
      tl.fromTo(ma,              { yPercent: 7 * k },  { yPercent: -7 * k,  duration: dur }, pos)
        .fromTo($('.sv__mb', m), { yPercent: 42 * k }, { yPercent: -16 * k, duration: dur }, pos)
        .fromTo($('.sv__mm', m), { yPercent: 26 * k }, { yPercent: -34 * k, duration: dur }, pos);
    }
  };

  /* matchMedia crea y destruye todo al cruzar los 861px y revierte los
     estilos inline que dejó GSAP */
  const mm = gsap.matchMedia();

  mm.add('(min-width: 861px)', () => {
    /* recién acá el CSS pasa de apilado a escenario fijo */
    stage.classList.add('is-pin');

    /* Cada servicio dura una unidad de la timeline; el último, un poco menos.
       La cortina que destapa al siguiente ocupa el final de cada unidad. */
    const CORT  = .3;
    const FINAL = .8;
    const total = n - 1 + FINAL;
    const tl = gsap.timeline({ defaults: { ease: 'none' } });

    items.forEach((_, i) => {
      const dur = i < n - 1 ? 1 : FINAL;
      /* las capturas ya se van moviendo mientras la cortina las destapa */
      if (i === 0) mover(tl, i, 0, dur, 1);
      else         mover(tl, i, i - CORT, dur + CORT, 1);
      gsap.set(medias[i], { zIndex: i + 1 });
      if (i > 0) {
        tl.fromTo(medias[i],
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: CORT }, i - CORT);
      }
    });

    let activo = -1;
    const poner = (prog) => {
      const t = prog * total;
      const i = Math.max(0, Math.min(n - 1, Math.floor(t + CORT / 2)));
      if (i !== activo) {
        activo = i;
        items.forEach((a, k) => {
          a.classList.toggle('is-on', k === i);
          btns[k].setAttribute('aria-expanded', k === i ? 'true' : 'false');
        });
      }
      /* la línea de cada servicio se llena mientras dura su tramo */
      items.forEach((a, k) => {
        const fin = k < n - 1 ? k + 1 - CORT : total;
        a.style.setProperty('--p', entre01((t - k) / (fin - k)).toFixed(3));
      });
    };

    const st = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: () => '+=' + Math.round(innerHeight * total * .8),
      pin: true,
      anticipatePin: 1,
      scrub: .4,
      animation: tl,
      invalidateOnRefresh: true,
      onUpdate: (self) => poner(self.progress),
      onRefresh: (self) => poner(self.progress)
    });
    poner(st.progress);

    /* Los nombres funcionan como índice: llevan al servicio que nombran. El
       scroll va nativo y no con ScrollToPlugin: es un plugin más por un salto
       que el navegador ya sabe hacer. */
    const irA = (i) => window.scrollTo({
      top: st.start + (st.end - st.start) * (i / total) + 2,
      behavior: 'smooth'
    });
    const clics = btns.map((b, i) => () => irA(i));
    btns.forEach((b, i) => b.addEventListener('click', clics[i]));

    return () => {
      stage.classList.remove('is-pin');
      btns.forEach((b, i) => { b.removeEventListener('click', clics[i]); b.removeAttribute('aria-expanded'); });
      items.forEach((a) => { a.classList.remove('is-on'); a.style.removeProperty('--p'); });
      gsap.set(medias, { clearProps: 'clipPath,zIndex' });
    };
  });

  /* Teléfono: cada juego de capturas se mueve mientras cruza la pantalla */
  mm.add('(max-width: 860px)', () => {
    medias.forEach((m, i) => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
      });
      mover(tl, i, 0, 1, .5);
    });
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   AMBIENTE — el color de fondo cambia de sección en sección
   Cada sección con data-amb trae su color. Mientras su borde de arriba cruza
   la pantalla, --bg pasa del color anterior al suyo. El texto de los tramos
   que pueden quedar sobre fondo claro usa --ink y --ink-2, que cambian de
   clara a oscura cuando el fondo cruza el gris medio: nunca queda claro
   sobre claro ni oscuro sobre oscuro.
   Sin JS o con reduced-motion las variables quedan en su valor oscuro.
   ══════════════════════════════════════════════════════════════════════════ */
const OSCURO = { ink: [237, 235, 232], ink2: [125, 132, 145], rule: [25, 28, 35] };
const CLARO  = { ink: [10, 11, 13],    ink2: [78, 82, 90],    rule: [203, 198, 189] };
const AMB = {
  noche:  { bg: [10, 11, 13],    ...OSCURO },
  azul:   { bg: [11, 15, 30],    ...OSCURO },
  tierra: { bg: [27, 16, 13],    ...OSCURO },
  musgo:  { bg: [12, 22, 20],    ...OSCURO },
  hueso:  { bg: [237, 235, 232], ...CLARO },
  papel:  { bg: [231, 226, 216], ...CLARO }
};
/* lo que el resto del JS necesita saber del ambiente en este cuadro */
const ambiente = { ink: OSCURO.ink.slice(), cambio: true };

const entre01 = (v) => Math.max(0, Math.min(1, v));
const suave   = (t) => t * t * (3 - 2 * t);

function ambienteColor() {
  const tramos = $$('[data-amb]').filter((el) => AMB[el.dataset.amb]);
  if (!tramos.length) return;
  const raiz = document.documentElement.style;
  const CLAVES = ['bg', 'ink', 'ink2', 'rule'];
  const VARS   = { bg: '--bg', ink: '--ink', ink2: '--ink-2', rule: '--rule' };
  let puesto = '';

  /* luminancia relativa (WCAG) de un color en 0-255 */
  const lum = (rgb) => {
    const [r, g, b] = rgb.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * r + .7152 * g + .0722 * b;
  };
  /* Con el fondo en este gris, la tinta clara y la oscura contrastan igual
     (unos 4,5:1). Es el único punto donde se puede cambiar de una a otra sin
     pasar por un momento ilegible. */
  const CORTE = .18;

  const calcular = () => {
    const vh = innerHeight;
    const c = { bg: AMB.noche.bg.slice(), rule: AMB.noche.rule.slice() };
    for (const el of tramos) {
      /* data-amb-antes: el cambio termina antes de que la sección asome. Lo usa
         «La idea», que sube como una hoja clara sobre el hero y no puede
         llegar a medio teñir. */
      const top = el.getBoundingClientRect().top;
      const p = el.hasAttribute('data-amb-antes')
        ? entre01((vh * 1.3 - top) / (vh * .25))
        : entre01((vh * .78 - top) / (vh * .36));
      if (p <= 0) continue;
      const e = suave(p), d = AMB[el.dataset.amb];
      for (let i = 0; i < 3; i++) {
        c.bg[i]   += (d.bg[i]   - c.bg[i])   * e;
        c.rule[i] += (d.rule[i] - c.rule[i]) * e;
      }
    }
    /* El fondo se funde; la tinta NO: si se fundiera, a mitad de camino texto
       y fondo serían el mismo gris. Salta de clara a oscura en el corte. Y el
       texto secundario, mientras el fondo está a medio camino, se acerca a la
       tinta plena para no perder contraste. */
    const L = lum(c.bg), claro = L > CORTE, set = claro ? CLARO : OSCURO;
    const medio = claro ? entre01((.7 - L) / (.7 - CORTE)) : entre01((L - .02) / (CORTE - .02));
    c.ink  = set.ink.slice();
    c.ink2 = set.ink2.map((v, i) => v + (set.ink[i] - v) * medio);

    const firma = CLAVES.map((k) => c[k].map(Math.round).join(',')).join('|');
    if (firma === puesto) return;
    puesto = firma;
    CLAVES.forEach((k) => raiz.setProperty(VARS[k], `rgb(${c[k].map(Math.round).join(' ')})`));
    ambiente.ink = c.ink;
    ambiente.cambio = true;
  };

  let y = -1;
  gsap.ticker.add(() => { if (scrollY !== y) { y = scrollY; calcular(); } });
  ScrollTrigger.addEventListener('refresh', calcular);
  calcular();
}

/* ══════════════════════════════════════════════════════════════════════════
   LA FIGURA QUE VIAJA
   Una sola trama de puntos, pegada a la pantalla detrás del contenido. Cada
   sección con data-fig nombra una figura del fresco (assets/figs.js); cuando
   esa sección entra, los mismos puntos se desarman y se vuelven a armar como
   la figura nueva, corriéndose al lugar que le toca. Cerca del mouse los
   puntos se apartan y pasan al rojo.

   Se redibuja sólo cuando algo cambió (scroll, mouse, tamaño, color): quieta
   no gasta nada.
   ══════════════════════════════════════════════════════════════════════════ */
function viaje() {
  const cv = $('#viaje');
  const F  = window.FIGS;
  if (!cv || !F) return;
  const ctx = cv.getContext('2d');
  const est = $$('[data-fig]').filter((el) => F[el.dataset.fig]);
  if (!est.length) return;
  const ROJO = [255, 45, 70];

  /* azar con semilla: la figura se arma igual en cada visita */
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

  /* Puntos de cada figura en unidades de su propio alto, mezclados: así el
     punto i de una figura no cae al lado del punto i de la siguiente y el
     cambio se ve como un enjambre, no como una persiana. */
  const P = {};
  let N = 0;
  [...new Set(est.map((el) => el.dataset.fig))].forEach((nombre) => {
    const f = F[nombre], lista = [];
    for (let i = 0; i < f.celdas.length; i++) {
      const q = parseInt(f.celdas[i], 16);
      if (q < 2) continue;
      lista.push([((i % f.cols) + .5) / f.rows, (((i / f.cols) | 0) + .5) / f.rows, q / 15]);
    }
    for (let i = lista.length - 1; i > 0; i--) {
      const j = (azar() * (i + 1)) | 0; [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    P[nombre] = { pts: lista, ancho: f.cols / f.rows, filas: f.rows };
    N = Math.max(N, lista.length);
  });
  /* en el teléfono, menos de la mitad de los puntos */
  const TOPE = matchMedia('(max-width: 860px)').matches ? 1900 : 5200;
  N = Math.min(N, TOPE);

  const orden = new Float32Array(N), rx = new Float32Array(N), ry = new Float32Array(N);
  for (let i = 0; i < N; i++) { orden[i] = azar(); rx[i] = azar() - .5; ry[i] = azar() - .5; }

  let W = 0, H = 0, cajas = [];
  const mouse = { x: -9999, y: -9999, on: false };
  let sucio = true;

  /* dónde va cada figura en la pantalla, según el data-fig-pos de su sección */
  function medir() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const chico = W <= 860;
    cajas = est.map((el) => {
      const f = P[el.dataset.fig], pos = el.dataset.figPos || 'izq';
      let alto = Math.min(H * .76, W * .36 / f.ancho), cx = W * .2, cy = H * .53, alfa = 1;
      /* en las filas de Trabajos va corrida hacia las capturas y más tenue: el
         texto de la fila se tiene que leer sin pelear con los puntos */
      if (pos === 'fila') { cx = W * .29; alfa = .62; }
      /* Preguntas: abajo a la derecha, en el hueco que deja la respuesta, y tenue */
      if (pos === 'der-abajo') { alto = Math.min(H * .44, W * .2 / f.ancho); cx = W * .91; cy = H * .78; alfa = .34; }
      if (pos === 'der-tenue') { alto = Math.min(H * .7, W * .3 / f.ancho); cx = W * .9; cy = H * .56; alfa = .22; }
      /* en el teléfono va abajo a la derecha, de fondo; donde hay mucha lectura
         encima (Preguntas) casi no se nota */
      if (chico) {
        alto = Math.min(H * .5, W * .8 / f.ancho); cx = W * .72; cy = H * .66;
        alfa = pos === 'izq' ? .8 : pos === 'fila' ? .5 : pos === 'der-abajo' ? .26 : .2;
      }
      return { alto, x0: cx - alto * f.ancho / 2, y0: cy - alto / 2, alfa, paso: alto / f.filas };
    });
    sucio = true;
  }

  function dibujar() {
    sucio = false;
    ctx.clearRect(0, 0, W, H);
    const vh = innerHeight;
    /* cuál figura está, hacia cuál va y cuánto falta */
    let b = -1, t = 0;
    const rects = est.map((el) => el.getBoundingClientRect());
    rects.forEach((r, i) => {
      const p = entre01((vh * .9 - r.top) / (vh * .7));
      if (p > 0) { b = i; t = p; }
    });
    if (b < 0) return;
    const a = b - 1;
    /* cada figura se apaga cuando su sección ya se fue por arriba */
    const vida = (i) => i < 0 ? 0 : entre01((rects[i].bottom - vh * .42) / (vh * .4));
    const A = a >= 0 ? cajas[a] : null, B = cajas[b];
    const fa = a >= 0 ? P[est[a].dataset.fig] : null, fb = P[est[b].dataset.fig];
    const alfaA = A ? A.alfa * vida(a) : 0, alfaB = B.alfa * vida(b);
    if (alfaA <= .003 && alfaB <= .003) return;

    const [ir, ig, ib] = ambiente.ink.map(Math.round);
    const R = 150, R2 = R * R;
    const vuelo = Math.min(W, H) * .16;

    for (let i = 0; i < N; i++) {
      /* cada punto sale en su momento: los primeros arrancan ya, los últimos esperan */
      const e = suave(entre01(t * 1.4 - orden[i] * .4));
      const pb = fb.pts[i % fb.pts.length];
      const vb = i < fb.pts.length ? pb[2] : 0;
      let x = B.x0 + pb[0] * B.alto, y = B.y0 + pb[1] * B.alto, v = vb, paso = B.paso, alfa = alfaB;

      if (e < 1) {
        let xa, ya, va = 0, pasoA = B.paso;
        if (fa) {
          const pa = fa.pts[i % fa.pts.length];
          xa = A.x0 + pa[0] * A.alto; ya = A.y0 + pa[1] * A.alto;
          va = i < fa.pts.length ? pa[2] : 0; pasoA = A.paso;
        } else { xa = x + rx[i] * vuelo * 5; ya = y + ry[i] * vuelo * 5; }
        const arco = Math.sin(Math.PI * e);
        x = xa + (x - xa) * e + rx[i] * vuelo * arco;
        y = ya + (y - ya) * e + ry[i] * vuelo * arco;
        v = va + (vb - va) * e;
        paso = pasoA + (B.paso - pasoA) * e;
        alfa = alfaA + (alfaB - alfaA) * e;
      }
      if (v <= .02 || alfa <= .003) continue;

      let c = 0;
      if (mouse.on) {
        const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1;
          c = Math.pow(1 - d / R, 1.4);
          x += dx / d * c * 22; y += dy / d * c * 22;
        }
      }
      const lado = paso * (.24 + v * .52 + c * .3);
      const op = Math.min(1, (.07 + v * .34) * alfa + c * .75 * Math.min(1, alfa * 2.5));
      ctx.fillStyle = c > .02
        ? `rgba(${ROJO[0]},${ROJO[1]},${ROJO[2]},${op})`
        : `rgba(${ir},${ig},${ib},${op})`;
      ctx.fillRect(x - lado / 2, y - lado / 2, lado, lado);
    }
  }

  let y = -1;
  gsap.ticker.add(() => {
    if (scrollY !== y) { y = scrollY; sucio = true; }
    if (ambiente.cambio) { ambiente.cambio = false; sucio = true; }
    if (sucio) dibujar();
  });
  addEventListener('resize', medir, { passive: true });
  ScrollTrigger.addEventListener('refresh', medir);
  if (FINE) {
    addEventListener('mousemove', (ev) => {
      const r = cv.getBoundingClientRect();
      mouse.x = ev.clientX - r.left; mouse.y = ev.clientY - r.top;
      mouse.on = mouse.y > -40 && mouse.y < r.height + 40;
      sucio = true;
    }, { passive: true });
  }
  medir();
}

/* ══════════════════════════════════════════════════════════════════════════
   TEXTO QUE SE MUEVE
   partirPalabras envuelve cada palabra en dos spans (ventana + contenido) sin
   tocar los <em> ni los <br>. Con eso se hacen dos cosas:
   · data-palabras: las palabras se encienden de a una, atadas al scroll.
   · data-sube: las palabras del título suben desde abajo al entrar.
   ══════════════════════════════════════════════════════════════════════════ */
function partirPalabras(el) {
  const dentro = [];
  const andar = (nodo) => {
    [...nodo.childNodes].forEach((n) => {
      if (n.nodeType === 1) { andar(n); return; }
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((trozo) => {
        if (!trozo) return;
        if (/^\s+$/.test(trozo)) { frag.appendChild(document.createTextNode(' ')); return; }
        const v = document.createElement('span'); v.className = 'pal';
        const c = document.createElement('span'); c.className = 'pal__i'; c.textContent = trozo;
        v.appendChild(c); frag.appendChild(v); dentro.push(c);
      });
      n.replaceWith(frag);
    });
  };
  andar(el);
  return dentro;
}

function textos() {
  $$('[data-palabras]').forEach((el) => {
    const ps = partirPalabras(el);
    gsap.fromTo(ps, { opacity: .13 }, {
      opacity: 1, ease: 'none', stagger: .12,
      scrollTrigger: { trigger: el, start: 'top 84%', end: 'bottom 46%', scrub: true }
    });
  });

  $$('[data-sube]').forEach((el) => {
    const ps = partirPalabras(el);
    el.classList.add('es-sube');
    gsap.from(ps, {
      yPercent: 112, duration: .95, ease: 'expo.out', stagger: .055,
      scrollTrigger: { trigger: el, start: 'top 92%' }
    });
  });

  /* el arco de «La idea» se destapa de abajo arriba y la imagen se corre
     apenas adentro mientras pasa la sección */
  const arco = $('.mani__arco');
  if (arco) {
    const img = $('img', arco);
    gsap.set(img, { scale: 1.14 });
    gsap.fromTo(img, { yPercent: -5 }, {
      yPercent: 5, ease: 'none',
      scrollTrigger: { trigger: '.mani', start: 'top bottom', end: 'bottom top', scrub: true }
    });
    ScrollTrigger.create({
      trigger: arco, start: 'top 88%', once: true,
      onEnter: () => gsap.fromTo(arco,
        { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 0px 0px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 0px 0px)', duration: 1.3, ease: 'expo.out', clearProps: 'clipPath' })
    });
  }

  /* las tres frases cortas de «La idea» entran una por una */
  const tres = $$('.mani__tres li');
  if (tres.length) {
    gsap.from(tres, {
      y: 22, opacity: 0, duration: .8, ease: 'expo.out', stagger: .16,
      scrollTrigger: { trigger: '.mani__tres', start: 'top 86%' }
    });
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   TRABAJOS — filas con tres capturas
   Al entrar la fila: el texto sube en cascada y las capturas se destapan una
   detrás de otra. Mientras pasa: cada captura viaja a su propia velocidad, así
   que se van acomodando una contra la otra. Sobre las capturas, una pastilla
   sigue al cursor.

   Las entradas se arman adentro del onEnter: si algo fallara, lo peor que
   pasa es que no se animen. Nada queda escondido esperando.
   ══════════════════════════════════════════════════════════════════════════ */
function casos() {
  const filas = $$('.caso');
  if (!filas.length) return;

  filas.forEach((fila) => {
    const info = $$('.caso__info > *', fila);
    const caps = [
      [$('.cap--a', fila),  13, 'inset(0% 0% 100% 0%)', 0],
      [$('.cap--b', fila), -11, 'inset(100% 0% 0% 0%)', .14],
      [$('.cap--m', fila), -27, 'inset(0% 0% 100% 0%)', .28]
    ].filter((c) => c[0]);

    ScrollTrigger.create({
      trigger: fila, start: 'top 72%', once: true,
      onEnter: () => {
        gsap.fromTo(info, { y: 34, opacity: 0 },
          { y: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .07, clearProps: 'transform,opacity' });
        caps.forEach(([el, , clip, espera]) => gsap.fromTo(el, { clipPath: clip },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, delay: espera, ease: 'expo.out', clearProps: 'clipPath' }));
      }
    });

    /* en el teléfono el recorrido es más corto: las capturas van apiladas */
    const mm = gsap.matchMedia();
    mm.add({ grande: '(min-width: 861px)', chico: '(max-width: 860px)' }, (c) => {
      const k = c.conditions.grande ? 1 : .35;
      caps.forEach(([el, v]) => gsap.fromTo(el, { yPercent: v * k }, {
        yPercent: -v * k, ease: 'none',
        scrollTrigger: { trigger: fila, start: 'top bottom', end: 'bottom top', scrub: true }
      }));
    });
  });

  const pill = $('#pill');
  if (pill && FINE) {
    $$('.caps').forEach((c) => {
      c.addEventListener('mousemove', (ev) => {
        pill.style.left = ev.clientX + 'px'; pill.style.top = ev.clientY + 'px';
        pill.classList.add('is-on');
      });
      c.addEventListener('mouseleave', () => pill.classList.remove('is-on'));
    });
    addEventListener('scroll', () => pill.classList.remove('is-on'), { passive: true });
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   LA CINTA — dos filas de miniaturas que se corren con el scroll, una para
   cada lado, y el 49 que se cuenta solo cuando aparece.
   ══════════════════════════════════════════════════════════════════════════ */
function cinta() {
  const c = $('.cinta');
  if (!c) return;
  const st = { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true };
  const sobra = (el) => Math.max(0, el.scrollWidth - innerWidth);
  const a = $('.cinta__f--a', c), b = $('.cinta__f--b', c);
  if (a) gsap.fromTo(a, { x: 0 }, { x: () => -sobra(a), ease: 'none', scrollTrigger: st });
  if (b) gsap.fromTo(b, { x: () => -sobra(b) }, { x: 0, ease: 'none', scrollTrigger: st });

  const n = $('#finN');
  const destino = parseInt(n ? n.textContent : '', 10);
  if (n && destino > 0) {
    ScrollTrigger.create({
      trigger: n, start: 'top 98%', once: true,
      onEnter: () => {
        const o = { v: 0 };
        n.textContent = '0';
        gsap.to(o, {
          v: destino, duration: 1.5, ease: 'expo.out',
          onUpdate: () => { n.textContent = Math.round(o.v); },
          onComplete: () => { n.textContent = destino; }
        });
      }
    });
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   REVEALS de sección — un desplazamiento corto, nada de cascadas largas
   ══════════════════════════════════════════════════════════════════════════ */
function reveals() {
  /* los paneles de servicios NO entran acá: ya los mueve el slider, y dos
     animaciones sobre el mismo transform se pisan */
  $$('.svc__intro, .work__intro, .svc__foot, .ct__left, .ct__right, .ft__lock').forEach((el) => {
    gsap.from(el, {
      y: 26,
      opacity: 0,
      duration: .85,
      ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });
}

/* ── Preguntas ─────────────────────────────────────────────────────────────
   Una respuesta a la vista por vez, para que la sección entre en una pantalla.
   Escritorio: siempre hay una elegida (click, foco o pasar el mouse por la
   pregunta). Teléfono: acordeón que arranca cerrado y deja abrir de a una.
   No usa GSAP: tiene que andar aunque la librería no cargue. */
function preguntas() {
  const faq = document.querySelector('.faq');
  if (!faq) return;
  const qs = [...faq.querySelectorAll('.qa')];
  if (!qs.length) return;
  const ancho = matchMedia('(min-width: 861px)');
  const fino = matchMedia('(hover: hover) and (pointer: fine)');
  let activa = -1;

  const abrir = (i) => {
    activa = i;
    qs.forEach((q, n) => {
      q.classList.toggle('is-on', n === i);
      q.querySelector('.qa__btn').setAttribute('aria-expanded', n === i ? 'true' : 'false');
    });
  };

  faq.style.setProperty('--qa-n', qs.length);
  faq.classList.add('is-js');
  qs.forEach((q, i) => {
    const b = q.querySelector('.qa__btn');
    b.addEventListener('click', () => abrir(!ancho.matches && activa === i ? -1 : i));
    b.addEventListener('mouseenter', () => { if (ancho.matches && fino.matches) abrir(i); });
  });
  abrir(ancho.matches ? 0 : -1);
  ancho.addEventListener('change', () => { if (ancho.matches && activa < 0) abrir(0); });
}

/* ══════════════════════════════════════════════════════════════════════════
   FORMULARIO — Web3Forms por fetch, sin recargar
   ══════════════════════════════════════════════════════════════════════════ */
function contactForm() {
  const form = $('#form');
  if (!form) return;

  const nota  = $('#formNote');
  const texto = $('.form__send-t', form);
  const original = texto ? texto.textContent : '';

  const decir = (msg, estado) => {
    if (!nota) return;
    nota.textContent = msg;
    nota.className = 'form__note' + (estado ? ' is-' + estado : '');
  };

  /* TODO el manejador es SÍNCRONO. Ni un await antes de abrir la ventana: el
     navegador sólo deja abrir pestañas dentro del gesto del usuario, y en
     cuanto se cede el control a una promesa el permiso se pierde y el
     bloqueador de popups se come el envío. */
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!form.reportValidity()) return;

    const datos = Object.fromEntries(new FormData(form).entries());

    /* Honeypot: una persona no ve esa casilla. Se corta en silencio y con cara
       de éxito — avisarle al bot que lo detectamos sólo le enseña a evitarlo. */
    if (datos.botcheck) { decir('Listo, abrí WhatsApp para enviarlo.', 'ok'); return; }

    /* La etiqueta sale del <option> elegido y no de un diccionario acá: así
       agregar un servicio al <select> no obliga a tocar el JS. */
    const svc = $('#f-svc', form);
    const servicio = svc?.selectedOptions[0]?.textContent.trim() || datos.servicio || '—';

    const mensaje = [
      'Hola Lautaro, te escribo desde la web.',
      '',
      'Qué necesito: ' + servicio,
      'Nombre: ' + (datos.nombre || '').trim(),
      'Contacto: ' + (datos.contacto || '').trim(),
      '',
      (datos.text || '').trim()
    ].join('\n');

    /* js/origen.js le agrega "(ref: …)" con de dónde llegó la visita. Si no
       cargó, el mensaje sale igual sin la marca. */
    const conOrigen = window.lmConOrigen || ((t) => t);
    const url = WA_BASE + '?text=' + encodeURIComponent(conOrigen(mensaje));

    /* Si el bloqueador igual se lo come, window.open devuelve null: ahí se
       navega en la misma pestaña, que siempre funciona. Perder el mensaje
       escrito por un popup bloqueado sería la peor forma de fallar. */
    const win = window.open(url, '_blank', 'noopener');
    if (!win) { location.href = url; return; }

    form.reset();
    if (texto) texto.textContent = 'Enviado';
    decir('Listo, te abrí WhatsApp con el mensaje escrito. Dale enviar y llega.', 'ok');

    /* Aviso para quien quiera medirlo (hoy js/pixel.js). Va por evento y no
       llamando a fbq() acá: si el píxel no está, o lo bloquearon, o mañana se
       cambia por otro, este archivo no se entera de nada. */
    document.dispatchEvent(new CustomEvent('lm:form-ok'));

    /* el botón vuelve a su texto después de un rato */
    if (texto) setTimeout(() => { texto.textContent = original; }, 4000);
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   PIE — las dos figuras del hero como trama de puntos

   La página cierra con la escena con la que abre: el detalle de La escuela de
   Atenas, ahora hecho puntos. Llega ya muestreada desde assets/arte.js (la
   generan tools/pie-fuente.mjs y tools/gen-arte.mjs). Acá sólo se dibuja: un
   rectángulo por celda con tinta, del tamaño y la opacidad que le toca.

   Las celdas del que escribe (arte.rojo) van siempre en el acento, igual que
   su túnica en el hero. El resto queda en hueso.

   Cerca del puntero las celdas se agrandan, se corren y pasan al acento, con
   un temblor propio por celda para que parezca ruido y no una mancha lisa.
   La fase del temblor se calcula UNA vez por celda al armar la lista: hacerlo
   por cuadro daría centelleo blanco en vez de movimiento.
   ══════════════════════════════════════════════════════════════════════════ */
function footerArt() {
  const lienzo = $('#ftArt');
  const arte = window.ARTE;
  if (!lienzo || !arte) return;

  const ctx = lienzo.getContext('2d', { alpha: true });
  const { cols, rows, celdas, rojo } = arte;

  /* Sólo las celdas con tinta. El pliego es casi todo papel: guardar las
     10.800 y saltearlas por cuadro sería recorrer cinco veces de más. */
  const puntos = [];
  for (let i = 0; i < celdas.length; i++) {
    const q = parseInt(celdas[i], 16);
    if (!q) continue;
    puntos.push({
      cx: i % cols,
      cy: (i / cols) | 0,
      v: q / 15,
      rojo: !!rojo && rojo[i] === '1',
      fase: Math.random() * Math.PI * 2,
      /* el orden de aparición sale de una mezcla de posición y azar: sólo
         azar se ve desprolijo, sólo posición se ve como una persiana */
      orden: ((i / cols) | 0) / rows * .55 + Math.random() * .45
    });
  }

  const BONE = token('--bone');
  const SIGNAL = token('--signal');
  const rgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const [br, bg, bb] = rgb(BONE);
  const [sr, sg, sb] = rgb(SIGNAL);

  /* La proporción del lienzo sale de la grilla y no del CSS: si la obra que
     viene tiene otro formato, el CSS con un valor fijo la estiraría. Así,
     cambiar de obra no obliga a tocar la hoja de estilos. */
  lienzo.style.aspectRatio = `${cols} / ${rows}`;

  let paso = 0, W = 0, H = 0;
  const raton = { x: -9999, y: -9999, activo: false };
  let entrada = REDUCED ? 1 : 0;      // 0..1, lo mueve el ScrollTrigger
  let t = 0;

  function medir() {
    const r = lienzo.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paso = W / cols;
  }

  function dibujar() {
    ctx.clearRect(0, 0, W, H);
    const R = paso * 22;             // alcance del puntero, ~1/5 del ancho
    const R2 = R * R;

    for (const p of puntos) {
      /* aparición escalonada: cada celda tiene su propio umbral */
      const e = Math.max(0, Math.min(1, (entrada - p.orden * .6) / .4));
      if (e <= 0) continue;

      const x = p.cx * paso + paso / 2;
      const y = p.cy * paso + paso / 2;

      let cerca = 0;
      if (raton.activo) {
        const dx = x - raton.x, dy = y - raton.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) / R;
          /* exponente 1.3 y no 2: al cuadrado la caída era tan brusca que
             sólo se encendía el centro y el alcance real se veía la mitad */
          cerca = Math.pow(1 - d, 1.3);
        }
      }

      /* el temblor entra sólo cerca del puntero, si no el pie late siempre */
      const tem = cerca * paso * 1.6;
      const ox = tem * Math.sin(t * 7 + p.fase);
      const oy = tem * Math.cos(t * 6.2 + p.fase * 1.7);
      /* mientras aparece, la celda viene de un poco más abajo */
      const oe = (1 - e) * paso * 6;

      const lado = paso * (.3 + p.v * .52 + cerca * .62);
      /* el que escribe va más opaco: con la opacidad del resto, el acento
         quedaba como un rosa apagado y no se leía la figura */
      const a = (p.rojo ? .16 + p.v * .62 : .035 + p.v * .3) * e + cerca * .85;

      const m = p.rojo ? 1 : cerca;
      ctx.fillStyle = `rgba(${Math.round(br + (sr - br) * m)},${Math.round(bg + (sg - bg) * m)},${Math.round(bb + (sb - bb) * m)},${Math.min(1, a)})`;
      ctx.fillRect(x - lado / 2 + ox, y - lado / 2 + oy + oe, lado, lado);
    }
  }

  /* El bucle corre SÓLO con el pie en pantalla. Un rAF permanente por un
     adorno del final gasta batería en cada scroll del sitio. */
  let vivo = false, rafId = 0;
  const cuadro = () => {
    if (!vivo) return;
    t += 1 / 60;
    dibujar();
    rafId = requestAnimationFrame(cuadro);
  };
  const arrancar = () => { if (!vivo) { vivo = true; cuadro(); } };
  const parar = () => { vivo = false; cancelAnimationFrame(rafId); };

  medir();
  dibujar();

  window.addEventListener('resize', () => { medir(); dibujar(); });

  if (FINE) {
    window.addEventListener('mousemove', (e) => {
      const r = lienzo.getBoundingClientRect();
      raton.x = e.clientX - r.left;
      raton.y = e.clientY - r.top;
      raton.activo = raton.x > -paso * 12 && raton.x < r.width + paso * 12 &&
                     raton.y > -paso * 12 && raton.y < r.height + paso * 12;
    }, { passive: true });
  }

  if (REDUCED) return;               // queda dibujado, quieto y entero

  /* IntersectionObserver y no ScrollTrigger para prender el bucle. Con
     `end: 'bottom top'` el rango termina cuando el pie sale por arriba, cosa
     que en el ÚLTIMO elemento de la página no puede pasar nunca: el trigger
     quedaba con progress 1 e inactivo justo mientras el pie estaba a la
     vista, y el canvas no se dibujaba jamás. "¿Está visible?" es exactamente
     lo que responde IntersectionObserver, sin geometría de por medio. */
  new IntersectionObserver(
    ([e]) => e.isIntersecting ? arrancar() : parar(),
    { threshold: 0 }
  ).observe(lienzo);

  /* Se anima una propiedad REAL de un objeto real. Con `gsap.to({}, ...)` el
     tween no tiene nada que animar y onUpdate no se llama nunca: el canvas
     quedaba en negro y sin un solo píxel pintado. */
  const estado = { p: 0 };
  gsap.to(estado, {
    p: 1,
    duration: 1.6,
    ease: 'power2.out',
    onUpdate: () => { entrada = estado.p; },
    scrollTrigger: { trigger: '.ft', start: 'top 90%', once: true }
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   VARIOS
   ══════════════════════════════════════════════════════════════════════════ */
function setYear() {
  const y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
}

/* Si el CDN de GSAP no llegó, se saca la clase `js` y los estados iniciales
   de CSS dejan de aplicar: el sitio queda completo, quieto y usable. */
function sinGsap() {
  document.documentElement.classList.remove('js');
  $('#pre')?.remove();
  console.warn('[main] GSAP no cargó: el sitio queda sin animaciones.');
}

/* ══════════════════════════════════════════════════════════════════════════
   INIT
   ══════════════════════════════════════════════════════════════════════════ */
function init() {
  setYear();
  contactForm();
  preguntas();
  services();

  if (!window.gsap) { sinGsap(); return; }
  gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);

  header();
  footerArt();               // con reduced-motion se dibuja quieto, no se apaga
  heroPrep();                // decide si corre la entrada y esconde la escena
  addEventListener('resize', heroMedir, { passive: true });

  if (REDUCED) {
    $('#pre')?.remove();     // con reduced-motion el preloader directamente no existe
    heroIntro();             // no anima: sólo deja las medidas reales en la etiqueta
    return;                  // el resto ya quedó visible por CSS
  }

  /* a partir de acá hay movimiento: el CSS esconde lo que se va a dibujar */
  document.documentElement.classList.add('anima');

  preloader().then(heroIntro);
  heroDepth();               // antes que los otros pin: el orden define los offsets

  startScramble();
  textos();                  // parte los títulos en palabras antes de medir nada
  servicesSlider();
  casos();
  cinta();
  reveals();
  ambienteColor();           // después de los pin: mide con el layout final
  viaje();

  /* Las fuentes variables cambian la altura de los títulos al cargar:
     sin este refresh los ScrollTrigger quedan calculados sobre el fallback. */
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

init();
