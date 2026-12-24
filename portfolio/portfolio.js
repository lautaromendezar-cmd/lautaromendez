/* ══════════════════════════════════════════════════════════════════════════
   PORTFOLIO — los datos, la grilla, la lista, los rubros y el buscador.
   Las dos animaciones grandes (el número y la pila del pie) están en
   escenas.js. Si ese archivo no llega, esto anda igual.

   Para sumar un proyecto: portfolio.md.
   ══════════════════════════════════════════════════════════════════════════ */
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOUSE  = matchMedia('(hover: hover)').matches;
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

const RUBROS = {
  ecommerce: 'E-commerce', gastronomia: 'Gastronomía', servicios: 'Servicios', educacion: 'Educación',
  turismo: 'Turismo', industria: 'Industria', tecnologia: 'Tecnología', otros: 'Otros'
};

const PROYECTOS = [
  /* Destacados: los que tienen `d` van más grandes y con esa línea abajo. */
  { img: 'port-smc.webp',               n: 'SMC Arquitectura',           r: 'Construcción · Llave en mano',      cat: 'industria',   url: 'https://smconstrucciones.com.ar/',
    d: 'Una constructora que se explica por etapas: del plano a la llave en mano.' },
  { img: 'port-pll.webp',               n: 'PLL Estudio Jurídico',       r: 'Servicios · Estudio jurídico',      cat: 'servicios',   url: 'https://www.estudiopll.com.ar/',
    d: 'Un estudio jurídico con cada especialidad en su propia sección.' },
  { img: 'port-santabarrica.webp',      n: 'Santa Barrica',              r: 'Club de vinos · Membresías',        cat: 'ecommerce',   url: 'https://club.santabarrica.com.ar/',
    d: 'Un club de vinos: elegís la membresía y te suscribís desde la web.' },
  { img: 'port-vipexotic.webp',          n: 'VIP&EXOTIC Travel Group',    r: 'Turismo · Viajes a medida, 8 idiomas', cat: 'turismo', url: 'https://vipexotictravel.com/',
    d: 'Viajes a medida, con el sitio completo en ocho idiomas.' },
  { img: 'port-fosque.webp',            n: 'Fosque',                     r: 'Servicios · Pilates Reformer',      cat: 'servicios',   url: 'https://fosque.com/',
    d: 'Pilates Reformer: la marca, el programa y cómo empezar.' },
  { img: 'port-enfocando-mentes.webp', n: 'Ailín Fernández',            r: 'Servicios · Consultoría y test online', cat: 'servicios', url: 'https://ailinfernandez.com/',
    d: 'Una consultoría con un test que se paga online y entrega el informe solo.' },
  /* El resto alterna rubros y claro/oscuro; las webs de oficios 24 hs nunca
     quedan pegadas. Una web nueva NO va arriba de todo: se ubica donde
     corresponda. `una`: sólo hay captura de portada (el sitio no abría). */
  { img: 'port-centenaria.webp',        n: 'Yerba Centenaria',           r: 'E-commerce · Yerba mate',           cat: 'ecommerce',   url: 'https://yerbamatecentenaria.com.ar/', una: true },
  { img: 'port-productos-moneda.webp',  n: 'Productos Moneda',           r: 'Alimentos · Arroz y legumbres',     cat: 'industria',   url: 'https://productosmoneda.com.ar/' },
  { img: 'port-electricista-urgente.webp', n: 'Electricista Urgente',    r: 'Servicios · Electricista 24 hs',    cat: 'servicios',   url: 'https://electricistaurgente.com.ar/' },
  { img: 'port-liliana-donato.webp',    n: 'Liliana Donato',             r: 'Arte · Portfolio de artista',       cat: 'otros',       url: 'https://www.liliana-donato.com.ar/' },
  { img: 'port-requecho.webp',          n: 'Requecho',                   r: 'Industria · Revestimiento textil',  cat: 'industria',   url: 'https://requecho.com/' },
  { img: 'port-bacity.webp',            n: 'Buenos Aires City Transfers', r: 'Turismo · Transfers',              cat: 'turismo',     url: 'https://www.transferbuenosaires.com/' },
  { img: 'port-folimetto.webp',         n: 'Folimetto',                  r: 'Belleza · Capilar',                 cat: 'otros',       url: 'https://folimetto.com.ar/' },
  { img: 'port-jaque-empanadas.webp',   n: 'Jaque Empanadas',            r: 'Gastronomía · Local SEO',           cat: 'gastronomia', url: 'https://empanadasjaque.com.ar/' },
  { img: 'port-batata-studio.webp',     n: 'Batata Studio',              r: 'Servicios · Estudio de diseño',     cat: 'servicios',   url: 'https://batatastudio.com.ar/' },
  { img: 'port-yerba-latina.webp',      n: 'Yerba Latina',               r: 'E-commerce · Yerba mate',           cat: 'ecommerce',   url: 'https://yerbamatelatina.com.ar/' },
  { img: 'port-house-in-baires.webp',   n: 'House in Baires',            r: 'Turismo · Alquiler temporario',     cat: 'turismo',     url: 'https://www.houseinbaires.com.ar/' },
  { img: 'port-indoor-xperience.webp',  n: 'Indoor Xperience',           r: 'Entretenimiento · Racing',          cat: 'otros',       url: 'https://indoorxperience.com/' },
  { img: 'port-lga.webp',               n: 'Legal Group Abogados',       r: 'Servicios · Landings por área',     cat: 'servicios',   url: 'https://lga-beta.vercel.app/' },
  { img: 'port-uantu-turismo.webp',     n: 'Uantu Turismo',              r: 'Turismo · Agencia',                 cat: 'turismo',     url: 'https://uantuturismo.com.ar/' },
  { img: 'port-claudio-benitez.webp',   n: 'Claudio Benítez Entertainment', r: 'Espectáculos · Producción y booking', cat: 'servicios', url: 'https://claudiobenitez.com.ar/' },
  { img: 'port-barba.webp',             n: 'Grupo Barba',                r: 'Distribución · One-page',           cat: 'otros',       url: 'https://grupobarba.com.ar/' },
  { img: 'port-learngroup.webp',        n: 'Learn Group App',            r: 'Educación · Escuela online de IA',  cat: 'educacion',   url: 'https://learngroupapp.com/', una: true },
  { img: 'port-einar.webp',             n: 'Einar CNC',                  r: 'Industria · CNC',                   cat: 'industria',   url: 'https://einarcnc.com.ar/' },
  { img: 'port-manos-expertas.webp',   n: 'Manos Expertas',             r: 'Servicios · Electricista 24 hs',    cat: 'servicios',   url: 'https://manosexpertas.com.ar/' },
  { img: 'port-place-vendome.webp',     n: 'Place Vendôme',              r: 'Inmobiliaria · Desarrollo premium', cat: 'otros',       url: 'https://placevendome.com.ar/' },
  { img: 'port-tiendanube-barba.webp',  n: 'Tienda Nube Grupo Barba',    r: 'E-commerce · Tienda Nube',          cat: 'ecommerce',   url: 'https://distribuidoragrupobarba.mitiendanube.com/' },
  { img: 'port-physiomove.webp',        n: 'PhysioMove',                 r: 'Salud · Kinesiología deportiva',    cat: 'servicios',   url: 'https://www.physiomove.com.ar/' },
  { img: 'port-el-sol.webp',            n: 'El Sol Panadería',           r: 'Gastronomía · Panadería',           cat: 'gastronomia', url: 'https://elsolpanaderiayconfiteria.com.ar/' },
  { img: 'port-tr3.webp',               n: 'TR3 Viajes y Turismo',       r: 'Turismo · Hotelería',               cat: 'turismo',     url: 'https://www.tr3viajesyturismo.com/' },
  { img: 'port-aldetallemotos.webp',    n: 'Al Detalle Motos',           r: 'Motos · Catálogo de accesorios',    cat: 'ecommerce',   url: 'https://aldetallemotos.vercel.app/' },
  { img: 'port-digital-crams.webp',     n: 'Digital CRAMS',              r: 'Tecnología · Catálogo',             cat: 'tecnologia',  url: 'https://dcrams.com.ar/' },
  { img: 'port-thenosis.webp',          n: 'Thenosis',                   r: 'Servicios · Consultoría cross-border', cat: 'servicios', url: 'https://www.thenosis.com/' },
  { img: 'port-tecnico-clima.webp',     n: 'Técnico Clima',              r: 'Servicios · Gas y plomería',        cat: 'servicios',   url: 'https://tecnicoclima.com.ar/' },
  { img: 'port-si-jolie.webp',          n: 'Si Jolie',                   r: 'Educación · Instituto',             cat: 'educacion',   url: 'https://sijolie.com.ar/' },
  { img: 'port-variedad-online.webp',   n: 'Variedad Online',            r: 'E-commerce · Tienda',               cat: 'ecommerce',   url: 'https://variedadonline.com.ar/' },
  { img: 'port-magicdoor.webp',         n: 'Magic Door',                 r: 'Servicios · Eventos para empresas', cat: 'servicios',   url: 'https://www.magicdoor.com.ar/' },
  { img: 'port-evelyn.webp',            n: 'Evelyn Orozco',              r: 'Portfolio · Arte visual',           cat: 'otros',       url: 'https://evvyart.com.ar/' },
  { img: 'port-alimentar-trabajo.webp', n: 'Alimentar Trabajo',          r: 'Servicios · Consultoría',           cat: 'servicios',   url: 'https://alimentartrabajo.com.ar/' },
  { img: 'port-adequate.webp',          n: 'Adequate',                   r: 'Inmobiliaria · Landing page',       cat: 'otros',       url: 'https://adequate.lat/' },
  { img: 'port-la-perla.webp',          n: 'La Perla Destapaciones',     r: 'Servicios · Plomería y gas 24 hs',  cat: 'servicios',   url: 'https://laperladestapaciones.com.ar/' },
  { img: 'port-federestivo.webp',       n: 'Fede Restivo',               r: 'Fitness · Entrenamiento',           cat: 'otros',       url: 'https://federestivo.com/' },
  { img: 'port-elite.webp',             n: 'Elite Movil Accesorios',     r: 'E-commerce · Accesorios celular',   cat: 'ecommerce',   url: 'https://elitemovil.com.ar/' },
  { img: 'port-destapaciones-hoy.webp', n: 'Destapaciones HOY',          r: 'Servicios · Destapaciones 24 hs',   cat: 'servicios',   url: 'https://destapacioneshoy.com.ar/' },
  { img: 'port-jorgeribak.webp',        n: 'Jorge Ribak',                r: 'Magia · One-page',                  cat: 'otros',       url: 'https://jorgeribak.com.ar/' },
  { img: 'port-drager.webp',            n: 'Drager Solutions',           r: 'Tecnología · Leads B2B',            cat: 'tecnologia',  url: 'https://dragersolutions.com.ar/' },
  { img: 'port-vita.webp',              n: 'Consultora Vita',            r: 'Servicios · Consultoría',           cat: 'servicios',   url: 'https://consultoravita.com.ar/' },
  { img: 'port-arsak.webp',             n: 'Arsak SRL',                  r: 'Industria · B2B',                   cat: 'industria',   url: 'https://arsak.com.ar/' },
  { img: 'port-eduardo-luraschi.webp',  n: 'Eduardo Luraschi',           r: 'Educación · Capacitación',          cat: 'educacion',   url: 'https://eduardoluraschi.com.ar/' },
  { img: 'port-luxor-transfers.webp',   n: 'Luxor Transfers',            r: 'Turismo · Transfers',               cat: 'turismo',     url: 'https://luxortransfers.com.ar/' }
];

