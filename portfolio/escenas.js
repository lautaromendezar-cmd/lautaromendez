/* ══════════════════════════════════════════════════════════════════════════
   LAS DOS ESCENAS DE /portfolio, en canvas 2D

   1. El número gigante: capturas corriendo adentro de las cifras. Al bajar
      crece y se entra por el agujero del cero, que es transparente: lo que se
      ve atrás es la grilla de verdad.
      Muestra siempre la decena ("50", y "+50" con 51 a 59) porque tiene que
      terminar en cero para que haya por dónde entrar.
   2. La pila del pie: las portadas caen sobre la firma (matter.js).

   Con reduced-motion no hay zoom ni caída: el número queda quieto y la pila
   ya aparece armada.
   ══════════════════════════════════════════════════════════════════════════ */
(()=>{
const atlas=new Image();atlas.src='trabajos/atlas.webp?v='+PROYECTOS.length;
const lim=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),N=PROYECTOS.length,HUESO='#EDEBE8',hd=$('#hd');
const hayAtlas=()=>atlas.complete&&atlas.naturalWidth>0;
const ficha=(c,i,x,y,w,h)=>hayAtlas()&&c.drawImage(atlas,(i%10)*320,(i/10|0)*180,320,180,x,y,w,h);

/* ── CABECERA ── */
const portal=$('#portal'),cv=$('#cifra'),cx=cv.getContext('2d'),tit=$('.portal__t'),par=$('.portal__p');
const decena=Math.floor(N/10)*10,cifra=(N>decena?'+':'')+decena;$('#cantidad').textContent=(N>decena?'Más de ':'')+decena+' ';
/* junta los trazos sueltos de cifras.js en una sola figura */
function componer(k){const{h,g}=CIFRAS[k],llena=new Path2D();let x=0,o;for(const ch of cifra){const t=g[ch],m=new DOMMatrix([1,0,0,1,x,0]);llena.addPath(new Path2D(t.d),m);
  if(ch==='0'){const hoyo=new Path2D();hoyo.addPath(new Path2D(t.hoyo),m);o={hoyo,caja:[t.caja[0]+x,t.caja[1],t.caja[2]+x,t.caja[3]]}}x+=t.w+26}
  return{w:x-26,h,llena,...o}}
const FIG={ancha:componer('ancha'),alta:componer('alta')};
let W,H,D,C,S0,X0,Y0,Smax,llena,hoyo;
function mide(){D=Math.min(devicePixelRatio||1,1.5);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*D;cv.height=H*D;
  const chico=W<=860;C=FIG[chico?'alta':'ancha'];llena=C.llena;hoyo=C.hoyo;
  const aire=chico?{t:86,b:172}:{t:88,b:Math.min(H*.05,52)+Math.min(W*.082,128)+26},alto=H-aire.t-aire.b,lado=parseFloat(getComputedStyle(tit).left);
  S0=Math.min(alto/C.h,(W-lado*2)/C.w);X0=chico?(W-C.w*S0)/2:W-lado-C.w*S0;Y0=aire.t+(alto-C.h*S0)/2;
  const[a,b,c,d]=C.caja;Smax=Math.max(W/(c-a),H/(d-b))*2.1}
let ultimo=0,vel=0,corr=0,t0=0,clara;
function cabecera(t){
  const y=scrollY,fin=portal.offsetHeight-H,p=QUIETO?0:lim(y/fin);vel+=((y-ultimo)-vel)*.12;ultimo=y;
  const enPie=$('#pie').getBoundingClientRect().top<70,cl=(QUIETO?y<H-80:p<.5)||enPie;hd.classList.toggle('es-oculta',(p>.1&&p<.8)||enPie);if(cl!==clara){clara=cl;hd.classList.toggle('es-clara',cl)}
  const visible=p<1&&y<portal.offsetHeight;cv.style.visibility=visible?'':'hidden';
  if(!visible)return;
  tit.style.transform=`translateY(${-p*H*.1}px)`;tit.style.opacity=par.style.opacity=lim(1-p*3.4);
  if(!t0&&hayAtlas())t0=t;
  corr+=QUIETO?0:.55+Math.abs(vel)*.12;
  const e=p*p*(3-2*p),s=S0*Math.pow(Smax/S0,e),[a,b,c,d]=C.caja,gx=(a+c)/2,gy=(b+d)/2,q=1-Math.pow(1-e,2.4);
  const px=(X0+gx*S0)+(W/2-(X0+gx*S0))*q,py=(Y0+gy*S0)+(H/2-(Y0+gy*S0))*q,ox=px-gx*s,oy=py-gy*s;
  cx.setTransform(D,0,0,D,0,0);cx.globalCompositeOperation='source-over';cx.fillStyle=HUESO;cx.fillRect(0,0,W,H);
  cx.setTransform(D*s,0,0,D*s,D*ox,D*oy);
  cx.save();cx.clip(llena,'evenodd');cx.fillStyle='#0A0B0D';cx.fillRect(0,0,C.w,C.h);
  if(t0){const filas=W<=860?9:6,fh=C.h/filas,fw=fh*16/9,sep=fh*.045,k=Math.ceil(C.w/fw)+2;
    for(let f=0;f<filas;f++){const Y=f*fh;if((Y+fh)*s+oy<0||Y*s+oy>H)continue;
      const ent=QUIETO?1:lim((t-t0-f*110)/1500),fr=Math.pow(1-ent,4),dir=f%2?1:-1,mov=corr*(.75+f%3*.3)*dir+dir*fr*C.w*3.2;
      const base=Math.floor(-mov/fw)-1;
      for(let i=0;i<=k;i++){const n=base+i,X=n*fw+mov;if((X+fw)*s+ox<0||X*s+ox>W)continue;ficha(cx,(((n+f*9)%N)+N)%N,X,Y,fw-sep,fh-sep)}}}
  cx.restore();
  /* quieto, el agujero es del color del fondo (si no, asoma el negro de la
     grilla y parece un parche); se abre al bajar, cuando el texto ya se fue */
  const abre=lim((p-.2)/.12);
  if(abre>0){cx.globalCompositeOperation='destination-out';cx.globalAlpha=abre;cx.fill(hoyo);cx.globalAlpha=1}
  portal.classList.add('lista');
}

/* ── PIE ── */
const pie=$('#pie'),pc=$('#pila'),px=pc.getContext('2d'),{Engine,Bodies,Body,Composite,Constraint,Query}=Matter;
let eng,cuerpos=[],largo=false,visto=false,PW,PH,cw,ch,agarre=null,suelo;
function armaPie(){PW=pie.clientWidth;PH=pie.clientHeight;pc.width=PW*D;pc.height=PH*D;const chico=PW<=860;cw=chico?84:Math.min(128,PW*.08);ch=cw*9/16;
  const fr=$('#firma').getBoundingClientRect(),y=fr.top-pie.getBoundingClientRect().top+fr.height*.06;suelo=y;
  eng=Engine.create({enableSleeping:true});eng.gravity.y=1.15;cuerpos=[];
  const fijo={isStatic:true,friction:.9};Composite.add(eng.world,[Bodies.rectangle(PW/2,y+100,PW*3,200,fijo),Bodies.rectangle(-100,PH/2-2000,200,PH+5000,fijo),Bodies.rectangle(PW+100,PH/2-2000,200,PH+5000,fijo)]);
  const n=chico?18:N;let sem=7;const az=()=>(sem=(sem*16807)%2147483647)/2147483647;
  for(let i=0;i<=n;i++){const tuyo=i===n,w=cw*(tuyo?1.35:1),h=ch*(tuyo?1.35:1);
    const b=Bodies.rectangle(tuyo?PW*(chico?.5:.56):w/2+az()*(PW-w),-h-i*(chico?62:44)-(tuyo?420:0),w,h,{angle:(az()-.5)*1.6,friction:.55,frictionAir:.012,restitution:.28,density:.0012,chamfer:{radius:4},sleepThreshold:50});
    b.w=w;b.h=h;b.i=i;b.tuyo=tuyo;cuerpos.push(b)}
  Composite.add(eng.world,cuerpos);if(largo||QUIETO)for(let i=0;i<700;i++)Engine.update(eng,16.6);dibujaPie()}
let encima=null;
function dibujaPie(){px.setTransform(D,0,0,D,0,0);px.clearRect(0,0,PW,PH);
  for(const b of cuerpos){if(b.position.y<-b.w)continue;const{w,h}=b;px.save();px.translate(b.position.x,b.position.y);px.rotate(b.angle);
    px.shadowColor='rgb(10 11 13/.32)';px.shadowBlur=14*D;px.shadowOffsetY=5*D;px.fillStyle=b.tuyo?'#FF2D46':'#0A0B0D';px.beginPath();px.roundRect(-w/2,-h/2,w,h,5);px.fill();px.shadowColor='transparent';
    if(b.tuyo){px.fillStyle='#fff';px.textAlign='center';px.textBaseline='middle';px.font=`italic ${h*.52}px "Instrument Serif"`;px.fillText('El tuyo',0,-h*.02)}
    else{px.clip();ficha(px,b.i,-w/2,-h/2,w,h);}
    if(b===encima){px.lineWidth=3;px.strokeStyle=b.tuyo?'#0A0B0D':'#FF2D46';px.beginPath();px.roundRect(-w/2,-h/2,w,h,5);px.stroke()}
    px.restore()}}
let ant=0,sucio=true;
function pieAnima(t){const r=pie.getBoundingClientRect(),v=r.top<innerHeight&&r.bottom>0;if(!v){ant=t;return}
  if(!largo&&r.top<innerHeight*.45)largo=true;if(!largo||QUIETO)return;
  let dt=Math.min(t-ant,34);ant=t;Engine.update(eng,dt/2);Engine.update(eng,dt/2);
  if(sucio||cuerpos.some(b=>!b.isSleeping)){dibujaPie();sucio=false}}
const punto=e=>{const r=pc.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
const bajo=p=>Query.point(cuerpos,p).pop()||null;
let p0,movio;
pie.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const p=punto(e);
  if(agarre){agarre.pointA=p;movio||=Math.hypot(p.x-p0.x,p.y-p0.y)>6;cuerpos.forEach(b=>Matter.Sleeping.set(b,false));return}
  const b=e.target===pc?bajo(p):null;if(b!==encima){encima=b;sucio=true;pc.style.cursor=b?'grab':''}});
