# lautaromendez.com.ar

Sitio personal one-page. HTML + CSS + JS vanilla, sin build step y sin `npm install`.
Se sube tal cual a Vercel o Cloudflare Pages y anda.

```
index.html          la página entera
404.html            la sirve Vercel para cualquier ruta que no exista
robots.txt          apunta al sitemap
sitemap.xml         dos URLs, a mano
vercel.json         redirects, trailingSlash, headers de caché y seguridad
css/style.css       una sola hoja, secciones separadas por banner
js/main.js          funciones con nombre llamadas desde init()
js/pixel.js         el píxel de Meta, compartido por las dos páginas
js/origen.js        agrega "(ref: origen)" al mensaje de WhatsApp
assets/hero/        capas/ son las imágenes del hero (video/, parallax/ y vectorial/ archivados)
assets/work/        casos/ son las tres capturas de cada fila de Trabajos; cinta/ las miniaturas
assets/figs.js      figuras del fresco como grilla de puntos (la que viaja por la página)
assets/og.jpg       imagen de Open Graph (1200×630)
assets/arte.js      las dos figuras del hero como grilla de puntos (pie)
assets/favicon.svg
portfolio/          la grilla completa — mismo sistema visual, ver portfolio/portfolio.md
tools/              generadores y chequeos — el sitio NO los necesita
```

Dependencias externas: GSAP 3.15 y Google Fonts, las dos por CDN. Nada más.
El portfolio no usa GSAP: suma matter.js, guardado en su carpeta, para la pila
del pie. Si no llega, esa página queda completa igual.

---

## Falta completar

**1. Revisar el copy de servicios.** Los plazos y los ítems de "qué incluye"
están propuestos, no dictados:

| Servicio | Plazo puesto |
|---|---|
| `/landing` | 7 a 10 días |
| `/institucional` | 3 a 4 semanas |
| `/a-medida` | Según alcance |

**2. El contador de proyectos está escrito a mano en tres lugares** de este
`index.html`: el `#finN` de la cinta, su `aria-label` y el «01 / 50» de cada
fila de Trabajos. La
verdad la tiene el array `PROYECTOS` de `portfolio/portfolio.js`, y
`tools/check.mjs` compara los dos y falla si no coinciden — que es como se
descubrió que acá decía 26 mientras el portfolio ya tenía 34.

---

## Cómo cambiar cosas

**Un trabajo de las filas.** Tres capturas en `assets/work/casos/`
(`nombre-a.webp` 1280×800 la portada, `nombre-b.webp` 960×600 una sección de
adentro, `nombre-m.webp` 420×909 el teléfono) y los textos de su
`<article class="caso">`. Los textos describen lo que el sitio tiene publicado:
ni cifras ni resultados que no estén a la vista.

**El color de una sección.** `data-amb` en la sección elige una paleta de `AMB`
(en `js/main.js`): `noche`, `azul`, `tierra`, `musgo` son oscuras; `hueso` y
`papel`, claras. El texto de cualquier tramo que pueda quedar sobre fondo claro
tiene que usar `var(--ink)` / `var(--ink-2)` / `var(--rule)` y no `--bone` /
`--fog` / `--steel`: si no, queda claro sobre claro.

**La figura de una sección.** `data-fig` nombra una figura de `assets/figs.js`
y `data-fig-pos` dónde va (`izq`, `fila`, `der-abajo`, `der-tenue`). Las figuras
salen de recortes de *La escuela de Atenas* con `tools/gen-figs.py`.

`tools/check.mjs` verifica lo que no se ve mirando: que el preloader salga una
sola vez por sesión, que con `prefers-reduced-motion` el sitio quede completo y
quieto, que el CTA de cada servicio preseleccione el `<select>` y reescriba los
links de WhatsApp, que el scramble arranque recién al entrar en pantalla, que el
texto no quede nunca sin contraste mientras el fondo cambia de color, que no haya scroll horizontal entre
360 y 1920px y que el foco de teclado tenga outline rojo.

El bloque 10 mira la versión de mobile, y ahí lo que importa no es que se vea
lindo —eso se mira— sino el modo de falla que NO se ve mirando: que nada quede
escondido en `opacity: 0` esperando un disparo que nunca llegó, que el reinicio
del contador a cero pase con la celda todavía transparente, y que cruzar los
861px en los dos sentidos no deje restos de la otra versión. Un detalle para el
que vaya a escribir más chequeos ahí: la hoja trae `scroll-behavior: smooth`,
así que todo scroll de prueba va con `behavior: 'instant'` — si no, el chequeo
se pone a medir mientras la página todavía está viajando y falla o pasa según
cómo caiga el redondeo.

