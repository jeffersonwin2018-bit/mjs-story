/* MJ's Story · Letras sincronizadas para cantar, con traducción al español.
   Aquí no se guarda ninguna letra: se pide en el momento a LRCLIB (biblioteca abierta de letras) y se muestra a la vez que suena.
   La tabla dice qué versión corresponde a cada grabación y su ajuste en centésimas de segundo.
   assets/tiempos/ guarda solo números: en qué centésima empieza cada palabra, medido sobre la voz de cada archivo. */
(() => {
  'use strict';
  const MJ = window.MJ, audio = MJ && MJ.audio;
  if (!audio) return;

  const TABLE = {
    'off-the-wall': '7352131:18 7088033:12 1410974:-18 3149082:6 3016766:-32 5001176:-8 3402551:32 7710682:4 67980 2289808',
    'thriller': '10998774:4 4030384:18 8164608:4 4826500:-44 9608809:12 8330337:-20 7758466:-6 30478493:8 4930526:6',
    'bad': '5648062:-84 4679525:14 2129917:4 2672578:-14 5805247:60 1371380:4 7061613 7084062:12 3761212:-6 5813137:28 2597147:4',
    'dangerous': '18370703:-70 5001110:-16 4679487:12 31052470:20 4679507:20 8932902:-8 21117052:20 5271968:10 5255093:42 7497195:8 9645908:36 5001352:16 1741279 2128236:-8',
    'history': '7249449:-2 4679525:20 4679475:30 10499471:6 3402551:20 5648062:-112 7084062:-32 19193241:-2 4826500:-44 7077782:12 8164608:2 4679507:20 7264604:-4 10998774:-34 21117052:20 9226475:-106 4071997:-18 7062072 5001103:26 33742073:-2 41483431:14 9053088:-4 4430364:10 4679555:12 5272172:76 181430:-58 5265318:82 5001181:18 2603903:20 18398840:8',
    'blood-on-the-dance-floor': '7050968:-38 1393125:22 42196205:-56 3015931:-26 3479472:4 5275346:-14 17813790:16 8995280:-12 2129947:40 33670535:-80 28745152:36 25450482:2 17736325:56',
    'invincible': '5254004:-26 5242630:-80 168111:12 42079008:8 5242656:-16 4679556:-32 2289820:-12 4679706:4 319771:-18 5255524:70 16752901:40 30738533:-14 17870197:-38 18661922:20 3017697:14 5253396:50',
    'xscape': '1782802:-8 6648342:-2 4679495:-4 9092670:16 3470588:4 3869483:-12 34166189:-4 28458824:62 9094907:18 41088865:18 7477633:-4 14050623:14 7479946:16 7475368:-8 34053775:-30 186952:58 5102181:-14',
  };
  // En qué parte de cada videoclip suena la canción del disco: [desde, hasta, cuánto sumar], en segundos del video
  const CLIP = {
    'off-the-wall:0': [[0, 21, -0.92, -0.76], [21, 177, 7.36, 7.92], [177, 252, 80.6, 80.84]],
    'off-the-wall:1': [[0, 141, 0.64, 1.08], [141, 200, 17.92, 18.08]],
    'off-the-wall:6': [[0, 214, -0.52, -0.24]],
    'thriller:3': [[250, 269, -212.16], [269, 318.5, -224.36, -224.45], [318.5, 350.5, -200.14, -200.23], [350.5, 381, -161.74, -161.92], [381, 437, -127.52, -127.84], [437, 445, -180.52], [445, 482, -138.04, -138.08], [504, 519, -253.6], [519, 527, -261.72], [527, 535, -269.84], [535, 547, -282], [547, 557, -292.16], [557, 567, -300.28], [567, 576.5, -314.48], [576.5, 596.5, -490.82], [596.5, 650, -379.38, -379.52], [712, 730.5, -372.52], [731, 738.5, -475.92], [738.5, 756.5, -652.26], [756.5, 807, -540.82, -540.96], [807, 820, -551.12, -551.16]],
    'thriller:4': [[14, 258.5, -21.24, -21.64], [258.5, 286.5, -49.35], [286.5, 298.5, -77.06]],
    'thriller:5': [[0, 294, -1.08, -1.84]],
    'bad:0': [[522, 536, -528.64], [560, 576, -567.84, -567.88], [584, 723, -582.88, -584.36], [723, 743, -500.32, -500.52], [743, 758, -601.44, -601.52], [770, 844, -593.4, -594.16], [932, 946, -939.44], [970, 984, -977.28, -977.32], [1040, 1084, -1035.88, -1036.28]],
    'bad:1': [[62, 319, -67.52, -71.6], [319, 337, -80.12, -80.24], [337, 374, -101.4, -101.84]],
    'bad:2': [[260, 445, -261.44, -260.44], [445, 493, -265.28, -265.04], [493, 529, -303.84, -303.68], [529, 569, -342.48, -342.28], [569, 600, -381.08, -380.96]],
    'bad:3': [[18, 228, -4.36, -4.56]],
    'bad:6': [[0, 286.5, -0.84, -0.92], [286.5, 302, 13.45]],
    'bad:7': [[180, 314.5, -142.28, -142.38], [314.5, 326.5, -204.71], [326.5, 336, -142.39], [370.5, 384.5, -159.24], [406.5, 418.5, -192.84]],
    'bad:8': [[0, 282, -4, -4.28], [290, 304, -294.64]],
    'bad:9': [[60, 77, -52.08], [77, 147, -56.16, -56.44], [147, 159, -97.04, -97.08], [159, 185, -80.88, -80.96], [185, 203, -170.32, -170.36], [203, 231, -101.36, -101.48], [231, 255, -150.2, -150.32], [255, 310, -52.88, -53.08], [386, 397, -166.64], [397, 475, -223.52, -223.84], [475, 515, -296.96, -297.12], [515, 545, -329.6, -329.72], [545, 564, -346, -346.04]],
    'bad:10': [[0, 278, -3.32, -3.28]],
    'dangerous:0': [[14, 360, -20.4, -20.96]],
    'dangerous:4': [[204, 374.5, -209.8, -209.91], [374.5, 410.5, -192.16], [410.5, 454.5, -387.72, -387.76], [454.5, 522, -281.08, -281.12]],
    'dangerous:6': [[0, 382, 0.08]],
    'dangerous:7': [[4, 19, 8.48, 8.44], [19, 52, -21.72, -21.8], [106, 125, -50.24], [125, 137, -62.76], [137, 150.5, -75.28], [150.5, 199, -83.65, -83.68], [199, 241, -100.36], [241, 252.5, -112.88], [252.5, 326.5, -117.07], [326.5, 342.5, -96.25], [342.5, 360.5, -112.96], [360.5, 382, -129.64]],
    'dangerous:8': [[0, 396, -1.08, -1.76]],
    'dangerous:9': [[0, 328, -0.44, -0.52]],
    'dangerous:10': [[0, 216, 108.56, 108.6]],
    'dangerous:12': [[14, 218, -16.92, -17.04]],
    'history:0': [[0, 294, -0.44, -1.44]],
    'history:1': [[60, 319, -67.4, -71.52], [319, 337, -80.04, -80.16], [337, 374, -101.32, -101.76]],
    'history:2': [[4, 20, 8.6], [20, 52, -21.64, -21.68], [104, 125, -50.08], [125, 137, -62.6], [137, 150.5, -75.12], [150.5, 192, -83.48], [196, 244.5, -100.16], [244.5, 251, -112.68], [251, 327, -116.84], [327, 341, -95.96, -95.92], [342.5, 358.5, -112.63], [358.5, 382, -129.32]],
    'history:3': [[0, 141, 0.88, 0.76], [141, 200, 17.52, 17.48]],
    'history:4': [[0, 214, -0.28, -0.8]],
    'history:5': [[562, 576, -568.16], [584, 725, -583.16, -584.68], [725, 743, -500.6, -500.8], [743, 758, -601.76, -601.84], [770, 844, -593.68, -594.4], [970, 984, -977.56, -977.6]],
    'history:6': [[180, 284, -142.76, -142.8], [310, 336, -205.2, -205.24]],
    'history:7': [[0, 286.5, -0.88, -0.92], [286.5, 302, 13.42]],
    'history:8': [[250, 269, -212.08, -212.12], [269, 318.5, -224.32, -224.37], [318.5, 347, -200.13, -200.24], [347, 381, -161.76, -161.96], [381, 439, -127.56, -127.92], [439, 447, -184.64], [447, 484, -138.12, -138.2], [502, 517, -253.64], [517, 525, -261.76], [525, 533, -269.88], [533, 541, -278], [541, 549, -286.12], [549, 557, -294.24], [557, 567, -302.36], [567, 577, -310.48], [577, 596.5, -490.8, -490.84], [596.5, 648, -379.43, -379.56], [710, 728.5, -372.6], [728.5, 738.5, -471.92], [738.5, 760.5, -652.24], [760.5, 805, -540.88, -541], [805, 820, -551.16, -551.2]],
    'history:9': [[14, 259, -21.2, -21.72], [260.5, 286.5, -49.41], [286.5, 298.5, -77.12]],
    'history:11': [[204, 374.5, -209.8, -209.91], [374.5, 410.5, -192.16], [410.5, 454.5, -387.72, -387.76], [454.5, 522, -281.08, -281.12]],
    'history:12': [[0, 16.5, -0.72, -0.63], [16.5, 177, 7.46], [177, 252, 79.88, 79.84]],
    'history:14': [[0, 382, 0.08]],
    'history:15': [[8, 22, -15.36], [22, 41, -18, -18.04], [41, 286, -9.04, -9]],
    'history:16': [[0, 11, -1.6], [11, 280, 3.48, 3.12]],
    'history:17': [[0, 263, 21.64, 21.6], [264.5, 334, 6.84]],
    'history:19': [[0, 404, -0.12, -0.08]],
    'history:22': [[0, 241, -0.56, -1.44], [241, 289, -55.04, -55.2], [289, 326, -98.08, -98.16]],
    'history:23': [[0, 334, 6.52, 6.12]],
    'invincible:5': [[184.5, 194.5, -112.15], [206, 216.5, -173.44], [216.5, 226.5, -168.38], [226.5, 292.5, -158.28], [292.5, 422.5, -178.47], [422.5, 440.5, -158.26], [568, 590, -296.76], [596.5, 608.5, -320.42], [608.5, 674, -330.53], [730.5, 784.5, -448.76], [784.5, 812, -479.05]],
    'xscape:0': [[14, 136, -1.88, -1.52], [168, 200, 11.08, 11.12], [200, 246, -13.44, -13.36]],
    'xscape:3': [[12.5, 28.5, -7.38], [28.5, 216.5, 0.72], [216.5, 220.5, 16.88], [220.5, 252, 33.04]],
    'xscape:8': [[18, 64, -15.56, -15.6], [164.5, 174.5, -17.82], [230, 246, -43.56, -43.68]],
    'xscape:11': [[28, 96, -11.52, -11.48], [96, 216, -27.68], [218.5, 228.5, -11.52], [228.5, 238.5, 4.65]],
    'xscape:16': [[0, 246, -1.4, -1.64]],
  };
  const API = 'https://lrclib.net/api/';
  const LEAD = 0.22;                                                        // la frase sube a su sitio un pelo antes de cantarse
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 767.98px), (max-width: 1024px) and (orientation: portrait)');
  const $ = (s, c = document) => c.querySelector(s);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
  const store = (box) => ({ get(k) { try { return JSON.parse(box().getItem(k)); } catch { return null; } }, set(k, v) { try { box().setItem(k, JSON.stringify(v)); } catch { /* sin espacio */ } } });
  const local = store(() => localStorage), sess = store(() => sessionStorage);

  /* ------------------------------------------------------------ 1. Buscar y leer la letra */
  const refOf = (t) => { const [id, off] = ((TABLE[t.albumId] || '').split(' ')[t.i] || '').split(':'); return { id: Number(id) || 0, off: (Number(off) || 0) / 100 }; };
  const getJSON = async (url, ms = 12000) => {
    for (let k = 0; ; k++) {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
      try {
        const r = await fetch(url, { signal: ctl.signal });
        if (r.ok) return await r.json();
        if (r.status === 404 || k > 1) throw Object.assign(new Error('http'), { status: r.status });
      } catch (e) { if (e.status || k > 1) throw e; } finally { clearTimeout(to); }
      await new Promise((ok) => { setTimeout(ok, 900 * (k + 1)); });
    }
  };
  const fetchLRC = async (t) => {
    const { id, off } = refOf(t), key = `mj-lrc-${id || t.key}`, had = sess.get(key);
    if (had) return { text: had, off, id };
    let text = '', shift = off;
    if (id) { try { text = (await getJSON(`${API}get/${id}`)).syncedLyrics || ''; } catch (e) { if (e.status !== 404) throw e; } }
    if (!text) {                                                             // la ficha ya no está: la grabación con la duración más parecida
      const list = await getJSON(`${API}search?${new URLSearchParams({ track_name: t.title.replace(/\s*\([^)]*\)/g, ''), artist_name: 'Michael Jackson' })}`);
      const best = list.filter((x) => x.syncedLyrics && Math.abs(x.duration - t.dur) < 4).sort((a, b) => Math.abs(a.duration - t.dur) - Math.abs(b.duration - t.dur))[0];
      if (best) { text = best.syncedLyrics; shift = 0; }
    }
    if (text) sess.set(key, text);
    return { text, off: shift, id };
  };

  // Tiempos medidos palabra por palabra (solo números). Si faltan o no cuadran con la letra recibida, se calcula por sílabas
  const fetchTimes = async (t) => { try { const r = await fetch(`assets/tiempos/${t.albumId}-${t.i}.json`); return r.ok ? await r.json() : null; } catch { return null; } };
  const measured = (lines, T) => {
    const L = lines.filter((l) => !l.gap); if (!T || Math.abs(T.length - L.length) > 3) return null;
    if (L.some((l, i) => !T[i] || T[i].length !== l.w.length + 1)) return null;
    const out = [];
    for (let i = 0; i < L.length; i++) {
      const l = L[i], m = T[i]; let s = m[0] / 100; l.t = s; l.w.forEach((w, k) => { const [d, rest] = [].concat(m[k + 1], 0); w.s = s; w.e = s + d / 100; s = w.e + rest / 100; }); l.end = l.w[l.w.length - 1].e; out.push(l);   // [duración, silencio] si la voz calla antes de la palabra siguiente
    }
    return out;
  };
  const syllables = (w) => { const s = w.toLowerCase().replace(/[^a-záéíóúñ']/g, ''); if (!s) return 0.4; return Math.max(1, (s.match(/[aeiouyáéíóú]+/g) || []).length - (/[^aeiouyl]e$|[^dt]ed$/.test(s) && s.length > 3 ? 1 : 0)); };
  // Convierte el texto con marcas de tiempo en frases, con principio y fin de cada palabra
  const parse = (text, off, dur, times) => {
    const raw = [];
    text.split(/\r?\n/).forEach((l) => {
      const marks = [...l.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)]; if (!marks.length) return;
      const x = l.replace(/\[[^\]]*\]|<[^>]*>/g, '').replace(/[♪♫]/g, '').replace(/\s+/g, ' ').trim();
      marks.forEach((m) => raw.push({ t: Math.max(0, Number(m[1]) * 60 + Number(m[2].replace(':', '.')) + off), x }));
    });
    raw.sort((a, b) => a.t - b.t);
    const lines = [];
    raw.forEach((r, i) => { if (r.x && r.t < dur) lines.push({ t: r.t, x: r.x, lim: raw[i + 1] ? raw[i + 1].t : dur }); });
    lines.forEach((l) => { l.w = l.x.split(' ').map((w, i, all) => ({ x: w, n: syllables(w) + (/[,;:]$/.test(w) ? 0.5 : 0) + (i === all.length - 1 ? 0.7 : 0) })); l.n = l.w.reduce((a, w) => a + w.n, 0); });
    const pace = lines.map((l) => (l.lim - l.t) / l.n).filter((v) => v > 0.03).sort((a, b) => a - b);
    const rate = clamp(pace[Math.floor(pace.length * 0.38)] || 0.25, 0.13, 0.42);    // a qué velocidad se canta esta canción
    const out = [];
    const gap = (from, to) => { if (to - from > 4.6) out.push({ gap: true, t: from, end: to - 0.35 }); };
    lines.forEach((l) => {
      const room = l.lim - l.t, want = l.n * rate, len = Math.max(0.25, room < want * 1.5 ? room * 0.96 : want * 1.12);
      let s = l.t; l.end = l.t + len;
      l.w.forEach((w) => { w.s = s; s += (w.n / l.n) * len; w.e = s; });
      l.bg = /^\(.*\)$/.test(l.x);
    });
    measured(lines, times); out.length = 0;
    lines.sort((a, b) => a.t - b.t); if (lines[0]) gap(0, lines[0].t);
    lines.forEach((l, i) => { out.push(l); gap(l.end + 0.5, lines[i + 1] ? lines[i + 1].t : dur - 3); });
    return out;
  };

  /* ------------------------------------------------------------ 2. Traducción: por bloques, empezando por lo que está sonando */
  const decode = (s) => new DOMParser().parseFromString(s, 'text/html').documentElement.textContent;
  const plain = (s) => s.toLowerCase().replace(/[^a-záéíóúüñ0-9]/g, '');
  const online = { dead: false, async run(rows) {
    const j = await getJSON(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q: rows.join('\n'), langpair: 'en|es', mt: '1' })}`, 10000);
    const txt = j.responseData && j.responseData.translatedText;
    if (j.quotaFinished || Number(j.responseStatus) !== 200 || !txt || /MYMEMORY WARNING/i.test(txt)) { online.dead = true; throw new Error('cupo'); }
    return decode(txt).split('\n').map((s) => s.trim());
  } };
  // Respaldo sin límite: el traductor libre de Firefox (Bergamot), que trabaja dentro del propio navegador
  const inside = { p: null, load() {
    return inside.p || (inside.p = (async () => {
      const base = 'https://cdn.jsdelivr.net/npm/@browsermt/bergamot-translator@0.4.9/', mod = await import(`${base}translator.js`);
      const boot = `const B='${base}worker/translator-worker.js',I=self.importScripts.bind(self);Object.defineProperty(self,'location',{value:new URL(B)});self.importScripts=(...u)=>I(...u.map(x=>new URL(x,B).href));I(B);`;
      const url = URL.createObjectURL(new Blob([boot], { type: 'text/javascript' }));
      class Backing extends mod.TranslatorBacking { loadWorker() { const W = window.Worker; window.Worker = function Local() { return new W(url); }; try { return super.loadWorker(); } finally { window.Worker = W; } } }
      const opt = { cacheSize: 0, downloadTimeout: 0, pivotLanguage: null };
      return new mod.BatchTranslator({ ...opt, workers: 1, batchSize: 8 }, new Backing(opt));
    })().catch((e) => { inside.p = null; throw e; }));
  }, async run(rows) { const tr = await inside.load(); return Promise.all(rows.map(async (text) => (await tr.translate({ from: 'en', to: 'es', text, html: false })).target.text.trim())); } };

  const translate = async (song, from, paint) => {
    const key = `mj-es-${song.id || song.key}`, got = song.es || (song.es = local.get(key) || {});
    paint();
    const all = song.lines.filter((l) => !l.gap).map((l) => l.x), start = Math.max(0, song.lines.slice(0, from + 1).filter((l) => !l.gap).length - 1);
    const todo = [...new Set([...all.slice(start), ...all.slice(0, start)])].filter((x) => !(x in got));
    const blocks = []; let b = [], size = 0;
    todo.forEach((x) => { const n = new TextEncoder().encode(x).length + 1; if (size + n > 440 || b.length > 11) { blocks.push(b); b = []; size = 0; } b.push(x); size += n; });
    if (b.length) blocks.push(b);
    const put = (rows, res) => { rows.forEach((x, i) => { got[x] = res[i] && plain(res[i]) !== plain(x) ? res[i] : ''; }); local.set(key, got); paint(); };
    for (const rows of blocks) {
      if (song.stop) return;
      let ok = false;
      if (!online.dead) { try { const res = await online.run(rows); if (res.length === rows.length) { put(rows, res); ok = true; } } catch { online.dead = true; } }
      if (!ok) put(rows, await inside.run(rows));
    }
  };

  /* ------------------------------------------------------------ 3. La pantalla */
  const UI = { open: false, video: false, want: false, map: null, fs: false, song: null, cur: -1, free: 0, es: local.get('mj-lyr-es') === true, raf: 0 };
  let el, box, list, bg, seek, vol, vid, held = null, lastFocus = null, wake = null, inerted = [];
  // Reloj de la letra: el segundo de la canción que suena ahora, venga del disco o del videoclip (null: el video va por una escena sin canción)
  const shift = (g, v) => g[2] + (g[3] === undefined ? 0 : (g[3] - g[2]) * (v - g[0]) / (g[1] - g[0]));   // el video y el disco no corren exactamente a la misma velocidad
  const toSong = (v) => { const m = UI.map; if (!m) return null; const g = m.find((x) => v >= x[0] && v <= x[1]); return g ? v + shift(g, v) : null; };
  const toClip = (s) => { const m = UI.map; if (!m) return 0; let best = 0, bd = 1e9; m.forEach((x) => { const a = x[0] + x[2], b = x[1] + shift(x, x[1]), d = s < a ? a - s : s > b ? s - b : 0; if (d < bd) { bd = d; best = x[0] + (clamp(s, a, b) - a) / (b - a) * (x[1] - x[0]); } }); return best; };
  const media = () => (UI.video ? vid : audio);
  const clock = () => (UI.video ? toSong(vid.currentTime) : audio.currentTime);
  const ico = (n) => `<i class="bi bi-${n}" aria-hidden="true"></i>`;

  const build = () => {
    const font = document.createElement('link'); font.rel = 'stylesheet'; font.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&display=swap'; document.head.append(font);
    el = document.createElement('section'); el.className = 'lyr'; el.id = 'lyr'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Letra de la canción');
    el.innerHTML = `<canvas class="lyr-bg" width="72" height="72" aria-hidden="true"></canvas>
      <button type="button" class="lyr-close" aria-label="Cerrar la letra">${ico('chevron-down')}</button>
      <div class="lyr-tools"><button type="button" class="lyr-tool lyr-vid-btn" aria-pressed="false" hidden>${ico('camera-video-fill')}<span>Video</span></button><button type="button" class="lyr-tool lyr-fs-btn" aria-pressed="false" aria-label="Pantalla completa" title="Pantalla completa (F)">${ico('arrows-fullscreen')}</button></div>
      <div class="lyr-head"><div class="lyr-art"><img class="lyr-cover" alt="" width="640" height="640"><video class="lyr-video" playsinline preload="none"></video></div><div class="lyr-meta"><h2 class="lyr-title"></h2><p class="lyr-artist"></p></div></div>
      <div class="lyr-main"><div class="lyr-box" tabindex="0" role="group" aria-label="Letra. Flechas arriba y abajo para cambiar de frase"><ol class="lyr-list"></ol></div></div>
      <div class="lyr-ctrl">
        <div class="lyr-prog"><input type="range" class="lyr-seek" min="0" max="1000" value="0" aria-label="Progreso de la canción"><div><span class="lyr-t0">0:00</span><span class="lyr-t1">-0:00</span></div></div>
        <div class="lyr-btns"><button type="button" data-l="prev" aria-label="Canción anterior">${ico('rewind-fill')}</button><button type="button" class="lyr-play" data-l="play" aria-label="Reproducir">${ico('play-fill')}</button><button type="button" data-l="next" aria-label="Canción siguiente">${ico('fast-forward-fill')}</button></div>
        <div class="lyr-vol">${ico('volume-off-fill')}<input type="range" class="lyr-volume" min="0" max="1" step="0.01" aria-label="Volumen">${ico('volume-up-fill')}</div>
      </div>
      <button type="button" class="lyr-es-btn" aria-pressed="false">${ico('translate')}<span>Traducir</span></button>
      <p class="visually-hidden" role="status" aria-live="polite"></p>`;
    document.body.append(el);
    box = $('.lyr-box', el); list = $('.lyr-list', el); bg = $('.lyr-bg', el).getContext('2d'); seek = $('.lyr-seek', el); vol = $('.lyr-volume', el); vid = $('.lyr-video', el);

    $('.lyr-close', el).addEventListener('click', close);
    $('.lyr-es-btn', el).addEventListener('click', () => { UI.es = !UI.es; local.set('mj-lyr-es', UI.es); applyES(); });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-l]');
      if (b) { if (b.dataset.l === 'play') toggle(); else $(b.dataset.l === 'prev' ? '#prevBtn' : '#nextBtn').click(); return; }
      if (e.target.closest('.lyr-retry')) { show(MJ.current()); return; }
      const li = e.target.closest('.lyr-line'); if (li && UI.song) jump(Number(li.dataset.i));
    });
    seek.addEventListener('input', () => { held = seek.value / 1000; paintBar(); });
    seek.addEventListener('change', () => { const m = media(); if (m.duration) m.currentTime = held * m.duration; held = null; UI.free = 0; });
    vol.addEventListener('input', () => { const v = $('#volume'); v.value = vol.value; v.dispatchEvent(new Event('input')); vol.style.setProperty('--v', vol.value); });
    // Si la persona desplaza la letra con la mano, se le deja leer y luego vuelve sola al punto en que va la canción
    const loose = () => { UI.free = performance.now() + 3800; el.classList.add('is-free'); };
    ['wheel', 'touchmove'].forEach((ev) => box.addEventListener(ev, loose, { passive: true }));
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); const L = UI.song ? UI.song.lines : [], d = e.key === 'ArrowDown' ? 1 : -1; let i = UI.cur + d;
        while (L[i] && L[i].gap) i += d; if (L[i]) jump(i);
      }
      if (e.key === 'PageDown' || e.key === 'PageUp') loose();
    });
    let pt = 0; box.addEventListener('mousemove', () => { el.classList.add('is-ptr'); clearTimeout(pt); pt = setTimeout(() => el.classList.remove('is-ptr'), 1600); }, { passive: true });   // el realce bajo el cursor solo si de verdad se está usando
    let y0 = null; const head = $('.lyr-head', el);
    head.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
    head.addEventListener('touchend', (e) => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 60) close(); y0 = null; }, { passive: true });
    let rz = 0; addEventListener('resize', () => { if (UI.open) { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => place()); } });
    ['play', 'pause', 'volumechange'].forEach((ev) => { audio.addEventListener(ev, () => { if (UI.open) paintState(); }); vid.addEventListener(ev, () => { if (UI.open) paintState(); }); });
    audio.addEventListener('volumechange', () => { vid.volume = audio.volume; vid.muted = audio.muted; });
    $('.lyr-vid-btn', el).addEventListener('click', () => (UI.video || UI.want ? toSongMode(true) : toVideo()));
    $('.lyr-tools', el).addEventListener('click', (e) => { if (e.detail) box.focus({ preventScroll: true }); });   // tras un clic, la barra espaciadora vuelve a ser pausa
    let woke = false; el.addEventListener('pointerdown', () => { woke = el.classList.contains('is-idle'); }, { capture: true, passive: true });   // con los mandos escondidos, el primer toque solo los trae de vuelta
    $('.lyr-art', el).addEventListener('click', () => { if (UI.video && !woke) toggle(); });
    audio.addEventListener('play', () => { if (!UI.open) return; if (UI.want && UI.next) { UI.next = false; toVideo(0); } else if (UI.video) toSongMode(false); });
    vid.addEventListener('ended', () => { $('#nextBtn').click(); });
    vid.addEventListener('waiting', () => el.classList.add('is-wait')); vid.addEventListener('playing', () => el.classList.remove('is-wait')); vid.addEventListener('timeupdate', () => { if (UI.video && !vid.seeking && vid.readyState > 2) el.classList.remove('is-wait'); });
    // Pantalla completa de verdad: se pide sobre toda la página para que el cursor y los avisos sigan ahí
    const D = document, root = D.documentElement, ask = root.requestFullscreen || root.webkitRequestFullscreen, fsEl = () => D.fullscreenElement || D.webkitFullscreenElement;
    UI.exitFS = () => { if (fsEl()) (D.exitFullscreen || D.webkitExitFullscreen).call(D); };
    UI.toggleFS = () => { if (fsEl()) UI.exitFS(); else { const r = ask && ask.call(root, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } };
    const fb = $('.lyr-fs-btn', el); if (!ask) fb.hidden = true; fb.addEventListener('click', UI.toggleFS);
    const fsPaint = () => { UI.fs = !!fsEl(); el.classList.toggle('is-fs', UI.fs); fb.setAttribute('aria-pressed', String(UI.fs)); fb.setAttribute('aria-label', UI.fs ? 'Salir de pantalla completa' : 'Pantalla completa'); fb.innerHTML = ico(UI.fs ? 'fullscreen-exit' : 'arrows-fullscreen'); stir(); requestAnimationFrame(() => { if (UI.open && UI.song && !UI.free) place(); }); };
    ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => D.addEventListener(ev, fsPaint));
    // En pantalla completa los mandos se apartan solos; vuelven al mover el cursor, tocar o usar el teclado
    let idleT = 0; const stir = () => { el.classList.remove('is-idle'); D.body.classList.remove('lyr-idle'); clearTimeout(idleT); if (UI.fs) idleT = setTimeout(() => { if (UI.fs && UI.open && !media().paused && !el.querySelector('.lyr-ctrl :focus-visible, .lyr-tools :focus-visible')) { el.classList.add('is-idle'); D.body.classList.add('lyr-idle'); } }, 2600); };
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => el.addEventListener(ev, stir, { passive: true })); UI.stir = stir;
    document.addEventListener('visibilitychange', () => { if (UI.open && !document.hidden) stayAwake(); });
    if (document.documentElement.classList.contains('no-vol')) el.classList.add('no-volume');
  };

  /* Videoclip en el mismo sitio de la portada: entra por donde va la canción y, al volver, la canción sigue donde quedó el video */
  const toggle = () => { if (UI.video) { if (vid.paused) vid.play().catch(() => {}); else vid.pause(); } else MJ.toggle(); };
  const paintVid = () => {
    const t = MJ.current(), c = MJ.clipOf(t), b = $('.lyr-vid-btn', el), on = UI.video || UI.want; b.hidden = !c;
    b.setAttribute('aria-pressed', String(!!(c && on))); b.innerHTML = ico(on ? 'disc-fill' : 'camera-video-fill') + `<span>${on ? 'Portada' : 'Video'}</span>`; b.setAttribute('aria-label', on ? 'Volver a la portada' : 'Ver el videoclip aquí mismo');
    el.classList.toggle('is-video', !!(c && UI.video));
  };
  let vt = 0;
  const toVideo = (from) => {
    const t = MJ.current(), c = MJ.clipOf(t); if (!c) { UI.want = false; paintVid(); return; }
    const my = ++vt, slug = MJ.slugOf(t), start = from === undefined; UI.want = true; UI.map = CLIP[t.key] || null; paintVid(); el.classList.add('is-wait');
    vid.volume = audio.volume; vid.muted = true; vid.poster = `assets/video/clips/${slug}.jpg`; vid.src = `assets/video/clips/${slug}.mp4`;
    vid.onloadedmetadata = () => { if (my !== vt) return; vid.style.aspectRatio = `${vid.videoWidth || 16} / ${vid.videoHeight || 9}`; const at = start ? toClip(audio.currentTime + (audio.paused ? 0 : 0.35)) : 0; if (at > 0.5) vid.currentTime = Math.min(at, vid.duration - 1); };
    const enter = () => { if (my !== vt || UI.video) return; UI.video = true; vid.muted = audio.muted; audio.pause(); el.classList.remove('is-wait'); paintVid(); paintState(); if (UI.song) UI.cur = -2; UI.free = 0; };
    let aligned = !start || audio.paused || !UI.map;                          // mientras cargaba, la canción siguió: se salta al segundo que suena ahora
    vid.onplaying = () => { if (my !== vt || UI.video) return; const at = toClip(audio.currentTime + 0.12); if (!aligned && Math.abs(at - vid.currentTime) > 0.12) { aligned = true; vid.currentTime = at; } else enter(); };
    vid.onerror = () => { if (my !== vt) return; UI.want = false; const was = UI.video; UI.video = false; paintVid(); el.classList.remove('is-wait'); $('[role="status"]', el).textContent = 'No se pudo cargar el video'; if (was) MJ.toggle(); };
    if (!start) audio.pause();
    vid.play().catch((e) => { if (my === vt && e.name === 'NotAllowedError') enter(); });
  };
  const toSongMode = (resume) => {                                          // resume: la canción retoma donde iba el video
    vt++; const was = UI.video, on = was && !vid.paused, at = was ? toSong(vid.currentTime) : null; UI.video = UI.want = UI.next = false; vid.onplaying = vid.onerror = vid.onloadedmetadata = null;
    if (was && resume && at !== null) audio.currentTime = Math.max(0, at);
    vid.pause(); vid.removeAttribute('src'); vid.load(); el.classList.remove('is-wait'); paintVid(); if (UI.song) UI.cur = -2;
    const t = MJ.current(), im = $('.lyr-cover', el); if (t && im.naturalWidth) { paintTile(im); drawBg(performance.now(), true); }
    if (resume && on && audio.paused) MJ.toggle(); paintState();
  };

  /* Fondo: los colores de la portada fundidos y girando despacio */
  const N = 72, tile = document.createElement('canvas'), soft = document.createElement('canvas'); tile.width = tile.height = soft.width = soft.height = N;
  const paintTile = (img) => {
    const c = tile.getContext('2d', { willReadFrequently: true }), s = document.createElement('canvas'), k = s.getContext('2d'); s.width = s.height = 8;
    c.imageSmoothingQuality = k.imageSmoothingQuality = 'high'; c.globalAlpha = 1; c.drawImage(img, 0, 0, 32, 32); k.drawImage(tile, 0, 0, 32, 32, 0, 0, 8, 8);
    c.drawImage(s, 0, 0, N, N); for (let i = 1; i < 7; i++) { c.globalAlpha = 1 / (i + 1); const a = i * 1.05; c.drawImage(s, Math.cos(a) * 3 - 3, Math.sin(a) * 3 - 3, N + 6, N + 6); }
    const d = c.getImageData(0, 0, N, N), p = d.data, px = p.length / 4, m = [0, 0, 0]; let sat = 0, sum = 0;
    for (let i = 0; i < p.length; i++) if (i % 4 < 3) m[i % 4] += p[i] / px;
    const g0 = (m[0] + m[1] + m[2]) / 3;                                      // se resta parte del tono medio: así asoman los demás colores de la portada
    for (let i = 0; i < p.length; i += 4) sat += (Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2])) / px;
    const boost = clamp(95 / (sat + 6), 1.2, 3.4), v = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 4) { const r = [0, 1, 2].map((q) => p[i + q] - (m[q] - g0) * (sat > 6 ? 0.55 : 0)), g = r[0] * 0.3 + r[1] * 0.59 + r[2] * 0.11; for (let q = 0; q < 3; q++) v[i + q] = clamp(g + (r[q] - g) * boost, 0, 255); sum += (v[i] * 0.3 + v[i + 1] * 0.59 + v[i + 2] * 0.11) / px; }
    const f = clamp(82 / (sum + 1), 0.35, 2.2); for (let i = 0; i < p.length; i += 4) for (let q = 0; q < 3; q++) p[i + q] = 175 * (1 - Math.exp(-(v[i + q] * f) / 130));
    c.globalAlpha = 1; c.putImageData(d, 0, 0);
    const z = soft.getContext('2d'); z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, N, N); z.drawImage(tile, 0, 0);
    const r = z.createRadialGradient(N / 2, N / 2, N * 0.08, N / 2, N / 2, N / 2); r.addColorStop(0, '#000'); r.addColorStop(0.45, 'rgba(0,0,0,.72)'); r.addColorStop(1, 'transparent'); z.globalCompositeOperation = 'destination-in'; z.fillStyle = r; z.fillRect(0, 0, N, N);
  };
  let bgT = 0; const tiny = document.createElement('canvas'); tiny.width = 8; tiny.height = 6;
  const drawBg = (now, force) => {
    if (!force && now - bgT < 50) return; bgT = now; const s = now / 1000;
    if (UI.video) {                                                         // con video, el fondo se tiñe con la escena
      if (vid.readyState < 2) return; const k = tiny.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(vid, 0, 0, 8, 6); bg.globalAlpha = 0.14; bg.imageSmoothingQuality = 'high'; for (let q = 0; q < 2; q++) bg.drawImage(tiny, -5 + q * 3, -5 + q * 3, N + 8, N + 8); bg.globalAlpha = 1; return;
    }
    [[tile, 36, 36, 124, s * 0.05], [soft, 12 + 10 * Math.sin(s * 0.13), 56 + 6 * Math.cos(s * 0.17), 104, 2 - s * 0.09], [soft, 60 + 8 * Math.cos(s * 0.1), 14 + 8 * Math.sin(s * 0.15), 96, 4 + s * 0.11]].forEach(([im, x, y, w, a]) => { bg.save(); bg.translate(x, y); bg.rotate(a); bg.drawImage(im, -w / 2, -w / 2, w, w); bg.restore(); });
  };

  /* Mueve la letra a su sitio y deja que cada frase llegue con un pequeño retraso, como una ola */
  const flip = (change, still) => {
    const rows = [...list.children], h = box.clientHeight, lim = h * 0.7;
    const was = still || reduce ? null : rows.map((r) => r.getBoundingClientRect().top);
    if (was) rows.forEach((r) => { if (r._a) { r._a.cancel(); r._a = null; } });
    change();
    if (!was) return;
    const top = box.getBoundingClientRect().top;
    const now = rows.map((r) => r.getBoundingClientRect());
    rows.forEach((r, i) => {
      if (!now[i].height || now[i].bottom < top - h * 0.6 || now[i].top > top + h * 1.6) return;
      const dy = clamp(was[i] - now[i].top, -lim, lim); if (Math.abs(dy) < 0.5) return;
      const wait = clamp(i - UI.cur + 1, 0, 9) * 38;
      r._a = r.animate([{ transform: `translate3d(0,${dy}px,0)` }, { transform: 'none' }], { duration: 720, delay: dy > 0 ? wait : 0, easing: 'cubic-bezier(.22,.9,.24,1)', fill: 'backwards' });
    });
  };
  const place = () => { const r = list.children[UI.cur < 0 ? 0 : UI.cur]; if (r) box.scrollTop = r.offsetTop - box.clientHeight * (UI.fs && UI.video ? 0.2 : small.matches ? 0.12 : 0.3); };
  const mark = () => { [...list.children].forEach((r, i) => { const d = Math.abs(i - UI.cur); r.classList.toggle('is-on', i === UI.cur); r.style.setProperty('--d', UI.cur < 0 ? 2 : Math.min(d, 6)); }); };
  const wipe = (l) => { if (!l.w) return; l.w.forEach((w) => { w.p = -1; if (w.el) { w.el.style.removeProperty('--p'); w.el.className = 'lyr-w'; } }); };
  const setCur = (i, still) => {
    const old = UI.cur; if (i === old && !still) return;
    if (old > -1 && UI.song.lines[old] && !(clock() < UI.song.lines[old].end - 0.05 && i > old)) wipe(UI.song.lines[old]);
    flip(() => { UI.cur = i; mark(); if (!UI.free) place(); }, still);
  };
  const jump = (i) => { const l = UI.song.lines[i]; if (!l || (UI.video && !UI.map)) return; UI.free = 0; el.classList.remove('is-free'); media().currentTime = Math.max(0, UI.video ? toClip(l.t - 0.05) : l.t - 0.05); if (media().paused) toggle(); };

  const paintBar = () => {
    const m = media(), d = m.duration || (UI.video ? 0 : (MJ.current() || {}).dur) || 0, t = held === null ? m.currentTime : held * d; if (!d) return;
    if (held === null) seek.value = (t / d) * 1000; seek.style.setProperty('--v', t / d);
    const a = fmt(t), z = `-${fmt(d - t)}`, A = $('.lyr-t0', el), Z = $('.lyr-t1', el); if (A.textContent !== a) A.textContent = a; if (Z.textContent !== z) Z.textContent = z;
  };
  // Llena de blanco cada palabra mientras se canta; arranca en su primera letra, no después
  const sing = (l, t) => l.w.forEach((w) => {
    const p = clamp((t + 0.03 - w.s) / Math.min(w.e - w.s, 2.6), 0, 1); if (p === w.p) return; w.p = p;
    w.el.style.setProperty('--p', `${(p ? 6 + p * 94 : -24).toFixed(1)}%`);
    w.el.classList.toggle('is-in', p > 0); w.el.classList.toggle('is-long', p > 0 && p < 1 && w.e - w.s > 0.7);
  });
  const paintState = () => {
    const b = $('.lyr-play', el), on = !media().paused; b.innerHTML = ico(on ? 'pause-fill' : 'play-fill'); b.setAttribute('aria-label', on ? 'Pausar' : 'Reproducir');
    el.classList.toggle('is-playing', on); vol.value = audio.muted ? 0 : audio.volume; vol.style.setProperty('--v', vol.value); stayAwake();
  };
  const frame = (now) => {
    UI.raf = requestAnimationFrame(frame);
    if (!reduce) drawBg(now); paintBar();
    if (UI.free && now > UI.free && !media().paused) { UI.free = 0; el.classList.remove('is-free'); flip(place); }
    const S = UI.song; if (!S || !S.lines.length) return;
    const t = clock(), L = S.lines; let i = UI.cur; if (t === null) return;
    if (!(i > -1 && L[i].t <= t + LEAD && (!L[i + 1] || L[i + 1].t > t + LEAD))) { i = -1; for (let k = 0; k < L.length && L[k].t <= t + LEAD; k++) i = k; }
    if (i !== UI.cur) { L.forEach((q, k) => { if (q.tail && (k >= i || k < i - 3)) { q.tail = false; list.children[k].classList.remove('is-tail'); wipe(q); } }); setCur(i); }
    const l = L[i]; if (!l) return;
    for (let k = Math.max(0, i - 3); k < i; k++) {                          // la frase anterior termina de llenarse aunque ya haya entrado la siguiente
      const q = L[k], on = !q.gap && q.end > t; if (on) sing(q, t); if (on !== !!q.tail) { q.tail = on; list.children[k].classList.toggle('is-tail', on); if (!on) wipe(q); }
    }
    if (!l.gap) sing(l, t); else
    { const p = clamp((t - l.t) / (l.end - l.t), 0, 1); l.dots.forEach((d, k) => { d.style.opacity = 0.28 + 0.72 * clamp(p * 3 - k, 0, 1); }); }
  };


  /* ------------------------------------------------------------ 4. Poner una canción */
  const note = (html) => { list.innerHTML = ''; list.insertAdjacentHTML('beforeend', html); };
  const esLines = () => { const S = UI.song; if (!S) return; flip(() => { S.lines.forEach((l) => { if (l.gap) return; const x = (UI.es && S.es && S.es[l.x]) || ''; if (l.esEl.textContent !== x) l.esEl.textContent = x; }); if (!UI.free) place(); }); };
  const applyES = async () => {
    const b = $('.lyr-es-btn', el), S = UI.song, say = $('[role="status"]', el); b.setAttribute('aria-pressed', String(UI.es)); $('span', b).textContent = UI.es ? 'Español' : 'Traducir'; el.classList.toggle('has-es', UI.es);
    if (!S || !S.lines.length) return;
    if (!UI.es) { S.stop = true; esLines(); return; }
    if (S.busy) { S.stop = false; esLines(); return; }
    S.stop = false; S.busy = true; b.classList.add('is-busy'); say.textContent = 'Traduciendo la letra';
    try { await translate(S, Math.max(0, UI.cur), () => { if (UI.song === S) esLines(); }); if (UI.song === S && UI.es) say.textContent = 'Traducción lista'; }
    catch { if (UI.song === S) { $('span', b).textContent = 'Sin conexión para traducir'; say.textContent = 'No se pudo traducir ahora'; } }
    S.busy = false; if (UI.song === S || !UI.song) b.classList.remove('is-busy');
  };
  let ticket = 0;
  const show = async (t) => {
    const my = ++ticket; if (UI.song) UI.song.stop = true; UI.song = null; UI.cur = -1; UI.free = 0; el.classList.remove('is-free'); $('.lyr-es-btn', el).classList.remove('is-busy');
    if (!t) { $('.lyr-title', el).textContent = ''; note('<li class="lyr-note">Elige una canción para ver su letra.</li>'); return; }
    $('.lyr-title', el).textContent = t.title; $('.lyr-artist', el).textContent = `Michael Jackson — ${t.album}`;
    const im = $('.lyr-cover', el); im.src = t.cover; const paint = () => { if (my !== ticket) return; paintTile(im); drawBg(performance.now(), true); }; if (im.complete && im.naturalWidth) paint(); else im.onload = paint;
    note('<li class="lyr-wait"></li><li class="lyr-wait"></li><li class="lyr-wait"></li><li class="lyr-wait"></li>'); box.scrollTop = 0;
    let got, times; try { [got, times] = await Promise.all([fetchLRC(t), fetchTimes(t)]); } catch { got = null; }
    if (my !== ticket) return;
    if (!got) { note('<li class="lyr-note">No se pudo cargar la letra. Revisa tu conexión.<br><button type="button" class="lyr-retry">Intentar de nuevo</button></li>'); return; }
    const lines = parse(got.text, got.off, t.dur || audio.duration, got.id && got.off === refOf(t).off ? times : null);
    if (!lines.length) { note('<li class="lyr-note">Esta canción todavía no tiene letra sincronizada.</li>'); return; }
    list.innerHTML = '';
    lines.forEach((l, i) => {
      const li = document.createElement('li');
      if (l.gap) { li.className = 'lyr-gap'; li.setAttribute('aria-hidden', 'true'); li.innerHTML = '<span><i></i><i></i><i></i></span>'; l.dots = [...li.querySelectorAll('i')]; list.append(li); return; }
      li.className = `lyr-line${l.bg ? ' is-bg' : ''}`; li.dataset.i = i;
      const p = document.createElement('p'); p.className = 'lyr-en'; p.lang = 'en';
      l.w.forEach((w, k) => { w.el = document.createElement('span'); w.el.className = 'lyr-w'; w.el.textContent = w.x; if (k) p.append(' '); p.append(w.el); });
      l.esEl = document.createElement('p'); l.esEl.className = 'lyr-es'; l.esEl.lang = 'es'; li.append(p, l.esEl); list.append(li);
    });
    list.insertAdjacentHTML('beforeend', '<li class="lyr-foot">Letra sincronizada: LRCLIB. Traducción automática: puede no ser exacta.<br>Las letras pertenecen a sus autores.</li>');
    UI.song = { key: t.key, id: got.id, lines };
    const now = clock() || 0; let i = -1; lines.forEach((l, k) => { if (l.t <= now + LEAD) i = k; }); setCur(i, true);
    if (!reduce) [...list.children].forEach((r, k) => { const d = k - i; if (d > -3 && d < 10) r.animate([{ opacity: 0, transform: 'translate3d(0,46px,0)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: Math.max(0, d) * 45, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); });
    if (UI.es) applyES();
  };

  /* ------------------------------------------------------------ 5. Abrir y cerrar */
  const stayAwake = async () => {                                            // que el teléfono no apague la pantalla a mitad del coro
    try { if (UI.open && !media().paused) { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } else if (wake) await wake.release(); } catch { wake = null; }
  };
  const buttons = () => document.querySelectorAll('[data-lyrics]');
  const open = () => {
    if (UI.open) return; if (!el) build();
    UI.open = true; lastFocus = document.activeElement; el.hidden = false; document.body.classList.add('lyr-open');
    inerted = [...document.body.children].filter((n) => n !== el && !n.inert && !/^(SCRIPT|LINK|STYLE)$/.test(n.tagName)); inerted.forEach((n) => { n.inert = true; });
    void el.offsetWidth; el.classList.add('is-open'); setTimeout(() => { if (UI.open) document.body.classList.add('lyr-full'); }, reduce ? 0 : 560);   // la página tapada deja de pintarse
    buttons().forEach((b) => b.setAttribute('aria-expanded', 'true'));
    if (!MJ.current()) MJ.toggle();
    const t = MJ.current(); if (!UI.song || !t || UI.song.key !== t.key) show(t); else { setCur(UI.cur, true); if (UI.es) applyES(); }
    applyLabel(); paintVid(); paintState(); cancelAnimationFrame(UI.raf); UI.raf = requestAnimationFrame(frame); box.focus({ preventScroll: true });
  };
  const applyLabel = () => { const b = $('.lyr-es-btn', el); b.setAttribute('aria-pressed', String(UI.es)); $('span', b).textContent = UI.es ? 'Español' : 'Traducir'; el.classList.toggle('has-es', UI.es); };
  function close() {
    if (!UI.open) return; if (UI.video || UI.want) toSongMode(true); if (UI.exitFS) UI.exitFS(); document.body.classList.remove('lyr-idle'); el.classList.remove('is-idle'); UI.open = false; el.classList.remove('is-open'); document.body.classList.remove('lyr-open', 'lyr-full'); cancelAnimationFrame(UI.raf); stayAwake();
    inerted.forEach((n) => { n.inert = false; }); buttons().forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    setTimeout(() => { if (!UI.open) el.hidden = true; }, reduce ? 0 : 520);
  }
  document.addEventListener('mj:track', (e) => { if (UI.open) { if (UI.video || UI.want) { const keep = !!MJ.clipOf(e.detail); if (UI.video) { vid.onerror = null; vid.pause(); vid.removeAttribute('src'); vid.load(); UI.video = false; } vt++; UI.want = UI.next = keep; el.classList.remove('is-wait'); } show(e.detail); paintVid(); } else if (UI.song) { UI.song.stop = true; UI.song = null; } });
  addEventListener('keydown', (e) => {
    if (!UI.open) return;
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (UI.fs) UI.exitFS(); else close(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'f' || e.key === 'F') { e.stopPropagation(); UI.toggleFS(); }
    if (e.code === 'Space' && UI.video && !e.target.closest('button, input')) { e.stopPropagation(); e.preventDefault(); toggle(); }
  }, true);
  document.addEventListener('click', (e) => { if (e.target.closest('[data-lyrics]')) { if (UI.open) close(); else open(); } });

  // Botón en la barra del reproductor: con texto en pantallas grandes, solo el micrófono en el teléfono
  const mk = (cls, txt) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.dataset.lyrics = ''; b.setAttribute('aria-label', 'Ver la letra para cantar'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = ico('mic-fill') + txt; return b; };
  $('#queueBtn')?.before(mk('lyr-pill', '<span>Letra</span>'));
  $('#nextBtn')?.after(mk('ctrl ctrl-sm lyr-mini d-md-none', ''));
  MJ.lyrics = { open, close, state: UI };
})();
