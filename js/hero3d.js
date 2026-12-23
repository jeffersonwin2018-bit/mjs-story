/* =============================================================================
   MJ's Story · «La Mirada» · obra 3D original del héroe (Three.js, 100 % procedural)
   - Un ojo-vinilo: iris con surcos de disco, párpados de lentejuelas, pestañas de luz
   - Un coro de ojos pequeños: cada uno parpadea a su ritmo y mira al cursor
   - Interacción: mover = te siguen · clic en el ojo = guiño + Hee-Hee · clic en uno
     pequeño = se sobresalta · arrastrar = girar la obra · con música, late
   - Sin modelos ni texturas externas: no descarga nada además de Three.js
   - Respeta prefers-reduced-motion y cae a imagen fija si no hay WebGL
============================================================================= */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const hero = document.getElementById('inicio');
const canvas = document.getElementById('stage3d');
const loaderEl = document.getElementById('h3dLoader');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 767.98px)').matches;
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const breathe = () => wait(0);                                                       // cede el hilo entre tareas pesadas

// La escena se prepara cuando el telón ya terminó (o detrás del intro): así no congela ninguna animación
for (let i = 0; i < 40; i++) {
  const c = document.getElementById('curtain');
  if (document.getElementById('intro') ? performance.now() > 3200 : !c || getComputedStyle(c).display === 'none') break;
  await wait(100);
}

function fallback() { hero.classList.add('h3d--fallback'); loaderEl?.remove(); }

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { fallback(); throw e; }
let dpr = phone ? Math.min(devicePixelRatio, 1.6) : clamp(devicePixelRatio, 1.35, 1.75);   // en 1x se supermuestrea para bordes limpios
renderer.setPixelRatio(dpr);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const BG = 0x07060a;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.FogExp2(BG, 0.05);
// Entorno de estudio propio: tres cajas de luz (cálida, rosa, azul) sobre negro
{
  const W = 128, H = 64, d = new Float32Array(W * H * 4);
  const box = (u, v, cu, cv, su, sv) => { let du = Math.abs(u - cu); du = Math.min(du, 1 - du); return Math.exp(-Math.pow(du / su, 6) - Math.pow(Math.abs(v - cv) / sv, 6)); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, i = (y * W + x) * 4, a = box(u, v, 0.32, 0.77, 0.1, 0.09) * 11, b = box(u, v, 0.02, 0.55, 0.05, 0.2) * 6, c = box(u, v, 0.55, 0.58, 0.05, 0.2) * 6, k = 0.1 + v * 0.22;
    d[i] = k + a + b + c * 0.25; d[i + 1] = k * 0.85 + a * 0.92 + b * 0.25 + c * 0.4; d[i + 2] = k * 1.25 + a * 0.8 + b * 0.5 + c; d[i + 3] = 1;
  }
  const eq = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); eq.mapping = THREE.EquirectangularReflectionMapping; eq.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromEquirectangular(eq).texture; pmrem.dispose(); eq.dispose();
}
await breathe();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
let DIST = 9;

/* ---------- Luces ---------- */
scene.add(new THREE.AmbientLight(0x2a2440, 0.7));
const key = new THREE.SpotLight(0xfff0d8, 80, 24, Math.PI / 6, 0.7, 1.7);
key.position.set(1.5, 5, 6); scene.add(key, key.target);
const rimA = new THREE.PointLight(0xff2e63, 40, 12, 1.7); rimA.position.set(-3.2, 0.6, 1.2);
const rimB = new THREE.PointLight(0x5b7cff, 40, 12, 1.7); rimB.position.set(3.2, 1.2, 0.8);
scene.add(rimA, rimB);