```bash
npm i puppeteer-core sharp    # SÓLO para las herramientas, el sitio no usa nada
node tools/check.mjs             # la home — 184 aserciones
node tools/check-portfolio.mjs   # /portfolio
node tools/check-pixel.mjs       # el píxel de Meta — 21 aserciones
```

⚠ En una máquina sin GPU disponible —Chrome headless cayendo a render por
software— la única que falla es **"el pie anima sin comerse los cuadros"**: mide
cuadros por segundo con el canvas de la obra corriendo y da 20-30 en vez de 50.
Es el entorno, no el sitio.

Para sumar una captura al portfolio:

```bash
node tools/cap-portfolio.mjs https://sitio.com/ port-nombre.webp
node tools/gen-pilas.mjs nombre
```

Instalá eso cuando vayas a correr algo de `tools/`, y después borrá
`node_modules/` si querés: el sitio no lo necesita ni para andar ni para
deployarse. `.gitignore` y `.vercelignore` ya lo dejan afuera, junto con
`generaciones/` (15 MB de PNG originales que no tienen por qué viajar).

---

## Si no se ven las animaciones

Antes de tocar código, descartá esto: **Ajustes de Windows → Accesibilidad →
Efectos visuales → Efectos de animación**. Si está apagado, Chrome informa
`prefers-reduced-motion: reduce` y el sitio apaga todo a propósito — preloader,
parallax, scramble y estelas. No es un bug, es el requisito de accesibilidad.

Para confirmarlo, pegá esto en la consola del navegador (F12):

```js
matchMedia('(prefers-reduced-motion: reduce)').matches   // true = está apagado
```

No hace falta subir nada a GitHub ni a Vercel: GSAP viene de un CDN por HTTPS y
funciona igual abriendo el `index.html` desde el disco.

---

## Decisiones que conviene no revertir sin pensarlo

- **El hero mide una pantalla completa** (`100svh`, no `100vh`: en el navegador
  del teléfono `vh` mide con la barra retraída y el CTA queda cortado). Hay un
  breakpoint por ALTURA en 800px para portátiles bajos tipo 1366×768, donde si
  no se achica el titular el botón cae abajo del pliegue.
- **El logotipo son dos estilos al mismo tamaño óptico,** no dos tamaños:
  Archivo liviano + Instrument Serif cursiva. El `1.16em` de `.lock__b` está
  para emparejar las cajas de las dos fuentes, no es un capricho.
- **Todo el display va liviano y de ancho normal** (`--fv-display`, wght 330 /
  wdth 100): el mismo trazo del "Lautaro" del logotipo. El peso lo dan el
  tamaño y el aire, no el grosor.
  ⚠ Esto **contradice a propósito** al brief original, que pedía títulos en
  `wdth` 104–118 y decía que el ancho expandido era parte de la identidad. Se
  probó y se descartó: quedaba gritón y genérico. Si alguna vez hay que
  volver, se cambian las dos variables y listo — no hay `font-variation-settings`
  suelto en ninguna regla.

- **El acento rojo ocupa menos del 5% de la pantalla.** El CTA principal es
  hueso, no rojo. El rojo vive en la baliza del Obelisco, las estelas, el `>`
  de la franja, la línea que se dibuja al pasar por una fila de servicios, la
  barra de progreso y el outline de foco. Si se rellena un bloque grande de
  rojo, se cae el sistema entero.
- **El fondo se funde; la tinta salta.** Entre una sección oscura y una clara
  `--bg` pasa de un color al otro, pero `--ink` no: si se fundiera, a mitad de
  camino texto y fondo serían el mismo gris. Cambia de clara a oscura cuando el
  fondo cruza el gris en el que las dos contrastan igual (luminancia .18).
  `tools/check.mjs` recorre la página y falla si algún texto baja de 3:1.
- **La figura de puntos es una sola.** Vive en `.amb`, una capa pegada a la
  pantalla que además es el fondo de todo lo que sigue al hero; las secciones
  van transparentes encima. Los mismos puntos se rearman como otra figura al
  entrar cada sección con `data-fig`. Se redibuja sólo si algo cambió.
- **La celda del centro es la invitación al portfolio, no un trabajo.** Si
  algún día se pone una foto ahí: probé el caso y medí con varianza del
  laplaciano que Chrome re-rasteriza bien al escalar (renderizado 528 contra
  489 de la captura original a tamaño nativo). O sea que si a 4x se ve blanda,
  la imagen es blanda de origen y hay que cambiarla — tocar el CSS no sirve.
- **El bucle del pie lo prende un `IntersectionObserver`, no ScrollTrigger.**
  Con `end: 'bottom top'` el rango termina cuando el pie sale por arriba, cosa
  que en el último elemento de la página no puede pasar nunca: el trigger
  quedaba inactivo justo mientras el pie estaba a la vista y el canvas no se
  dibujaba jamás. Un rAF permanente por un adorno del final tampoco va — gasta
  batería en cada scroll del sitio.
