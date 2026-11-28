/* El arroyo de la foto, en movimiento. WebGL sin librerías.
   <div data-agua data-noche data-dia data-mascara data-foco="0.5" data-luz="0|scroll"><img></div>
   Si algo falla (sin WebGL, movimiento reducido, imagen que no carga) queda la <img>. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D noche,dia,masc;
uniform vec2 res;uniform float t,foco,luz,fuerza;uniform vec2 punto;uniform vec3 ondas[6];
vec2 cubrir(vec2 u){
  float rp=res.x/res.y,rf=1.7778;
  if(rp<rf){float w=rp/rf;float x0=clamp(foco-w*.5,0.,1.-w);return vec2(x0+u.x*w,u.y);}
  float h=rf/rp;return vec2(u.x,u.y*h);
}
vec3 foto(vec2 u,float l){return mix(texture2D(noche,u).rgb,texture2D(dia,u).rgb,l);}
void main(){
  vec2 asp=vec2(res.x/res.y,1.),q=v*asp,desvio=vec2(0.);float brillo=0.;
  for(int i=0;i<6;i++){
    float e=t-ondas[i].z;
    if(e>0.&&e<2.6){
      vec2 d=q-ondas[i].xy*asp;float r=length(d)+.0001;
      float a=sin((r-e*.28)*62.)*exp(-pow(abs(r-e*.28)*9.,2.))*(1.-e/2.6);
      desvio+=d/r*a*.011;brillo+=a*.07;
    }
  }
  vec2 u=cubrir(v+desvio);
  float m=texture2D(masc,u).r;
  float l=clamp(luz+fuerza*(1.-smoothstep(.04,.36,length(q-punto*asp))),0.,1.);
  vec2 dir=vec2(-.020,-.024);
  vec2 rizo=vec2(sin(u.y*95.+t*2.1+sin(u.x*40.)),cos(u.x*80.-t*1.7))*.0016;
  float a=fract(t*.22),b=fract(t*.22+.5);
  vec3 c1=foto(u-(dir*(a-.5)+rizo)*m,l),c2=foto(u-(dir*(b-.5)+rizo)*m,l);
  gl_FragColor=vec4(mix(c1,c2,abs(1.-2.*a))+brillo,1.);
}`;
  const cargar = src => new Promise((ok, mal) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src;
  });

  const arrancar = async caja => {
    const d = caja.dataset;
    const imgs = await Promise.all([d.noche, d.dia, d.mascara].map(cargar));
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return;
    const sh = (tipo, src) => {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const lugar = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(lugar);
    gl.vertexAttribPointer(lugar, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    const u = { res: U('res'), t: U('t'), luz: U('luz'), fuerza: U('fuerza'), punto: U('punto'), ondas: U('ondas[0]') };
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    ['noche', 'dia', 'masc'].forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgs[i]);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(U(n), i);
    });
    gl.uniform1f(U('foco'), parseFloat(d.foco || '.5'));

    const ondas = new Float32Array(18).fill(-99);
    const t0 = performance.now();
    const seg = () => (performance.now() - t0) / 1000;
    let turno = 0, px = .5, py = .4, qx = .5, qy = .4, meta = 0, fuerza = 0;
    let ux = 0, uy = 0, ultimo = 0, visto = false, id = 0, perdido = false;
    const onda = (x, y) => { ondas.set([x, y, seg()], turno * 3); turno = (turno + 1) % 6; };
    const pos = e => {
      const r = caja.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    };
    const zona = caja.parentElement;
    zona.addEventListener('pointermove', e => {
      [qx, qy] = pos(e); meta = 1; ultimo = seg();
      if (Math.hypot(e.clientX - ux, e.clientY - uy) > 90) { ux = e.clientX; uy = e.clientY; onda(qx, qy); }
    }, { passive: true });
    zona.addEventListener('pointerdown', e => {
      [qx, qy] = pos(e);
      if (fuerza < .05) { px = qx; py = qy; }
      meta = 1; ultimo = seg(); onda(qx, qy);
    }, { passive: true });

    const medir = () => {
      const k = Math.min(devicePixelRatio || 1, 1.5);
      cv.width = Math.max(1, Math.round(caja.clientWidth * k));
      cv.height = Math.max(1, Math.round(caja.clientHeight * k));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    const cuadro = () => {
      id = 0;
      if (!visto || perdido || document.hidden) return;
      const t = seg();
      if (t - ultimo > 2.2) meta = 0;
      px += (qx - px) * .1; py += (qy - py) * .1; fuerza += (meta - fuerza) * .045;
      let luz = 0;
      if (d.luz === 'scroll') {
        const r = caja.getBoundingClientRect();
        luz = Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / (innerHeight * .65)));
      }
      gl.uniform2f(u.res, cv.width, cv.height);
      gl.uniform1f(u.t, t);
      gl.uniform1f(u.luz, luz);
      gl.uniform1f(u.fuerza, fuerza);
      gl.uniform2f(u.punto, px, py);
      gl.uniform3fv(u.ondas, ondas);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      id = requestAnimationFrame(cuadro);
    };
    const seguir = () => { if (!id) id = requestAnimationFrame(cuadro); };
    cv.addEventListener('webglcontextlost', () => { perdido = true; cv.remove(); });
    caja.appendChild(cv);
    medir();
    new ResizeObserver(medir).observe(caja);
    new IntersectionObserver(es => { visto = es[es.length - 1].isIntersecting; if (visto) seguir(); }).observe(caja);
    document.addEventListener('visibilitychange', seguir);
    caja.classList.add('con-agua');
    // Una onda sola al empezar: muestra que la foto responde
    if (d.luz !== 'scroll') setTimeout(() => {
      if (ultimo) return;
      qx = px = .5; qy = py = .3; meta = 1; ultimo = seg(); onda(.5, .25);
    }, 1500);
  };

  document.querySelectorAll('[data-agua]').forEach(caja => {
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      arrancar(caja).catch(() => {});
    }, { rootMargin: '600px' });
    io.observe(caja);
  });
})();