/* ---------- Texturas dibujadas en canvas ---------- */
const MAXA = renderer.capabilities.getMaxAnisotropy();
function tex(size, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXA; return t;
}
// Iris: fibras radiales + (en el principal) surcos de vinilo y etiqueta dorada
function irisTex(size, [inner, mid, outer], vinyl) {
  return tex(size, (g, s) => {
    const R = s / 2; g.translate(R, R);
    const gr = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
    gr.addColorStop(0, inner); gr.addColorStop(0.5, mid); gr.addColorStop(0.88, outer); gr.addColorStop(1, '#050308');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    g.globalCompositeOperation = 'overlay';
    for (let i = 0; i < 420; i++) {
      const a = Math.random() * TAU, r0 = R * rnd(0.3, 0.5), r1 = R * rnd(0.6, 0.95);
      g.strokeStyle = Math.random() > 0.45 ? `rgba(255,240,255,${rnd(0.1, 0.5)})` : `rgba(0,0,20,${rnd(0.2, 0.6)})`;
      g.lineWidth = s * rnd(0.0012, 0.005);
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      g.quadraticCurveTo(Math.cos(a + 0.04) * (r0 + r1) / 2, Math.sin(a + 0.04) * (r0 + r1) / 2, Math.cos(a + rnd(-0.05, 0.05)) * r1, Math.sin(a) * r1); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    if (!vinyl) return;
    for (let r = R * 0.56; r < R * 0.95; r += s * 0.0062) {
      const gap = [0.67, 0.79].some((k) => Math.abs(r / R - k) < 0.009);
      g.strokeStyle = gap ? 'rgba(255,220,160,.55)' : `rgba(6,2,16,${rnd(0.35, 0.7)})`; g.lineWidth = s * 0.0026;
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    }
    const lab = g.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 0.54);
    lab.addColorStop(0, '#5a3206'); lab.addColorStop(0.45, '#f1c45c'); lab.addColorStop(1, '#a8660f');
    g.fillStyle = lab; g.beginPath(); g.arc(0, 0, R * 0.53, 0, TAU); g.fill();
    // Estrellas y marcas: hacen visible el giro del disco
    g.fillStyle = '#2c0a24';
    for (let k = 0; k < 8; k++) {
      g.save(); g.rotate((k / 8) * TAU); g.translate(0, -R * 0.445); g.beginPath();
      const q = k % 2 ? 0.018 : 0.036;
      for (let j = 0; j < 10; j++) { const rr = s * (j % 2 ? q * 0.4 : q) * 0.8, a = (j / 10) * TAU - Math.PI / 2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      g.fill(); g.restore();
    }
    g.strokeStyle = '#ffe9b0'; g.lineWidth = s * 0.004; g.beginPath(); g.arc(0, 0, R * 0.53, 0, TAU); g.stroke();
  });
}
const scleraTex = tex(1024, (g, s) => {
  const R = s / 2, gr = g.createRadialGradient(R, R, R * 0.35, R, R, R);
  gr.addColorStop(0, '#f6f1ee'); gr.addColorStop(0.62, '#e6dbe0'); gr.addColorStop(0.88, '#b58ca6'); gr.addColorStop(1, '#5c3a5c');
  g.fillStyle = gr; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    let a = Math.random() * TAU, r = R * 0.98; g.strokeStyle = `rgba(170,40,80,${rnd(0.12, 0.32)})`; g.lineWidth = rnd(0.8, 2.6);
    g.beginPath(); g.moveTo(R + Math.cos(a) * r, R + Math.sin(a) * r);
    while (r > R * rnd(0.6, 0.72)) { r -= R * 0.03; a += rnd(-0.035, 0.035); g.lineTo(R + Math.cos(a) * r, R + Math.sin(a) * r); }
    g.stroke();
  }
});
const grooveBump = tex(1024, (g, s) => {
  g.fillStyle = '#888'; g.fillRect(0, 0, s, s);
  for (let r = s * 0.1; r < s * 0.5; r += 2.6) { const v = 60 + Math.random() * 150 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.3; g.beginPath(); g.arc(s / 2, s / 2, r, 0, TAU); g.stroke(); }
}, false);
const sprite = tex(64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(0.3, 'rgba(255,225,235,.5)'); r.addColorStop(1, 'rgba(255,220,240,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});

/* ---------- Geometrías comunes (radio 1; mirando a +Z) ---------- */
function planarUV(geo, r) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const k = p.getZ(i) < 0 ? 0.999 / Math.max(1e-4, Math.hypot(p.getX(i), p.getY(i)) / r) : 1;
    uv.setXY(i, 0.5 + (p.getX(i) * k) / r / 2, 0.5 + (p.getY(i) * k) / r / 2);
  }
  return geo;
}
const cap = (r, ang, seg = 64) => { const g = new THREE.SphereGeometry(r, seg, 20, 0, TAU, 0, ang); g.rotateX(Math.PI / 2); return planarUV(g, r * Math.sin(ang)); };
const G = {
  ball: planarUV(new THREE.SphereGeometry(1, 64, 48), 1),
  iris: cap(1.004, 0.56), pupil: cap(1.009, 0.17, 40),
  cornea: (() => { const g = new THREE.SphereGeometry(0.74, 48, 20, 0, TAU, 0, 0.92); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.355); return g; })(),
  lid: new THREE.SphereGeometry(1.12, 56, 20, 0, TAU, 0, Math.PI / 2),
  rim: (() => { const g = new THREE.TorusGeometry(1.12, 0.032, 10, 72, Math.PI); g.rotateX(Math.PI / 2); return g; })(),
};
const scleraMat = new THREE.MeshPhysicalMaterial({ map: scleraTex, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.45 });
const pupilMat = new THREE.MeshBasicMaterial({ color: 0x010002 });
// Córnea: negra y aditiva → solo suma reflejos (cristal húmedo sin coste de transmisión)
const corneaMat = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.75 });