- **El H1 es el LCP:** texto plano, sin scramble y sin JS que le cambie el
  contenido. Lo único que se le anima es el transform de cada línea.
- **La franja que se scramblea va en monoespaciada.** Con fuente proporcional
  el texto salta de ancho mientras se arma y parece roto.
- **Los servicios son una lista a la izquierda y capturas reales a la
  derecha.** Cada servicio muestra un sitio de ese tipo: la landing entera de
  Adequate, seis páginas de PhysioMove y la tienda de EP Distribuidora (la de Eugenia). El
  crédito de abajo (`.sv__cred`) nombra lo que se ve; si se cambia una captura
  se cambia el crédito.
  1. **Apilado es el estado de reposo.** El CSS deja los tres bloques uno
     abajo del otro, abiertos, y `servicesSlider()` le pone `is-pin` al
     escenario recién cuando pudo montar el pin. Así se lee sin JS, con
     reduced-motion y en mobile.
  2. **Es ScrollTrigger pinneado, no el plugin Observer.** Observer se queda
     con la rueda del mouse; en un one-page eso te deja trabado en la sección.
  3. **Sin snap.** El scroll es del visitante: la landing se recorre, las
     columnas se cruzan y la cortina destapa al siguiente al ritmo de la
     rueda. Nada se mueve solo.
  4. **El texto se abre con `grid-template-rows: 0fr → 1fr`,** por CSS, con
     la clase `is-on`. No hay alturas medidas por JS.
  5. **El movimiento de cada juego de capturas está en `mover()`** y lo usan
     las dos versiones: en compu sobre la timeline del pin, en mobile sobre
     un ScrollTrigger por bloque, con la mitad del recorrido.
  6. **`landing.webp` mide 960×4492.** Es la página entera pegada de a
     pantallas (sin el encabezado fijo repetido). Lleva `loading="lazy"`.

  Sin numeración 01/02/03: son opciones paralelas, no una secuencia.
  ⚠ Esto **contradice al brief a propósito**, que pedía filas tipo spec sheet.
  El contenido mantiene el ADN de spec sheet —título, qué incluye, plazo—.
- **«La idea» lleva el centro del fresco tal cual es,** en gris y dentro de
  un arco (`assets/idea/atenas-centro.webp`). Antes iba una figura de puntos
  y no se entendía qué era: la trama de puntos queda para Trabajos, Preguntas
  y Contacto, donde va de fondo.
- **La escena del hero reacciona al mouse** (`heroVivo` en `js/main.js`,
  WebGL). Por donde pasa, la imagen se corre como si la empujaran, con un
  filo de color RGB, y vuelve sola a su lugar en medio segundo: no queda
  rastro pintado. Quieta, la obra no se mueve. No corre con
  reduced-motion, con ahorro de datos ni abriendo el archivo suelto
  (`file://`): para verlo hace falta un servidor.
- **En reposo lo que se mueve es el título** (`heroTexto`): cada 6 a 9
  segundos una onda lo recorre letra por letra (la Archivo engorda un
  instante). «siete segundos» va en rojo y no entra en la onda: glitchea
  (clase `.gx`: dos copias del texto en franjas, vía `data-t`), al final
  de cada onda y a veces solo. El h1 se parte en letras después de la
  entrada y guarda la frase en `aria-label`.
- **Preloader:** contador gigante de 000 a 100 que sube a los saltos,
  glitchea al llegar y el fondo, que son cinco columnas, sube de a una y
  abre la página. Dura unos 2,4 s y sale una vez por sesión.
- **Hero en el teléfono:** la escena termina arriba del botón de
  WhatsApp (`--sh`), para que no le tape los pies al que escribe.
- **Preguntas entra en una pantalla.** Tres columnas: título, las siete
  preguntas y la respuesta de la elegida (click, foco o pasar el mouse).
  En el teléfono es un acordeón que arranca cerrado. Las respuestas están
  todas en el HTML y en el `FAQPage`; sin JS se ven todas abiertas.
- **En la entrada del hero nada espera quieto.** Las columnas del fondo son
  muy tenues: si entran solas, el primer segundo parece vacío. Por eso el
  bloque con el hombre arranca con ellas y cada paso pisa al anterior; la
  túnica se pinta hasta que el reloj llega a siete.
- **Sin precios.** Filtran mal y la gente pregunta igual.
- **En mobile no hay menú hamburguesa.** El header deja sólo el logo y el CTA
  de WhatsApp: la página es corta y el pie tiene la navegación completa.
