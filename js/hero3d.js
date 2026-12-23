/* =============================================================================
   MJ's Story · Héroe 3D · portada de «Dangerous» (Three.js)
   La portada (ilustración de Mark Ryden, 1991) está separada en 27 piezas con
   volumen propio, más el rostro detrás de la máscara y la fábrica tras la puerta.
   - Cada píxel se empuja sobre el rayo de la cámara: de frente es la portada exacta;
     al moverse, cada cosa está a su distancia real.
   - Ojos: mirada, pupila y párpados sobre la propia pintura (sin sustituirla).
   - Cursor/dedo = cámara + luz + la pieza señalada sale hacia ti · scroll = se baja
     por la fachada y se entra por la puerta de DANGEROUS.
   - Intro: a oscuras solo los ojos; con el primer golpe se enciende el teatro.
   - Respeta prefers-reduced-motion y cae a imagen fija si no hay WebGL.
============================================================================= */
import * as THREE from 'three';

const hero = document.getElementById('inicio');
const canvas = document.getElementById('stage3d');
const albumBtn = document.getElementById('dngAlbum');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 767.98px)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const outExpo = (t) => t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.pow(2, -9 * t);
const outBack = (t) => { t = clamp(t, 0, 1) - 1; return 1 + 2.1 * t * t * t + 1.1 * t * t; };
const BASE = 'assets/3d/dangerous/';
const N = 1080, D = 12;                       // píxeles de la portada · distancia de la cámara a la fachada

const fallback = () => { hero.classList.add('h3d--fallback'); document.getElementById('dngAlbum')?.classList.remove('is-off'); document.documentElement.classList.add('hero-ready'); };
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { fallback(); throw e; }
let dpr = Math.min(devicePixelRatio || 1, phone ? 2 : 1.75);
renderer.setPixelRatio(dpr);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // la pintura se trata en su propio espacio: color idéntico al original
renderer.setClearColor(0x030305, 1);

/* [nombre, profundidad, volumen, pendiente, x, y, ancho, alto, atlasX, atlasY] */
const PIECES = [["pilarL",-0.35,0.28,0,367,567,88,372,482,0],["pilarR",-0.35,0.28,0,632,568,99,355,1106,0],["globo",-1.5,0.55,0,481,780,122,112,1832,802],["bolaL",0.25,0.7,0,97,218,137,138,872,802],["bolaR",0.25,0.7,0,851,212,137,140,210,802],["elefL",0.75,0.22,0,117,106,101,143,3874,0],["elefR",0.75,0.22,0,867,105,103,143,0,802],["chimpance",0.75,0.42,0,449,19,190,140,488,802],["puttiL",0.7,0.28,0,96,270,143,112,2080,802],["puttiR",0.7,0.28,0,839,279,160,102,3192,802],["rey",1,0.5,0,65,343,189,332,1308,0],["reina",1,0.5,0,814,371,200,324,1690,0],["burbuja",1.15,0.6,0,947,590,112,118,1412,802],["pavo",0.55,0.3,0,467,352,129,132,1150,802],["cabra",0.75,0.42,0,392,357,148,186,2934,0],["bufalo",0.7,0.35,0,353,433,94,116,1640,802],["elefante",1.15,0.55,0,541,367,139,202,2652,0],["abeja",1.35,0.3,0,625,388,144,181,3234,0],["pajaro",1.05,0.35,0,332,481,118,92,3516,802],["manati",1.35,0.5,0,417,463,126,112,2370,802],["medallon",1.6,0.4,0,461,439,172,159,3526,0],["letras",0.35,0,0,431,572,227,89,0,1092],["pista",0,0.05,1,402,837,277,243,2094,0],["boteL",1.6,0.4,0,0,977,135,103,2918,802],["boteR",1.6,0.4,0,936,973,144,107,2626,802],["barnum",2,0.7,0,625,722,220,358,662,0],["mano",2.2,0.6,0,234,681,239,399,0,0]];
const ATLAS = [4096, 1272];

/* ------------------------------------------------------------ Texturas */
const loadTex = async (file, { mip = true } = {}) => {
  const r = await fetch(BASE + file); if (!r.ok) throw new Error(file);
  const bmp = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const t = new THREE.Texture(bmp);
  t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = mip ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1; t.needsUpdate = true;
  return t;
};
let T;
try {
  const [atlas, atlasM, front, frontM, factory, face, iris] = await Promise.all([
    loadTex('atlas.webp'), loadTex('atlas-m.webp', { mip: false }), loadTex('fachada.webp'), loadTex('fachada-m.webp', { mip: false }),
    loadTex('fabrica.webp'), loadTex('rostro.webp'), loadTex('iris.webp')]);
  T = { atlas, atlasM, front, frontM, factory, face, iris };
  T.front.wrapS = T.front.wrapT = THREE.MirroredRepeatWrapping;
} catch (e) { fallback(); throw e; }

/* ------------------------------------------------------------ Uniformes comunes */
const U = {
  uTime: { value: 0 }, uHome: { value: new THREE.Vector3(0, 0, D) }, uLight: { value: new THREE.Vector3(0, 2, 2.4) },
  uLightK: { value: 0 }, uLit: { value: 0 }, uFlash: { value: 0 }, uBeat: { value: 0 }, uFade: { value: 1 }, uFaceLit: { value: 0 },
};

const VERT_COMMON = /* glsl */`
  uniform vec3 uHome; uniform float uTime;
  varying vec2 vPx; varying vec3 vW; varying float vDist;
  // empuja el punto de la portada sobre el rayo que sale de la cámara de reposo
  vec3 along(vec2 px, float d){ vec3 P=vec3((px.x-540.)/100.,(540.-px.y)/100.,0.); return uHome+(P-uHome)*((${D.toFixed(1)}-d)/${D.toFixed(1)}); }`;