/* ---------- Clase Ojo: mirada, sacádicos y parpadeo propios ---------- */
class Eye {
  constructor({ iris, lidMat, rimMat, glow = 0.5, open = 0.62 }) {
    this.root = new THREE.Group(); this.gaze = new THREE.Group(); this.root.add(this.gaze);
    this.irisMat = new THREE.MeshStandardMaterial({ map: iris, emissiveMap: iris, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.35, metalness: 0.2 });
    this.iris = new THREE.Mesh(G.iris, this.irisMat); this.pupil = new THREE.Mesh(G.pupil, pupilMat);
    this.gaze.add(new THREE.Mesh(G.ball, scleraMat), this.iris, this.pupil, new THREE.Mesh(G.cornea, corneaMat));
    this.up = new THREE.Group(); this.low = new THREE.Group();
    this.up.add(new THREE.Mesh(G.lid, lidMat), new THREE.Mesh(G.rim, rimMat));
    this.low.add(new THREE.Mesh(G.lid, lidMat), new THREE.Mesh(G.rim, rimMat)); this.low.children.forEach((m) => { m.rotation.z = Math.PI; });
    this.root.add(this.up, this.low);
    this.open = open; this.cur = 0; this.wake = 0; this.blinkT = 9; this.blinkDur = 0.26; this.next = rnd(1.5, 5);
    this.yaw = 0; this.pitch = 0; this.jx = 0; this.jy = 0; this.jn = 0; this.wide = 0; this.world = new THREE.Vector3();
  }
  blink(dur = 0.26) { this.blinkT = 0; this.blinkDur = dur; }
  update(dt, t, target, speed) {
    this.root.getWorldPosition(this.world);
    // Mirada: hacia el objetivo, en el espacio local del ojo
    const l = this.root.worldToLocal(Eye.tmp.copy(target));
    if (!reduce && t > this.jn) { this.jn = t + rnd(0.5, 2.4); this.jx = rnd(-0.05, 0.05); this.jy = rnd(-0.035, 0.035); }
    const ty = clamp(Math.atan2(l.x, Math.max(0.2, l.z)), -0.62, 0.62) + this.jx, tp = clamp(-Math.atan2(l.y, Math.hypot(l.x, Math.max(0.2, l.z))), -0.42, 0.42) + this.jy;
    const k = 1 - Math.exp(-dt * speed); this.yaw += (ty - this.yaw) * k; this.pitch += (tp - this.pitch) * k;
    this.gaze.rotation.set(this.pitch, this.yaw, 0);
    // Parpadeo: cierra rápido, abre despacio; a veces doble
    if (!reduce) { this.next -= dt; if (this.next < 0) { this.blink(); this.next = Math.random() < 0.18 ? 0.34 : rnd(2.2, 6.5); } }
    this.blinkT += dt; const b = this.blinkT / this.blinkDur;
    const shut = b < 0.35 ? smooth(b / 0.35) : b < 0.45 ? 1 : 1 - smooth((b - 0.45) / 0.55);
    this.wide *= Math.exp(-dt * 2.2);
    const o = (this.open + this.wide * 0.3) * smooth(this.wake) * (1 - clamp(shut, 0, 1));
    this.cur += (o - this.cur) * (1 - Math.exp(-dt * 45));
    this.up.rotation.x = -clamp(this.cur - this.pitch * 0.38 * Math.min(1, this.cur * 3), 0, 1.25);
    this.low.rotation.x = clamp(this.cur * 0.72 + this.pitch * 0.25 * Math.min(1, this.cur * 3), 0, 1);
  }
}
Eye.tmp = new THREE.Vector3();

await breathe();

/* ---------- La obra ---------- */
const art = new THREE.Group(); scene.add(art);
const silver = new THREE.MeshStandardMaterial({ color: 0xe8e6f2, metalness: 1, roughness: 0.3, envMapIntensity: 0.75 });
const gold = new THREE.MeshStandardMaterial({ color: 0xe0b354, metalness: 1, roughness: 0.24, envMapIntensity: 1.2 });
const velvet = new THREE.MeshPhysicalMaterial({ color: 0x2a0826, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color(0xff4f8f), sheenRoughness: 0.4 });

// Ojo principal
const main = new Eye({ iris: irisTex(phone ? 768 : 1024, ['#ffcf6b', '#e0327e', '#3a1a9a'], true), lidMat: velvet, rimMat: silver, glow: 0.42, open: 0.66 });
main.root.scale.setScalar(1.02); art.add(main.root);