pc.addEventListener('pointerdown',e=>{const p=punto(e),b=bajo(p);if(!b||e.button)return;p0=p;movio=false;
  if(e.pointerType==='touch'||QUIETO){agarre=null;pc._b=b;return}
  e.preventDefault();pc.setPointerCapture(e.pointerId);pc.style.cursor='grabbing';pc._b=b;cuerpos.forEach(x=>Matter.Sleeping.set(x,false));
  const c=Math.cos(-b.angle),s=Math.sin(-b.angle),dx=p.x-b.position.x,dy=p.y-b.position.y;
  agarre=Constraint.create({pointA:p,bodyB:b,pointB:{x:dx*c-dy*s,y:dx*s+dy*c},stiffness:.12,damping:.1,length:0});agarre.bodyB=b;agarre.angleB=b.angle;agarre.pointB={x:dx,y:dy};Composite.add(eng.world,agarre)});
const suelta=()=>{if(agarre){Composite.remove(eng.world,agarre);agarre=null}pc.style.cursor=''};
pc.addEventListener('pointerup',suelta);pc.addEventListener('pointercancel',()=>{suelta();pc._b=null});
/* un toque sin arrastrar abre ese sitio; la roja abre WhatsApp */
pc.addEventListener('click',()=>{const b=pc._b;pc._b=null;if(!b||movio)return;if(b.tuyo)$('.pie__b').click();/* el botón, no la URL: así lo miden el píxel, GA4 y origen.js */else open(PROYECTOS[b.i].url,'_blank','noopener')});

let anchoAntes=0;const todo=()=>{mide();if(innerWidth!==anchoAntes){anchoAntes=innerWidth;armaPie()}};
const arranca=()=>{todo();addEventListener('resize',todo);new ResizeObserver(()=>{if(pie.clientHeight!==PH){armaPie()}}).observe(pie);
  const ciclo=t=>{cabecera(t);pieAnima(t);requestAnimationFrame(ciclo)};requestAnimationFrame(ciclo)};
/* No espera a las capturas: el número arranca en negro y ellas entran cuando
   llegan. Las fuentes sí mueven el piso de la pila, así que ahí se rearma. */
arranca();
document.fonts.ready.then(()=>{mide();armaPie()});
atlas.addEventListener('load',()=>{sucio=true;dibujaPie()});
})();