const FRAG_COMMON = /* glsl */`
  precision highp float;
  uniform vec3 uLight; uniform float uLightK,uLit,uFlash,uBeat,uFade,uTime;
  varying vec2 vPx; varying vec3 vW; varying float vDist;
  float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  // onda de encendido que nace en los ojos
  float litAt(vec2 px){ float r=length((px-vec2(540.,340.))*vec2(1.,.92)); return smoothstep(r-150.,r+60.,uLit*1050.-120.); }
  vec3 light(vec3 tex, vec3 N, vec3 W, float amt){
    vec3 toL=uLight-W; float dist=length(toL); vec3 L=toL/dist; float att=1./(1.+dist*dist*.2);
    float diff=max(dot(N,L),0.);
    vec3 V=normalize(cameraPosition-W), Hh=normalize(L+V);
    float l=lum(tex), gold=smoothstep(.06,.34,tex.r-tex.b)*smoothstep(.16,.6,l);
    float spec=pow(max(dot(N,Hh),0.),mix(18.,46.,gold))*(.12+1.25*gold+.5*smoothstep(.7,1.,l));
    float key=.8+.24*dot(N,normalize(vec3(-.35,.75,.55)))*amt;
    vec3 c=tex*key;
    c+=tex*diff*att*.8*uLightK;
    c+=vec3(1.,.82,.5)*spec*att*.8*uLightK*amt;
    return c;
  }
  vec3 finish(vec3 c, vec2 px, vec3 tex){
    float lit=litAt(px);
    vec3 dark=tex*vec3(.02,.022,.035);
    c=mix(dark,c,lit);
    c*=1.+uBeat*.16+uFlash*.75;
    vec3 hi=max(c-.72,0.); c=min(c,.72)+.28*(1.-exp(-hi/.34));          // hombro suave: los blancos no se queman
    return c*uFade;
  }`;

/* ------------------------------------------------------------ Mallas */
const grid = (x0, y0, w, h, step) => {
  const nx = Math.max(2, Math.ceil(w / step)), ny = Math.max(2, Math.ceil(h / step));
  const pos = new Float32Array((nx + 1) * (ny + 1) * 3), idx = new Uint32Array(nx * ny * 6);
  let k = 0; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { pos[k++] = x0 + w * i / nx; pos[k++] = y0 + h * j / ny; pos[k++] = 0; }
  k = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
};
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.12, 80);
const add = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
const material = (o) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: true, ...o, uniforms: { ...U, ...o.uniforms } });

/* Cielo: noche con estrellas a distintas distancias y bruma cálida que asoma tras el teatro */
add(new THREE.PlaneGeometry(2, 2), material({
  depthWrite: false, depthTest: false,
  vertexShader: `varying vec2 vPx; varying vec3 vW; varying float vDist; varying vec2 vS; void main(){ vS=position.xy; vPx=vec2(540.,120.); vW=vec3(0.); vDist=9.; gl_Position=vec4(position.xy,.9999,1.); }`,
  fragmentShader: FRAG_COMMON + `varying vec2 vS; uniform vec3 uCam; void main(){ vec3 c=mix(vec3(.028,.03,.045),vec3(.006,.006,.01),smoothstep(-.4,1.,vS.y));
    c+=vec3(.16,.08,.03)*exp(-abs(vS.y-.1)*2.4)*.35; gl_FragColor=vec4(finish(c,vPx,c),1.); }`,
}), 0);