const clave   = (p) => p.img.replace(/^port-|\.webp$/g, '');
const detalle = (p) => p.r.split(' · ').pop();
/* "Servicios, estudio jurídico", pero sin tocar nombres propios (Pilates Reformer) */
const rubroYDetalle = (p) => {
  const d = detalle(p);
  return RUBROS[p.cat] + ', ' + (/\s[A-ZÁÉÍÓÚ]/.test(d) || /^[A-Z]{2}/.test(d) ? d : d[0].toLowerCase() + d.slice(1));
};
const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* ═══ GRILLA ═════════════════════════════════════════════════════════════ */
const pf = $('#pf');
pf.innerHTML = PROYECTOS.map((p, i) => {
  const f = (t) => `trabajos/pila/${clave(p)}-${t}.webp`;
  const img = (cls, t, w, h, alt = '') => `<img class="${cls}" src="${f(t)}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
  return `<a class="p${p.d ? ' es-dest' : ''}" href="${p.url}" target="_blank" rel="noopener" data-i="${i}" data-cat="${p.cat}">
    ${img('p__mini', 'a', 900, 506)}
    <span class="p__h"><b class="p__n">${p.n}</b><span class="p__r">${rubroYDetalle(p)}</span></span>
    <span class="pila">${p.una ? '' : img('c atras', 'b', 900, 506)}${img('c frente', 'a', 900, 506, 'Captura del sitio de ' + p.n)}${p.una ? '' : img('m', 'm', 300, 649)}</span>
    ${p.d ? `<span class="p__d">${p.d}</span>` : ''}<span class="oculto"> (abre el sitio en otra pestaña)</span>
  </a>`;
}).join('');
const cards = [...pf.children];

/* La pila se abre al entrar en pantalla */
if (!QUIETO && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e, n) => {
    if (!e.isIntersecting) return;
    setTimeout(() => e.target.classList.remove('espera'), 80 + n * 60);
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.pila').forEach((p) => { p.classList.add('espera'); io.observe(p); });
}

/* Con el mouse encima, las capturas se van pasando */
if (MOUSE && !QUIETO) cards.forEach((c) => {
  const pila = $('.pila', c), ims = $$('.c', pila);
  if (ims.length < 2) return;
  let t;
  const cambiar = () => ims.forEach((i) => { i.classList.toggle('frente'); i.classList.toggle('atras'); });
  c.addEventListener('mouseenter', () => {
    if (pf.dataset.vista !== 'fotos') return;
    t = setInterval(() => { cambiar(); pila.classList.remove('pasa'); void pila.offsetWidth; pila.classList.add('pasa'); }, 1300);
  });
  c.addEventListener('mouseleave', () => {
    clearInterval(t); pila.classList.remove('pasa');
    if (!ims[1].classList.contains('frente')) cambiar();
  });
});

/* ═══ RUBROS, BUSCADOR Y VISTAS ══════════════════════════════════════════ */
let rubro = '', texto = '';
const conCambio = (f) => (document.startViewTransition && !QUIETO ? document.startViewTransition(f) : f());
const alInicio  = () => { const y = $('#dentro').offsetTop; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' }); };

function filtrar() {
  let n = 0;
  cards.forEach((c, i) => {
    const p = PROYECTOS[i];
    const ok = (!rubro || p.cat === rubro) && (!texto || plano([p.n, p.r, RUBROS[p.cat], clave(p)].join(' ')).includes(texto));
    c.hidden = !ok; n += ok;
  });
  pf.classList.toggle('es-filtro', !!(rubro || texto));
  pf.hidden = !n; $('#nada').hidden = n > 0;
  $('#total').textContent = n; $('#totalTxt').textContent = n === 1 ? 'proyecto' : 'proyectos';
  $('#rubroTxt').textContent = rubro ? RUBROS[rubro].toLowerCase() : 'todos';
  $$('#rubrosIn button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === rubro));
}

$('#rubrosIn').innerHTML = [['', 'Todos'], ...Object.entries(RUBROS)]
  .map(([c, n]) => [c, n, c ? PROYECTOS.filter((p) => p.cat === c).length : PROYECTOS.length]).filter((x) => x[2])
  .map(([c, n, q]) => `<button type="button" data-cat="${c}">${n}<small>${q}</small></button>`).join('');

const abrirRubros = (v) => { $('#rubros').hidden = !v; $('#btnRubro').setAttribute('aria-expanded', v); };
$('#btnRubro').addEventListener('click', () => abrirRubros($('#rubros').hidden));
$('#rubrosIn').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  rubro = b.dataset.cat; abrirRubros(false); alInicio(); conCambio(filtrar);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') abrirRubros(false); });
$('#buscar').addEventListener('input', (e) => { texto = plano(e.target.value.trim()); alInicio(); filtrar(); });
$('#limpiar').addEventListener('click', () => { rubro = texto = ''; $('#buscar').value = ''; conCambio(filtrar); });
$$('.ctl__v button').forEach((b) => b.addEventListener('click', () => conCambio(() => {
  pf.dataset.vista = b.dataset.vista;
  $$('.ctl__v button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  $('#vuela').classList.remove('on'); alInicio();
})));
filtrar();

/* En la lista, la captura sigue al mouse */
if (MOUSE) {
  const vuela = $('#vuela'), [va, vm] = vuela.children;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const mover = () => {
    x += (tx - x) * .16; y += (ty - y) * .16;
    vuela.style.transform = `translate(${x}px,${y}px)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(mover) : 0;
  };
  pf.addEventListener('mousemove', (e) => {
    const c = pf.dataset.vista === 'lista' && e.target.closest('.p');
    if (!c) return;
    tx = Math.min(e.clientX + 40, innerWidth - 450);
    ty = Math.max(90, Math.min(e.clientY - 110, innerHeight - 280));
    const p = PROYECTOS[c.dataset.i];
    if (vuela.dataset.i !== c.dataset.i) {
      vuela.dataset.i = c.dataset.i;
      va.src = `trabajos/pila/${clave(p)}-a.webp`;
      if (p.una) vm.removeAttribute('src'); else vm.src = `trabajos/pila/${clave(p)}-m.webp`;
    }
    if (!vuela.classList.contains('on')) { x = tx; y = ty; vuela.classList.add('on'); }
    raf ||= requestAnimationFrame(mover);
  });
  pf.addEventListener('mouseleave', () => vuela.classList.remove('on'));
}

/* El título de la barra se achica al pegarse arriba */
const barra = () => $('#cab').classList.toggle('es-chica', scrollY > $('#dentro').offsetTop + 30);
addEventListener('scroll', barra, { passive: true });
barra();
$('#year').textContent = new Date().getFullYear();