// Lentejuelas de los párpados: cada una con su inclinación, así destellan al parpadear
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color();
const seqGeo = new THREE.CircleGeometry(0.05, 10);
const seqMat = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.2, side: THREE.DoubleSide, envMapIntensity: 1.15 });
function sequins(sign) {
  const list = [];
  for (let row = 0; row < 19; row++) {
    const lat = 0.045 + row * 0.078, n = Math.max(3, Math.round((TAU * Math.cos(lat)) / 0.086));
    for (let i = 0; i < n; i++) { const a = ((i + (row % 2) / 2) / n) * TAU; if (Math.sin(a) > -0.35) list.push([lat, a]); }
  }
  const im = new THREE.InstancedMesh(seqGeo, seqMat, list.length);
  const A = new THREE.Color(0xff9ab8), B = new THREE.Color(0xd3144f), D = new THREE.Color(0x4a22c4);
  list.forEach(([lat, a], i) => {
    N.set(Math.cos(lat) * Math.cos(a), sign * Math.sin(lat), Math.cos(lat) * Math.sin(a));
    V.copy(N).multiplyScalar(1.135);
    N.x += rnd(-0.16, 0.16); N.y += rnd(-0.16, 0.16) + 0.12; N.z += rnd(-0.1, 0.1);
    Q.setFromUnitVectors(Z, N.normalize()); M.compose(V, Q, S.setScalar(rnd(0.88, 1.08))); im.setMatrixAt(i, M);
    const k = lat / 1.45; C.copy(A).lerp(B, clamp(k * 5, 0, 1)); if (k > 0.2) C.lerp(D, clamp((k - 0.2) * 1.7, 0, 1));
    im.setColorAt(i, C.offsetHSL(rnd(-0.015, 0.015), 0, rnd(-0.06, 0.06)));
  });
  return im;
}
main.up.add(sequins(1)); main.low.add(sequins(-1));

// Pestañas de luz: ecualizador radial alrededor del ojo
const LASH = phone ? 52 : 72;
const lashGeo = new THREE.ConeGeometry(0.02, 1, 6); lashGeo.translate(0, 0.5, 0);
const lashes = new THREE.InstancedMesh(lashGeo, new THREE.MeshStandardMaterial({ color: 0xcfcbe6, metalness: 1, roughness: 0.25 }), LASH);
const tips = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.036), new THREE.MeshBasicMaterial({ toneMapped: false }), LASH);
const lash = Array.from({ length: LASH }, (_, i) => {
  const a = (i / LASH) * TAU, c = new THREE.Color().setHSL((0.93 + 0.28 * Math.sin(a) * -0.5 + 1) % 1, 0.95, 0.6);
  tips.setColorAt(i, c.multiplyScalar(1.5));
  return { a, base: 0.22 + (i % 2 ? 0.1 : 0) + (i % 6 ? 0 : 0.12), h: 0, s: rnd(0, 50) };
});
lashes.frustumCulled = tips.frustumCulled = false; art.add(lashes, tips);