/* Fábrica tras la puerta */
const DF = -4.6;
add(grid(330, 535, 425, 530, 60), material({
  uniforms: { uMap: { value: T.factory } },
  vertexShader: VERT_COMMON + `void main(){ vPx=position.xy; vW=along(vPx,${DF.toFixed(2)}); vec4 v=viewMatrix*vec4(vW,1.); vDist=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader: FRAG_COMMON + `uniform sampler2D uMap; void main(){ vec2 uv=(vPx-vec2(330.,535.))/vec2(425.,530.); vec3 t=texture2D(uMap,uv).rgb; 
    float g=.5+.5*sin(uTime*.7+vPx.y*.02); t*=smoothstep(572.,650.,vPx.y); vec3 c=t*(1.05+.12*g)+t*vec3(.25,.4,.7)*.25; float red=smoothstep(.12,.3,t.r-t.b)*step(620.,vPx.x)*step(vPx.y,800.); c+=vec3(.9,.14,.05)*red*(.35+.35*sin(uTime*2.1));
    gl_FragColor=vec4(finish(c,vPx,t),1.); }`,
}), 1);

/* Vapor entre la fábrica y el globo */
const steam = (d, order, k) => add(grid(340, 560, 400, 480, 200), material({
  depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: VERT_COMMON + `void main(){ vPx=position.xy; vW=along(vPx,${d.toFixed(2)}); vec4 v=viewMatrix*vec4(vW,1.); vDist=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader: FRAG_COMMON + `float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
    float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=.5; } return s; }
    void main(){ vec2 p=vPx/70.; float n=fbm(p+vec2(uTime*.05,uTime*.16)+fbm(p*1.3-uTime*.05)); vec2 q=(vPx-vec2(540.,820.))/vec2(170.,210.); float m=smoothstep(1.,.2,length(q))*smoothstep(.42,.85,n)*smoothstep(.4,2.,vDist);
    vec3 c=mix(vec3(.45,.55,.75),vec3(.95,.62,.35),smoothstep(700.,980.,vPx.y)*.4)*m*${k.toFixed(2)}; gl_FragColor=vec4(finish(c,vPx,vec3(0.)),1.); }`,
}), order);
steam(-3.4, 2, 0.42);

/* ------------------------------------------------------------ Rostro: mirada y párpados sobre la pintura original */
const EYES = [
  { c: [448.7, 343.7], r: 18.6, x: [412, 496],
    up: [[412, 349], [418, 346], [420, 343.5], [425, 341.5], [430, 340], [440, 338.5], [450, 338], [460, 338.5], [468, 339.5], [475, 341.5], [480, 344], [485, 347], [489, 350.5], [496, 356]],
    lo: [[412, 349], [418, 346.6], [420, 350], [423, 355], [427, 359], [430, 361.5], [435, 364.5], [440, 366.5], [445, 367.7], [450, 368.3], [455, 368.2], [460, 367.6], [465, 366.5], [470, 365.5], [475, 364], [480, 361.8], [485, 358.6], [489, 354], [496, 357]] },
  { c: [637, 341.7], r: 17.7, x: [598, 676],
    up: [[598, 356], [606, 350], [610, 347], [615, 343], [618, 341.5], [625, 339], [635, 338], [645, 337.3], [655, 338], [660, 339.5], [663, 342], [666, 346], [668, 350], [676, 354]],
    lo: [[598, 357], [606, 351], [608, 354], [612, 356], [617, 357.8], [622, 360], [627, 362], [632, 363.8], [637, 364.7], [642, 365.1], [648, 365], [653, 364], [658, 361.5], [662, 358.5], [665, 355], [668, 350.6], [676, 355]] }];
const curve = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return pts[pts.length - 1][1]; };
const LW = 128, lidData = new Uint16Array(LW * 2 * 4);
EYES.forEach((e, k) => { for (let i = 0; i < LW; i++) {
  const x = lerp(e.x[0], e.x[1], (i + 0.5) / LW); let u = 0, l = 0; for (let s = -2; s <= 2; s++) { u += curve(e.up, x + s * 0.6) / 5; l += curve(e.lo, x + s * 0.6) / 5; }
  const j = (k * LW + i) * 4, edge = smooth(Math.min(x - e.x[0], e.x[1] - x) / 7), h = THREE.DataUtils.toHalfFloat;
  lidData[j] = h(u - 340); lidData[j + 1] = h(Math.max(u, l) - 340); lidData[j + 2] = h(edge); lidData[j + 3] = h(1);
} });
const lidTex = new THREE.DataTexture(lidData, LW, 2, THREE.RGBAFormat, THREE.HalfFloatType); lidTex.minFilter = lidTex.magFilter = THREE.LinearFilter; lidTex.needsUpdate = true;
const eyeU = { uGaze: { value: new THREE.Vector2() }, uBlink: { value: new THREE.Vector2(1, 1) }, uPupil: { value: 0.46 } };
const DFACE = -0.75;
add(grid(330, 250, 422, 170, 5), material({
  uniforms: { uMap: { value: T.face }, uLid: { value: lidTex }, uIris: { value: T.iris }, uFaceLit: U.uFaceLit, ...eyeU },
  vertexShader: VERT_COMMON + `
    float g2(vec2 p, vec2 c, vec2 s){ vec2 q=(p-c)/s; return exp(-dot(q,q)); }
    float relief(vec2 p){ return .62*g2(p,vec2(549.,372.),vec2(34.,80.)) + .34*g2(p,vec2(470.,308.),vec2(70.,20.)) + .34*g2(p,vec2(625.,306.),vec2(62.,20.)) + .2*g2(p,vec2(449.,350.),vec2(30.,17.)) + .2*g2(p,vec2(637.,348.),vec2(29.,16.)) + .25*g2(p,vec2(420.,392.),vec2(50.,24.)) + .25*g2(p,vec2(665.,388.),vec2(46.,24.)) - .5*smoothstep(110.,190.,abs(p.x-545.)); }
    varying vec3 vN;
    void main(){ vPx=position.xy; float e=3.; float h=relief(vPx); vN=normalize(vec3(-(relief(vPx+vec2(e,0.))-relief(vPx-vec2(e,0.)))/(2.*e/100.),(relief(vPx+vec2(0.,e))-relief(vPx-vec2(0.,e)))/(2.*e/100.),1.));
      vW=along(vPx,${DFACE.toFixed(2)}+h); vec4 v=viewMatrix*vec4(vW,1.); vDist=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader: FRAG_COMMON + `
    uniform sampler2D uMap,uLid,uIris; uniform vec2 uGaze,uBlink; uniform float uPupil,uFaceLit; varying vec3 vN;
    vec3 paint(vec2 p){ return texture2D(uMap,(p-vec2(330.,250.))/vec2(422.,170.)).rgb; }
    float rbox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
    vec3 ball(vec2 p, vec2 c, float r, float k, float L, float Lo){
      vec2 g=uGaze*vec2(9.,5.2), q=p-c-g; q.x*=1.+abs(uGaze.x)*.13; q.y*=1.+abs(uGaze.y)*.07;
      float rr=length(q)/r, pr=rr<uPupil?rr*.46/uPupil:.46+(rr-uPupil)*.54/(1.-uPupil);
      vec2 dir=rr>1e-4?q/(rr*r):vec2(0.); vec2 iuv=(dir*pr/1.08*.5+.5); iuv.x=clamp(iuv.x,.01,.99)*.5+k*.5;
      vec3 iris=texture2D(uIris,iuv).rgb; iris*=mix(.5,1.08,smoothstep(-.5,.85,q.y/r)); iris=mix(iris,vec3(.012,.01,.012),smoothstep(uPupil+.03,uPupil-.04,rr));
      float sx=(p.x-c.x)/36.; vec3 scl=mix(vec3(.93,.915,.93),vec3(.70,.64,.70),smoothstep(.35,1.05,abs(sx)));
      scl=mix(scl,vec3(.80,.62,.60),smoothstep(.8,1.12,k<.5?sx:-sx)*.55); scl*=mix(1.,.86,smoothstep(Lo-9.,Lo,p.y));
      scl*=1.-.35*smoothstep(1.25,.98,rr);
      vec3 o=mix(scl,iris,smoothstep(1.03,.955,rr));
      float sh=smoothstep(-.5,9.,p.y-L); o*=mix(.16,1.,sh);
      // reflejos de la pintura: se quedan casi quietos mientras el ojo gira, como en una córnea real
      vec2 hq=p-c-g*.62; float s1=smoothstep(.7,-.7,rbox(hq-vec2(7.6,-1.4),vec2(4.5,3.1),1.7));
      mat2 rot=mat2(.94,.34,-.34,.94); float s2=smoothstep(.6,-.6,rbox(rot*(hq-vec2(-7.6,-1.9)),vec2(1.25,2.9),1.)); float s3=smoothstep(.7,-.6,rbox(rot*(hq-vec2(-11.,-1.)),vec2(1.3,2.5),1.));
      float vis=smoothstep(0.,1.6,p.y-L)*step(rr,1.15); o+=(vec3(.86,.93,.95)*s1*mix(1.,.55,smoothstep(-4.5,3.,hq.y))+vec3(.9)*s2+vec3(.5,.47,.46)*s3)*vis;
      o+=vec3(1.,.95,.9)*.5*smoothstep(1.3,.2,length(hq-vec2(3.,9.5)))*vis;           // chispa húmeda inferior
      o+=vec3(.9,.85,.85)*.35*smoothstep(1.1,.1,abs(p.y-(Lo-1.1)))*smoothstep(.9,.2,abs(sx));
      return o; }
    void main(){
      vec2 p=vPx; vec3 col=paint(p);
      for(int i=0;i<2;i++){ float k=float(i); vec2 xr=i==0?vec2(412.,496.):vec2(598.,676.); vec2 c=i==0?vec2(448.7,343.7):vec2(637.,341.7); float r=i==0?18.6:17.7; float bl=i==0?uBlink.x:uBlink.y;
        float u=(p.x-xr.x)/(xr.y-xr.x); if(u<0.||u>1.||p.y<300.||p.y>378.) continue;
        vec4 e=texture2D(uLid,vec2(u,(k+.5)/2.)); float Up=e.r+340., Lo=e.g+340., w=e.b;
        float open=Lo-Up; float d=(open*bl+clamp(uGaze.y*2.2,-1.2,2.6)*(1.-bl))*w; float L=min(Up+d,Lo+.4);
        d=L-Up; float yc=Up-26., h=10.5; vec2 s=p; float low=Lo-bl*1.2*w;
        if(p.y<L+.3){ float a=L-h; if(p.y>a) s.y=min(p.y-d,Up-1.1); else if(p.y>yc) s.y=yc+(p.y-yc)*(Up-h-yc)/max(1.,a-yc); vec3 lid=paint(s); if(bl>.02&&p.y<a){ float o=1.5*bl; lid=(lid*2.+paint(s+vec2(o,0.))+paint(s-vec2(o,0.))+paint(s+vec2(o*2.,.7))+paint(s-vec2(o*2.,.7)))/6.; }
          float bulge=smoothstep(yc,a,p.y)*bl; lid*=1.+bulge*.35*(1.-smoothstep(a-2.,L,p.y)); col=mix(col,lid,1.); }
        else { s.y=max(p.y,Lo+.9*w); col=paint(s); }
        float in1=smoothstep(L-.55,L+.75,p.y)*smoothstep(low+.55,low-.75,p.y)*smoothstep(.0,.06,open*.02)*step(.5,open);
        if(in1>.001) col=mix(col,ball(p,c,r,k,L,Lo),in1);
      }
      vec3 N=normalize(vN); float g=hash(floor(p*7.)); col*=.985+.03*g;
      vec3 li=light(col,N,vW,.75); float lit=litAt(p);
      float vg=smoothstep(200.,95.,length((p-vec2(545.,345.))*vec2(1.,1.9)));
      vec3 dim=col*vec3(.92,.86,.95)*uFaceLit*mix(.1,1.,vg);
      vec3 o=max(dim,li*lit)*(1.+uBeat*.08+uFlash*.35)*uFade; gl_FragColor=vec4(o,1.); }`,
}), 3);

/* ------------------------------------------------------------ Fachada con relieve */
add(grid(-130, -10, 1340, 1220, phone ? 7 : 5), material({
  uniforms: { uMap: { value: T.front }, uMask: { value: T.frontM } },
  vertexShader: VERT_COMMON + `uniform sampler2D uMask; void main(){ vPx=position.xy; vec2 m=vPx/1080.; m=1.-abs(1.-abs(m)); m=clamp(m,.001,.999); float h=(texture2D(uMask,vec2(m.x,.5+clamp(m.y,.002,.998)*.5)).r-.5)*2.8;
      vW=along(vPx,h); vec4 v=viewMatrix*vec4(vW,1.); vDist=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader: FRAG_COMMON + `uniform sampler2D uMap,uMask; float hh(vec2 m){ return texture2D(uMask,vec2(m.x,.5+clamp(m.y,.002,.998)*.5)).r*2.8; }
    void main(){ vec2 m=vPx/1080.; m=1.-abs(1.-abs(m)); m=clamp(m,.001,.999); float a=smoothstep(.25,.75,texture2D(uMask,vec2(m.x,clamp(m.y,.002,.998)*.5)).r); a*=smoothstep(.2,1.4,vDist); if(a<.06) discard;
      vec3 t=texture2D(uMap,vPx/1080.).rgb; float e=1.6/1080.; vec2 q=vec2(1.2/1080.,0.); vec2 dl=vec2(lum(texture2D(uMap,vPx/1080.+q).rgb)-lum(texture2D(uMap,vPx/1080.-q).rgb),lum(texture2D(uMap,vPx/1080.+q.yx).rgb)-lum(texture2D(uMap,vPx/1080.-q.yx).rgb));
      vec3 N=normalize(vec3(-(hh(m+vec2(e,0.))-hh(m-vec2(e,0.)))*31.-dl.x*1.1,(hh(m+vec2(0.,e))-hh(m-vec2(0.,e)))*31.+dl.y*1.1,1.6));
      vec3 c=light(t,N,vW,1.);
      float out1=smoothstep(-30.,85.,max(max(-vPx.x,vPx.x-1080.),vPx.y-1080.)); c*=1.-.86*out1;
      // faroles encendidos
      float f=0.; f+=exp(-dot(vPx-vec2(92.,292.),vPx-vec2(92.,292.))/520.)+exp(-dot(vPx-vec2(238.,292.),vPx-vec2(238.,292.))/520.)+exp(-dot(vPx-vec2(848.,294.),vPx-vec2(848.,294.))/520.)+exp(-dot(vPx-vec2(991.,295.),vPx-vec2(991.,295.))/520.);
      c+=t*vec3(1.6,.95,.35)*f*(.8+.2*sin(uTime*9.+vPx.x)*sin(uTime*5.3));
      float b=exp(-dot(vPx-vec2(161.,817.),vPx-vec2(161.,817.))/900.)+exp(-dot(vPx-vec2(920.,815.),vPx-vec2(920.,815.))/900.); c+=(t+.05)*vec3(.6,.9,1.)*b*(.7+.35*sin(uTime*1.7+vPx.x));
      gl_FragColor=vec4(finish(c,vPx,t),a); }`,
}), 5);

/* ------------------------------------------------------------ Piezas sueltas */
const ORDER = { globo: 2.5, pilarL: 4, pilarR: 4, letras: 6, pista: 7 };
const pieces = PIECES.map(([n, d, v, slope, x, y, w, h, ax, ay], k) => {
  const own = { uD: { value: d }, uV: { value: v }, uPop: { value: 0 }, uTilt: { value: new THREE.Vector2() }, uOff: { value: new THREE.Vector2() }, uHot: { value: 0 }, uC: { value: new THREE.Vector2(x + w / 2, y + h / 2) } };
  const uv = `vec2 U1=(position.xy-vec2(${x.toFixed(1)},${y.toFixed(1)}))*2.+vec2(${ax.toFixed(1)},${ay.toFixed(1)});`;
  const mat = material({
    uniforms: { uMap: { value: T.atlas }, uMask: { value: T.atlasM }, ...own },
    vertexShader: VERT_COMMON + `uniform sampler2D uMask; uniform float uD,uV,uPop; uniform vec2 uTilt,uOff,uC; varying vec2 vUv;
      void main(){ ${uv} vUv=U1/vec2(${ATLAS[0]}.,${ATLAS[1]}.); vPx=position.xy; float H=texture2D(uMask,vec2(vUv.x,.5+vUv.y*.5)).r*uV; vec2 q=(vPx-uC)/100.;
        float d=uD+H+uPop+q.x*uTilt.x-q.y*uTilt.y; ${slope ? 'float s=clamp((vPx.y-849.)/231.,0.,1.); d=mix(-2.1,1.5,pow(s,.8))+H*.3+uPop*s;' : ''}
        vW=along(vPx+uOff,d); vec4 v=viewMatrix*vec4(vW,1.); vDist=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: FRAG_COMMON + `uniform sampler2D uMap,uMask; uniform float uV,uHot; varying vec2 vUv; float hh(vec2 u){ return texture2D(uMask,vec2(u.x,.5+u.y*.5)).r; }
      void main(){ float a=smoothstep(.3,.7,texture2D(uMask,vec2(vUv.x,vUv.y*.5)).r); a*=smoothstep(.25,1.5,vDist); if(a<.06) discard;
        vec3 t=texture2D(uMap,vUv).rgb; vec2 e=vec2(2.6/${ATLAS[0]}.,2.6/${ATLAS[1]}.); float k=uV*38.;
        vec2 dl=vec2(lum(texture2D(uMap,vUv+vec2(e.x,0.)).rgb)-lum(texture2D(uMap,vUv-vec2(e.x,0.)).rgb),lum(texture2D(uMap,vUv+vec2(0.,e.y)).rgb)-lum(texture2D(uMap,vUv-vec2(0.,e.y)).rgb));
        vec3 N=normalize(vec3(-(hh(vUv+vec2(e.x,0.))-hh(vUv-vec2(e.x,0.)))*k-dl.x*.9,(hh(vUv+vec2(0.,e.y))-hh(vUv-vec2(0.,e.y)))*k+dl.y*.9,1.5));
        vec3 c=light(t,N,vW,1.); c*=1.+uHot*.28; float rim=pow(1.-clamp(N.z,0.,1.),2.); c+=vec3(1.,.72,.38)*rim*uHot*.35;
        ${n === 'letras' ? 'c=t*(1.25+.5*uBeat)+vec3(1.,.42,.12)*lum(t)*(.35+.15*sin(uTime*3.));' : ''}
        gl_FragColor=vec4(finish(c,vPx,t),a); }`,
  });
  const order = ORDER[n] ?? 8 + k; if (!(n in ORDER)) { mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = -900 * k; }
  add(grid(x, y, w, h, phone ? 5 : 3.5), mat, order);
  return { n, d, k, x, y, w, h, u: own, pop: 0, vel: 0, target: 0, hot: 0, seed: k * 1.7, enter: 1, slope };
});

/* ------------------------------------------------------------ Bombillas */
const BULBS = [[312, 344], [315, 369], [325, 392], [336, 409], [349, 425], [365, 438], [382, 449], [773, 339], [766, 366], [757, 390], [745, 408], [734, 423], [718, 438],
  [373, 272], [392, 266], [417, 263], [441, 263], [464, 269], [487, 273], [591, 271], [613, 268], [636, 263], [660, 261], [684, 263], [709, 270], [730, 282],
  [115, 371], [140, 365], [197, 369], [222, 380], [240, 397], [252, 413], [260, 433], [263, 453], [262, 470], [258, 487], [64, 427], [60, 448], [61, 468], [67, 490],
  [848, 386], [869, 370], [900, 362], [935, 360], [969, 371], [991, 390], [1009, 411], [1018, 436], [1020, 462], [1017, 487], [1006, 507], [820, 431], [817, 458], [821, 483], [831, 505], [845, 524]];
{
  const g = new THREE.BufferGeometry(), p = new Float32Array(BULBS.length * 3), s = new Float32Array(BULBS.length);
  BULBS.forEach(([x, y], i) => { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = y < 285 ? 0.55 : 0.22; s[i] = i; });
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aI', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, material({
    depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 }, uSpark: { value: 0 } },
    vertexShader: VERT_COMMON + `attribute float aI; uniform float uPx,uBeat,uLit,uSpark,uFlash; varying float vI;
      float h1(float n){ return fract(sin(n*91.7)*4371.3); }
      void main(){ vPx=position.xy; vW=along(vPx,position.z); vec4 v=viewMatrix*vec4(vW,1.); vDist=-v.z; gl_Position=projectionMatrix*v;
        float r=length(vPx-vec2(540.,340.)); float lit=smoothstep(r-150.,r+60.,uLit*1050.-120.);
        float chase=pow(.5+.5*sin(aI*.9-uTime*3.2),3.); float on=step(h1(aI),uSpark)*(.35+.65*step(.35,fract(sin(floor(uTime*14.)+aI*7.)*43.1)));
        vI=max(lit*(.42+.55*chase+uBeat*.8+uFlash*1.2), on*.75*(1.-lit)); gl_PointSize=uPx*(.62+vI*.4)/vDist; }`,
    fragmentShader: `precision highp float; varying float vI; uniform float uFade; void main(){ float d=length(gl_PointCoord-.5)*2.; float g=exp(-d*d*7.)*.5+exp(-d*d*60.)*.9; gl_FragColor=vec4(vec3(1.,.78,.46)*g*vI*uFade*smoothstep(1.,.7,d),1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 7.5; scene.add(m); scene.userData.bulbs = m.material.uniforms;
}

/* ------------------------------------------------------------ Polvo dorado en todo el volumen */
{
  const n = phone ? 170 : 380, p = new Float32Array(n * 3), s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 15; p[i * 3 + 1] = (Math.random() - 0.5) * 13; p[i * 3 + 2] = -3.5 + Math.random() * 12; s[i * 2] = Math.random(); s[i * 2 + 1] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
  const m = new THREE.Points(g, material({
    depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: scene.userData.bulbs.uPx },
    vertexShader: `attribute vec2 aS; uniform float uTime,uPx,uLit,uBeat; uniform vec3 uLight; varying float vA; void main(){ vec3 q=position; q.y=mod(q.y+6.5+uTime*(.05+.12*aS.x),13.)-6.5; q.x+=sin(uTime*(.2+.3*aS.y)+aS.x*40.)*.35; q.z+=cos(uTime*.23+aS.y*30.)*.3;
      vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float d=-v.z; float near=exp(-dot(q.xy-uLight.xy,q.xy-uLight.xy)*.5); vA=smoothstep(.3,1.6,d)*(.18+.5*pow(.5+.5*sin(uTime*(1.+aS.x*2.)+aS.y*50.),4.)+near*.6)*(.12+.88*uLit); gl_PointSize=min(uPx*(.05+.1*aS.x)/max(d,.4),60.); }`,
    fragmentShader: `precision highp float; varying float vA; uniform float uFade; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.8,.5)*smoothstep(1.,0.,d)*vA*uFade,1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 60; scene.add(m);
}

/* ------------------------------------------------------------ Encuadre: la portada llena la pantalla en cualquier formato */
let W = 1, Hh = 1, home = { x: 0, y: 0 }, portrait = false;
const resize = () => {
  W = canvas.clientWidth || innerWidth; Hh = canvas.clientHeight || innerHeight;
  renderer.setPixelRatio(dpr); renderer.setSize(W, Hh, false);
  const a = W / Hh; portrait = a < 0.95;
  const vh = Math.min(10.3, 11.9 / a);                                  // alto visible en unidades (1 = 100 px de portada)
  camera.aspect = a; camera.fov = 2 * Math.atan(vh / 2 / D) * 180 / Math.PI; camera.updateProjectionMatrix();
  home.y = portrait ? clamp(5.35 - vh / 2, 0, 1.9) : clamp(5.02 - vh / 2, -0.1, 1.95);
  U.uHome.value.set(home.x, home.y, D);
  scene.userData.bulbs.uPx.value = Hh * dpr / vh * D * 0.62;
};
resize(); new ResizeObserver(resize).observe(canvas);

/* ------------------------------------------------------------ Entrada: cursor, dedo e inclinación */
const ptr = { x: 0, y: 0, sx: 0, sy: 0, inside: false, last: -1e9 };
const setPtr = (e) => { const r = canvas.getBoundingClientRect(); ptr.x = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); ptr.y = clamp(1 - (e.clientY - r.top) / r.height * 2, -1, 1); ptr.last = performance.now(); ptr.inside = true; };
addEventListener('pointermove', setPtr, { passive: true });
addEventListener('pointerdown', setPtr, { passive: true });
document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ptr.inside = false; });   // el dedo al levantarse no cuenta como salir
let tiltBase = null;
if (touch && !reduce && !(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission)) addEventListener('deviceorientation', (e) => {
  if (e.gamma == null || performance.now() - ptr.last < 1400) return;
  tiltBase ??= { b: e.beta, g: e.gamma }; tiltBase.b = lerp(tiltBase.b, e.beta, 0.01); tiltBase.g = lerp(tiltBase.g, e.gamma, 0.01);
  ptr.x = clamp((e.gamma - tiltBase.g) / 18, -1, 1); ptr.y = clamp(-(e.beta - tiltBase.b) / 18, -1, 1); ptr.tilt = performance.now();
}, { passive: true });

/* Mapa de piezas para saber cuál señala el cursor */
let idMap = null;
createImageBitmap(await (await fetch(BASE + 'id.png')).blob(), { colorSpaceConversion: 'none' }).then((b) => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; idMap = { w: c.width, h: c.height, d }; }).catch(() => {});
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), tmp = new THREE.Vector3();
const planeAt = (z) => { const o = ray.ray.origin, d = ray.ray.direction, t = (z - o.z) / d.z; return tmp.set(o.x + d.x * t, o.y + d.y * t, z); };
const toPx = (P, d) => { const k = D / (D - d), H = U.uHome.value; return [540 + (H.x + (P.x - H.x) * k) * 100, 540 - (H.y + (P.y - H.y) * k) * 100]; };
const pick = () => {
  if (!idMap) return null;
  for (let i = pieces.length - 1; i >= 0; i--) { const p = pieces[i]; if (p.slope || p.n === 'letras' || p.n.startsWith('pilar')) continue; const [x, y] = toPx(planeAt(p.d + 0.2), p.d + 0.2); if (x < p.x || y < p.y || x > p.x + p.w || y > p.y + p.h) continue; const j = ((y / 2) | 0) * idMap.w + ((x / 2) | 0); if (idMap.d[j * 4] === p.k + 1) return p; }
  return null;
};
let hover = null, blinkAt = 2.5, blink = [1, 1], blinkT = -1, winkEye = -1, sac = { x: 0, y: 0, t: 0 }, gaze = { x: 0, y: 0 };
const doBlink = (eye = -1) => { blinkT = 0; winkEye = eye; };
canvas.addEventListener('click', () => {
  ray.setFromCamera(v2.set(ptr.x, ptr.y), camera); const p = pick();
  if (p) { p.vel += 5.2; return; }
  const [x, y] = toPx(planeAt(-0.6), -0.6); if (x > 360 && x < 725 && y > 275 && y < 395) doBlink(x < 545 ? 0 : 1);
});
canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] }[e.key]; if (k && !(e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); ptr.x = clamp(ptr.x + k[0], -1, 1); ptr.last = performance.now(); ptr.inside = true; } if (e.key === 'Enter') doBlink(1); });

/* ------------------------------------------------------------ Guion de entrada (segundos del corte musical) */
const BEAT0 = 3.18, BEAT = 0.53125, CUT = 11.72, HEE = 12.05;
let phase = 'gate', t0 = 0, music = null, rushed = false, heeDone = false;
const start = (detail = {}) => {
  if (phase !== 'gate') return; phase = 'show'; music = detail.audio || null; rushed = !music; t0 = performance.now() / 1000;
};
document.addEventListener('mj:enter', (e) => start(e.detail));
if (window.MJ_ENTER) start(window.MJ_ENTER);
if (reduce) { phase = 'live'; }

/* ------------------------------------------------------------ Bucle */
let visible = true; new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { rootMargin: '80px' }).observe(hero);
const cam = { x: 0, y: 0, z: 5.2, lx: 0, ly: 0, ready: false };
let last = performance.now(), clock = 0, ft = 16, slow = 0, gateIn = 0, spring = 0;
const scrollP = () => { const r = hero.getBoundingClientRect(), span = r.height - innerHeight; return span > 40 ? clamp(-r.top / span, 0, 1) : 0; };

const frame = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt; U.uTime.value = clock;
  const k = (s) => 1 - Math.exp(-dt * s);
  // calidad adaptativa
  ft = lerp(ft, dt * 1000, 0.05); if (clock > 3 && ft > 24 && dpr > 1) { if (++slow > 45) { dpr = Math.max(1, dpr - 0.25); slow = 0; resize(); } } else slow = 0;

  /* guion */
  let t = 99; if (phase === 'show') { t = music && !music.paused ? music.currentTime : now / 1000 - t0; if (rushed) t += BEAT0 - 0.35; if (t > 13.4 || (rushed && t > 8.4)) phase = 'live'; }
  const gate = phase === 'gate'; if (gate) t = 0;
  gateIn = Math.min(1, gateIn + dt / 1.1);
  const show = gate ? 0 : phase === 'live' ? 1 : smooth((t - BEAT0) / 0.12) * 1;
  U.uLit.value = gate ? 0 : phase === 'live' ? 1.35 : clamp((t - BEAT0) / 1.5, 0, 1) * 1.35;
  const pull = gate ? 0 : phase === 'live' ? 1 : outExpo((t - BEAT0) / 4.6);
  U.uFaceLit.value = lerp(smooth(gateIn) * 0.9, 0.35, pull);
  scene.userData.bulbs.uSpark.value = gate ? 0 : clamp((t - 0.5) / 2.5, 0, 1) * 0.55;
  const inBeat = phase === 'show' && !rushed && t > BEAT0 && t < CUT; let bt = inBeat ? Math.exp(-(((t - BEAT0) % BEAT) / BEAT) * 4.5) : 0;
  const M = window.MJ; if (phase === 'live' && M?.isPlaying?.()) bt = Math.pow(Math.max(0, Math.sin(M.audio.currentTime * Math.PI * 1.9)), 8) * 0.5;
  U.uBeat.value = bt;
  let flash = phase === 'show' ? Math.exp(-Math.max(0, t - BEAT0) * 3.2) * (t > BEAT0 ? 1 : 0) : 0;
  if (phase === 'show' && !rushed && t >= HEE) { if (!heeDone) { heeDone = true; doBlink(1); spring = 1; } flash += Math.exp(-(t - HEE) * 4) * 0.8; }
  U.uFlash.value = flash; spring *= Math.exp(-dt * 3);

  /* cursor suavizado; en reposo la escena respira sola */
  const idle = now - ptr.last > (touch ? 2200 : 5000) && !(ptr.tilt && now - ptr.tilt < 500);
  const ix = idle ? Math.sin(clock * 0.42) * 0.62 : ptr.x, iy = idle ? Math.sin(clock * 0.31 + 1) * 0.4 : ptr.y;
  ptr.sx = lerp(ptr.sx, ix, k(4.2)); ptr.sy = lerp(ptr.sy, iy, k(4.2));

  /* cámara: puerta cerrada → plano general → bajar por la fachada → entrar */
  const p = scrollP(), a = smooth(p / 0.44), b = smooth((p - 0.4) / 0.56), H = U.uHome.value;
  const downY = portrait ? -1.7 : -2.35, eyeY = 1.93;
  H.y = lerp(home.y, lerp(home.y, downY, 0.8), a);                        // el punto de vista de reposo acompaña la bajada: nada se deforma
  const amp = (reduce ? 0 : 1) * (1 - b * 0.82), ax = (portrait ? 0.95 : 1.45) * amp, ay = (portrait ? 0.7 : 0.75) * amp;
  let bx = lerp(0, 0.02, b), by = lerp(lerp(home.y, downY, a), -1.75, b), bz = lerp(lerp(D, D - 1.7, a), -1.1, b * b * (3 - 2 * b));
  const gz = portrait ? 8.6 : 6.4; const gy = eyeY - (portrait ? 0.75 : 0.42);
  bx = lerp(0.03, bx, pull); by = lerp(gy, by, pull); bz = lerp(gz - (phase === 'show' && !rushed ? smooth(t / BEAT0) * 0.9 : 0), bz, pull);
  const tx = bx + ptr.sx * ax * lerp(0.35, 1, pull), ty = by + ptr.sy * ay * lerp(0.35, 1, pull);
  if (!cam.ready) { cam.x = tx; cam.y = ty; cam.z = bz; cam.ready = true; }
  const f = phase === 'show' ? 1 : k(7); cam.x = lerp(cam.x, tx, f); cam.y = lerp(cam.y, ty, f); cam.z = lerp(cam.z, bz, f);
  camera.position.set(cam.x, cam.y, cam.z - spring * 0.35 * Math.sin(spring * 6));
  const pivot = lerp(-0.4, cam.z - 7, b); camera.lookAt(lerp(bx, cam.x, 0.12), lerp(by, cam.y, 0.12) - b * (1 - b) * 0.8, pivot);
  camera.rotateZ(-ptr.sx * 0.012 * amp);
  camera.updateMatrixWorld();
  U.uFade.value = 1 - smooth((p - 0.84) / 0.15);

  /* luz y pieza señalada */
  ray.setFromCamera(v2.set(idle ? ptr.sx : ptr.x, idle ? ptr.sy : ptr.y), camera);
  const lp = planeAt(2.5 - b * 2.5); const L = U.uLight.value; L.x = lerp(L.x, lp.x, k(8)); L.y = lerp(L.y, lp.y, k(8)); L.z = 2.7 - b * 3;
  U.uLightK.value = lerp(U.uLightK.value, gate ? 0.35 : 1, k(3));
  hover = !idle && ptr.inside && pull > 0.6 && p < 0.7 ? pick() : null;
  for (const q of pieces) {
    q.target = q === hover ? 0.75 : 0; q.vel += ((q.target - q.pop) * 90 - q.vel * 9.5) * dt; q.pop += q.vel * dt;
    q.hot = lerp(q.hot, q === hover ? 1 : 0, k(8)); q.u.uHot.value = q.hot;
    const en = phase === 'show' ? outBack((t - BEAT0 - 0.15 - (pieces.length - q.k) * 0.05) / 1.1) : gate ? 0 : 1, s = q.seed, m = reduce ? 0 : 1;
    q.u.uPop.value = q.pop + (en - 1) * (q.slope ? 0.2 : q.d > 0.3 ? q.d * 0.85 : 0.4) + Math.sin(clock * 0.8 + s) * 0.05 * m + bt * 0.14 * (q.d > 0.5 ? 1 : 0);
    q.u.uTilt.value.set(ptr.sx * 0.1 + q.hot * ptr.sx * 0.35 + Math.sin(clock * 0.6 + s) * 0.03 * m, ptr.sy * 0.08 + q.hot * ptr.sy * 0.3);
    // vida propia de algunas piezas (en píxeles de la portada)
    let ox = 0, oy = 0; if (m) {
      if (q.n === 'mano') oy = Math.sin(clock * 0.7) * 2.6; else if (q.n === 'barnum') oy = Math.sin(clock * 0.62 + 2) * 1.8; else if (q.n === 'burbuja') { oy = Math.sin(clock * 0.9) * 4; ox = Math.sin(clock * 0.5) * 2; }
      else if (q.n.startsWith('bote')) { oy = Math.sin(clock * 1.1 + s) * 2.4; ox = Math.sin(clock * 0.55 + s) * 2; } else if (q.n.startsWith('elef') && q.n.length === 5) ox = Math.sin(clock * 0.9 + s) * 1.8; else if (q.n === 'pajaro' || q.n === 'abeja') oy = Math.sin(clock * (q.n === 'abeja' ? 3.1 : 1.6)) * 1.3;
    } q.u.uOff.value.set(ox, oy);
  }

  /* mirada: sigue al cursor respecto a los ojos en pantalla; sola, hace pequeños saltos */
  tmp.set((543 - 540) / 100, (540 - 345) / 100, 0); const H0 = U.uHome.value; tmp.sub(H0).multiplyScalar((D + 0.6) / D).add(H0).project(camera);
  if (idle) { sac.t -= dt; if (sac.t < 0) { sac.t = 0.9 + Math.random() * 2.2; const c = Math.random(); sac.x = c < 0.4 ? 0 : (Math.random() - 0.5) * 1.5; sac.y = c < 0.4 ? 0 : (Math.random() - 0.4) * 0.8; } }
  const wx = idle ? sac.x : clamp((ptr.x - tmp.x) * 1.35, -1, 1), wy = idle ? sac.y : clamp(-(ptr.y - tmp.y) * 1.15, -0.8, 1);
  gaze.x = lerp(gaze.x, wx, k(idle ? 16 : 11)); gaze.y = lerp(gaze.y, wy, k(idle ? 16 : 11)); eyeU.uGaze.value.set(gaze.x, gaze.y);
  const nearEye = Math.exp(-((ptr.x - tmp.x) ** 2 + (ptr.y - tmp.y) ** 2) * 5); eyeU.uPupil.value = lerp(eyeU.uPupil.value, clamp(0.46 + (gate ? 0.1 : 0) + (idle ? 0 : nearEye * 0.06) - flash * 0.12 - bt * 0.04, 0.32, 0.6), k(5));
  blinkAt -= dt; if (blinkAt < 0 && blinkT < 0 && !reduce) { doBlink(); blinkAt = 2.4 + Math.random() * 4; if (Math.random() < 0.18) blinkAt = 0.32; }
  let bl = 0; if (blinkT >= 0) { blinkT += dt; const c = winkEye < 0 ? 0.085 : 0.12, hold = winkEye < 0 ? 0.035 : 0.24, o = 0.19; bl = blinkT < c ? smooth(blinkT / c) : blinkT < c + hold ? 1 : 1 - smooth((blinkT - c - hold) / o); if (blinkT > c + hold + o) { blinkT = -1; bl = 0; } }
  const wake = gate || phase === 'show' ? 1 - smooth((gateIn - 0.35) / 0.65) : 0, dread = reduce ? 0 : 0.05 + 0.03 * Math.sin(clock * 0.5);
  for (let i = 0; i < 2; i++) eyeU.uBlink.value.setComponent(i, window.MJ_HERO?.hold ?? clamp(Math.max(wake, bl * (winkEye < 0 || winkEye === i ? 1 : 0.16), dread), 0, 1));

  albumBtn?.classList.toggle('is-off', p > 0.72 || gate || (phase === 'show' && t < BEAT0 + 2.2));
  document.documentElement.classList.toggle('hero-top', p < 0.04 && scrollY < innerHeight);
  renderer.render(scene, camera);
};
await renderer.compileAsync(scene, camera).catch(() => {});
renderer.render(scene, camera);
hero.classList.add('h3d--ready'); document.documentElement.classList.add('hero-ready');
last = performance.now();
renderer.setAnimationLoop((now) => { if (visible && !document.hidden) frame(now); else last = now; });
// ayuda de pruebas y para otras partes de la web
window.MJ_HERO = { blink: doBlink, hold: null, get phase() { return phase; }, get fps() { return 1000 / ft; }, get hover() { return hover?.n || null; }, get dpr() { return dpr; } };
