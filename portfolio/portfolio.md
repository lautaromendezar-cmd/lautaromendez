# /portfolio

Todos los trabajos publicados. Tokens, tipografía, logotipo, botones y header
salen de `../css/style.css`.

```
index.html       la página
portfolio.css    lo propio
portfolio.js     los datos, la grilla, la lista, los rubros y el buscador
escenas.js       las dos animaciones: el número gigante y la pila del pie
cifras.js        trazos de Archivo 0-9 y "+" (lo genera tools/gen-cifras.py)
matter.min.js    física de la pila (matter-js 0.20, MIT)
trabajos/        port-*.webp: portadas 1600×900, la fuente
trabajos/pila/   lo que muestra la grilla: -a portada, -b interior, -m celular
trabajos/atlas.webp   todas las portadas juntas, en el orden del array
```

## Agregar un proyecto

1. Una línea en `PROYECTOS` (`portfolio.js`), en una sola línea y con este orden:
   `{ img: 'port-NOMBRE.webp', n: 'Cliente', r: 'Rubro · Detalle', cat: 'turismo', url: 'https://…/' },`
2. `node tools/cap-portfolio.mjs https://sitio.com/ port-NOMBRE.webp [espera_ms]`
3. `node tools/gen-pilas.mjs NOMBRE` — interior, celular **y atlas**. Si el
   interior sale vacío: `NOMBRE:1800` baja 1800px.
4. El número de la home, a mano en `../index.html` (`#finN`, el `aria-label` de
   la cinta y los tres «01 / N»). `tools/check.mjs` avisa si no coincide.
5. `node tools/check-portfolio.mjs`

El orden está curado: las webs de oficios 24 hs no quedan pegadas y una web
nueva no va arriba por ser nueva. Con `d: 'una línea'` pasa a destacado (más
grande): van de a tres. `una: true` si sólo hay portada. Si cambia el orden,
correr `gen-pilas.mjs` sin argumentos.

## Decisiones

- **El número muestra la decena**: 50, y «+50» de 51 a 59. Tiene que terminar
  en cero porque se entra por el agujero del cero. La cantidad exacta está en
  la barra. Se compone solo.
- **Lo de atrás del cero es la grilla de verdad**, no una copia: el canvas es
  transparente ahí y `.dentro` sube por debajo con margen negativo.
- **Sin movimiento o sin escenas.js la página queda entera**: la clase `.viva`
  (que activa el zoom) sólo se pone sin reduced-motion y se saca si el script
  no llega.
- **La ficha roja toca el botón de WhatsApp**, no abre la URL: así la miden el
  píxel, GA4 y origen.js.
- **En el teléfono las fichas no se arrastran**: trabaría el scroll.
- El rojo sobre hueso es `--rojo-claro`: `--signal` ahí no llega al contraste.
- Referencia: improvs.com/our-works. Se descartó un proyecto por pantalla.