// Disco de vinilo monumental detrás del ojo
const disc = new THREE.Group(); disc.position.z = -0.5; art.add(disc);
const DISC = 1.86;
const discFace = new THREE.Mesh(planarUV(new THREE.CircleGeometry(DISC, 128), DISC), new THREE.MeshPhysicalMaterial({ color: 0x0c0a14, roughness: 0.34, metalness: 0.55, bumpMap: grooveBump, bumpScale: 1.4, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
disc.add(discFace);
for (const [r, w, m] of [[DISC, 0.03, silver], [1.62, 0.008, gold], [1.66, 0.008, gold]]) disc.add(new THREE.Mesh(new THREE.TorusGeometry(r, w, 10, 160), m));

// Coro de ojos pequeños engastados en el borde del disco
const IRIS = [['#ffe08a', '#e08a1c', '#5c2404'], ['#d8fbff', '#35a7e8', '#0c2a6b'], ['#d9ffcf', '#2fb46f', '#07382c'], ['#f3d4ff', '#9a4df0', '#2a0c66'], ['#ffd6dc', '#f0436a', '#560a26']].map((c) => irisTex(256, c, false));
const LIDS = [0x7a1ff0, 0xd3144f, 0x1c49d8, 0x0f8f86, 0xc9791a].map((c) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.75, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.15 }));
const COUNT = phone ? 11 : 15, choir = [];
const collarGeo = new THREE.TorusGeometry(1.2, 0.1, 10, 40);
for (let i = 0; i < COUNT; i++) {
  const e = new Eye({ iris: IRIS[i % 5], lidMat: LIDS[(i * 2 + 1) % 5], rimMat: i % 2 ? gold : silver, glow: 0.35, open: rnd(0.55, 0.8) });
  const size = [0.25, 0.15, 0.2, 0.13, 0.22][i % 5];
  const a = (i / COUNT) * TAU + 0.35;
  Object.assign(e, { a, r: DISC + [0.05, 0.22, -0.03, 0.3, 0.1][i % 5], size, ph: rnd(0, TAU), hop: 0, delay: 0.5 + ((i * 7) % COUNT) * 0.09 });
  e.root.scale.setScalar(size); e.root.rotation.z = rnd(-0.5, 0.5);
  e.root.add(new THREE.Mesh(collarGeo, i % 2 ? silver : gold));
  art.add(e.root); choir.push(e);
}

// Cintas de raso que respiran alrededor de la obra
const RSEG = 110;
function ribbon(color, sheen, R, w, tilt, ph) {
  const g = new THREE.PlaneGeometry(1, 1, RSEG, 1);
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color, side: THREE.DoubleSide, roughness: 0.38, metalness: 0.15, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.35 }));
  m.frustumCulled = false; m.rotation.set(tilt, 0, ph); art.add(m); return { m, g, R, w, ph };
}
const ribbons = [ribbon(0xb00d3c, 0xff7aa0, 2.2, 0.26, 2.02, 0.22), ribbon(0x3a16a8, 0x9f8bff, 2.42, 0.2, 2.14, -0.3)];
function flow(rb, t) {
  const p = rb.g.attributes.position.array;
  for (let i = 0; i <= RSEG; i++) {
    const a = (i / RSEG) * TAU * 0.94 + rb.ph * 3 + t * 0.12;
    const r = rb.R + Math.sin(a * 3 + t * 0.7 + rb.ph) * 0.13, z = Math.sin(a * 2 - t * 0.5) * 0.26;
    const tw = a * 1.5 + Math.sin(t * 0.4 + a) * 0.5, taper = Math.pow(Math.sin((i / RSEG) * Math.PI), 0.45) * rb.w * 0.5;
    const cx = Math.cos(a) * r, cy = Math.sin(a) * r, dx = Math.cos(a) * Math.cos(tw) * taper, dy = Math.sin(a) * Math.cos(tw) * taper, dz = Math.sin(tw) * taper;
    const u = i * 3, v = (i + RSEG + 1) * 3;
    p[u] = cx + dx; p[u + 1] = cy + dy; p[u + 2] = z + dz; p[v] = cx - dx; p[v + 1] = cy - dy; p[v + 2] = z - dz;
  }
  rb.g.attributes.position.needsUpdate = true; rb.g.computeVertexNormals();
}

await breathe();

/* ---------- Pista de baile que se enciende bajo el cursor ---------- */
const FY = -2.55, COLS = phone ? 11 : 17, ROWS = 10, STEP = 0.72;
const floor = new THREE.InstancedMesh(new THREE.BoxGeometry(0.67, 0.06, 0.67), new THREE.MeshStandardMaterial({ color: 0x0d0b14, roughness: 0.2, metalness: 0.7 }), COLS * ROWS);
const gg = new THREE.PlaneGeometry(0.62, 0.62); gg.rotateX(-Math.PI / 2);
const glowTiles = new THREE.InstancedMesh(gg, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), COLS * ROWS);
const PAL = [0xff2e63, 0x7a4dff, 0xf4d58d, 0x3b7bff, 0xff7ab0].map((c) => new THREE.Color(c)), tiles = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const i = r * COLS + c, x = (c - (COLS - 1) / 2) * STEP, z = (r - ROWS / 2) * STEP - 0.4;
  floor.setMatrixAt(i, M.makeTranslation(x, FY - 0.03, z)); glowTiles.setMatrixAt(i, M.makeTranslation(x, FY + 0.003, z));
  glowTiles.setColorAt(i, C.setRGB(0, 0, 0)); tiles.push({ x, z, g: 0, hue: PAL[(c * 7 + r * 3) % 5] });
}
scene.add(floor, glowTiles);
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FY);

