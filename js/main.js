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
    const tl = gsap.timeline({
      onComplete: () => { pre.remove(); ScrollTrigger.refresh(); }
    });

    tl.from('.pre .lock__a', { yPercent: 34, opacity: 0, duration: .55, ease: 'expo.out' })
      .from('.pre .lock__b', { yPercent: 34, opacity: 0, duration: .6, ease: 'expo.out' }, .1)
      .to('.pre__fill',    { scaleX: 1, duration: .78, ease: 'power1.inOut' }, 0)
      .to('.pre__lock',    { yPercent: -14, opacity: 0, duration: .34, ease: 'power2.in' }, .86)
      /* la cortina sale hacia arriba; el hero ya está abajo esperando */
      .to(pre, { yPercent: -100, duration: .52, ease: 'expo.inOut', onStart: listo }, .98);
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
  if (!heroCorre) { heroMedir(); return null; }

  const movil = matchMedia('(max-width: 860px)').matches;
  const reloj = { t: 0 };
  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => {
      heroReloj(HERO_SEG);
      heroMedir();
      try { sessionStorage.setItem(HERO_KEY, '1'); } catch (e) { /* nada */ }
    }
  });

  /* reloj y barra: tiempo real, sin easing */
  tl.to(reloj, { t: HERO_SEG, duration: HERO_SEG, ease: 'none', onUpdate: () => heroReloj(reloj.t) }, 0)
    .to('#heroFill', { scaleX: 1, duration: HERO_SEG, ease: 'none' }, 0);

  if (movil) {
    /* en el teléfono no se espera: el fondo ya está y las figuras entran enseguida */
    tl.to('.hero__layer--medio',    { opacity: 1, duration: 1 }, .3)
      .to('.hero__layer--escritor', { opacity: 1, duration: 1 }, .8);
  } else {
    /* 0,6 → 3 s: las columnas se dibujan de izquierda a derecha */
    tl.to('.hero__layer--fondo', { clipPath: 'inset(0 0% 0 0)', duration: 2.4, ease: 'power2.inOut' }, .6)
    /* 3 → 5 s: el bloque con el hombre y después el que escribe, en gris */
      .fromTo('.hero__layer--medio',    { y: 24 }, { opacity: 1, y: 0, duration: 1.3 }, 2.9)
      .fromTo('.hero__layer--escritor', { y: 34 }, { opacity: 1, y: 0, duration: 1.3 }, 3.6);
  }

  /* el cursor entra solo, hace clic y se arma la caja con las medidas */
  const t5 = movil ? 2.6 : 4.9;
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

  /* 6,2 → 7 s: la túnica se pinta de rojo de arriba abajo y el reloj frena */
  tl.to('.hero__layer--escritor .is-rojo',
    { clipPath: 'inset(0 0 0% 0)', duration: .8, ease: 'power2.inOut' }, HERO_SEG - .8);

  /* pestaña en segundo plano: el navegador frena los cuadros y al volver se
     vería la entrada por la mitad. Se la da por vista. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && tl.progress() < 1) tl.progress(1);
  });

  window.__heroTl = tl;
  return tl;
}

/* ══════════════════════════════════════════════════════════════════════════
   HERO — profundidad al scrollear
   El mouse no mueve nada. Lo que da profundidad es que cada capa crece a un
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
   SERVICIOS — slider a pantalla completa

   Cada panel ocupa 100svh. Al avanzar, el panel actual sube y sale mientras
   el siguiente sube desde abajo. Los dos usan el truco de la cortina: la
   ventana (.panel__outer) y el contenido (.panel__inner) se mueven en sentido
   contrario, así el texto parece quedarse quieto mientras lo descubren en vez
   de viajar con el panel.

   Es ScrollTrigger pinneado, no el plugin Observer del demo original. Observer
   se queda con la rueda del mouse, y en un one-page eso significa que el
   visitante no puede pasar de largo la sección ni usar la barra ni el teclado.
   Con pin + snap el gesto es el mismo y el scroll sigue siendo suyo.
   ══════════════════════════════════════════════════════════════════════════ */