/* ---------- Polvo y destello ---------- */
const DUST = phone ? 260 : 700, dp = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i++) { dp[i * 3] = rnd(-7, 7); dp[i * 3 + 1] = rnd(-3, 5); dp[i * 3 + 2] = rnd(-6, 4); }
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.05, map: sprite, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc9dc, opacity: 0.7 })); scene.add(dust);
const BN = 180, bp = new Float32Array(BN * 3), bv = new Float32Array(BN * 3), burstGeo = new THREE.BufferGeometry();
burstGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
const burstMat = new THREE.PointsMaterial({ size: 0.1, map: sprite, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
const burst = new THREE.Points(burstGeo, burstMat); burst.frustumCulled = false; scene.add(burst);
let burstT = 1;
function sparkle(at, n, power) {
  burstT = 0;
  for (let i = 0; i < BN; i++) {
    const on = i < n; V.set(rnd(-1, 1), rnd(-1, 1), rnd(-0.2, 1)).normalize().multiplyScalar(power * rnd(0.5, 1.5));
    bp[i * 3] = on ? at.x : 0; bp[i * 3 + 1] = on ? at.y : -99; bp[i * 3 + 2] = on ? at.z + 0.3 : 0; bv.set([V.x, V.y, V.z], i * 3);
  }
}

/* ---------- Postproceso ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: phone ? 2 : 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.5, 1.25);
composer.addPass(bloom); composer.addPass(new OutputPass());

const copyEl = hero.querySelector('.h3d-copy');
function resize() {
  const w = hero.clientWidth, h = hero.clientHeight; if (!w || !h) return;
  const asp = w / h, narrow = w < 992;
  composer.setPixelRatio(dpr); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = asp;
  const k = 2 * Math.tan((camera.fov * Math.PI) / 360);
  const landscape = narrow && asp > 1.2;
  if (narrow && !landscape) {
    // Móvil y tablet: la obra ocupa justo el hueco entre la barra superior y el texto
    const nav = 68, top = copyEl ? copyEl.offsetTop : h * 0.6, free = Math.max(150, top - nav);
    DIST = Math.max(5.05 / (k * asp), (4.9 * h) / (k * free));
    camera.setViewOffset(w, h, 0, h / 2 - (nav + free / 2), w, h);
  } else {
    DIST = Math.max(landscape ? 11.5 : 10, 11.6 / (k * asp));
    camera.setViewOffset(w, h, -w * (landscape ? 0.24 : 0.2), h * 0.012, w, h);
  }
  scene.fog.density = 0.42 / DIST;
  camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize); ro.observe(hero); if (copyEl) ro.observe(copyEl); resize();

/* ---------- Interacción ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(0, 0), cursorFloor = new THREE.Vector3(99, 0, 99);
const target = new THREE.Vector3(0, 0, 6), want = new THREE.Vector3(0, 0, 6), look = { x: 0, y: 0 };
let lastInput = -9, now = 0, dragging = false, lx = 0, ly = 0, moved = 0, yaw = 0, yawV = 0, tilt = 0, pulse = 0, ripple = null, wanderN = 0;

function point(x, y) {
  const r = canvas.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2); lastInput = now;
}
const pickPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -3.2);
function pick() {
  ray.setFromCamera(ndc, camera);
  for (const e of choir) if (ray.ray.distanceToPoint(e.world) < e.size * 1.35) return e;
  return ray.ray.distanceToPoint(main.world) < 1.25 ? main : null;
}
// El ratón se sigue en toda la ventana: los ojos te miran también cuando estás sobre el texto
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && visible) point(e.clientX, e.clientY); }, { passive: true });
addEventListener('touchmove', (e) => { if (visible) point(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
canvas.addEventListener('pointermove', (e) => {
  if (dragging) { const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); yawV = dx * 0.12; yaw = clamp(yaw + dx * 0.005, -0.9, 0.9); tilt = clamp(tilt + dy * 0.003, -0.4, 0.4); }
  else if (e.pointerType === 'mouse') canvas.style.cursor = pick() ? 'pointer' : 'grab';
});
canvas.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; point(lx, ly); try { canvas.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ } canvas.style.cursor = 'grabbing'; });
canvas.addEventListener('pointerup', (e) => {
  if (!dragging) return; dragging = false; canvas.style.cursor = 'grab';
  if (moved < 8) { point(e.clientX, e.clientY); const h = pick(); if (h === main) wink(); else if (h) startle(h); }
});
canvas.addEventListener('pointercancel', () => { dragging = false; });          // el navegador tomó el gesto (scroll)
canvas.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, 0.3], ArrowDown: [0, -0.3] }[e.key];
  if (d) { ndc.x = clamp(ndc.x + d[0], -1, 1); ndc.y = clamp(ndc.y + d[1], -1, 1); lastInput = now; e.preventDefault(); }
  else if (e.key === 'Enter' || e.key === ' ') { wink(); e.preventDefault(); }
});
document.getElementById('h3dSpin')?.addEventListener('click', () => wink());

function wink() {
  main.blink(0.62); main.next = rnd(2.5, 5); pulse = 1; ripple = { x: 0, z: 0, t: 0 };
  document.getElementById('heeheeBtn')?.click();                                  // mismo sonido y silencio global del sitio
  sparkle(main.world, BN, 3);
  // La ola: el coro parpadea en cadena alrededor del disco
  choir.forEach((e, i) => { e.wave = now + 0.25 + i * 0.05; });
}
function startle(e) { e.blink(0.3); e.wide = 1; e.hop = 1; sparkle(e.world, 40, 1.6); choir.forEach((o) => { if (o !== e) { o.stare = e; o.stareT = now + 1.3; } }); main.stare = e; main.stareT = now + 1.3; }

let scrollK = 0;
const onScroll = () => { scrollK = clamp(scrollY / (hero.offsetHeight || 1), 0, 1); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- Bucle ---------- */
let visible = true, ready = false, introT = reduce ? 9 : 0, last = 0, spin = 0, slow = 0, frames = 0;
new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (!visible) dragging = false; }).observe(hero);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallback(); });
const introOpen = () => !document.getElementById('intro');                         // la obra despierta cuando se abre el telón