/* Parte un texto en letras envueltas por palabra. Se hace a mano en vez de
   sumar SplitText: son tres títulos cortos y así no entra un plugin más al
   CDN. El <h3> queda con aria-label y las esquirlas con aria-hidden, si no un
   lector de pantalla deletrea "L-a-n-d-i-n-g". */
function partirEnLetras(el) {
  const texto = el.textContent.trim();
  el.setAttribute('aria-label', texto);
  el.textContent = '';

  texto.split(' ').forEach((palabra, i, todas) => {
    const w = document.createElement('span');
    w.className = 'w';
    w.setAttribute('aria-hidden', 'true');
    for (const ch of palabra) {
      const c = document.createElement('span');
      c.className = 'c';
      c.textContent = ch;
      w.appendChild(c);
    }
    el.appendChild(w);
    if (i < todas.length - 1) el.appendChild(document.createTextNode(' '));
  });

  return [...el.querySelectorAll('.c')];
}

function servicesSlider() {
  const stage  = $('#svcStage');
  const paneles = $$('.panel', stage || document);
  if (!stage || paneles.length < 2) return;

  const n     = paneles.length;
  const nav   = $$('#svcNav button');
  const outer = paneles.map((p) => $('.panel__outer', p));
  const inner = paneles.map((p) => $('.panel__inner', p));

  const marcar = (i) => nav.forEach((b, k) =>
    b.setAttribute('aria-current', k === i ? 'true' : 'false'));

  /* El corte en letras se hace UNA vez y acá afuera: si viviera adentro de
     matchMedia, cada cruce de los 861px volvería a partir un texto ya partido. */
  const letras = paneles.map((p) => partirEnLetras($('.panel__t', p)));
  const restos = paneles.map((p) => [$('.panel__d', p), $('.panel__cols', p)].filter(Boolean));

  /* matchMedia crea y destruye todo al cruzar los 861px, y revierte los
     estilos inline que dejó GSAP: abajo de eso los paneles se apilan. */
  const mm = gsap.matchMedia();

  mm.add('(min-width: 861px)', () => {
    /* recién acá el CSS pasa de apilado a pantalla completa */
    stage.classList.add('is-slider');

    /* ── Entrada del contenido de cada panel ────────────────────────────
       Las letras suben en cascada y pasan del acento al hueso. El color va
       como destello y no como estado: un titular grande en rojo fijo se
       comería solo todo el presupuesto de acento de la página.

       Se construyen ACÁ ADENTRO y no afuera: un fromTo aplica su estado
       inicial apenas se crea, así que fuera de matchMedia dejaría los títulos
       invisibles en mobile, donde nadie los va a animar nunca.

       Una timeline por panel, en pausa. Con restart() no se acumulan tweens
       si el visitante sube y baja sobre la misma costura. */
    const entradas = paneles.map((p, i) =>
      gsap.timeline({ paused: true })
        .fromTo(letras[i],
          { yPercent: 116, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: .72, ease: 'expo.out', stagger: .022 })
        .fromTo(letras[i],
          { color: token('--signal') },
          { color: token('--bone'), duration: .5, ease: 'power2.out', stagger: .022 }, .1)
        .fromTo(restos[i],
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: .6, ease: 'expo.out', stagger: .09 }, .18)
    );

    let activo = -1;
    const activar = (i) => {
      if (i === activo) return;
      activo = i;
      marcar(i);
      entradas[i].restart();
    };

    /* el que está arriba tapa al de abajo */
    paneles.forEach((p, i) => gsap.set(p, { zIndex: i + 1 }));
    gsap.set(outer.slice(1), { yPercent: 100 });
    gsap.set(inner.slice(1), { yPercent: -100 });

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    for (let i = 0; i < n - 1; i++) {
      tl.to(outer[i],     { yPercent: -100 }, i)   // el actual sube y se va
        .to(inner[i],     { yPercent: 100  }, i)
        .to(outer[i + 1], { yPercent: 0 },    i)   // el siguiente sube y entra
        .to(inner[i + 1], { yPercent: 0 },    i);
    }

    const st = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: () => '+=' + window.innerHeight * (n - 1),
      pin: true,
      anticipatePin: 1,
      scrub: .55,
      /* `inertia:false` y `directional:false` a propósito: por defecto el snap
         proyecta hacia dónde ibas usando la velocidad, y ante un salto grande
         —el índice de abajo, AvPág, un ancla— esa proyección se pasa de largo
         y termina en el último panel. Así siempre cae en el más cercano. */
      snap: {
        snapTo: 1 / (n - 1),
        duration: { min: .2, max: .5 },
        delay: .06,
        ease: 'power2.inOut',
        inertia: false,
        directional: false
      },
      animation: tl,
      invalidateOnRefresh: true,
      onUpdate: (self) => activar(Math.round(self.progress * (n - 1))),
      /* onEnter además de onUpdate: al entrar a la sección el progreso es 0 y
         no cambia, así que sin esto el primer título se quedaría escondido en
         su estado inicial esperando un movimiento que no llega. */
      onEnter: () => activar(0),
      onEnterBack: () => activar(n - 1)
    });

    /* Las rutas de abajo funcionan como índice: llevan al panel que nombran.
       El scroll va nativo y no con ScrollToPlugin: es un plugin más para
       bajar del CDN por un salto que el navegador ya sabe hacer. */
    const irA = (i) => window.scrollTo({
      top: st.start + (st.end - st.start) * (i / (n - 1)),
      behavior: 'smooth'
    });
    nav.forEach((b, i) => b.addEventListener('click', () => irA(i)));

    /* Al cruzar a mobile se apaga todo y el contenido vuelve a su estado
       normal. El clearProps es imprescindible: sin él los paneles quedarían
       apilados pero con las letras en opacity 0, o sea invisibles. */
    return () => {
      stage.classList.remove('is-slider');
      entradas.forEach((e) => e.kill());
      gsap.set([...letras.flat(), ...restos.flat()], { clearProps: 'all' });
      marcar(0);
    };
  });

  /* ── Mobile: la misma coreografía, sin cortina ───────────────────────────
     Abajo de 861px los paneles se leen apilados y hasta acá se quedaban
     quietos: el slider era TODO el movimiento de la sección y en el teléfono
     no existe. Esto no es el slider achicado —tres paneles de 100svh no
     entran en 390px— sino la entrada de cada panel cuando lo alcanzás.

     `once`: el recorrido vertical es largo y volver a animar al subir
     convierte la lectura en un parpadeo. */
  mm.add('(max-width: 860px)', () => {
    /* con reduced-motion no hay nada que encender: apilado y quieto ya es
       exactamente lo que pidió el visitante */
    if (REDUCED) return;

    const vivas = [];

    const disparos = paneles.map((p, i) => {
      const extras = [$('.panel__path', p), ...restos[i]].filter(Boolean);

      return ScrollTrigger.create({
        trigger: p,
        start: 'top 76%',
        once: true,
        /* La timeline se arma ACÁ ADENTRO y no antes. Un fromTo aplica su
           estado inicial apenas se crea: armadas de entrada, las tres
           quedarían en opacity 0 esperando un disparo que, si algo falla, no
           llega nunca. Construida en el onEnter, lo peor que puede pasar es
           que no se anime — el texto ya está en pantalla. */
        onEnter: () => {
          const tl = gsap.timeline({
            /* el clearProps devuelve el color al del CSS y saca los transform
               inline, que si no le ganan a cualquier cosa que venga después */
            onComplete: () => gsap.set([...letras[i], ...extras],
              { clearProps: 'transform,opacity,color' })
          });

          tl.fromTo(letras[i],
              { yPercent: 116, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: .62, ease: 'expo.out', stagger: .018 })
            /* mismo destello del acento al hueso que en escritorio: el rojo
               pasa por el título, no se queda a vivir ahí */
            .fromTo(letras[i],
              { color: token('--signal') },
              { color: token('--bone'), duration: .45, ease: 'power2.out', stagger: .018 }, .08)
            .fromTo(extras,
              { y: 18, opacity: 0 },
              { y: 0, opacity: 1, duration: .55, ease: 'expo.out', stagger: .07 }, .14);

          vivas.push(tl);
        }
      });
    });

    return () => {
      disparos.forEach((t) => t.kill());
      vivas.forEach((t) => t.kill());
      gsap.set([...letras.flat(), ...restos.flat(), ...$$('.panel__path', stage)],
        { clearProps: 'all' });
    };
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   TRABAJOS — bento con zoom scrubbeado

   La grilla entera escala desde su centro hasta que la celda del medio ocupa
   la pantalla. Las de alrededor se van de cuadro solas, no hay que moverlas
   una por una.

   La clave es la curva: con un ease lineal un zoom se percibe acelerando cada
   vez más, porque lo que el ojo registra es el cambio RELATIVO de tamaño y no
   el absoluto. `expoScale` compensa eso y el acercamiento se siente parejo de
   punta a punta. Es la diferencia entre que parezca un efecto y que parezca
   una cámara.
   ══════════════════════════════════════════════════════════════════════════ */
function bento() {
  const stage = $('#workStage');
  const grid  = $('#bento');
  const hero  = $('.tile--hero', grid || document);
  const cap   = $('#workCap');
  if (!stage || !grid || !hero) return;

  const anillo = $$('.tile:not(.tile--hero)', grid);

  const mm = gsap.matchMedia();

  mm.add('(min-width: 861px)', () => {
    stage.classList.add('is-zoom');

    /* offsetWidth y no getBoundingClientRect: el rect ya viene multiplicado
       por la escala en curso, y acá hace falta la medida de layout. */
    const escala = () => Math.max(
      stage.clientWidth  / hero.offsetWidth,
      stage.clientHeight / hero.offsetHeight
    );
    let S = escala();

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: () => '+=' + window.innerHeight * 1.9,
        pin: true,
        anticipatePin: 1,
        scrub: .7,
        invalidateOnRefresh: true,
        onRefreshInit: () => { S = escala(); }
      }
    });

    tl.fromTo(grid,
        { scale: 1 },
        { scale: () => S, duration: 1, ease: `expoScale(1, ${S})` }, 0)
      /* los pies se apagan enseguida: escalados 4x quedan gigantes */
      .to('.tile__cap', { opacity: 0, duration: .12 }, 0)
      /* La miniatura de la invitación se apaga a mitad de camino y le deja el
         lugar al cartel de verdad. Si se quedara, el "26" escalado 4x chocaría
         con el texto grande que entra después. */
      .to($('.card', hero), { opacity: 0, duration: .2 }, .34)
      /* el panel pierde el marco: un borde de 1px escalado 4x se ve como un
         recuadro claro alrededor de algo que ya ocupa toda la pantalla */
      .to(hero, { borderRadius: 0, borderWidth: 0, duration: .3 }, .25)
      /* el anillo se desvanece cuando ya está fuera de foco */
      .to(anillo, { opacity: 0, duration: .3 }, .42)
      .fromTo(cap, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: .22 }, .74);

    return () => {
      stage.classList.remove('is-zoom');
      gsap.set([grid, hero, cap, $('.card', hero), ...anillo, ...$$('.tile__cap', grid)],
        { clearProps: 'all' });
    };
  });

  /* ── Mobile: sin zoom, pero no muerto ────────────────────────────────────
     El zoom pide una pantalla ancha y una GPU que no sea la de un teléfono,
     así que abajo de 861px la grilla se scrollea y listo. El problema es que
     era el momento más fuerte de la página y en mobile no quedaba NADA: una
     lista de capturas quietas. Lo reemplazan dos cosas mucho más baratas.
     ─────────────────────────────────────────────────────────────────────── */
  mm.add('(max-width: 860px)', () => {
    if (REDUCED) return;

    const tiles = $$('.tile', grid);

    /* 2. El premio de la sección pasa a ser el número: en escritorio el zoom
       termina en el cartel del portfolio, acá el 35 se cuenta solo. Es la
       misma promesa contada en un gesto que entra en 390px.

       El HTML trae el 35 puesto —tiene que estar ahí sin JS— así que contar
       arranca por REINICIARLO a cero, y eso sólo puede pasar mientras la celda
       está invisible. Por eso no tiene ScrollTrigger propio: lo dispara el
       fundido de su propia celda, abajo. Con un trigger aparte el visitante
       llegaba a leer el 35 y lo veía volver a cero. */
    const nEl = $('.card__n', hero);
    const destino = parseInt(nEl ? nEl.textContent : '', 10);
    let cuenta;

    const contar = () => {
      if (!nEl || !(destino > 0)) return;
      const obj = { v: 0 };
      nEl.textContent = '0';
      cuenta = gsap.to(obj, {
        v: destino,
        duration: 1.1,
        ease: 'expo.out',
        /* onUpdate y no un tween sobre textContent: gsap.to({}) no dispara
           onUpdate si el objeto no tiene la propiedad que se anima */
        onUpdate: () => { nEl.textContent = Math.round(obj.v); },
        onComplete: () => { nEl.textContent = destino; }
      });
    };

    /* 1. Las celdas entran escalonadas. batch y no un trigger por celda: las
       que aparecen juntas tienen que moverse juntas y en cascada entre sí, no
       cada una arrancando por su cuenta. batchMax 3 es lo más que puede
       entrar de una en el peor caso (dos columnas entre 561 y 860px). */
    const lote = ScrollTrigger.batch(tiles, {
      start: 'top 92%',
      once: true,
      batchMax: 3,
      /* fromTo adentro del onEnter, igual que en los paneles: nada queda
         escondido de antemano esperando un disparo que puede no llegar */
      onEnter: (grupo) => {
        gsap.fromTo(grupo,
          { y: 26, opacity: 0 },
          { y: 0, opacity: 1, duration: .7, ease: 'expo.out', stagger: .09,
            clearProps: 'transform,opacity' });
        if (grupo.includes(hero)) contar();
      }
    });

    return () => {
      lote.forEach((t) => t.kill());
      if (cuenta) cuenta.kill();
      /* el número vuelve a su valor final: si el visitante cruza a escritorio
         a mitad del conteo, la celda se quedaría con un 19 */
      if (nEl && destino > 0) nEl.textContent = destino;
      gsap.set(tiles, { clearProps: 'transform,opacity' });
    };
  });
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
  services();

  if (!window.gsap) { sinGsap(); return; }
  gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin, ExpoScaleEase);

  header();
  footerArt();               // con reduced-motion se dibuja quieto, no se apaga
  heroPrep();                // decide si corre la entrada y esconde la escena
  addEventListener('resize', heroMedir, { passive: true });

  if (REDUCED) {
    $('#pre')?.remove();     // con reduced-motion el preloader directamente no existe
    heroIntro();             // no anima: sólo deja las medidas reales en la etiqueta
    return;                  // el resto ya quedó visible por CSS
  }

  preloader().then(heroIntro);
  heroDepth();               // antes que los otros pin: el orden define los offsets

  startScramble();
  servicesSlider();
  bento();
  reveals();

  /* Las fuentes variables cambian la altura de los títulos al cargar:
     sin este refresh los ScrollTrigger quedan calculados sobre el fallback. */
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

init();