function frame(ms) {
  requestAnimationFrame(frame);
  if (!visible || document.hidden) { last = ms; return; }
  const raw = (ms - last) / 1000; last = ms; const dt = Math.min(raw, 0.05); now += dt; const t = now;
  // Calidad adaptable: si el equipo no llega a ~38 fps, baja la resolución por pasos
  if (ready && raw < 0.25 && ++frames > 60) { slow = slow * 0.95 + raw * 0.05; if (slow > 0.026 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); frames = 0; slow = 0; resize(); } }
  if (introT < 9 && introOpen()) introT += dt;

  // Sin puntero reciente, la mirada pasea sola
  if (!reduce && t - lastInput > 3.2 && t > wanderN) { wanderN = t + rnd(0.9, 2.6); ndc.set(rnd(-0.75, 0.75), rnd(-0.6, 0.7)); }
  ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(pickPlane, V)) want.set(clamp(V.x, -6, 6), clamp(V.y - scrollK * 5, -5, 5), 3.2);
  target.lerp(want, 1 - Math.exp(-dt * 9));
  look.x += (ndc.x - look.x) * (1 - Math.exp(-dt * 2.4)); look.y += (ndc.y - look.y) * (1 - Math.exp(-dt * 2.4));

  const ie = 1 - Math.pow(1 - clamp(introT / 2.6, 0, 1), 3), amt = reduce ? 0.25 : 1;
  camera.position.set(look.x * 0.75 * amt, 0.35 + look.y * 0.4 * amt + scrollK * 1.2, DIST + (1 - ie) * 3.5 - scrollK * 2.4);
  camera.lookAt(0, scrollK * 0.4, 0);

  // Música: el pulso sale del tiempo de la pista que suena
  const playing = !!window.MJ?.isPlaying?.(), beat = playing && !reduce ? Math.pow(Math.max(0, Math.sin(window.MJ.audio.currentTime * Math.PI * 1.95)), 8) : 0;
  pulse *= Math.exp(-dt * 3.2);
  if (!dragging) { yaw *= Math.exp(-dt * 1.3); tilt *= Math.exp(-dt * 1.8); yawV *= Math.exp(-dt * 3); yaw = clamp(yaw + yawV * dt, -0.9, 0.9); }
  art.rotation.set(-look.y * 0.12 * amt + tilt, look.x * 0.26 * amt + yaw, reduce ? 0 : Math.sin(t * 0.4) * 0.025);
  art.position.y = reduce ? 0 : Math.sin(t * 0.8) * 0.05;
  art.scale.setScalar(0.86 + 0.14 * ie + beat * 0.012 + pulse * 0.04);
  art.updateMatrixWorld();

  // Ojos
  main.wake = (introT - 1.1) / 1.3;
  main.update(dt, t, main.stareT > t ? main.stare.world : target, 13);
  if (!reduce) spin += dt * (playing ? 2.4 : 0.35) + pulse * dt * 6;
  main.iris.rotation.z = -spin; disc.rotation.z = -spin * 0.4;
  const pu = 1 + beat * 0.2 + pulse * 0.35 + (reduce ? 0 : Math.sin(t * 0.9) * 0.05); main.pupil.scale.set(pu, pu, 1);
  main.irisMat.emissiveIntensity = 0.42 + beat * 0.25 + pulse * 0.3;
  for (const e of choir) {
    const near = ray.ray.distanceToPoint(e.world); e.hop *= Math.exp(-dt * 4);
    if (e.wave && t > e.wave) { e.blink(0.3); e.wave = 0; }
    const f = reduce ? 0 : Math.sin(t * 0.9 + e.ph) * 0.05, a = e.a + (reduce ? 0 : Math.sin(t * 0.15) * 0.12);
    e.root.position.set(Math.cos(a) * (e.r + f), Math.sin(a) * (e.r + f), -0.22 + Math.sin(t * 0.7 + e.ph) * 0.05 * amt + e.hop * 0.5);
    const near01 = t - lastInput < 3 ? clamp(1 - near / 0.7, 0, 1) : 0;
    e.root.scale.setScalar(e.size * (1 + near01 * 0.22 + e.hop * 0.25)); if (near01 > 0.3) e.wide = Math.max(e.wide, near01 * 0.7);
    e.wake = (introT - e.delay) / 0.6; e.update(dt, t, e.stareT > t ? e.stare.world : target, 9);
  }

  // Pestañas: respiran; con música, bailan
  for (let i = 0; i < LASH; i++) {
    const l = lash[i], w = reduce ? 0 : Math.sin(t * 1.3 + l.a * 3) * 0.035;
    const m = playing && !reduce ? Math.abs(Math.sin(t * (3 + (i % 5) * 0.7) + l.s)) * 0.2 + beat * 0.1 : 0;
    l.h += ((l.base + w + m + pulse * 0.25) * ie - l.h) * (1 - Math.exp(-dt * 14));
    Q.setFromAxisAngle(Z, l.a - Math.PI / 2); V.set(Math.cos(l.a) * 1.17, Math.sin(l.a) * 1.17, -0.1);
    lashes.setMatrixAt(i, M.compose(V, Q, S.set(1, Math.max(0.01, l.h), 1)));
    V.set(Math.cos(l.a) * (1.19 + l.h), Math.sin(l.a) * (1.19 + l.h), -0.1); tips.setMatrixAt(i, M.compose(V, Q, S.setScalar(Math.max(0.01, ie) * (1 + beat * 0.5))));
  }
  lashes.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true;
  if (!reduce || !ready) ribbons.forEach((r) => flow(r, t));

  key.position.x = 1.5 + look.x * 3; key.position.y = 5 + look.y; key.intensity = 80 * ie + pulse * 40;
  rimA.intensity = 20 + (reduce ? 0 : Math.sin(t * 1.7) * 4) + pulse * 24 + beat * 14; rimB.intensity = 26 + beat * 14;

  // Pista
  if (t - lastInput < 3 && ray.ray.intersectPlane(floorPlane, V)) cursorFloor.copy(V); else cursorFloor.set(99, 0, 99);
  if (ripple) { ripple.t += dt * 6; if (ripple.t > 12) ripple = null; }
  const step = Math.floor(t * 1.95), pb = reduce ? 0 : Math.pow(Math.max(0, Math.sin(t * Math.PI * 1.95)), 4);
  for (let i = 0; i < tiles.length; i++) {
    const q = tiles[i]; let g = Math.max(0, 1 - Math.hypot(q.x - cursorFloor.x, q.z - cursorFloor.z) / 1.3) * 1.3;
    if ((i * 13 + step) % (playing ? 9 : 19) === 0) g = Math.max(g, 0.5 * pb + 0.12);
    if (ripple) g = Math.max(g, (1 - Math.abs(Math.hypot(q.x, q.z) - ripple.t)) * 1.3);
    q.g += (g - q.g) * (1 - Math.exp(-dt * (g > q.g ? 22 : 4))); glowTiles.setColorAt(i, C.copy(q.hue).multiplyScalar(0.03 + q.g * 0.8 * ie));
  }
  glowTiles.instanceColor.needsUpdate = true;

  if (!reduce) { dust.rotation.y = t * 0.02 + look.x * 0.06; dust.position.y = Math.sin(t * 0.2) * 0.2; }
  if (burstT < 1) {
    burstT += dt / 1.3; const dr = Math.exp(-dt * 1.6);
    for (let i = 0; i < BN * 3; i++) { bp[i] += bv[i] * dt; bv[i] *= dr; if (i % 3 === 1) bv[i] -= dt * 1.4; }
    burstGeo.attributes.position.needsUpdate = true; burstMat.opacity = Math.max(0, 1 - burstT);
  }
  bloom.strength = 0.3 + pulse * 0.16 + beat * 0.1;
  composer.render();
  if (!ready) { ready = true; hero.classList.add('h3d--ready'); loaderEl?.classList.add('is-done'); setTimeout(() => loaderEl?.remove(), 900); }
}
// Compila los shaders en paralelo (sin bloquear) con el mismo destino que usará el composer
renderer.setRenderTarget(composer.renderTarget1);
const compiling = renderer.compileAsync(scene, camera);
renderer.setRenderTarget(null);
await Promise.race([compiling.catch(() => {}), wait(9000)]);
requestAnimationFrame((ms) => { last = ms; frame(ms); });
