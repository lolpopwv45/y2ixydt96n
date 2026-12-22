{
'use strict';
/* ───────── Что легко менять ───────── */
const BOOTS = '#0d0b14';           // цвет сапог
const PUFFER = '#e9ddcf', PARKA = '#465043'; // её белая куртка и его парка на катке
const CAR = '#b9bfcc';              // цвет машины
const TEXT = {
  phone: ['Тебе сообщение', ''],
  court: ['Началось с корта', 'Жми, когда кольцо станет зелёным'],
  game: ['Гейм твой', '«А куда переводить?»  «Не нужно»'],
  ask: 'Где можно качественно выгулять сапоги?',
  steps: { 2: 'Можно в помещении', 4: 'А можно по центру, где тротуар чищенный' },
  title: ['Качественный выгул сапог', 'Прогулка по одной зиме'],
  amma: ['Потом была Амма', '«Дюну» пропустили, зато вещички выгуляли'],
  puff: ['Красиво выпустила', ''],
  ko: ['А это я', 'После одной затяжки'],
  lake: ['Ночь у воды', 'Машина, темнота и разговоры'],
  cabin: ['Стёкла запотели', 'Рисуй пальцем'],
  home: ['Потом домой', 'Помаши на прощание'],
  days: ['Прошёл день', ''],
  days2: ['И ещё один', ''],
  trick: ['Каток', 'Сейчас будем учиться тормозить'],
  ten: ['10 из 10', 'Тормозить ты училась красиво'],
  rink: ['Час почти без остановки', ''],
  loop: ['Сначала восьмёрка, потом ещё петля', ''],
  coco: ['А потом ты подарила кокос', 'Потому что запомнила мою историю'],
  open: ['У меня для тебя тоже бумажки', ''],
  fin: ['Без срока', 'Можно не использовать'],
};
const NOTES = [
  ['Найду зал для бадминтона.', 'Готов проигрывать', 'shuttle'],
  ['Помогу с переездом.', 'Коробки на мне', 'box'],
  ['Выгул сапог', 'в любой точке города', 'boot'],
  ['Сходим пошопимся.', 'Вдруг снова сапоги', 'bag'],
  ['Съездить вместе', 'в Екатеринбург', 'road', 'когда захочешь'], // счастливый билет: последняя записка, под стираемым слоем
];
const LUCKY = NOTES.length - 1;
const STEPS = 6;

/* ───────── Основа ───────── */
const $ = id => document.getElementById(id);
const canvas = $('c'), talk = $('talk'), nav = $('nav'), go = $('go');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = Math.min(innerWidth, innerHeight) < 600;
let seed = 7;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const pick = a => a[Math.floor(rnd(a.length))];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const col = h => new THREE.Color(h);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('sub').textContent = 'Этому браузеру не хватает 3D. Открой ссылку в Chrome или Safari.'; nav.classList.add('off'); throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const FOG = col('#5b5a9e');
scene.fog = new THREE.FogExp2(FOG, .0105);
const camera = new THREE.PerspectiveCamera(42, 1, .1, 400);

/* ───────── Небо ───────── */
const amb = { value: .3 }, time = { value: 0 }, disc = { value: 1 }, starry = { value: 1 };
const moonDir = V(-.52, .5, -.69).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { amb, disc, starry, top: { value: col('#12163f') }, mid: { value: col('#4a4a9c') }, low: { value: col('#c98bb0') }, sun: { value: col('#ffb08a') }, moon: { value: moonDir } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,sun,moon;uniform float amb,disc,starry;
  float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  void main(){vec3 v=normalize(d);float h=abs(v.y);
   vec3 c=mix(low,mid,smoothstep(0.,.24,h));c=mix(c,top,smoothstep(.12,.7,h));
   float g=pow(max(dot(normalize(vec3(v.x,0.,v.z)),vec3(0.,0.,-1.)),0.),3.)*exp(-h*8.);
   c+=sun*g*.55;
   float m=max(dot(v,moon),0.);c+=disc*vec3(.75,.82,1.)*(smoothstep(.99935,.9996,m)*2.2+pow(m,260.)*.35+pow(m,24.)*.08);
   vec3 q=v*170.;vec3 k=floor(q);float r=h3(k);
   float s=step(.9972,r)*smoothstep(.45,.0,length(fract(q)-.5))*smoothstep(.12,.5,h);
   c=c*mix(.32,1.,amb)+s*starry*vec3(1.,.96,.9)*(.5+r*.6);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }` }));
scene.add(sky);

/* отражения для кожи и льда */
{
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 d;void main(){float h=normalize(d).y;vec3 c=mix(vec3(.62,.36,.5),vec3(.1,.12,.36),smoothstep(-.02,.5,h));c=mix(vec3(.2,.21,.42),c,smoothstep(-.25,.02,h));gl_FragColor=vec4(c,1.);}' })));
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(rnd(.5, 1.1), 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5, 2.4) }));
    const a = i / 9 * 6.28; m.position.set(Math.cos(a) * 11, rnd(1.5, 6), Math.sin(a) * 11); s.add(m);
  }
  const p = new THREE.PMREMGenerator(renderer);
  scene.environment = p.fromScene(s, .03).texture; p.dispose();
}

/* ───────── Свет ───────── */
const hemi = new THREE.HemisphereLight('#8f97ea', '#5a4d8c', 1);
const moon = new THREE.DirectionalLight('#a9b8ff', 2);
moon.castShadow = true;
moon.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
moon.shadow.bias = -.0006; moon.shadow.normalBias = .04;
const lampLight = new THREE.SpotLight('#ffb375', 0, 22, 1.15, .8, 1.6);
lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024); lampLight.shadow.bias = -.002;
const pairLight = new THREE.PointLight('#ffc18f', 0, 16, 1.7);
scene.add(hemi, moon, moon.target, lampLight, lampLight.target, pairLight);

/* ───────── Каток: восьмёрка и петля ───────── */
const RZ = -46, RL = 13, RW = 6.6, RR = 4.1, HW = 2;
const track = [];
{
  const raw = [];
  for (let i = 0; i <= 420; i++) { const t = Math.PI + i / 420 * Math.PI * 2; raw.push([RW * Math.sin(2 * t), RL * Math.cos(t)]); }
  for (let i = 1; i <= 160; i++) { const f = i / 160 * Math.PI * 2; raw.push([RR * Math.sin(f), -RL - RR + RR * Math.cos(f)]); }
  let s = 0;
  raw.forEach((p, i) => { if (i) s += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]); track.push({ x: p[0], z: p[1] + RZ, s }); });
}
const LEN = track[track.length - 1].s;
function at(s) {
  s = ((s % LEN) + LEN) % LEN;
  let a = 0, b = track.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; track[m].s <= s ? a = m : b = m; }
  const p = track[a], q = track[b], t = (s - p.s) / (q.s - p.s), l = Math.hypot(q.x - p.x, q.z - p.z);
  return { x: mix(p.x, q.x, t), z: mix(p.z, q.z, t), dx: (q.x - p.x) / l, dz: (q.z - p.z) / l };
}
function toTrack(x, z) {
  if (x < -26 || x > 26 || z > -12 || z < -86) return 30;
  let m = 1e9; for (let i = 0; i < track.length; i += 3) { const p = track[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m);
}

/* ───────── Рельеф снега ───────── */
const COURT = V(-68, 0, -12), AMMA = V(7.2, 0, -4.5), LAKE = V(66, 0, -18), shore = z => 71.5 + (noise(z * .09, 5) - .5) * 5 + Math.abs(z - LAKE.z) * .05;
function height(x, z, d = toTrack(x, z)) {
  const ax = Math.abs(x), out = d - HW;
  if (out < 0) return out * 1.2;
  const near = smooth(0, 2.4, out), street = smooth(3, 13, ax);
  let y = .1 + noise(x * .11 + 40, z * .11) * 1.1 * (z > -26 ? street : 1) * smooth(4, 14, out);
  y += noise(x * .6, z * .6) * .09;
  y += .46 * Math.exp(-(((ax - 3.7 - noise(z * .25, 3) * .5) / .62) ** 2)) * (.6 + .7 * noise(z * .7, 8)) * smooth(-29, -24, z);
  if (x > 40) { y = mix(y, .12, smooth(7, 2.6, Math.abs(z - LAKE.z))); y = mix(y, -1.8, smooth(0, 6, x - shore(z))); }
  if (x > 4 && x < 15) y *= 1 - smooth(5.6, 4.2, Math.abs(z - AMMA.z)) * smooth(4.2, 5.4, x);
  if (x < -44) y = mix(y, .08, smooth(22, 14, Math.hypot(x - COURT.x, z - COURT.z)));
  return y * near + (.42 + .4 * noise(x * .8, z * .8)) * Math.exp(-(((out - .72) / .55) ** 2)) + .02 * near;
}

/* ───────── Огни: одна система ореолов ───────── */
const ON = { value: new Array(16).fill(0) };     // 0–9 фонари улицы, 10 город, 11 каток, 12 ёлка
const glows = [], under = [];
const glow = (x, y, z, size, c, g, mirror) => { const k = col(c); glows.push([x, y, z, size, k.r, k.g, k.b, g]); if (mirror) under.push([x, -y, z, size * .9, k.r * .6, k.g * .6, k.b * .6, g]); };
const view = { value: 1 };
function glowPoints(list, order) {
  const n = list.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), g = new Float32Array(n);
  list.forEach((a, i) => { p.set(a.slice(0, 3), i * 3); s[i] = a[3]; c.set(a.slice(4, 7), i * 3); g[i] = a[7]; });
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.BufferAttribute(p, 3)); b.setAttribute('aC', new THREE.BufferAttribute(c, 3));
  b.setAttribute('aS', new THREE.BufferAttribute(s, 1)); b.setAttribute('aG', new THREE.BufferAttribute(g, 1));
  const m = new THREE.Points(b, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ON, view, time },
    vertexShader: `attribute vec3 aC;attribute float aS,aG;uniform float ON[16],view,time;varying vec3 c;
    void main(){vec4 m=modelViewMatrix*vec4(position,1.);float o=ON[int(aG+.5)];
     float tw=aG>10.5?.82+.18*sin(time*1.7+position.x*3.1+position.z*2.3):1.;
     c=aC*o*tw*exp(-pow(length(m.xyz)*.0085,2.));m.z+=aS*.35;gl_Position=projectionMatrix*m;gl_PointSize=min(aS*view/max(-m.z,.1),700.);}`,
    fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
     float g=pow(1.-d,2.4)*.42+exp(-d*d*70.)*1.5;gl_FragColor=vec4(sqrt(c)*g*vec3(1.05,.92,.8),1.);
    }` }));
  m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m;
}

/* ───────── Сборка геометрии ───────── */
function merge(list) {
  const P = [], N = [], C = [], I = []; let o = 0;
  for (const [g, m, c, fn] of list) {
    const q = g.clone(); if (m) q.applyMatrix4(m);
    const p = q.attributes.position, n = q.attributes.normal, k = col(c || '#fff');
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i));
      const w = fn ? fn(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)) : k; C.push(w.r, w.g, w.b);
    }
    if (q.index) for (const i of q.index.array) I.push(i + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
    o += p.count;
  }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); b.setIndex(I); return b;
}
const M = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
const paint = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: .5, ...o });
const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.SphereGeometry(1, 18, 14), rod = new THREE.CylinderGeometry(1, 1, 1, 10);
const solid = (g, mat, cast = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };

/* ───────── Фонари улицы ───────── */
const lamps = [];
for (let i = 0; i < 10; i++) { const x = i % 2 ? -3.9 : 3.9, z = 18.5 - i * 4.6; lamps.push(V(x, height(x, z), z)); }
const postGeo = merge([
  [lathe([[.24, 0], [.24, .12], [.15, .2], [.13, .55], [.075, .68], [.058, 2.2], [.055, 3.7], [.1, 3.76], [.05, 3.84], [.15, 3.95], [.17, 3.99]], 12), null, '#23264f'],
  [lathe([[.27, 4.55], [.25, 4.6], [.1, 4.78], [.04, 4.9], [0, 4.92]], 8), null, '#23264f'],
  ...[0, 1, 2, 3].map(i => [rod, M(Math.cos(i * 1.57 + .78) * .2, 4.27, Math.sin(i * 1.57 + .78) * .2, 0, .014, .58, .014), '#23264f']),
  [lathe([[0, 4.99], [.12, 4.96], [.24, 4.78], [.28, 4.63], [.25, 4.6]], 14), null, '#eef0ff'],
]);
const glassGeo = lathe([[.13, 3.99], [.22, 4.54]], 8);
const inst = (g, mat, list, cast = true, parent = scene) => {
  const m = new THREE.InstancedMesh(g, mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
};
const metal = paint({ roughness: .5, metalness: .2 });
inst(postGeo, metal, lamps.map(p => M(p.x, p.y - .05, p.z)));
const glass = inst(glassGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), lamps.map(p => M(p.x, p.y - .05, p.z)), false);
const glassOff = col('#2b2f66'), globeOn = new THREE.Color(3, 1.75, .7), glassOn = new THREE.Color(3.2, 1.9, .85), tmpC = new THREE.Color();
lamps.forEach((p, i) => { glass.setColorAt(i, glassOff); glow(p.x, p.y + 4.22, p.z, 5, '#e87a38', i); glow(p.x, p.y + 4.22, p.z, 1.5, '#ffd9a8', i); });

/* ───────── Дома ───────── */
const city = { value: 0 };
const cells = 4, tex = 1024, cs = tex / cells;
const day = document.createElement('canvas'), nightC = document.createElement('canvas');
day.width = day.height = nightC.width = nightC.height = tex;
{
  const a = day.getContext('2d'), b = nightC.getContext('2d');
  a.fillStyle = '#fff'; a.fillRect(0, 0, tex, tex); b.fillStyle = '#000'; b.fillRect(0, 0, tex, tex);
  for (let i = 0; i < 9000; i++) { a.fillStyle = `rgba(60,50,110,${rnd(.05)})`; a.fillRect(rnd(tex), rnd(tex), rnd(2, 7), rnd(1, 3)); }
  const path = (c, x, y, w, h, arch) => { c.beginPath(); if (arch) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); } else c.rect(x, y, w, h); };
  for (let k = 0; k < 16; k++) {
    const X = (k % 4) * cs, Y = Math.floor(k / 4) * cs;
    a.save(); b.save(); a.translate(X, Y); b.translate(X, Y);
    a.beginPath(); a.rect(0, 0, cs, cs); a.clip(); b.beginPath(); b.rect(0, 0, cs, cs); b.clip();
    const door = k === 15, arch = k % 5 === 1 || door, w = door ? 104 : k % 3 === 0 ? 128 : 100, h = door ? 206 : 158, x = (cs - w) / 2, y = door ? 50 : 42;
    a.fillStyle = 'rgba(70,60,130,.22)'; path(a, x - 15, y - 9, w + 30, h + 22, arch); a.fill();
    a.fillStyle = '#fbf8ff'; path(a, x - 11, y - 11, w + 22, h + 15, arch); a.fill();
    a.fillStyle = '#2b2d66'; path(a, x, y, w, h, arch); a.fill();
    const g = b.createLinearGradient(0, y, 0, y + h), hot = pick([['#ffdfa6', '#ff9a4d'], ['#ffd08c', '#f98a45'], ['#ffe9c4', '#ffb066'], ['#ffc2a0', '#f0785a']]);
    g.addColorStop(0, hot[0]); g.addColorStop(1, hot[1]);
    b.save(); path(b, x + 5, y + 5, w - 10, h - (door ? 5 : 10), arch); b.clip(); b.fillStyle = g; b.fillRect(x, y, w, h);
    b.fillStyle = 'rgba(120,40,20,.5)';
    if (k % 4 === 0) { b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(x + w * .1, y + h * .6, x + w * .02, y + h); b.lineTo(x, y + h); b.fill(); b.beginPath(); b.moveTo(x + w, y); b.lineTo(x + w * .55, y); b.quadraticCurveTo(x + w * .9, y + h * .5, x + w * .98, y + h); b.lineTo(x + w, y + h); b.fill(); }
    if (k % 4 === 1 && !door) { b.beginPath(); b.ellipse(x + w * .34, y + h - 18, 15, 17, 0, 0, 7); b.ellipse(x + w * .34, y + h - 42, 11, 10, 0, 0, 7); b.fill(); b.beginPath(); b.moveTo(x + w * .34 - 11, y + h - 44); b.lineTo(x + w * .34 - 9, y + h - 60); b.lineTo(x + w * .34 - 1, y + h - 50); b.lineTo(x + w * .34 + 9, y + h - 60); b.lineTo(x + w * .34 + 11, y + h - 44); b.fill(); }
    if (k % 4 === 2) { b.fillRect(x + w * .55, y + h - 26, 26, 26); for (let i = 0; i < 7; i++) { b.beginPath(); b.ellipse(x + w * .55 + 13 + (i - 3) * 6, y + h - 44, 4, 21, (i - 3) * .28, 0, 7); b.fill(); } }
    if (k % 4 === 3 && !door) { b.fillRect(x + w * .3, y, 2, 34); b.beginPath(); b.moveTo(x + w * .3 - 20, y + 54); b.lineTo(x + w * .3 - 9, y + 33); b.lineTo(x + w * .3 + 11, y + 33); b.lineTo(x + w * .3 + 22, y + 54); b.fill(); }
    b.restore();
    if (door) { a.fillStyle = '#5b2340'; a.fillRect(x, y + 74, w, h); b.fillStyle = '#000'; b.fillRect(x, y + 74, w, h); a.fillStyle = '#7b3355'; a.fillRect(x + 12, y + 92, 34, 88); a.fillRect(x + w - 46, y + 92, 34, 88); }
    else {
      for (const c of [a, b]) { c.fillStyle = c === a ? '#f6f2ff' : '#000'; c.fillRect(x + w / 2 - 4, y, 8, h); c.fillRect(x, y + h * .36, w, 7); }
      a.fillStyle = '#cfc9ee'; a.fillRect(x - 17, y + h + 6, w + 34, 9);
      a.fillStyle = '#fff'; a.beginPath(); a.moveTo(x - 17, y + h + 7); a.quadraticCurveTo(x, y + h - 12, x + w * .4, y + h - 7); a.quadraticCurveTo(x + w, y + h - 15, x + w + 17, y + h + 7); a.fill();
    }
    a.restore(); b.restore();
  }
}
const Tx = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const wall = { p: [], n: [], u: [], c: [], o: [], i: [] }, trims = [], roofs = [], homes = [];
const BW = 1.75, BH = 2.15;
function quad(o, r, u, n, uv, c, on) {
  const k = wall.p.length / 3;
  for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    wall.p.push(o.x + r.x * a + u.x * b, o.y + r.y * a + u.y * b, o.z + r.z * a + u.z * b); wall.n.push(n.x, n.y, n.z);
    wall.u.push(uv[0] + uv[2] * a, uv[1] + uv[3] * b); wall.c.push(c.r, c.g, c.b); wall.o.push(on);
  }
  wall.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
const WALLS = ['#d98a86', '#e6b98f', '#8fa3c9', '#c9a0b8', '#e8d3bf', '#7fa39f', '#b8738a', '#9a94cc'];
function house(x, z, nx, nz, floors, ry = 0, y0) {
  if (y0 === undefined && (toTrack(x, z) < 11 || (Math.abs(x - 9.8) < nx * BW / 2 + 2.9 && Math.abs(z - AMMA.z) < nz * BW / 2 + 3.7))) return;
  const w = nx * BW, d = nz * BW, h = floors * BH, y = y0 ?? Math.min(height(x, z), .8) - .25, c = col(y0 ? '#e6b98f' : pick(WALLS)), base = M(x, y, z, ry);
  const far = clamp(Math.hypot(x, z - 14) / 85);
  homes.push([x, z, Math.max(w, d)]);
  for (let s = 0; s < 4; s++) {
    const n = s % 2 ? nz : nx, a = s * Math.PI / 2, off = s % 2 ? w / 2 : d / 2, W = n * BW, m = base.clone().multiply(M(0, 0, 0, a));
    const R = V(BW, 0, 0).transformDirection(m).multiplyScalar(BW), N = V(0, 0, 1).transformDirection(m), U = V(0, BH, 0);
    const doorAt = Math.floor(n / 2);
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const o = V(-W / 2 + i * BW, f * BH, off).applyMatrix4(m), k = y0 === undefined && f === 0 && i === doorAt && s % 2 === (Math.abs(x) < 14 && z > -28 ? 1 : 0) ? 15 : Math.floor(rnd(15));
      if (k === 15) { const c0 = o.clone().addScaledVector(R, .5); doors.push({ x: c0.x, z: c0.z, y, nx: N.x }); }
      const lit = rnd() < .6 ? clamp(far * .75 + rnd(.22)) : 9, e = .004;
      quad(o, R, U, N, [(k % 4) / 4 + e, 1 - (Math.floor(k / 4) + 1) / 4 + e, .25 - 2 * e, .25 - 2 * e], c, lit);
    }
  }
  const add = (g, m, k) => trims.push([g, base.clone().multiply(m), k]);
  add(box, M(0, h + .06, 0, 0, w + .34, .24, d + .34), '#efe9ff');
  if (floors > 2) add(box, M(0, BH + .02, 0, 0, w + .16, .13, d + .16), '#e9e2fb');
  const along = w > d, L = (along ? w : d) + .5, S = (along ? d : w) / 2 + .42, H = S * rnd(.72, 1.05);
  const sh = new THREE.Shape(); sh.moveTo(-S, 0); sh.lineTo(-S, .1); sh.quadraticCurveTo(-S * .42, H * .5, 0, H); sh.quadraticCurveTo(S * .42, H * .5, S, .1); sh.lineTo(S, 0); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: L - .3, bevelEnabled: true, bevelThickness: .15, bevelSize: .13, bevelSegments: 3, curveSegments: 7 }); g.translate(0, .16, -(L - .3) / 2);
  roofs.push([g, base.clone().multiply(M(0, h + .1, 0, along ? Math.PI / 2 : 0)), '#ffffff']);
  const cx = along ? L * .26 : S * .38, cz = along ? S * .38 : L * .26;
  add(box, M(cx, h + H * .72, cz, 0, .5, 1.5, .5), '#8b5a72'); roofs.push([ball, base.clone().multiply(M(cx, h + H * .72 + .78, cz, 0, .36, .17, .36)), '#ffffff']);
  if (rnd() < .5) smokes.push(V(cx, h + H * .72 + .9, cz).applyMatrix4(base));
}
const smokes = [], doors = [];
for (const s of [-1, 1]) for (let z = 29, i = 0; z > -27; i++) {
  const nz = pick([3, 4, 4, 5]), nx = pick([3, 4]); const L = nz * BW; z -= L / 2;
  house(s * (7.4 + nx * BW / 2 + rnd(.8)), z, nx, nz, pick([2, 3, 3, 4]));
  if (i % 2 === 0) house(s * (19 + rnd(4)), z + rnd(-2, 2), 4, 4, pick([3, 4, 5]), rnd(-.15, .15));
  house(s * (31 + rnd(6)), z + rnd(-3, 3), 4, 5, pick([3, 4, 5]), rnd(-.3, .3));
  z -= L / 2 + rnd(.9, 1.7);
}
house(AMMA.x + 2.63, AMMA.z, 3, 4, 2, 0, 3.4);
for (let i = 0; i < 26; i++) {
  const a = -.62 + i / 25 * (Math.PI + 1.24), r = i % 2 ? 1 : 1.32; house(Math.cos(a) * 27 * r, RZ - 6 - Math.sin(a) * 33 * r, pick([3, 4]), pick([3, 4, 5]), pick([2, 3, 4, 5]), -a + Math.PI / 2 + rnd(-.1, .1));
}
{
  const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', F(wall.p, 3)); g.setAttribute('normal', F(wall.n, 3)); g.setAttribute('uv', F(wall.u, 2)); g.setAttribute('color', F(wall.c, 3)); g.setAttribute('aOn', F(wall.o, 1)); g.setIndex(wall.i);
  const m = new THREE.MeshStandardMaterial({ map: Tx(day), emissiveMap: Tx(nightC), emissive: '#ffb878', emissiveIntensity: 1.5, vertexColors: true, roughness: .85, envMapIntensity: .35 });
  m.onBeforeCompile = s => {
    s.uniforms.uCity = city;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aOn;varying float vOn;uniform float uCity;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn=smoothstep(aOn,aOn+.05,uCity*1.1);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vOn;');
  };
  solid(g, m);
}
const snowMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#e6e8ff', roughness: .95, envMapIntensity: .55 });
solid(merge(trims), paint({ roughness: .9 })); solid(merge(roofs), snowMat);

/* ───────── Ели ───────── */
const makeFir = seg => {
  const parts = [], dark = col('#24476b'), deep = col('#15294f'), white = col('#eef0ff');
  parts.push([rod, M(0, .2, 0, 0, .09, .5, .09), '#4a3350']);
  [[.95, .35, 1.15], [.78, .85, 1.1], [.58, 1.38, 1], [.36, 1.9, .85]].forEach(([r, y, h], k) => {
    const g = lathe([[0, .12], [r * .55, .02], [r, -.08], [r * .93, .06], [r * .58, h * .36], [r * .26, h * .72], [0, h]], seg), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), q = Math.hypot(x, z) / r, f = 1 + .17 * q * Math.sin(a * 9 + k * 1.7) + .06 * Math.sin(a * 4 + k); p.setX(i, x * f); p.setZ(i, z * f); p.setY(i, p.getY(i) - .1 * q * q * (1 + Math.sin(a * 9 + k * 1.7))); }
    g.computeVertexNormals();
    parts.push([g, M(0, y, 0), '#fff', (x, yy, z, n) => { const t = smooth(.18, .62, n + (noise(x * 7 + 9, z * 7 + y * 5) - .5) * .7); return deep.clone().lerp(dark, clamp((yy - y) / h + .3)).lerp(white, t * .93); }]);
  });
  return merge(parts);
};
const firGeo = makeFir(22), firLow = makeFir(phone ? 11 : 16);
const firMat = paint({ roughness: .95, envMapIntensity: .3 }), firs = [], firsNear = [];
const freeSpot = (x, z, r) => homes.every(h => Math.hypot(h[0] - x, h[1] - z) > h[2] * .72 + r);
for (let i = 0; i < 520 && firs.length < 150; i++) {
  const x = rnd(-44, 44), z = rnd(-92, 26), d = toTrack(x, z), s = rnd(1.1, 2.3);
  if (d < HW + 1.6 + s || (Math.abs(x) < 6.4 && z > -30) || (Math.abs(x) < 9 && d < 9 && z > -46) || !freeSpot(x, z, s) || (d > 13 && rnd() < .55)) continue;
  (d < 12 ? firsNear : firs).push(M(x, height(x, z, d) - .12, z, rnd(6), s, s * rnd(.95, 1.25), s));
}
for (const [x, z, s] of [[0, RZ + 7.4, .95], [-1.5, RZ + 6.2, .62], [1.1, RZ - 7, .8]]) firsNear.push(M(x, .05, z, rnd(6), s));
for (let i = 0; i < 400 && firs.length < 205; i++) {
  const lake = i % 2, x = lake ? rnd(47, 72) : rnd(-96, -50), z = lake ? rnd(-52, 18) : rnd(-44, 22), t = rnd(1.3, 2.7);
  if (lake ? Math.abs(z - LAKE.z) < 6.2 + (72 - x) * .12 || x > shore(z) - 2 : Math.abs(x - COURT.x) < 7.5 + t && Math.abs(z - COURT.z) < 14 + t) continue;
  if (!lake && Math.abs(x - COURT.x) < 6 && z > COURT.z) continue;
  firs.push(M(x, height(x, z) - .12, z, rnd(6), t, t * rnd(1, 1.3), t));
}
const TREE = V(0, .2, RZ - RL - RR * 2 - 8.5);
firsNear.push(M(TREE.x, TREE.y - .2, TREE.z, .4, 4.3, 4.6, 4.3));
inst(firLow, firMat, firs); inst(firGeo, firMat, firsNear);
const mirror = new THREE.Group(); mirror.scale.y = -1; scene.add(mirror);
inst(firLow, firMat, firsNear, false, mirror).receiveShadow = false;
for (let i = 0; i < 150; i++) { const t = i / 150, a = t * 44, r = (1 - t) * 3.9 + .15; glow(TREE.x + Math.cos(a) * r, 1.5 + t * 11, TREE.z + Math.sin(a) * r, .62, pick(['#ffb468', '#ffb468', '#ff6d6d', '#ffe2b0', '#8fb8ff']), 12, true); }
glow(TREE.x, 13.2, TREE.z, 6, '#ffb060', 12, true); glow(TREE.x, 13.2, TREE.z, 1.8, '#fff0cc', 12, true);

/* ───────── Гирлянды вокруг катка ───────── */
const poles = [], PN = 20;                       // со стороны улицы оставлен вход
for (let i = 1; i < PN - 1; i++) { const a = (i + .5) / PN * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * 11.8, z = RZ - 4 + Math.sin(a) * 21.5; poles.push(V(x, height(x, z), z)); }
const poleGeo = merge([[lathe([[.16, 0], [.14, .3], [.06, .42], [.05, 5.7], [.1, 5.75], [.1, 5.82], [0, 5.9]], 10), null, '#23264f'], [ball, M(0, 5.9, 0, 0, .13, .1, .13), '#eef0ff']]);
inst(poleGeo, metal, poles.map(p => M(p.x, p.y - .05, p.z))); inst(poleGeo, metal, poles.map(p => M(p.x, p.y - .05, p.z)), false, mirror);
{
  const wire = [], string = (a, b, h, sag, n, size, tones) => {
    let q;
    for (let k = 0; k <= n; k++) {
      const t = k / n, p = V(mix(a.x, b.x, t), mix(a.y, b.y, t) + h - Math.sin(t * Math.PI) * sag, mix(a.z, b.z, t));
      if (q) wire.push(q, p); q = p;
      if (k && k < n) glow(p.x, p.y - .1, p.z, size, tones[k % tones.length], 11, true);
    }
  };
  for (let i = 0; i < poles.length - 1; i++) string(poles[i], poles[i + 1], 4.3, .7, 9, .8, ['#ffb35e', '#ffb35e', '#ff8a5a']);
  for (let i = 0; i < poles.length / 2; i++) { const a = poles[i], b = poles[poles.length - 1 - i], w = Math.abs(a.x - b.x); string(a, b, 5.72, w * .055, Math.round(w / .85), .78, ['#fff4e2', '#e4f5e4', '#fffaf0', '#f2ecff']); }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: '#4c4d8c' })));
}

/* ───────── Деревянный бортик ───────── */
{
  const inside = (x, z) => { let c = false; for (let i = 0, j = track.length - 1; i < track.length; j = i++) { const p = track[i], q = track[j]; if ((p.z > z) !== (q.z > z) && x < (q.x - p.x) * (z - p.z) / (q.z - p.z) + p.x) c = !c; } return c; };
  const off = HW + 1.5, planks = [], stakes = [];
  for (const side of [-1, 1]) {
    let prev = null;
    for (let s = 0; s <= LEN + 1; s += 1.5) {
      const p = at(Math.min(s, LEN - .01)), x = p.x - p.dz * side * off, z = p.z + p.dx * side * off;
      if (toTrack(x, z) < off - .22 || inside(x, z) || (Math.abs(x) < 2.6 && z > RZ + RL)) { prev = null; continue; }
      const c = V(x, height(x, z) - .08, z); stakes.push(M(c.x, c.y + .48, c.z, 0, .11, 1.05, .11));
      if (prev && prev.distanceTo(c) < 3.4) { const d = prev.distanceTo(c), m = prev.clone().add(c).multiplyScalar(.5), ry = Math.atan2(c.x - prev.x, c.z - prev.z); for (const h of [.38, .64, .9]) planks.push(M(m.x, m.y + h, m.z, ry, .055, .17, d + .1, -Math.atan2(c.y - prev.y, d))); }
      prev = c;
    }
  }
  const wood = new THREE.MeshStandardMaterial({ color: '#b9763f', roughness: .75, envMapIntensity: .5 });
  inst(box, wood, planks); inst(box, wood, stakes); inst(box, wood, planks, false, mirror);
}

/* ───────── Фонари-шары и синие деревья ───────── */
const globes = [[-14.2, RZ + 8], [14.2, RZ + 3], [-13.6, RZ - 11], [13.8, RZ - 15]].map(([x, z]) => V(x, height(x, z), z));
inst(merge([[lathe([[.2, 0], [.17, .3], [.07, .45], [.055, 4.6]], 12), null, '#23264f'], [box, M(0, 4.45, 0, 0, .9, .07, .07), '#23264f']]), metal, globes.map(p => M(p.x, p.y - .05, p.z)));
const globeMat = new THREE.MeshBasicMaterial();
inst(ball, globeMat, globes.flatMap(p => [M(p.x - .45, p.y + 4.68, p.z, 0, .3), M(p.x + .45, p.y + 4.95, p.z, 0, .3)]), false);
globes.forEach(p => { glow(p.x, p.y + 4.8, p.z, 6, '#e88a30', 11, true); });
{
  const twig = [], grow = (p, d, l, k) => {
    const q = p.clone().addScaledVector(d, l); twig.push(p, q);
    for (let t = .15; t < 1; t += .26 / l) { const c = p.clone().lerp(q, t); if (k < 4) glow(c.x, c.y, c.z, .46, pick(['#3f74ff', '#5a8cff', '#2f5cff']), 12, true); }
    if (k > 0) for (let i = 0; i < 3; i++) grow(q, d.clone().add(V(rnd(-.75, .75), rnd(.05, .5), rnd(-.75, .75))).normalize(), l * rnd(.62, .8), k - 1);
  };
  for (const [x, z] of [[-9.6, RZ - 21.5], [9.4, RZ - 22.5], [-15.5, RZ - 3]]) { const y = height(x, z); grow(V(x, y - .1, z), V(0, 1, 0), 1.35, 3); glow(x, y + 2.4, z, 5.5, '#1c3aa8', 12, true); }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(twig), new THREE.LineBasicMaterial({ color: '#2a2550' })));
}

/* ───────── Снег на земле ───────── */
{
  const axis = (a, b, c, d, fine, big) => { const r = []; for (let x = a; x < b; x += big) r.push(x); for (let x = b; x < c; x += fine) r.push(x); for (let x = c; x <= d; x += big) r.push(x); return r; };
  const build = (xs, zs, down, skip) => {
  const P = [], D = [], G = [], I = [];
  for (const z of zs) for (const x of xs) {
    const d = toTrack(x, z), y = height(x, z, d) - down; P.push(x, y, z); D.push(d);
    let c = 0, r = 0;
    for (const h of homes) { const q = Math.hypot(h[0] - x, h[1] - z) - h[2] * .5; if (q < 7) c += Math.exp(-Math.max(q, 0) * .55) * .5; }
    if (z < -14) { for (const p of poles) r += .85 / (1 + ((p.x - x) ** 2 + (p.z - z) ** 2) * .16); r += 3.2 / (1 + ((TREE.x - x) ** 2 + (TREE.z - z) ** 2) * .05); }
    G.push(Math.min(c, .8), r);
  }
  const n = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, e = c + 1;
    if (Math.max(D[a], D[b], D[c], D[e]) < HW - 1.1 || (skip && skip(xs[i], zs[j]) && skip(xs[i + 1], zs[j + 1]))) continue;
    I.push(a, c, b, b, c, e);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(G, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const m = new THREE.MeshStandardMaterial({ color: '#e4e6ff', roughness: .93, envMapIntensity: .5 });
  const lp = { value: lamps.map(p => V(p.x, p.y + 4.2, p.z)) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { lp, ON, time, uCity: city });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aG;uniform vec3 lp[10];uniform float ON[16],uCity;varying vec3 vW;varying vec3 vL;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vW=position;float w=0.;for(int i=0;i<10;i++){vec3 l=lp[i]-position;float d2=dot(l,l);w+=ON[i]*max(dot(normalize(l),normal),0.)*7.5/(d2+3.);}
      vL=vec3(1.,.44,.14)*w+vec3(1.,.5,.24)*aG.x*uCity*.55+vec3(1.,.5,.24)*aG.y*ON[11]*.6;`);
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if(vW.y<-.03&&abs(vW.x)<40.)discard;').replace('#include <common>', `#include <common>
      varying vec3 vW;varying vec3 vL;uniform float time;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float q=length(vViewPosition),k=.34*exp(-q*.05);vec2 p=vW.xz*5.;float a=n2(p)+.4*n2(p*3.7);
       vec3 b=vec3(a-n2(p+vec2(.25,0.))-.4*n2(p*3.7+vec2(.9,0.)),0.,a-n2(p+vec2(0.,.25))-.4*n2(p*3.7+vec2(0.,.9)));
       normal=normalize(normal+(viewMatrix*vec4(b*k*2.2,0.)).xyz);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=vL*diffuseColor.rgb;
      {vec2 g=vW.xz*42.;float r=h2(floor(g));vec3 e=normalize(vViewPosition);
       float s=step(.9935,r)*smoothstep(.5,.1,length(fract(g)-.5))*pow(.5+.5*sin(r*900.+dot(e,vec3(41.,23.,57.))),14.);
       totalEmissiveRadiance+=(vec3(.7,.78,1.)+vL*4.)*s*2.2*exp(-length(vViewPosition)*.09);}`);
  };
  const lin = (a, b, d) => { const q = []; for (let x = a; x <= b + .01; x += d) q.push(x); return q; };
  solid(build(axis(-62, -13, 13, 46, .3, 1.5), axis(-120, -70, 34, 60, .32, 2), 0), m, false);
  solid(build(lin(46, 88, .7), lin(-54, 20, .74), 0), m, false);
  solid(build(lin(-200, 140, 5), lin(-190, 130, 5), .5, (x, z) => (x > -61 && x < 45 && z > -118 && z < 58) || (x > 47 && x < 86 && z > -52 && z < 18)), m, false);
}

/* ───────── Лёд и линия света ───────── */
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#c4d2ff'; x.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 60; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 90); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(rnd(512), rnd(1024)); x.scale(rnd(.5, 1.6), rnd(.4, 1.2)); x.fillStyle = g; x.fillRect(-90, -90, 180, 180); x.restore(); }
  x.lineCap = 'round';
  for (let i = 0; i < 420; i++) { x.strokeStyle = `rgba(255,255,255,${rnd(.1, .5)})`; x.lineWidth = rnd(.4, 1.3); x.beginPath(); const a = rnd(512), b = rnd(1024), r = rnd(30, 160), s = rnd(6.28); x.arc(a, b, r, s, s + rnd(.2, .9)); x.stroke(); }
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(22, 44), new THREE.MeshStandardMaterial({ map: Tx(c), color: '#b4c4f6', roughness: .13, metalness: .05, transparent: true, opacity: .68, envMapIntensity: .8 }));
  ice.rotation.x = -Math.PI / 2; ice.position.set(0, 0, RZ - 4); ice.receiveShadow = true; ice.renderOrder = 1; scene.add(ice);
}
const head = { value: -5 };
{
  const P = [], S = [], W = [], I = [], w = 1.7;
  track.forEach((p, i) => { const a = track[Math.max(i - 1, 0)], b = track[Math.min(i + 1, track.length - 1)], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
    P.push(p.x - nx * w, .025, p.z - nz * w, p.x + nx * w, .025, p.z + nz * w); S.push(p.s, p.s); W.push(-w, w); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { head, time, LEN: { value: LEN } },
    vertexShader: 'attribute float aS,aW;varying float s,w;void main(){s=aS;w=aW;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float s,w;uniform float head,time,LEN;
    vec2 ln(float d){float a=fwidth(w);return vec2(smoothstep(.045+a,.02,d),exp(-d*4.6)*.3*smoothstep(1.05,.5,d));}
    void main(){float b=head-s;if(b<0.)discard;vec2 A=ln(abs(w-.6)),B=ln(abs(w+.6));
     float hot=exp(-mod(b,LEN)*.42),p=.5+.5*sin(s*.45-time*2.2);float k=smoothstep(0.,.6,b)*(.62+.2*p*step(LEN,head)+2.4*hot);
     vec3 c=vec3(1.,.3,.26)*(A.x*1.5+A.y*2.)+vec3(1.,.66,.26)*(B.x*1.5+B.y*2.);gl_FragColor=vec4(c*k,1.);
    }` }));
  m.renderOrder = 2; m.frustumCulled = false; scene.add(m);
}

/* ───────── Двое на льду ───────── */
const fluffy = (r, amt, f = 9) => { const g = new THREE.SphereGeometry(r, 34, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, n = 1 + (noise(x * f + 40, y * f + z * f * 1.3 + 40) - .5) * amt; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); return g; };
const ring = (r, t, amt = .34, f = 24) => { const g = new THREE.TorusGeometry(r, t, 16, 96), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (noise(x * f + 40, y * f + z * 30 + 40) - .5) * amt * t / r * 2; p.setXYZ(i, x * n, y * n, z * (1 + (noise(x * f + 9, y * f + 60) - .5) * amt)); } g.computeVertexNormals(); return g; };
const later = [];
function skater(her, parent, cast) {
  const g = new THREE.Group(), tilt = new THREE.Group(), std = (c, r = .8, e = .5) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: e });
  const add = (geo, m, x, y, z, sx = 1, sy = sx, sz = sx, p = tilt) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); q.castShadow = cast; p.add(q); return q; };
  const cloth = std(her ? PUFFER : PARKA, her ? .6 : .8), fur = std(her ? '#fffaf3' : '#d9c6a4', 1, .8), skin = std('#f0c3ab', .6), hair = std(her ? '#19131f' : '#7a5232', .55), eye = std('#241c33', .4), blush = std('#ee9c95', .8), pants = std(her ? '#c4ab94' : '#262536'), blade = new THREE.MeshStandardMaterial({ color: '#dfe6ff', metalness: .9, roughness: .2 }), shoe = std(her ? '#f7f2ea' : '#1b1a26', .5);
  /* куртка: дутые секции, у неё пояс */
  const lo = her ? .86 : .74, body = [[0, lo + .02], [her ? .37 : .33, lo]];
  for (let i = 0; i <= 40; i++) { const t = i / 40, y = mix(lo + .03, 1.68, t), base = her ? mix(.39, .27, smooth(.25, 1, t)) - .075 * Math.exp(-(((y - 1.24) / .055) ** 2)) : mix(.37, .29, smooth(.3, 1, t)); body.push([base + (her ? .032 : .016) * Math.abs(Math.sin(t * Math.PI * (her ? 4.5 : 4))), y]); }
  body.push([.16, 1.74], [0, 1.76]); add(lathe(body, 28), cloth, 0, 0, 0);
  if (her) { const b = add(new THREE.TorusGeometry(.33, .018, 8, 40), std('#d9c9b4'), 0, 1.24, 0); b.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(.06, .012, 6, 16), std('#d9c9b4'), -.06, 1.22, -.33).rotation.z = .5; add(new THREE.TorusGeometry(.06, .012, 6, 16), std('#d9c9b4'), .06, 1.22, -.33).rotation.z = -.5; }
  add(box, std(her ? '#d5c7b5' : '#2c332a'), 0, her ? 1.45 : 1.25, her ? -.285 : -.345, .022, her ? .4 : .8, .03);
  /* воротник и капюшон за спиной */
  const col1 = add(new THREE.TorusGeometry(.17, .085, 12, 26), cloth, 0, 1.74, 0); col1.rotation.x = Math.PI / 2;
  add(ball, cloth, 0, 1.68, .2, .23, .17, .15);
  if (!her) { const h = add(ring(.2, .062), fur, 0, 1.76, .1); h.rotation.x = Math.PI / 2 + .5; h.scale.set(1.12, 1, 1); }
  /* голова */
  add(ball, skin, 0, 1.99, 0, .235, .25, .235); for (const s of [-1, 1]) { add(ball, eye, s * .082, 2.0, -.216, .024, .034, .016); add(ball, blush, s * .135, 1.93, -.18, .042, .028, .02); }
  const sway = [];
  if (her) {
    add(ball, hair, 0, 1.97, .03, .245, .25, .235); add(ball, skin, 0, 1.965, -.035, .215, .222, .215);
    const h = add(ring(.212, .1, .36), fur, 0, 2.15, 0); h.rotation.x = Math.PI / 2 - .06; add(fluffy(.235, .1, 6), fur, 0, 2.2, .01, 1, .72, 1);
    for (const s of [-1, 1]) { const j = new THREE.Group(); j.position.set(s * .2, 1.9, -.03); tilt.add(j); add(lathe([[0, 0], [.055, -.04], [.068, -.16], [.06, -.36], [.036, -.55], [0, -.66]].reverse(), 12), hair, 0, 0, 0, 1, 1, 1, j); j.rotation.z = s * .16; sway.push([j, s]); }
  } else {
    const curls = [];
    for (let i = 0; i < 78; i++) { const a = i * 2.4 + rnd(.5), y = 1 - i / 78 * 1.3, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * q, z = Math.sin(a) * q, k = rnd(.215, .26), w = rnd(.042, .066); if (z < -.4 && y < .55) continue; curls.push([new THREE.SphereGeometry(1, 8, 6), M(x * k, 2.04 + y * k, z * k + .01, 0, w, w * .9, w)]); }
    add(ball, hair, 0, 2.04, .03, .225, .22, .215); add(merge(curls), hair, 0, 0, 0);
  }
  /* ноги и руки */
  const leg = her ? lathe([[0, -.68], [.125, -.68], [.1, -.5], [.082, -.3], [.1, 0], [0, .05]], 14) : lathe([[0, -.64], [.09, -.64], [.09, -.3], [.105, 0], [0, .05]], 14);
  const legs = [-1, 1].map(s => { const j = new THREE.Group(); j.position.set(s * .14, .84, 0); add(leg, pants, 0, 0, 0, 1, 1, 1, j); add(ball, shoe, 0, -.69, -.05, .1, .095, .175, j); add(box, blade, 0, -.8, -.04, .025, .055, .42, j); tilt.add(j); return j; });
  const sleeve = lathe([[0, .06], [.09, .03], [.118, -.09], [.1, -.17], [.115, -.27], [.095, -.36], [.105, -.45], [.07, -.52], [0, -.53]].reverse(), 14);
  const arms = [-1, 1].map(s => { const j = new THREE.Group(); j.position.set(s * .27, 1.56, 0); add(sleeve, cloth, 0, 0, 0, 1, 1, 1, j); add(ball, her ? fur : shoe, 0, -.57, 0, .075, .085, .075, j); tilt.add(j); return j; });
  g.add(tilt); g.scale.setScalar(1.06); parent.add(g); later.push(() => { const parts = [...legs, ...arms, ...sway.map(q => q[0])]; parts.forEach(j => bake(j)); bake(tilt, parts); });
  const move = (s, side, t, go) => {
    const p = at(s), q = at(s + 1.2), turn = Math.atan2(p.dx * q.dz - p.dz * q.dx, p.dx * q.dx + p.dz * q.dz), ph = t * 3.4 + (side > 0 ? 0 : .5);
    g.position.set(p.x - p.dz * side * .6, 0, p.z + p.dx * side * .6); g.rotation.y = Math.atan2(-p.dx, -p.dz);
    tilt.rotation.z = -turn * 1.1 * go + Math.sin(ph) * .06 * go; tilt.rotation.x = -.12 * go; tilt.position.set(0, 0, 0);
    legs[0].rotation.set(Math.max(0, Math.sin(ph)) * .55 * go, 0, -Math.max(0, Math.sin(ph)) * .32 * go); legs[1].rotation.set(Math.max(0, -Math.sin(ph)) * .55 * go, 0, Math.max(0, -Math.sin(ph)) * .32 * go);
    const inner = side > 0 ? 0 : 1; // рука в руке
    arms[inner].rotation.set(0, 0, (inner ? 1 : -1) * .5); arms[1 - inner].rotation.set(Math.sin(ph) * .3 * go, 0, (inner ? -1 : 1) * (.45 + .22 * Math.sin(ph) * go));
    sway.forEach(([j, k]) => { j.rotation.x = -.34 * go + Math.sin(t * 6 + k) * .1 * go; j.rotation.z = k * (.16 + .12 * go + Math.sin(t * 5.2 + k) * .06 * go); });
  };
  move.g = g; move.p = { tilt, legs, arms, sway }; return move;
}
const pair = [[true, 1], [false, -1]].map(([her, side]) => ({ side, run: [skater(her, scene, true), skater(her, mirror, false)] }));

/* ───────── Снеговик в петле ───────── */
solid(merge([[ball, M(0, .42, 0, 0, .55, .5, .55), '#fff'], [ball, M(0, 1.15, 0, 0, .4, .38, .4), '#fff'], [ball, M(0, 1.72, 0, 0, .28), '#fff'], [new THREE.ConeGeometry(.055, .34, 8), M(0, 1.72, .4, 0, 1, 1, 1, Math.PI / 2), '#ff8a4a'],
  [ball, M(-.1, 1.82, .245, 0, .035), '#1d1b3a'], [ball, M(.1, 1.82, .245, 0, .035), '#1d1b3a'], [new THREE.TorusGeometry(.25, .08, 8, 18), M(0, 1.5, 0, 0, 1, 1, 1, Math.PI / 2), '#c2183f'],
  [rod, M(0, 2.02, 0, 0, .3, .04, .3), '#23264f'], [rod, M(0, 2.17, 0, 0, .19, .3, .19), '#23264f'], [rod, M(.58, 1.3, 0, 0, .022, .62, .022, 0, -1), '#4a3350'], [rod, M(-.58, 1.3, 0, 0, .022, .62, .022, 0, 1), '#4a3350']
]), paint({ roughness: .9 })).position.set(0, .12, RZ - RL - RR);

/* ───────── Сапоги: чёрный лак, острый нос, шпилька, ремешок с пряжкой ───────── */
function bootParts() {
  const st = [[1.02, -.035, 0, .206, .24], [.9, -.03, 0, .2, .234], [.74, -.015, 0, .177, .207], [.6, .002, 0, .15, .176], [.48, .01, 7, .134, .16], [.36, .014, 26, .132, .197], [.255, .035, 47, .138, .234], [.19, .14, 67, .146, .198], [.157, .3, 80, .15, .145], [.122, .47, 88, .134, .097], [.098, .64, 90, .1, .067], [.08, .8, 90, .055, .041], [.07, .91, 90, .007, .006]];
  const UP = .35, lift = z => UP * smooth(.46, -.06, z), cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const at = (f, u, k = 1) => { // точка на поверхности: f — вдоль сапога, u — вокруг
    const q = Math.min(Math.floor(f), st.length - 2), t = f - q, g = j => st[clamp(j, 0, st.length - 1)], [y, z, a, w, l] = [0, 1, 2, 3, 4].map(n => cr(g(q - 1)[n], g(q)[n], g(q + 1)[n], g(q + 2)[n], t)), r = a * Math.PI / 180, e = Math.sin(u) * l * k, zz = z + e * Math.cos(r);
    return V(Math.cos(u) * w * k, Math.max(y + e * Math.sin(r), .04) + mix(lift(zz), UP, smooth(.34, .7, y)), zz);
  };
  const skin = (f0, f1, R, N, shape) => { const P = [], I = []; for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) { const u = j / N * Math.PI * 2, p = shape(i / R, u, f0 + (f1 - f0) * i / R); P.push(p.x, p.y, p.z); if (i && j) { const a = (i - 1) * (N + 1) + j - 1, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, b, c, b, d, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i <= R; i++) { const a = i * (N + 1), b = a + N, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g; };
  const up = skin(0, st.length - 1, 90, 44, (t, u, f) => at(f, u)), slant = u => .2 * Math.cos(u);
  const strap = skin(8.35, 9.2, 10, 44, (t, u, f) => at(f + slant(u), u, 1 + .085 * smooth(0, .1, t) * (1 - smooth(.9, 1, t))));
  const line = (u, f0, f1) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => at(f0 + (f1 - f0) * i / 15, u, 1.004))), 40, .0045, 6), seams = [line(0, .02, 7), line(Math.PI, .02, 7), line(Math.PI / 2, .02, 7.6)];
  for (const f of [8.45, 9.1]) seams.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const u = -.5 + i / 39 * (Math.PI + 1); return at(f + slant(u), u, 1.088); })), 70, .0055, 6));
  const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => at(0, i / 30 * Math.PI * 2)), true), 60, .011, 8, true);
  /* подошва */
  const sp = [], si = [], K = 40, th = .042; for (let i = 0; i <= K; i++) { const z = mix(-.135, .945, i / K), w = z < 0 ? .11 * Math.sqrt(clamp((z + .14) / .09)) : mix(.11, .156, smooth(0, .34, z)) * (1 - smooth(.42, .97, z) * .84), y = lift(z); sp.push(-w, y, z, w, y, z, -w, y + th, z, w, y + th, z); if (i) { const a = i * 4 - 4, b = i * 4; si.push(a, a + 1, b, a + 1, b + 1, b, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3, a, b, a + 2, a + 2, b, b + 2, a + 1, a + 3, b + 1, a + 3, b + 3, b + 1); if (i === K) si.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  let sole = new THREE.BufferGeometry(); sole.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sole.setIndex(si); sole = sole.toNonIndexed(); sole.computeVertexNormals();
  const heel = lathe([[0, 0], [.027, 0], [.028, .03], [.031, .17], [.043, .26], [.08, UP - .01], [.086, UP + .01], [0, UP + .01]], 22); heel.translate(0, 0, -.052);
  return { up, strap, seams, rim, sole, heel, at, slant };
}
const boots = (() => {
  const g = bootParts(), patent = new THREE.MeshPhysicalMaterial({ color: BOOTS, roughness: .34, specularIntensity: .35, clearcoat: .85, clearcoatRoughness: .05, envMapIntensity: .8, side: THREE.DoubleSide }), matte = new THREE.MeshStandardMaterial({ color: '#08070d', roughness: .55, side: THREE.DoubleSide }), thread = new THREE.MeshStandardMaterial({ color: '#4b4860', roughness: .6 }), silver = new THREE.MeshStandardMaterial({ color: '#eef1ff', metalness: .95, roughness: .2, envMapIntensity: 1.5 });
  return [-1, 1].map(s => {
    const b = new THREE.Group(), i = new THREE.Group(), add = (geo, m, o = i) => { const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; o.add(q); return q; };
    add(g.up, patent); add(g.strap, patent); add(g.sole, matte); add(g.heel, patent); g.seams.forEach(q => add(q, thread)); add(g.rim, matte);
    const hole = add(new THREE.CircleGeometry(.196, 28), new THREE.MeshBasicMaterial({ color: '#05040a' })); hole.rotation.x = -Math.PI / 2; hole.scale.y = 1.16; hole.position.set(0, 1.35, -.035);
    /* деталь на поверхности: ставим по нормали */
    const onSkin = (f, u, k = 1.09) => { const o = new THREE.Group(), p = g.at(f + g.slant(u), u, k), n = p.clone().sub(g.at(f + g.slant(u), u, .6)).normalize(), t = g.at(f + .12 + g.slant(u), u, k).sub(p).normalize(), x = new THREE.Vector3().crossVectors(t, n).normalize(), y = new THREE.Vector3().crossVectors(n, x); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n)); o.position.copy(p); i.add(o); return o; };
    const bk = onSkin(8.78, Math.PI / 2 - .3, 1.12); for (const [x, y, w, h] of [[-.062, 0, .014, .15], [.062, 0, .014, .15], [0, -.075, .138, .014], [0, .075, .138, .014]]) { const q = add(box, silver, bk); q.position.set(x, y, .004); q.scale.set(w, h, .014); } for (const y of [-.028, .028]) { const q = add(rod, silver, bk); q.rotation.z = Math.PI / 2; q.position.set(-.012, y, .012); q.scale.set(.005, .09, .005); }
    for (const u of [.42, .02]) for (const f of [8.58, 8.98]) add(new THREE.TorusGeometry(.0165, .006, 8, 18), silver, onSkin(f, u, 1.095));
    for (const f of [8.58, 8.98]) add(new THREE.TorusGeometry(.0165, .006, 8, 18), silver, onSkin(f, Math.PI / 2 + .42, 1.095));
    i.position.z = -.25; b.add(i); b.scale.set(s * 1.12, 1.12, 1.12); b.rotation.y = Math.PI + s * -.1; scene.add(b); return b;
  });
})();

/* следы */
const printTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 256);
  const shape = () => { x.beginPath(); x.moveTo(64, 14); x.bezierCurveTo(84, 60, 98, 90, 92, 128); x.bezierCurveTo(88, 160, 40, 160, 36, 128); x.bezierCurveTo(30, 90, 44, 60, 64, 14); x.fill(); x.beginPath(); x.ellipse(64, 226, 12, 12, 0, 0, 7); x.fill(); };
  x.filter = 'blur(6px)'; x.fillStyle = '#d3d0f2'; shape(); x.filter = 'blur(2.5px)'; x.fillStyle = '#a5a1da'; shape(); x.filter = 'none';
  x.globalAlpha = .3; x.strokeStyle = '#7d79c0'; x.lineWidth = 3;  return Tx(c);
})();
const printMat = new THREE.MeshBasicMaterial({ map: printTex, transparent: true, blending: THREE.MultiplyBlending, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
const printGeo = new THREE.PlaneGeometry(.5, 1); printGeo.rotateX(-Math.PI / 2);
const prints = [];
function print(x, z) { const m = new THREE.Mesh(printGeo, printMat); m.position.set(x, height(x, z) + .035, z); m.renderOrder = 1; scene.add(m); prints.push(m); }

/* снежная пыль из-под каблука */
const dust = (() => {
  const n = 90, p = new Float32Array(n * 3).fill(-50), v = [], life = new Float32Array(n), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) v.push(V(0, 0, 0));
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aL', new THREE.BufferAttribute(life, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { view }, vertexShader: 'attribute float aL;uniform float view;varying float l;void main(){l=aL;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=(.05+.2*(1.-aL))*view/max(-m.z,.1);}', fragmentShader: 'varying float l;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.92,.86,.95,smoothstep(1.,.0,d)*l*.4);}' }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m); let k = 0;
  return { puff(x, y, z, c = 30) { for (let i = 0; i < c; i++, k = (k + 1) % n) { const a = rnd(6.28), s = rnd(.3, 1.3); p.set([x + Math.cos(a) * .15, y + .05, z + Math.sin(a) * .3], k * 3); v[k].set(Math.cos(a) * s, rnd(.4, 1.5), Math.sin(a) * s); life[k] = 1; } },
    tick(dt) { for (let i = 0; i < n; i++) if (life[i] > 0) { life[i] = Math.max(0, life[i] - dt * 1.25); v[i].multiplyScalar(1 - dt * 2.2); v[i].y -= dt * 1.7; for (let j = 0; j < 3; j++) p[i * 3 + j] += v[i].getComponent(j) * dt; } g.attributes.position.needsUpdate = g.attributes.aL.needsUpdate = true; } };
})();

/* ───────── Снегопад и дым ───────── */
{
  const n = phone ? 1300 : 2200, p = new Float32Array(n * 3), r = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([rnd(34), rnd(20), rnd(34)], i * 3); r.set([rnd(), rnd()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { view, time, amb },
    vertexShader: `attribute vec2 aR;uniform float view,time;varying float a;
    void main(){vec3 b=vec3(34.,20.,34.),q=position;q.y-=time*(.55+aR.x*.75);q.x+=sin(time*.5+aR.y*20.)*.7+time*.18;q.z+=cos(time*.42+aR.x*20.)*.6;
     q=mod(q-cameraPosition,b)-b*.5+cameraPosition;vec4 m=viewMatrix*vec4(q,1.);float s=(.035+aR.y*.045)*view/max(-m.z,.05);
     gl_Position=projectionMatrix*m;gl_PointSize=clamp(s,1.6,46.);a=(.35+.6*aR.x)*smoothstep(46.,8.,s)*smoothstep(17.,11.,-m.z)+.05*step(20.,s);if(-m.z<.7)a=0.;}`,
    fragmentShader: `varying float a;uniform float amb;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.93,.93,1.)*mix(.62,1.,amb),smoothstep(1.,.25,d)*a);}` }));
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
}
{
  const k = 9, n = smokes.length * k, p = new Float32Array(n * 3), r = new Float32Array(n * 2); smokes.forEach((s, i) => { for (let j = 0; j < k; j++) { p.set([s.x, s.y, s.z], (i * k + j) * 3); r.set([j / k, i * 1.7], (i * k + j) * 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { view, time, amb }, vertexShader: 'attribute vec2 aR;uniform float view,time;varying float a;void main(){float t=fract(aR.x+time*.055+aR.y*.13);vec3 q=position+vec3(t*t*2.6+sin(time*.4+aR.y+t*4.)*.25*t,t*4.6,sin(aR.y*3.+t*3.)*.4*t);vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=(.5+t*2.1)*view/max(-m.z,.1);a=smoothstep(0.,.12,t)*pow(1.-t,1.6)*.3;}', fragmentShader: 'varying float a;uniform float amb;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.72,.68,.9)*mix(.35,1.,amb),pow(max(1.-d,0.),1.5)*a);}' }));
  m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
}

/* ───────── Холмы вдали ───────── */
const hills = [];
[[112, 9, '#5d5798', 3], [138, 15, '#7d6ba6', 9], [168, 24, '#9c7db2', 17]].forEach(([r, h, c, k]) => {
  const P = [], I = [], n = 160; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, y = (noise(i * .16 + k, k) * .7 + noise(i * .5 + k, k) * .3) * h * (i > n - 8 ? (n - i) / 8 : i < 8 ? i / 8 : 1) + 1; P.push(Math.cos(a) * r, -6, Math.sin(a) * r - 30, Math.cos(a) * r, y, Math.sin(a) * r - 30); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide })); m.userData.c = col(c); hills.push(m); scene.add(m);
});

const snowPlain = new THREE.MeshStandardMaterial({ color: '#e6e8ff', roughness: .95, envMapIntensity: .55 });
/* ───────── Куклы без верхней одежды: корт, ресторан, машина ───────── */
const std = (c, r = .8, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: .5, ...o });
const put = (parent, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, cast = true) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); q.castShadow = cast; q.receiveShadow = true; parent.add(q); return q; };
const knit = (() => { // его свитер: синий с белыми каплями
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#1d5a96'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#f4f1ff';
  for (let i = 0; i < 26; i++) { x.save(); x.translate(20 + (i % 9) * 57 + Math.floor(i / 9) * 22, 40 + Math.floor(i / 9) * 72); x.rotate(-.3); x.beginPath(); x.moveTo(0, -19); x.quadraticCurveTo(10, 4, 0, 11); x.quadraticCurveTo(-10, 4, 0, -19); x.fill(); x.restore(); } return Tx(c);
})();
const baked = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, envMapIntensity: .5, side: THREE.DoubleSide }), movers = [];
function doll(her, o = {}) {
  const g = new THREE.Group(), skin = std('#f0c3ab', .6), hair = std(her ? '#19131f' : '#7a5232', .5), top = o.knit ? new THREE.MeshStandardMaterial({ map: knit, roughness: .9 }) : std(o.top, .85), low = std(o.low || '#262536'), trim = std(o.trim || o.top || '#c2183f', .9);
  put(g, lathe([[0, .8], [.27, .8], [.29, .92], [.25, 1.2], [.27, 1.45], [.22, 1.62], [.1, 1.7], [0, 1.71]], 24), top);
  const c = put(g, new THREE.TorusGeometry(.125, .055, 10, 22), trim, 0, 1.71, 0, 1, 1, her ? 1.7 : 1.2); c.rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.y = 1.99; g.add(head);
  put(head, ball, skin, 0, 0, 0, .235, .25, .235); const eyes = new THREE.Group(), dead = new THREE.Group(); head.add(eyes, dead); dead.visible = false;
  for (const s of [-1, 1]) { put(eyes, ball, std('#241c33', .4), s * .082, .01, -.216, .024, .034, .016); for (const q of [-1, 1]) put(dead, box, std('#241c33', .4), s * .088, .015, -.232, .1, .022, .02).rotation.z = q * .785; put(head, ball, std('#ee9c95'), s * .135, -.06, -.18, .042, .028, .02); }
  if (her) {
    put(head, new THREE.SphereGeometry(.262, 24, 18, 0, 6.3, 0, 1.75), hair, 0, .02, .035); // макушка
    const bang = put(head, new THREE.SphereGeometry(.255, 24, 10, 0, Math.PI, .35, .82), hair, 0, .012, -.006); bang.rotation.y = Math.PI;
    put(head, lathe([[0, -.62], [.16, -.62], [.2, -.4], [.235, -.1], [.2, .1], [0, .1]], 18), hair, 0, 0, .085, 1.05, 1, .72);
    if (o.tail) head.children.at(-1).scale.set(.45, .85, .45);
  } else {
    const curls = []; for (let i = 0; i < 78; i++) { const a = i * 2.4 + hash(i, 1) * .5, y = 1 - i / 78 * 1.3, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * q, z = Math.sin(a) * q, k = .215 + hash(i, 2) * .045, w = .042 + hash(i, 3) * .024; if (z < -.4 && y < .55) continue; curls.push([new THREE.SphereGeometry(1, 8, 6), M(x * k, .05 + y * k, z * k + .01, 0, w, w * .9, w)]); }
    put(head, ball, hair, 0, .05, .03, .225, .22, .215); put(head, merge(curls), hair);
  }
  const arm = lathe([[0, -.5], [.06, -.49], [.065, -.3], [.09, -.02], [.05, .05], [0, .06]], 12);
  const arms = [-1, 1].map(s => { const j = new THREE.Group(); j.position.set(s * .27, 1.53, 0); put(j, arm, top); put(j, ball, skin, 0, -.55, 0, .065); g.add(j); return j; });
  let legs = [];
  if (!o.sit) {
    const leg = lathe([[0, -.72], [.075, -.72], [.08, -.3], [.105, .02], [0, .05]], 12);
    legs = [-1, 1].map(s => { const j = new THREE.Group(); j.position.set(s * .13, .84, 0); put(j, leg, low); put(j, ball, std('#f7f4ff', .5), 0, -.75, -.05, .09, .08, .16); g.add(j); return j; });
    if (o.skirt) put(g, lathe([[.4, .62], [.38, .66], [.27, .92], [.2, .93]], 24), std(o.top, .85, { side: THREE.DoubleSide }));
  }
  g.rotation.order = 'YXZ'; return { g, head, arms, legs, eyes, dead };
}

/* ───────── Корт ───────── */
const court = new THREE.Group(); court.position.set(COURT.x, .1, COURT.z); scene.add(court);
const CW = 6.4, CL = 14.5;
const rally = (() => {
  const c = document.createElement('canvas'); c.width = 640; c.height = 1200; const x = c.getContext('2d'), k = 640 / 9.6, X = v => 320 + v * k, Y = v => 600 + v * k; // 9.6 × 18
  x.fillStyle = '#a34d6c'; x.fillRect(0, 0, 640, 1200); x.fillStyle = '#3c5fc6'; x.fillRect(X(-CW / 2), Y(-CL / 2), CW * k, CL * k); x.strokeStyle = '#fff'; x.lineWidth = 6;
  const w = CW / 2, l = CL / 2, sw = w * .75; x.strokeRect(X(-w), Y(-l), CW * k, CL * k); x.beginPath(); for (const s of [-1, 1]) { x.moveTo(X(s * sw), Y(-l)); x.lineTo(X(s * sw), Y(l)); x.moveTo(X(-sw), Y(s * l * .54)); x.lineTo(X(sw), Y(s * l * .54)); } x.moveTo(X(0), Y(-l * .54)); x.lineTo(X(0), Y(l * .54)); x.stroke();
  for (let i = 0; i < 90; i++) { const e = i % 4, u = rnd(), a = e < 2 ? (e ? 640 : 0) : u * 640, b = e < 2 ? u * 1200 : (e === 2 ? 0 : 1200), q = rnd(30, 90), g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, 'rgba(236,238,255,.95)'); g.addColorStop(.6, 'rgba(236,238,255,.6)'); g.addColorStop(1, 'rgba(236,238,255,0)'); x.fillStyle = g; x.fillRect(a - q, b - q, q * 2, q * 2); }
  const slab = put(court, new THREE.BoxGeometry(9.6, .2, 18), std('#8a4460'), 0, .1, 0); const face = put(court, new THREE.PlaneGeometry(9.6, 18), new THREE.MeshStandardMaterial({ map: Tx(c), roughness: .7, envMapIntensity: .5 }), 0, .205, 0, 1, 1, 1, false); face.rotation.x = -Math.PI / 2; slab.castShadow = false;
  /* сетка */
  const n = document.createElement('canvas'); n.width = n.height = 64; const q = n.getContext('2d'); q.strokeStyle = '#1b1d44'; q.lineWidth = 7; q.strokeRect(0, 0, 64, 64); const nt = Tx(n); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(46, 6);
  put(court, new THREE.PlaneGeometry(7.4, .92), new THREE.MeshStandardMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, alphaTest: .15 }), 0, .67, 0, 1, 1, 1, false); put(court, box, std('#fff'), 0, 1.15, 0, 7.4, .1, .03); for (const s of [-1, 1]) put(court, rod, std('#23264f'), s * 3.72, .7, 0, .06, 1.1, .06);
  /* сугробы и мачты света */
  const heaps = []; for (let i = 0; i < 54; i++) { const e = i % 2, u = rnd(-1, 1), s = i % 4 < 2 ? 1 : -1; heaps.push(M(e ? s * 5.15 : u * 5, .0, e ? u * 9.2 : s * 9.35, rnd(3), rnd(.8, 1.7), s > 0 && !e ? rnd(.14, .26) : rnd(.2, .42), rnd(.5, .9))); }
  const hm = new THREE.InstancedMesh(ball, snowPlain, heaps.length); heaps.forEach((m, i) => hm.setMatrixAt(i, m)); hm.receiveShadow = true; court.add(hm);
  for (const [a, b] of [[-5.6, -6.5], [5.6, -6.5], [-5.6, 6.5], [5.6, 6.5]]) { put(court, rod, std('#23264f'), a, 3, b, .06, 6, .06); put(court, box, new THREE.MeshBasicMaterial({ color: '#fff3dc' }), a * .94, 6, b, .8, .16, .3, false); glow(COURT.x + a * .94, 6, COURT.z + b, 5.4, '#b8a888', 14); glow(COURT.x + a * .94, 6, COURT.z + b, 1.5, '#fff0d8', 14); }
  /* игроки и ракетки */
  const A = doll(false, { top: '#27508f', low: '#2b2d4a', trim: '#f7f4ff' }), B = doll(true, { top: '#fbf7ff', low: '#f0c3ab', trim: '#fbf7ff', skirt: true, tail: true });
  const st = document.createElement('canvas'); st.width = st.height = 96; const sx = st.getContext('2d'); sx.strokeStyle = '#fff'; sx.lineWidth = 2; for (let i = 6; i < 96; i += 9) { sx.beginPath(); sx.moveTo(i, 0); sx.lineTo(i, 96); sx.moveTo(0, i); sx.lineTo(96, i); sx.stroke(); }
  const strings = new THREE.MeshStandardMaterial({ map: Tx(st), transparent: true, side: THREE.DoubleSide });
  for (const p of [A, B]) { const k = new THREE.Group(); k.position.y = -.56; put(k, new THREE.TorusGeometry(.17, .02, 8, 26), std(p === A ? '#ff8a4a' : '#c2183f', .4), 0, -.5, 0, 1, 1.22, 1); put(k, new THREE.CircleGeometry(.165, 22), strings, 0, -.5, 0, 1, 1.22, 1, false); put(k, rod, std('#23264f'), 0, -.16, 0, .02, .34, .02); p.arms[1].add(k); p.g.position.y = .21; court.add(p.g); }
  B.g.rotation.y = Math.PI; for (const p of [A, B]) { [p.head, ...p.arms, ...p.legs].forEach(j => bake(j, [p.eyes, p.dead])); bake(p.g, [p.head, ...p.arms, ...p.legs]); movers.push(p.g); } 
  const tball = put(court, ball, new THREE.MeshStandardMaterial({ color: '#dcff4a', emissive: '#9fbf20', emissiveIntensity: .7, roughness: .8 }), 0, 1, 0, .12); movers.push(tball);
  /* кольцо-подсказка: внешнее сжимается к внутреннему, в этот момент и надо бить */
  const ringOf = (r, w) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 48), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = 8; court.add(m); movers.push(m); return m; };
  const goalRing = ringOf(.46, .06), closeRing = ringOf(.46, .045), burst = ringOf(.46, .05), ready = col('#7dffb0'), idle = col('#ffffff');
  const Zs = 6.3, WIN = 5, B0 = .62, her = B, him = A;
  const g = {}, start = V(), end = V(), now = V();
  const path = (v, k) => { // v = 1 — мяч у ракетки
    const w = (v - B0) / (1 - B0), y = v < B0 ? 1.25 + 5.6 * v / B0 * (1 - v / B0) - v / B0 : .25 + 3.6 * w * (1.28 - w);
    return now.set(mix(start.x, end.x, v), Math.max(y, .32) + (start.y - 1.35) * k * Math.max(0, 1 - v) ** 2 + .1, mix(start.z, end.z, v));
  };
  const serve = () => { g.mode = 'in'; g.v = 0; g.dur = mix(1.95, 1.5, g.hits / WIN) + g.miss * .12; start.set(him.g.position.x - .5, 1.35, -Zs + .4); end.set((rnd() - .5) * 4.2, 1.35, Zs - .5); g.himHit = 0; };
  const reset = () => Object.assign(g, { mode: 'rest', v: 0, wait: 1.6, hits: 0, miss: 0, swing: 9, himHit: 9, cool: 0, tone: '' });
  reset();
  return {
    g, reset, WIN,
    swing() { // касание игрока
      if (g.cool > 0 || g.mode === 'won' || g.mode === 'last') return ''; g.swing = 0; g.cool = .42;
      const late = (g.v - 1) * g.dur, room = .27 + g.miss * .04;
      if (g.mode !== 'in' || late < -room - .05 || late > room) return 'early';
      g.hits++; g.tone = Math.abs(late) < .11 ? 'top' : 'ok'; burst.position.copy(tball.position); g.burst = 0; dust.puff(COURT.x + tball.position.x, tball.position.y, COURT.z + tball.position.z, g.tone === 'top' ? 26 : 12);
      start.copy(tball.position); g.mode = g.hits >= WIN ? 'last' : 'out'; g.v = 0; g.dur = 1.25; end.set((rnd() - .5) * 4.4, 1.35, -Zs + .4); if (g.mode === 'last') end.x = him.g.position.x > 0 ? -2.7 : 2.7;
      return g.tone;
    },
    tick(dt, live) {
      const was = g.v; let event = ''; g.swing += dt; g.himHit += dt; g.cool -= dt; g.burst = (g.burst ?? 9) + dt;
      if (g.mode === 'rest') { if (live) g.wait -= dt; tball.position.set(him.g.position.x + .45, .55 + Math.abs(Math.sin(T * 5)) * .75, -Zs - .25); if (g.wait <= 0) serve(); }
      else if (g.mode !== 'won') {
        g.v += dt / g.dur; tball.position.copy(path(g.v, 1));
        if (was < B0 && g.v >= B0) dust.puff(COURT.x + tball.position.x, .34, COURT.z + tball.position.z, 18);
        if (g.mode === 'in' && g.v > 1.26) { g.miss++; g.mode = 'rest'; g.wait = .9; event = 'miss'; dust.puff(COURT.x + tball.position.x, .4, COURT.z + tball.position.z, 22); }
        if (g.mode === 'out' && g.v >= 1) serve();
        if (g.mode === 'last' && g.v > 1.27) { g.mode = 'won'; event = 'won'; dust.puff(COURT.x + tball.position.x, .5, COURT.z + tball.position.z, 40); tball.position.y = .36; }
      }
      /* кто куда бежит */
      const run = (p, x, side, hit, speed) => {
        const px = p.g.position.x; p.g.position.x = mix(px, x, 1 - Math.exp(-speed * dt)); const mv = clamp(Math.abs(p.g.position.x - px) / Math.max(dt, .001) * .45), sw = Math.exp(-(((hit - .06) / .1) ** 2)), back = g.mode === (side > 0 ? 'in' : 'out') ? smooth(.45, .85, g.v) * (hit < .4 ? 0 : 1) : 0;
        p.g.position.z = side * Zs; p.g.position.y = .21 + sw * .1; p.arms[1].rotation.set(mix(.75, -.5, back) + sw * 1.25, 0, .35 + back * .75 + sw * .3); p.arms[0].rotation.set(.45, 0, -.35 - back * .3);
        p.g.rotation.y = (side > 0 ? 0 : Math.PI) - back * .45 + sw * .4; p.legs.forEach((l, i) => l.rotation.x = Math.sin(T * 14 + i * Math.PI) * .6 * mv + (i ? .12 : -.12));
      };
      run(her, g.mode === 'in' ? end.x - .5 : g.mode === 'out' ? her.g.position.x * .985 : her.g.position.x, 1, g.swing, 4.2);
      run(him, g.mode === 'out' ? end.x + .5 : g.mode === 'last' ? end.x * .15 : g.mode === 'in' ? 0 : him.g.position.x, -1, g.himHit, g.mode === 'last' ? 1.4 : 4);
      if (g.mode === 'won') { const j = Math.abs(Math.sin(T * 5.5)); her.g.position.y = .21 + j * .32; her.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * 2.6)); him.arms.forEach((a, i) => a.rotation.set(.5, 0, (i ? 1 : -1) * .75)); him.head.rotation.x = .32; } else him.head.rotation.x = 0;
      /* кольца */
      const on = live && g.mode === 'in' ? smooth(.12, .3, g.v) * (1 - smooth(1.08, 1.24, g.v)) : 0, late = (g.v - 1) * g.dur, hot = Math.abs(late) < .27 + g.miss * .04;
      for (const r of [goalRing, closeRing, burst]) { court.getWorldQuaternion(r.quaternion).invert().multiply(camera.quaternion); }
      goalRing.position.set(end.x, 1.36, Zs - .5); closeRing.position.copy(goalRing.position); goalRing.material.opacity = on * (hot ? 1 : .55); closeRing.material.opacity = on * .95; closeRing.scale.setScalar(Math.max(1 + (1 - g.v) * 3.6, .55)); goalRing.material.color.copy(hot ? ready : idle); closeRing.material.color.copy(goalRing.material.color); goalRing.scale.setScalar(hot ? 1.1 : 1);
      burst.scale.setScalar(1 + g.burst * 5); burst.material.opacity = clamp(1 - g.burst * 2.6); burst.material.color.copy(ready);
      return event;
    },
  };
})();

/* ───────── Амма ───────── */
const amma = new THREE.Group(); amma.position.set(AMMA.x, .06, AMMA.z); amma.rotation.y = -Math.PI / 2; scene.add(amma);
const pairIn = [];
{
  const wallM = std('#7c2f4c'), inner = new THREE.MeshStandardMaterial({ color: '#e0a070', roughness: .9, emissive: '#7a3412', emissiveIntensity: .55 }), woodM = std('#7a4a30', .6), B = (m, x, y, z, a, b, c, cast = true) => put(amma, box, m, x, y, z, a, b, c, cast);
  /* стены вокруг окна и двери */
  B(wallM, -3.28, 1.7, -.1, .44, 3.44, .3); B(wallM, 1.42, 1.7, -.1, .4, 3.44, .3); B(wallM, 3.2, 1.7, -.1, .6, 3.44, .3); B(wallM, -.92, .28, -.1, 4.5, .56, .3); B(wallM, 0, 3.08, -.1, 7, .7, .34); B(std('#efe9ff'), 0, 3.45, .04, 7.3, .12, .5); B(std('#efe9ff'), -.92, .6, .1, 4.4, .08, .34);
  B(wallM, -3.42, 1.7, -2.7, .16, 3.44, 5.1); B(wallM, 3.42, 1.7, -2.7, .16, 3.44, 5.1);
  B(inner, 0, 1.7, -3.9, 6.8, 3.4, .12, false); B(woodM, 0, .05, -2, 6.8, .1, 3.9, false); B(inner, 0, 3.36, -2, 6.8, .06, 3.9, false); B(inner, 1.55, 1.7, -2, .08, 3.4, 3.7, false);
  /* дверь */
  B(std('#3a1830', .5), 2.26, 1.32, -.16, 1.28, 2.6, .12); const pane = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .78, .32) }); B(pane, 2.26, 1.6, -.09, .86, 1.5, .02, false); B(std('#3a1830', .5), 2.26, 1.6, -.07, .05, 1.5, .03); put(amma, ball, std('#ffd08a', .3, { metalness: .8 }), 1.82, 1.2, -.02, .05);
  B(woodM, 2.26, .08, .45, 1.3, .06, .7);
  /* рамы, стекло */
  for (const x of [-3.06, -1.62, -.2, 1.22]) B(woodM, x, 1.65, -.08, .07, 2.16, .1); B(woodM, -.92, 2.7, -.08, 4.35, .07, .1); B(woodM, -.92, .62, -.08, 4.35, .07, .1);
  put(amma, new THREE.PlaneGeometry(4.3, 2.1), new THREE.MeshStandardMaterial({ color: '#ffe3c0', transparent: true, opacity: .1, roughness: .05, envMapIntensity: 1.4, depthWrite: false }), -.92, 1.66, -.04, 1, 1, 1, false);
  /* вывеска */
  const c = document.createElement('canvas'); c.width = 1024; c.height = 220; const x = c.getContext('2d'); const sign = Tx(c);
  const draw = () => { x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 220); x.font = '500 150px Unbounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff2dc'; x.fillText('Амма', 512, 118); sign.needsUpdate = true; }; draw(); document.fonts?.load('500 150px Unbounded', 'Амма').then(draw).catch(() => {});
  put(amma, new THREE.PlaneGeometry(3, .645), new THREE.MeshBasicMaterial({ map: sign, blending: THREE.AdditiveBlending, transparent: true, color: new THREE.Color(1.7, 1.25, .85) }), -.92, 3.07, .1, 1, 1, 1, false); glow(AMMA.x - .25, 3.12, AMMA.z - .92, 4.6, '#9c4a1c', 13);
  for (let i = 0; i <= 22; i++) glow(AMMA.x - .32, 3.42 - Math.abs(Math.sin(i / 22 * Math.PI * 4)) * .14, AMMA.z - 3.5 + i / 22 * 7, .42, '#ffb35e', 13);
  /* зал: полки, растения, картины */
  for (const [px, w, h, k] of [[-2.7, .7, .95, '#c96a4a'], [-1.75, .55, .7, '#4a6f8f'], [-.1, .9, .65, '#b88a3c'], [.85, .5, .8, '#7a3f63']]) { B(woodM, px, 2.05, -3.82, w + .1, h + .1, .04, false); B(std(k, .9, { emissive: k, emissiveIntensity: .25 }), px, 2.05, -3.79, w, h, .04, false); }
  for (let i = 0; i < 9; i++) { const l = put(amma, ball, std('#3f7a58'), -2.85 + Math.cos(i * 2.4) * .16, 1.35 + (i % 3) * .12, -3.1 + Math.sin(i * 2.4) * .16, .055, .42, .12); l.rotation.set(Math.sin(i * 2.4) * .7, i, -Math.cos(i * 2.4) * .7); } put(amma, lathe([[0, 0], [.17, 0], [.23, .42], [0, .42]], 16), std('#c96a4a'), -2.85, .5, -3.1); B(woodM, -2.85, .3, -3.1, .5, .4, .5);
  /* стол на двоих */
  const T0 = V(-.92, 0, -1.55); put(amma, lathe([[0, 0], [.3, 0], [.06, .08], [.06, .98], [0, .98]], 16), woodM, T0.x, .1, T0.z); put(amma, lathe([[.62, .82], [.66, 1.02], [.62, 1.06], [0, 1.06]], 30), std('#fff6ea'), T0.x, .06, T0.z);
  for (const s of [-1, 1]) { put(amma, lathe([[0, 0], [.13, 0], [.19, .03], [0, .02]], 22), std('#ffffff', .3), T0.x + s * .36, 1.125, T0.z + .1); put(amma, ball, std(s < 0 ? '#c2533a' : '#6f8f4a'), T0.x + s * .36, 1.17, T0.z + .1, .1, .045, .09); put(amma, lathe([[0, 0], [.07, 0], [.012, .02], [.012, .14], [.07, .2], [.075, .32]], 16), std('#ffd9b8', .1, { transparent: true, opacity: .55, side: THREE.DoubleSide }), T0.x + s * .44, 1.12, T0.z - .2); }
  put(amma, rod, std('#fff6ea'), T0.x, 1.2, T0.z + .16, .035, .16, .035); glow(AMMA.x + 1.39, 1.42, AMMA.z - .92, .9, '#ffb050', 13); glow(AMMA.x + 1.39, 1.4, AMMA.z - .92, .3, '#ffe8c0', 13);
  put(amma, lathe([[.34, 0], [.3, .04], [.09, .26], [.03, .3], [0, .3]], 22), std('#c2183f', .5, { side: THREE.DoubleSide }), T0.x, 2.45, T0.z); put(amma, rod, woodM, T0.x, 3.05, T0.z, .012, .7, .012); put(amma, ball, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, 1) }), T0.x, 2.47, T0.z, .09, .09, .09, false); glow(AMMA.x + 1.55, 2.5, AMMA.z - .92, 2.4, '#b8682c', 13);
  const she = doll(true, { top: '#16141f', trim: '#16141f', sit: true }), he = doll(false, { knit: true, trim: '#d8232f', sit: true });
  [[she, -1], [he, 1]].forEach(([d, s]) => { d.g.position.set(T0.x + s * 1.08, -.2, T0.z - .02); d.g.rotation.y = s * Math.PI / 2 * .84; put(amma, box, woodM, T0.x + s * 1.42, 1, T0.z, .08, 1.1, .56); d.arms.forEach((a, i) => a.rotation.set(1.02, 0, (i ? -1 : 1) * .28)); amma.add(d.g); pairIn.push(d); });
}

/* ───────── Машина и вода ───────── */
const lake = new THREE.Group(); scene.add(lake);
const car = new THREE.Group(), wheels = []; lake.add(car);
{
  /* кузов: сечения вдоль длины, нос смотрит в +x */
  const loft = (st, N, up) => { const P = [], I = []; st.forEach(([x, w, y0, y1, n]) => { for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / n; P.push(x, (y0 + y1) / 2 + Math.sign(s) * Math.abs(s) ** e * (y1 - y0) / 2, Math.sign(c) * Math.abs(c) ** e * w * (up && s > 0 ? mix(1, up, s) : 1)); } });
    for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    for (const [i, flip] of [[0, 0], [st.length - 1, 1]]) { const c = P.length / 3, [x, , y0, y1] = st[i]; P.push(x, (y0 + y1) / 2, 0); for (let j = 0; j < N; j++) { const a = i * (N + 1) + j; flip ? I.push(a, a + 1, c) : I.push(a + 1, a, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const bar = (m, a, b, r) => { const q = put(car, rod, m, 0, 0, 0, r, a.distanceTo(b), r); q.position.copy(a).add(b).multiplyScalar(.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); };
  const sm = (keys, n) => { const out = []; for (let i = 0; i <= n; i++) { const f = i / n * (keys.length - 1), k = Math.min(Math.floor(f), keys.length - 2), t = f - k, g = j => keys[clamp(j, 0, keys.length - 1)]; out.push(keys[0].map((_, q) => { const [a, b, c, d] = [g(k - 1)[q], g(k)[q], g(k + 1)[q], g(k + 2)[q]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); } return out; };
  const paintM = new THREE.MeshPhysicalMaterial({ color: CAR, roughness: .3, metalness: .55, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.1, side: THREE.DoubleSide }), glassM = new THREE.MeshPhysicalMaterial({ color: '#141634', roughness: .06, transparent: true, opacity: .34, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false }), black = std('#14152b', .6), tail = new THREE.MeshBasicMaterial({ color: '#ff2438', toneMapped: false }), chrome = std('#e6eaff', .15, { metalness: 1, envMapIntensity: 1.2 });
  put(car, loft(sm([[-2.36, .3, .46, .74, 2.6], [-2.32, .74, .34, .92, 3.2], [-2.05, .9, .26, 1.0, 3.8], [-1.3, .93, .22, .99, 4], [0, .93, .2, .96, 4], [1.1, .93, .22, .93, 4], [1.75, .91, .24, .84, 3.8], [2.2, .82, .28, .74, 3.2], [2.38, .55, .34, .62, 2.6], [2.42, .2, .4, .56, 2.4]], 54), 40), paintM);
  put(car, loft(sm([[-1.72, .7, .84, .97, 3.4], [-1.25, .8, .84, 1.24, 3.4], [-.7, .82, .84, 1.41, 3.4], [0, .83, .84, 1.45, 3.4], [.5, .82, .84, 1.36, 3.4], [.95, .8, .84, 1.12, 3.4], [1.32, .72, .84, .93, 3.4]], 40), 36, .8), glassM);
  put(car, loft(sm([[-1.02, .56, 1.3, 1.36, 3], [-.7, .64, 1.36, 1.44, 3], [-.1, .665, 1.4, 1.475, 3], [.34, .64, 1.36, 1.43, 3], [.5, .6, 1.33, 1.39, 3]], 20), 24), paintM);
  for (const s of [-1, 1]) { bar(paintM, V(1.32, .9, s * .7), V(.46, 1.37, s * .59), .032); bar(paintM, V(-1.74, .92, s * .68), V(-.98, 1.35, s * .56), .045); bar(black, V(-.1, .92, s * .82), V(-.14, 1.41, s * .655), .03); put(car, box, chrome, -.2, .98, s * .9, 2.5, .018, .02); put(car, ball, paintM, .72, 1.02, s * 1.0, .12, .075, .1); put(car, box, black, 0, .24, s * .86, 3, .12, .1); }
  const tyre = new THREE.CylinderGeometry(.35, .35, .24, 30), rim = new THREE.CylinderGeometry(.235, .235, .25, 20); tyre.rotateX(Math.PI / 2); rim.rotateX(Math.PI / 2);
  for (const x of [-1.42, 1.46]) for (const s of [-1, 1]) { const a = put(car, new THREE.CylinderGeometry(.42, .42, .16, 30), black, x, .36, s * .86); a.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.position.set(x, .35, s * .86); put(w, tyre, std('#1a1a2c', .9)); put(w, rim, std('#4a4d70', .4, { metalness: .6 })); for (let i = 0; i < 5; i++) { const q = put(w, box, chrome, 0, 0, s * .13, .055, .42, .012, false); q.rotation.z = i * Math.PI / 5; } car.add(w); wheels.push(w); }
  for (const s of [-1, 1]) { const l = put(car, box, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.4, 3.4) }), 2.27, .66, s * .6, .12, .09, .34, false); l.rotation.y = s * -.42; const b = put(car, box, tail, -2.3, .78, s * .58, .1, .075, .34, false); b.rotation.y = s * .42; put(car, box, tail, -2.37, .78, s * .3, .05, .035, .28, false); }
  put(car, box, std('#f4f1ff', .6), -2.37, .55, 0, .04, .11, .46); put(car, box, black, -2.28, .34, 0, .12, .12, 1.1); put(car, box, black, -.2, .6, 0, 3, .3, 1.5);
  put(car, loft(sm([[-1, .46, 1.35, 1.42, 3], [-.92, .56, 1.36, 1.47, 3], [-.6, .61, 1.41, 1.53, 3], [-.1, .63, 1.44, 1.56, 3], [.28, .6, 1.41, 1.51, 3], [.44, .52, 1.36, 1.43, 3]], 26), 30), snowPlain);
  for (const s of [-1, 1]) { put(car, box, std('#2a2348'), -.42, .78, s * .36, .16, .5, .5); const d = doll(s > 0, s > 0 ? { top: '#16141f', trim: '#16141f', sit: true } : { knit: true, trim: '#d8232f', sit: true }); d.g.scale.setScalar(.52); d.g.position.set(-.12, .14, s * .36); d.g.rotation.y = -Math.PI / 2 + s * .5; d.g.traverse(m => { m.castShadow = false; }); d.arms.forEach(a => a.rotation.x = .6); car.add(d.g); pairIn.push(d); }
  put(car, box, black, .98, .86, 0, .42, .16, 1.42); put(car, new THREE.TorusGeometry(.17, .018, 8, 26), black, .68, .95, -.36).rotation.y = Math.PI / 2 - .3;
  /* снопы фар */
  const cone = new THREE.CylinderGeometry(.09, 1.5, 9, 28, 1, true); cone.translate(0, -4.5, 0); cone.rotateZ(Math.PI / 2);
  const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ON }, vertexShader: 'varying float l;varying vec3 n,v;void main(){l=position.x/9.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float ON[16];varying float l;varying vec3 n,v;void main(){float e=pow(abs(dot(n,v)),1.6);gl_FragColor=vec4(vec3(1.,.82,.55)*pow(1.-l,1.7)*e*.95*ON[15],1.);}' });
  for (const s of [-1, 1]) { const c = put(car, cone, beam, 2.3, .66, s * .6, 1, 1, 1, false); c.rotation.z = -.035; c.renderOrder = 4; c.receiveShadow = false; }
}
const tracks = [-1, 1].map(s => { const g = new THREE.PlaneGeometry(1, .24); g.rotateX(-Math.PI / 2); g.translate(.5, 0, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#bcb8e6', transparent: true, blending: THREE.MultiplyBlending, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.set(47, .19, LAKE.z + s * .86); m.renderOrder = 1; lake.add(m); return m; });
{
  const g = new THREE.PlaneGeometry(200, 320); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...sky.material.uniforms, time }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform vec3 top,mid,low,sun,moon;uniform float amb,time;
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 v=normalize(w-cameraPosition);float q=length(w-cameraPosition);vec2 p=w.xz;float k=.13/(1.+q*.012);
     vec3 n=normalize(vec3((n2(p*vec2(1.6,.55)+time*.35)-.5)*k+(n2(p*vec2(4.6,1.7)-time*.6)-.5)*k*.6,1.,(n2(p*vec2(.8,1.2)+vec2(9.,-time*.3))-.5)*k*.7));
     vec3 r=reflect(v,n);float h=abs(r.y);vec3 c=mix(low,mid,smoothstep(0.,.24,h));c=mix(c,top,smoothstep(.12,.7,h));c*=mix(.3,.86,amb);
     float m=max(dot(r,moon),0.);c+=vec3(.85,.88,1.)*(pow(m,900.)*3.+pow(m,90.)*.5+pow(m,14.)*.06);
     float d=w.x-71.5-(n2(vec2(w.z*.09,5.))-.5)*3.;float f=n2(p*.5)+.5*n2(p*1.7);
     float ice=smoothstep(9.,1.5,d+f*4.);c=mix(c,vec3(.5,.53,.86)*mix(.34,1.,amb)*(.8+.3*f)+c*.25,ice*.85);
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }` })); m.position.set(168, -.3, -20); lake.add(m);
  /* огни того берега и дорожки от них */
  const P = [], U = [], C = [], I = []; for (let i = 0; i < 46; i++) { const a = -.62 + i / 45 * 1.3 + (hash(i, 7) - .5) * .02, R = 109.5, x = Math.cos(a) * R, z = Math.sin(a) * R - 30, c = pick(['#ffb35e', '#ffb35e', '#ffd9a8', '#ff7a5a', '#dfe6ff']), y = .5 + hash(i, 9) * (i % 5 === 0 ? 5 : 1.4); glow(x, y, z, 1.5 + hash(i, 8) * 1.1, c, 15);
    const dx = LAKE.x - 9 - x, dz = LAKE.z + 3 - z, l = Math.hypot(dx, dz), ex = dx / l, ez = dz / l, L = 16 + hash(i, 6) * 14, w = .32, o = P.length / 3, k = col(c); for (const [u, v] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { P.push(x + ex * L * u - ez * w * v, -.24, z + ez * L * u + ex * w * v); U.push(u, v); C.push(k.r, k.g, k.b); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); s.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); s.setIndex(I);
  const sm = new THREE.Mesh(s, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time, ON }, vertexShader: 'attribute vec3 color;varying vec2 u;varying vec3 c;void main(){u=uv;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float time,ON[16];varying vec2 u;varying vec3 c;void main(){float w=.55+.45*sin(u.x*70.+time*2.+c.g*30.)*sin(u.x*23.-time*1.3);gl_FragColor=vec4(sqrt(c)*pow(1.-u.x,1.8)*exp(-u.y*u.y*2.5)*w*.75*ON[15],1.);}' })); sm.renderOrder = 3; lake.add(sm);
}

/* ───────── Кокос и записки ───────── */
const COCO = V(0, 0, -25.6), coco = new THREE.Group(); coco.position.set(COCO.x, height(COCO.x, COCO.z) - .02, COCO.z); scene.add(coco);
const TOP = 1.08, lid = new THREE.Group(), sheets = []; let flame;
{
  const wood = std('#9a5f3a', .55), dark = std('#6b3d28', .6);
  put(coco, new THREE.CylinderGeometry(1.02, .98, .1, 48), wood, 0, TOP - .05, 0); put(coco, rod, dark, 0, .5, 0, .11, 1.05, .11); put(coco, new THREE.CylinderGeometry(.5, .56, .08, 32), dark, 0, .05, 0);
  for (let i = 0; i < 26; i++) { const a = rnd(6.28); put(coco, ball, snowPlain, Math.cos(a) * rnd(.9, 1), TOP + .005, Math.sin(a) * rnd(.9, 1), rnd(.05, .15), rnd(.015, .035), rnd(.05, .13), false); }
  /* кокос */
  const nut = new THREE.Group(); nut.position.set(-.2, TOP, .08); coco.add(nut);
  const shape = pts => { const g = lathe(pts.length > 4 ? new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(36).map(p => [Math.max(p.x, 0), p.y]) : pts, 84), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), n = 1 + .028 * Math.cos(a * 3) + (noise(x * 9 + 40, z * 9 + y * 7 + 40) - .5) * .035; p.setX(i, x * n); p.setZ(i, z * n); } g.computeVertexNormals(); return g; };
  const husk = std('#5f8f3c', .5, { envMapIntensity: .8 }), flesh = std('#fff8ea', .6);
  put(nut, shape([[0, 0], [.16, 0], [.27, .07], [.335, .2], [.345, .32], [.31, .43], [.245, .5]]), husk); put(nut, shape([[.245, .5], [.236, .514], [.13, .514], [.118, .4]]), flesh); put(nut, new THREE.CircleGeometry(.118, 26), std('#d9e4ff', .05, { transparent: true, opacity: .75, envMapIntensity: 1.4 }), 0, .44, 0, 1, 1, 1, false).rotation.x = -Math.PI / 2;
  lid.position.set(0, .515, 0); nut.add(lid); put(lid, shape([[0, 0], [.236, 0]]), flesh); put(lid, shape([[.24, 0], [.215, .05], [.14, .105], [.05, .125], [0, .125]]), husk);
  const straw = put(lid, new THREE.CylinderGeometry(.016, .016, .46, 12), std('#c2183f', .4), .07, .24, 0); straw.rotation.z = -.22;
  const um = new THREE.Group(); um.position.set(-.08, .1, .02); um.rotation.set(.15, 0, .38); put(um, rod, wood, 0, .17, 0, .006, .36, .006); const um2 = put(um, new THREE.ConeGeometry(.17, .075, 12, 1, true), std('#ff9db0', .7, { side: THREE.DoubleSide, flatShading: true }), 0, .33, 0); lid.add(um); um2.castShadow = true;
  /* доска с настойками */
  const tray = new THREE.Group(); tray.position.set(.42, TOP, -.16); tray.rotation.y = -.42; coco.add(tray); put(tray, box, std('#c48a52', .6), 0, .03, 0, .66, .06, .56);
  const gl = lathe([[0, 0], [.05, 0], [.045, .012], [.012, .022], [.012, .06], [.03, .075], [.052, .1], [.058, .2]], 20), fill = lathe([[0, .08], [.028, .08], [.048, .102], [.053, .18], [0, .18]], 18), gm = std('#ffffff', .05, { transparent: true, opacity: .32, envMapIntensity: 2, side: THREE.DoubleSide, depthWrite: false });
  [['#2a1424', -.22, -.14], ['#d32638', -.02, -.18], ['#f2b52e', .18, -.16], ['#6b1230', -.22, .05], ['#a9b86a', 0, .02], ['#9a1230', -.1, .19], ['#f3efe6', .2, .1]].forEach(([c, x, z]) => { put(tray, fill, std(c, .15, { emissive: c, emissiveIntensity: .22 }), x, .06, z, 1, 1, 1, false); put(tray, gl, gm, x, .06, z, 1, 1, 1, false).renderOrder = 3; });
  /* свеча */
  put(coco, lathe([[0, 0], [.07, 0], [.075, .1], [.065, .1], [.06, .02], [0, .02]], 18), std('#ffd9a8', .2, { transparent: true, opacity: .6 }), -.62, TOP, .3); flame = put(coco, ball, new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, .7) }), -.62, TOP + .1, .3, .018, .042, .018, false);
}
/* стираемый слой счастливого билета */
const scratch = (() => {
  const X = 44, Y = 146, W = 680, H = 578, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), NX = 20, NY = 17; let cells = new Set(), last = null, fade = 1;
  const o = { draw() {}, done: false, get part() { return cells.size / (NX * NY); },
    reset() {
      cells = new Set(); last = null; fade = 1; o.done = false; x.globalCompositeOperation = 'source-over'; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.save(); x.beginPath(); x.roundRect(0, 0, W, H, 26); x.clip();
      const g = x.createLinearGradient(0, 0, W, H); ['#a9adc6', '#e9ebf7', '#b3b7cf', '#f2f3fb', '#a2a6c0'].forEach((k, i) => g.addColorStop(i / 4, k)); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(255,255,255,.34)'; x.lineWidth = 5; for (let i = -H; i < W; i += 26) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + H, 0); x.stroke(); }
      x.fillStyle = 'rgba(80,84,130,.2)'; for (let i = 0; i < 2600; i++) x.fillRect(hash(i, 1) * W, hash(i, 2) * H, 2, 2);
      x.fillStyle = '#4a4e7c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 58px Unbounded, sans-serif'; x.fillText('Сотри', W / 2, H / 2 - 40); x.fillText('пальцем', W / 2, H / 2 + 34);
      x.fillStyle = 'rgba(74,78,124,.6)'; for (const [a, b, r] of [[96, 104, 26], [590, 92, 20], [110, 470, 18], [584, 480, 28], [340, 84, 15], [350, 510, 15]]) { x.beginPath(); for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, m = k % 2 ? r * .34 : r; x.lineTo(a + Math.sin(q) * m, b - Math.cos(q) * m); } x.fill(); }
      x.restore(); o.draw();
    },
    over(ctx) { if (fade <= 0) return; ctx.globalAlpha = fade; ctx.drawImage(c, X, Y); ctx.globalAlpha = 1; },
    rub(u, v, first) {
      if (o.done) return; const p = [u * 768 - X, (1 - v) * 768 - Y]; if (first || !last) last = p; x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineJoin = 'round';
      for (const [w, k] of [[104, .35], [84, 1]]) { x.strokeStyle = `rgba(0,0,0,${k})`; x.lineWidth = w; x.beginPath(); x.moveTo(...last); x.lineTo(p[0] + .01, p[1]); x.stroke(); }
      const n = Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 18) + 1; for (let k = 0; k <= n; k++) { const a = mix(last[0], p[0], k / n), b = mix(last[1], p[1], k / n); for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) if (Math.hypot((i + .5) * W / NX - a, (j + .5) * H / NY - b) < 44) cells.add(i * 100 + j); }
      last = p; o.draw();
    },
    lift() { last = null; }, finish() { o.done = true; },
    tick(dt) { if (o.done && fade > 0) { fade = Math.max(0, fade - dt * 2.4); o.draw(); } } };
  return o;
})();
/* золотые блёстки */
const glitter = (() => {
  const n = 150, p = new Float32Array(n * 3).fill(-50), L = new Float32Array(n), C = new Float32Array(n * 3), v = Array.from({ length: n }, () => V()), g = new THREE.BufferGeometry(); let k = 0;
  const tones = ['#ffd35c', '#ffe9a8', '#ff8fa3', '#ffffff', '#f6b13c'].map(col); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aL', new THREE.BufferAttribute(L, 1)); g.setAttribute('aC', new THREE.BufferAttribute(C, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { view, time }, vertexShader: 'attribute float aL;attribute vec3 aC;uniform float view,time;varying float l,a;varying vec3 c;void main(){l=aL;c=aC;a=position.x*40.+time*7.;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=.026*view/max(-m.z,.1);}', fragmentShader: 'varying float l,a;varying vec3 c;void main(){vec2 q=gl_PointCoord-.5;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;if(abs(q.x)>.34||abs(q.y)>.34*abs(cos(a*1.3)))discard;gl_FragColor=vec4(sqrt(c),smoothstep(0.,.25,l));}' })); m.frustumCulled = false; m.renderOrder = 9; scene.add(m);
  return { burst(o, c, s) { for (let i = 0; i < c; i++, k = (k + 1) % n) { const a = rnd(6.283), q = rnd(.2, 1) * s, t = tones[i % 5]; p.set([o.x, o.y, o.z], k * 3); v[k].set(Math.cos(a) * q, Math.sin(a) * q + s * .5, rnd(-.2, .2)); L[k] = 1; C.set([t.r, t.g, t.b], k * 3); } }, tick(dt) { for (let i = 0; i < n; i++) if (L[i] > 0) { L[i] = Math.max(0, L[i] - dt * .55); v[i].multiplyScalar(1 - dt * 1.6); v[i].y -= dt * .75; for (let j = 0; j < 3; j++) p[i * 3 + j] += v[i].getComponent(j) * dt; } for (const a of ['position', 'aL', 'aC']) g.attributes[a].needsUpdate = true; } };
})();
/* бумажки */
const papers = NOTES.map(([a, b, pic], i) => {
  const c = document.createElement('canvas'); c.width = c.height = 768; const x = c.getContext('2d'), t = Tx(c), lucky = i === LUCKY;
  const draw = () => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = ['#fff9ee', '#fff4f2', '#f6f7ff', '#fffbe9', '#f7fff6'][i]; x.fillRect(0, 0, 768, 768);
    for (const [q, w] of [[x.createLinearGradient(364, 0, 404, 0), 0], [x.createLinearGradient(0, 364, 0, 404), 1]]) { q.addColorStop(0, 'rgba(90,70,120,0)'); q.addColorStop(.48, 'rgba(90,70,120,.13)'); q.addColorStop(.52, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; w ? x.fillRect(0, 364, 768, 40) : x.fillRect(364, 0, 40, 768); }
    x.fillStyle = '#2b2466'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (lucky) {
      const q = x.createLinearGradient(0, 0, 768, 768); q.addColorStop(0, '#f6c65a'); q.addColorStop(.5, '#ffe9a8'); q.addColorStop(1, '#eeb044'); x.fillStyle = q; x.fillRect(0, 0, 768, 768);
      x.fillStyle = '#7a3b12'; x.font = '600 50px Unbounded, sans-serif'; x.fillText('Счастливый билет', 384, 82); x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(44, 146, 680, 578, 26); x.fill();
      x.strokeStyle = '#c2183f'; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(150, 396); x.bezierCurveTo(260, 300, 330, 420, 430, 340); x.bezierCurveTo(500, 284, 560, 340, 606, 292); x.setLineDash([22, 20]); x.stroke(); x.setLineDash([]);
      x.beginPath(); x.moveTo(612, 288); x.bezierCurveTo(570, 236, 580, 196, 612, 196); x.bezierCurveTo(644, 196, 654, 236, 612, 288); x.stroke(); x.beginPath(); x.arc(612, 228, 9, 0, 7); x.stroke();
      x.beginPath(); x.moveTo(110, 352); x.lineTo(110, 322); x.quadraticCurveTo(112, 306, 136, 304); x.lineTo(158, 272); x.lineTo(222, 272); x.lineTo(248, 304); x.quadraticCurveTo(276, 306, 276, 326); x.lineTo(276, 352); x.closePath(); x.fillStyle = '#fffaf0'; x.fill(); x.stroke(); for (const k of [152, 234]) { x.beginPath(); x.arc(k, 354, 17, 0, 7); x.fill(); x.stroke(); } x.beginPath(); x.moveTo(146, 304); x.lineTo(238, 304); x.moveTo(190, 274); x.lineTo(190, 302); x.stroke();
      x.fillStyle = '#2b2466'; const fit = (s, w, y, f) => { do { x.font = `${w} ${f}px Caveat, cursive`; f -= 3; } while (x.measureText(s).width > 560); x.fillText(s, 384, y); }; fit(a, 600, 482, 98); fit(b, 700, 580, 122); x.font = '600 62px Caveat, cursive'; x.fillStyle = '#c2183f'; x.fillText(NOTES[i][3], 384, 670);
      scratch.over(x); t.needsUpdate = true; return;
    }
    let f = 104; do { x.font = `600 ${f}px Caveat, cursive`; f -= 3; } while (Math.max(x.measureText(a).width, x.measureText(b).width) > 640); x.fillText(a, 384, 470); x.fillText(b, 384, 470 + f * 1.08);
    x.strokeStyle = '#c2183f'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.translate(384, 232); const L = (...p) => { x.beginPath(); p.forEach(([m, n], j) => j ? x.lineTo(m, n) : x.moveTo(m, n)); x.stroke(); };
    if (pic === 'shuttle') { x.rotate(.5); x.beginPath(); x.arc(0, 62, 30, 0, Math.PI); x.closePath(); x.stroke(); L([-30, 58], [-74, -78]); L([30, 58], [74, -78]); L([-10, 58], [-26, -92]); L([10, 58], [26, -92]); L([-74, -78], [-26, -92], [26, -92], [74, -78]); L([-52, -10], [0, -22], [52, -10]); }
    if (pic === 'box') { L([-88, -30], [0, -66], [88, -30], [0, 8], [-88, -30], [-88, 58], [0, 98], [88, 58], [88, -30]); L([0, 8], [0, 98]); L([-44, -48], [44, -12], [44, 20]); }
    if (pic === 'skate') { L([-58, -92], [-58, 34], [92, 34], [92, 6], [22, -24], [8, -92], [-58, -92]); L([-40, 34], [-40, 66]); L([66, 34], [66, 66]); L([-76, 66], [96, 66], [112, 50]); for (const k of [-66, -42, -18]) L([-8, k], [22, k + 6]); }
    if (pic === 'boot') { L([-46, -84], [-40, 4], [-50, 26], [-46, 90], [-34, 90], [-30, 42], [18, 82], [108, 86], [106, 72], [44, 40], [18, -2], [16, -84], [-46, -84]); L([24, 80], [56, 47]); L([42, 82], [74, 56]); }
    if (pic === 'hookah') { L([-46, 92], [46, 92]); x.beginPath(); x.moveTo(-14, 6); x.bezierCurveTo(-22, 34, -62, 44, -46, 92); x.moveTo(14, 6); x.bezierCurveTo(22, 34, 62, 44, 46, 92); x.stroke(); L([0, 6], [0, -58]); L([-30, -58], [30, -58]); L([-14, -62], [-20, -86], [20, -86], [14, -62]); x.beginPath(); x.moveTo(6, -14); x.bezierCurveTo(70, -30, 60, 40, 104, 20); x.bezierCurveTo(130, 6, 120, -30, 104, -44); x.stroke(); for (const [m, n, q] of [[-54, -70, 12], [-84, -92, 17]]) { x.beginPath(); x.arc(m, n, q, 0, 7); x.stroke(); } }
    if (pic === 'bag') { L([-78, -44], [78, -44], [92, 96], [-92, 96], [-78, -44]); x.beginPath(); x.moveTo(-38, -16); x.bezierCurveTo(-38, -122, 38, -122, 38, -16); x.stroke(); x.save(); x.translate(4, 40); x.scale(.38, .38); x.lineWidth = 18; L([-46, -84], [-40, 4], [-50, 26], [-46, 90], [-34, 90], [-30, 42], [18, 82], [108, 86], [106, 72], [44, 40], [18, -2], [16, -84], [-46, -84]); L([24, 80], [56, 47]); L([42, 82], [74, 56]); x.restore(); }
    if (pic === 'cup') { L([-72, -26], [-58, 72], [42, 72], [56, -26], [-72, -26]); x.beginPath(); x.arc(58, 16, 28, -1.3, 1.5); x.stroke(); L([-84, 92], [70, 92]); for (const k of [-38, -4, 30]) { x.beginPath(); x.moveTo(k, -48); x.bezierCurveTo(k - 20, -68, k + 20, -80, k, -102); x.stroke(); } }
    t.needsUpdate = true;
  };
  if (lucky) scratch.draw = draw;
  draw(); Promise.all(['600 100px Caveat', '700 124px Caveat', '600 50px Unbounded'].map(f => document.fonts?.load(f, a))).then(draw).catch(() => {});
  const g = new THREE.PlaneGeometry(.62, .62, 12, 12), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.abs(p.getX(k)) * .05 + Math.abs(p.getY(k)) * .035); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .95, side: THREE.DoubleSide, emissive: '#fff', emissiveMap: t, emissiveIntensity: .62, envMapIntensity: .4, fog: false })); m.visible = false; m.renderOrder = 6; scene.add(m); return m;
});

/* ───────── Дым ───────── */
const fume = (() => {
  const n = 110, p = new Float32Array(n * 3).fill(-50), L = new Float32Array(n), S = new Float32Array(n), v = Array.from({ length: n }, () => V()), g = new THREE.BufferGeometry(); let k = 0;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aL', new THREE.BufferAttribute(L, 1)); g.setAttribute('aS', new THREE.BufferAttribute(S, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { view }, vertexShader: 'attribute float aL,aS;uniform float view;varying float l;void main(){l=aL;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=aS*(.35+1.5*(1.-aL))*view/max(-m.z,.1);}', fragmentShader: 'varying float l;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.96,.9,.97,pow(max(1.-d,0.),1.1)*l*.6);}' })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  return { emit(o, d, c, size, jit = .1) { for (let i = 0; i < c; i++, k = (k + 1) % n) { p.set([o.x + rnd(-.03, .03), o.y + rnd(-.03, .03), o.z + rnd(-.03, .03)], k * 3); v[k].set(d.x + rnd(-jit, jit), d.y + rnd(-jit, jit) + .1, d.z + rnd(-jit, jit)); L[k] = 1; S[k] = size * rnd(.7, 1.3); } },
    tick(dt) { for (let i = 0; i < n; i++) if (L[i] > 0) { L[i] = Math.max(0, L[i] - dt * .5); v[i].multiplyScalar(1 - dt * 1.3); v[i].y += dt * .16; for (let j = 0; j < 3; j++) p[i * 3 + j] += v[i].getComponent(j) * dt; } for (const a of ['position', 'aL', 'aS']) g.attributes[a].needsUpdate = true; } };
})();

/* ───────── Кальян ───────── */
const hookah = new THREE.Group(), hkLive = [], hkKeep = []; hookah.position.set(-.92, 1.12, -1.72); amma.add(hookah);
const hk = (() => {
  const gold = std('#e8b45c', .25, { metalness: .85, envMapIntensity: 1.2 }), coalM = new THREE.MeshBasicMaterial({ color: '#ff5a20' });
  put(hookah, lathe([[0, 0], [.17, 0], [.215, .05], [.21, .16], [.12, .27], [.062, .35], [.07, .37]], 30), std('#2f9db0', .08, { transparent: true, opacity: .62, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, 1, 1, 1, false); put(hookah, lathe([[0, .02], [.155, .02], [.198, .06], [.19, .15], [0, .15]], 26), std('#1d6c86', .2, { transparent: true, opacity: .8 }));
  put(hookah, lathe([[.02, .3], [.066, .35], [.066, .38], [.022, .43], [.05, .5], [.02, .57], [.02, .7], [.035, .73], [.018, .77], [.12, .8], [.125, .815], [.02, .825], [.02, .88]], 24), gold); put(hookah, lathe([[.02, .86], [.05, .9], [.068, .97], [.05, .985], [0, .97]], 20), std('#a5482e', .7));
  for (const a of [0, 2.1, 4.2]) { const c = put(hookah, box, coalM, Math.cos(a) * .028, 1.0, Math.sin(a) * .028, .036, .03, .036, false); c.rotation.y = a; }
  const bub = [0, 1, 2, 3, 4, 5].map(i => { const b = put(hookah, ball, std('#d8f6ff', .1, { transparent: true, opacity: .8 }), 0, .1, 0, .014, .014, .014, false); hkLive.push(b); return b; });
  const hoseM = std('#7a1f3c', .7), hose = new THREE.Mesh(new THREE.BufferGeometry(), hoseM), tip = put(amma, rod, gold, 0, 0, 0, .016, .26, .016); amma.add(hose); hose.castShadow = true;
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(.12, .034, 12, 34), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false })); m.rotation.y = Math.PI / 2 - .55; m.renderOrder = 5; amma.add(m); return m; });
  const [her, him] = pairIn, stars = [0, 1, 2].map(() => put(amma, new THREE.OctahedronGeometry(.055), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, .5) }), 0, 0, 0, 1, 1.5, 1, false));
  hkKeep.push(hose, tip, ...rings, ...stars);
  const g = {}, port = V(-.92, 1.55, -1.64), mouth = s => V(-.92 + s * .8, 1.7, -1.52), hand = s => V(-.92 + s * .62, 1.42, -1.36), now = hand(-1), aimP = V(), w = V(), dir = V();
  const world = v => amma.localToWorld(w.copy(v)), reset = () => { Object.assign(g, { s: 'idle', t: 0, hold: false, size: 0 }); now.copy(hand(-1)); }; reset();
  const homeRy = [her.g.rotation.y, him.g.rotation.y];
  return {
    g, reset, start() { g.s = 'her'; g.t = 0; },
    press() { if (g.s === 'her') { g.hold = true; g.t = 0; } }, release() { if (g.s === 'her' && g.hold) { g.hold = false; if (g.t > .3) { g.size = clamp(g.t / 1.4, .35, 1); g.s = 'puff'; g.t = 0; return true; } } return false; },
    pass() { if (g.s === 'give') { g.s = 'pass'; g.t = 0; } },
    tick(dt) {
      g.t += dt; let ev = ''; const drag = (g.s === 'her' && g.hold) || g.s === 'his';
      if (g.s === 'her' && g.hold && g.t > 1.5 && this.release()) ev = 'auto';
      if (g.s === 'puff') { if (g.t > .12 && g.t - dt <= .12) fume.emit(world(mouth(-1)), V(-.1, .12, .9), Math.round(46 * g.size), .62, .26); if (g.t > 1.9) { g.s = 'give'; ev = 'puffed'; } }
      if (g.s === 'pass' && g.t > .95) { g.s = 'his'; g.t = 0; } if (g.s === 'his' && g.t > 1.7) { g.s = 'ko'; g.t = 0; ev = 'ko'; fume.emit(world(V(.16, 1.95, -1.4)), V(-.5, .55, 0), 46, .62, .45); }
      if (g.s === 'ko') { if (g.t < 2.6 && Math.random() < dt * 14) fume.emit(world(V(.2, 2.05, -1.4)), V(-.15, .5, 0), 1, .34, .2); if (g.t > 4.6) { g.s = 'done'; g.t = 0; } }
      /* шланг */
      const side = ['pass', 'his'].includes(g.s) ? 1 : g.s === 'ko' || g.s === 'done' ? 1 : -1; aimP.copy(drag ? mouth(side) : g.s === 'ko' || g.s === 'done' ? V(-.35, 1.18, -1.2) : hand(side)); now.lerp(aimP, 1 - Math.exp(-(g.s === 'pass' ? 4.5 : 7) * dt));
      dir.copy(now).sub(port); const sx = Math.sign(dir.x) || 1; hose.geometry.dispose(); hose.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([port, V(port.x + dir.x * .22, port.y - .16, port.z + .24), V(port.x + dir.x * .6, Math.min(now.y, port.y) - .2, now.z + .16), V(now.x - sx * .1, now.y - .05, now.z + .04), now]), 34, .019, 8);
      tip.position.copy(now); tip.rotation.set(0, 0, sx * -1.15);
      /* угли, пузыри, кольца */
      coalM.color.setRGB(...(drag ? [5, 1.6, .4] : [1.6, .35, .1])); bub.forEach((b, i) => { const u = (T * 1.7 + i / 6) % 1; b.visible = drag; b.position.set(Math.cos(i * 2.2) * .09, .04 + u * .11, Math.sin(i * 2.2) * .09); });
      rings.forEach((m, i) => { const u = g.s === 'puff' || g.s === 'give' ? clamp((g.t + (g.s === 'give' ? 1.9 : 0) - .35 - i * .34) / 2.3) : 0; m.position.set(-1.5 + u * 1.35 * (1 - i * .12), 1.75 + u * .5, -1.4 + u * .25); m.scale.setScalar(.5 + u * (1.5 + g.size * 1.3)); m.material.opacity = u > 0 ? .85 * smooth(0, .08, u) * (1 - smooth(.45, 1, u)) : 0; });
      /* она */
      const a = g.s === 'her' ? (g.hold ? 1 : .35) : g.s === 'puff' ? .3 : 0; her.arms[1].rotation.x += ((1.02 + a * .75) - her.arms[1].rotation.x) * Math.min(1, dt * 7); her.head.rotation.x += ((g.s === 'puff' ? .22 : g.s === 'ko' ? -.04 : 0) - her.head.rotation.x) * Math.min(1, dt * 6); her.head.rotation.z = g.s === 'ko' ? Math.sin(T * 13) * .05 : 0;
      /* он: крестики, звёзды, снова живой */
      const ko = g.s === 'ko' ? smooth(0, .45, g.t) * (1 - smooth(3.9, 4.5, g.t)) : 0, look = Math.max(ko, g.s === 'his' ? smooth(.4, 1.4, g.t) * .35 : 0);
      him.g.rotation.y = mix(homeRy[1], 2.75, look); him.g.rotation.x = ko * .42 + (g.s === 'his' ? Math.sin(T * 24) * .012 * smooth(.6, 1.6, g.t) : 0); him.g.rotation.z = ko * -.16; him.head.rotation.set(ko * .3, 0, ko * .42); him.eyes.visible = ko < .5; him.dead.visible = ko >= .5; him.g.position.y = -.2 - ko * .1;
      him.arms.forEach((q, i) => { q.rotation.x += ((ko > .3 ? .15 : g.s === 'his' && i === 0 ? 1.75 : 1.02) - q.rotation.x) * Math.min(1, dt * 7); q.rotation.z = (i ? -1 : 1) * mix(.28, -.35, ko); });
      stars.forEach((m, i) => { const q = T * 3.4 + i * 2.09; m.visible = ko > .55; m.position.set(him.g.position.x + .1 + Math.cos(q) * .36, 2.32 + Math.sin(q * 2) * .03, him.g.position.z + .28 + Math.sin(q) * .3); m.rotation.y = q * 2; });
      return ev;
    },
  };
})();

/* ───────── Домой ───────── */
const lampZ = lamps.map(p => p.z), door = doors.filter(d => d.x < 0 && d.x > -9.5 && d.nx > .9 && d.z < 8 && lampZ.every((z, i) => i % 2 === 0 || Math.abs(z - d.z) > 1.7)).sort((a, b) => Math.abs(a.z + 9) - Math.abs(b.z + 9))[0] || doors[0];
const home = new THREE.Group(); scene.add(home);
const bye = (() => {
  const d = doll(true, { top: '#efe4d6', low: '#5a2a1c', trim: '#fffaf3', skirt: true }); home.add(d.g); [d.head, ...d.arms, ...d.legs].forEach(j => bake(j, [d.eyes, d.dead])); bake(d.g, [d.head, ...d.arms, ...d.legs]);
  const c = document.createElement('canvas'); c.width = 128; c.height = 200; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 200); q.addColorStop(0, '#ffe2ae'); q.addColorStop(1, '#ff9d50'); x.fillStyle = q; x.fillRect(0, 0, 128, 200); x.fillStyle = '#4a2c3c'; x.fillRect(60, 0, 8, 200); x.fillRect(0, 70, 128, 8);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(.68, 1.06), new THREE.MeshBasicMaterial({ map: Tx(c), transparent: true, opacity: 0, fog: false })); win.rotation.y = Math.PI / 2; win.position.set(door.x + .03, door.y + BH + 1.13, door.z); home.add(win);
  const lamp = put(home, ball, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.9, .9) }), door.x + .16, door.y + 2.05, door.z + .75, .09, .12, .09, false); lamp.castShadow = false; glow(door.x + .2, door.y + 2.05, door.z + .75, 2.6, '#c8722c', 9); glow(door.x + .2, door.y + BH + 1.13, door.z, 3.4, '#b0682c', 10);
  const g = {}, reset = () => { Object.assign(g, { s: 'idle', t: 0 }); win.material.opacity = 0; d.g.visible = true; }; reset();
  return { g, reset, wave() { if (g.s === 'idle') { g.s = 'wave'; g.t = 0; } }, lit: () => win.material.opacity,
    tick(dt) { g.t += dt; let ev = ''; if (g.s === 'wave' && g.t > 2) { g.s = 'in'; g.t = 0; } if (g.s === 'in' && g.t > 1.15) { g.s = 'gone'; g.t = 0; d.g.visible = false; } if (g.s === 'gone' && g.t > .7) { win.material.opacity = Math.min(1, win.material.opacity + dt * 3); want[10] = 1; if (g.t - dt <= .7) ev = 'lit'; }
      const w = g.s === 'wave' ? smooth(0, .25, g.t) * (1 - smooth(1.75, 2, g.t)) : 0, go = g.s === 'in' ? smooth(0, 1.15, g.t) : 0, X = door.x + mix(1.5, .1, go); d.g.position.set(X, Math.max(height(X, door.z), door.y + .22) + Math.abs(Math.sin(go * 12)) * .05, door.z + .15); d.g.rotation.y = -Math.PI / 2 + smooth(0, .3, go) * Math.PI;
      d.arms[1].rotation.set(0, 0, mix(.18, 2.55 + Math.sin(g.t * 13) * .32, w)); d.arms[0].rotation.set(0, 0, -.18); d.legs.forEach((l, i) => l.rotation.x = Math.sin(go * 16 + i * Math.PI) * .4 * (go > 0 && go < 1 ? 1 : 0)); d.head.rotation.z = w * .1; return ev; } };
})();

/* ───────── Трюк у бортика ───────── */
const spot = (() => { let b = null; for (let s = 0; s < LEN; s += .2) { const p = at(s); for (const side of [-1, 1]) { const x = p.x - p.dz * side * (HW + 1.5), z = p.z + p.dx * side * (HW + 1.5); if (z > RZ + RL - 5 && x < -2.9 && x > -7 && toTrack(x, z) > HW + 1.3) { const d = Math.abs(x + 3.7); if (!b || d < b.d) b = { d, s, side, x, z, nx: -p.dz * side, nz: p.dx * side }; } } } return b; })();
const cards = [-1, 0, 1].map(i => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const t = Tx(c), draw = () => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#c2183f'; x.lineWidth = 14; x.strokeRect(12, 12, 232, 232); x.fillStyle = '#23205a'; x.font = '600 118px Unbounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('10', 128, 136); t.needsUpdate = true; }; draw(); document.fonts?.load('600 118px Unbounded', '10').then(draw).catch(() => {});
  const g = new THREE.Group(); put(g, new THREE.PlaneGeometry(.78, .78), new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .35, roughness: .9, side: THREE.DoubleSide }), 0, 0, 0); put(g, rod, std('#b9763f'), 0, -1.2, -.02, .03, 1.7, .03); g.visible = false; scene.add(g); return g; });
const trick = (() => {
  const g = {}, reset = () => { Object.assign(g, { s: 'idle', t: 0 }); cards.forEach(c => c.visible = false); }; reset();
  const place = q => { const s = spot.s + 2.9 * (1 - q), p = at(s), k = mix(-1.5, HW + 1, smooth(0, 1, q)); return [p.x - p.dz * spot.side * k, p.z + p.dx * spot.side * k]; };
  return { g, reset, go() { if (g.s === 'idle') { g.s = 'slide'; g.t = 0; } },
    tick(dt) {
      g.t += dt; let ev = ''; if (g.s === 'slide' && g.t > 1.75) { g.s = 'flip'; g.t = 0; ev = 'bump'; dust.puff(spot.x, height(spot.x, spot.z) + .9, spot.z, 40); } if (g.s === 'flip' && g.t > .75) { g.s = 'hold'; g.t = 0; ev = 'ten'; } if (g.s === 'hold' && g.t > 3) { g.s = 'back'; g.t = 0; } if (g.s === 'back' && g.t > .8) { g.s = 'done'; g.t = 0; }
      const q = g.s === 'idle' ? 0 : g.s === 'slide' ? (g.t / 1.75) ** .85 : 1, f = g.s === 'flip' ? ease(g.t / .75) * (1 + .08 * Math.sin(g.t / .75 * Math.PI)) : g.s === 'hold' ? 1 + Math.sin(g.t * 9) * .02 * Math.exp(-g.t) : g.s === 'back' ? 1 - ease(g.t / .8) : 0, [x, z] = place(q), [x2, z2] = place(Math.min(q + .02, 1)), y = Math.max(0, height(x, z)), P = .98, out = Math.atan2(-spot.nx, -spot.nz);
      let ry = q < .98 ? Math.atan2(-(x2 - x), -(z2 - z)) : out; { let d = out - ry; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; ry += d * smooth(.6, 1, q); }
      const panic = g.s === 'slide' ? smooth(.1, .5, q) : g.s === 'idle' ? .18 : 0;
      for (const r of pair[0].run) { const { tilt, legs, arms, sway } = r.p, th = -2.0 * f - panic * .16 * Math.sin(T * 9); r.g.position.set(mix(x, spot.x, f), y + mix(0, .1, f) + P * 1.06, mix(z, spot.z, f)); r.g.rotation.y = ry; tilt.rotation.set(th, 0, Math.sin(T * 11) * .13 * panic); tilt.position.set(0, -P * Math.cos(th), -P * Math.sin(th));
        legs.forEach((l, i) => l.rotation.set(-.35 * f + Math.sin(T * 10 + i * 3.1) * .22 * panic, 0, (i ? 1 : -1) * (1.32 * f + .1 * panic))); arms.forEach((l, i) => l.rotation.set(Math.sin(T * 15 + i * 2) * .6 * panic, 0, (i ? 1 : -1) * (.3 + 1.5 * panic + 1.15 * f))); sway.forEach(([j, k]) => { j.rotation.x = 2.0 * f; j.rotation.z = k * .16; }); }
      const wb = at(spot.s + .9), bx = wb.x - wb.dz * spot.side * -1.5, bz = wb.z + wb.dx * spot.side * -1.5, clap = ['hold', 'back', 'done'].includes(g.s);
      for (const r of pair[1].run) { const { tilt, legs, arms } = r.p; r.g.position.set(bx, clap ? Math.abs(Math.sin(T * 6)) * .1 * (g.s === 'hold' ? 1 : 0) : 0, bz); r.g.rotation.y = Math.atan2(-(x - bx), -(z - bz)); tilt.rotation.set(0, 0, 0); tilt.position.set(0, 0, 0); legs.forEach(l => l.rotation.set(0, 0, 0)); arms.forEach((l, i) => l.rotation.set(g.s === 'hold' ? 2.6 + Math.sin(T * 14 + i) * .2 : .1, 0, (i ? 1 : -1) * .3)); }
      cards.forEach((c, i) => { const u = g.s === 'hold' ? smooth(0, .3, g.t - .15 - i * .22) : g.s === 'back' ? 1 - smooth(0, .5, g.t) : 0, k = (i - 1) * 1.05; c.visible = u > .01; c.position.set(spot.x - spot.nx * .9 + spot.nz * k, mix(.4, 3.05 - Math.abs(i - 1) * .18, u * (1 + .12 * Math.sin(u * Math.PI))), spot.z - spot.nz * .9 - spot.nx * k); c.rotation.set(0, Math.atan2(spot.nx, spot.nz), (1 - i) * .1 + Math.sin(T * 3 + i) * .03); });
      return ev;
    } };
})();

/* ───────── Склейка мелких деталей: меньше вызовов отрисовки, легче телефону ───────── */
function bake(root, stop = []) {
  root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), sets = new Map();
  (function walk(o) { for (const c of o.children) { if (stop.includes(c)) continue; if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material)) {
    const m = c.material; if (!m.map && !m.isShaderMaterial) { const plain = m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.transparent && !m.metalness && !m.vertexColors && !m.flatShading && m.emissive.getHex() === 0, k = plain ? 'plain' : m.uuid; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(c); } }
    walk(c); } })(root);
  for (const [k, list] of sets) { if (list.length < 2) continue;
    const g = merge(list.map(c => [c.geometry, inv.clone().multiply(c.matrixWorld), k === 'plain' ? c.material.color : '#fff'])), q = new THREE.Mesh(g, k === 'plain' ? baked : list[0].material);
    q.castShadow = list.some(c => c.castShadow); q.receiveShadow = true; q.renderOrder = list[0].renderOrder; list.forEach(c => c.parent.remove(c)); root.add(q); }
}
pairIn.forEach(d => { const k = [d.head, ...d.arms]; bake(d.head, [d.eyes, d.dead]); d.arms.forEach(j => bake(j)); bake(d.g, k); }); wheels.forEach(w => bake(w)); bake(car, [...wheels, pairIn[2].g, pairIn[3].g]); bake(amma, [pairIn[0].g, pairIn[1].g, hookah, ...hkKeep]); bake(hookah, hkLive); bake(court, movers); bake(lid); bake(coco, [lid]);
later.forEach(f => f());

/* ───────── Два дня за семь секунд ───────── */
const cycle = (() => {
  const veil = document.querySelector('.veil');
  const halo = document.createElement('canvas'); halo.width = halo.height = 256; { const x = halo.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.62)'); g.addColorStop(.45, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  const orb = (r, c, h, size) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false }))); const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tx(halo), color: h, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false })); q.scale.setScalar(size); g.add(q); g.visible = false; scene.add(g); return g; };
  const sun = orb(4.6, '#fff3b0', '#ffb648', 50), luna = orb(3.3, '#e9ecff', '#8f9cff', 24), box = $('clock'), hh = $('hh'), mm = $('mm'), C = V(0, -3, -64), R = 33, DUR = 7.4, U = sky.material.uniforms;
  const night = { top: U.top.value.clone(), mid: U.mid.value.clone(), low: U.low.value.clone(), fog: FOG.clone(), light: col('#a9b8ff'), hemi: col('#8f97ea'), earth: col('#5a4d8c') }, day = { top: col('#1f6fdc'), mid: col('#5ea6f2'), low: col('#cfe6ff'), fog: col('#b9cff2'), light: col('#fff0d2'), hemi: col('#cfe0ff'), earth: col('#b9b2d8') }, dusk = { low: col('#ff9e5e'), fog: col('#d79aa2'), light: col('#ffa25c') }, hillDay = col('#93aede');
  let live = false, d = 0, k = 0, said = false;
  const paint = () => {
    U.top.value.lerpColors(night.top, day.top, d); U.mid.value.lerpColors(night.mid, day.mid, d); U.low.value.lerpColors(night.low, day.low, d).lerp(dusk.low, k * .75); scene.fog.color.lerpColors(night.fog, day.fog, d).lerp(dusk.fog, k * .5).multiplyScalar(mix(.3, 1, Math.min(1, amb.value)));
    moon.color.lerpColors(night.light, day.light, d).lerp(dusk.light, k * .8); hemi.color.lerpColors(night.hemi, day.hemi, d); hemi.groundColor.lerpColors(night.earth, day.earth, d); hills.forEach(h => h.material.color.lerpColors(h.userData.c, hillDay, d * .72).multiplyScalar(mix(.3, 1, Math.min(1, amb.value)))); starry.value = 1 - d; veil.style.opacity = 1 - d * .72;
  };
  return {
    get live() { return live; },
    start() { live = true; said = false; box.classList.add('on'); },
    stop() { if (!live) return; live = false; d = k = 0; sun.visible = luna.visible = false; box.classList.remove('on'); paint(); },
    tick(t) { // t — секунды с начала
      const u = clamp(t / DUR), e = .5 - .5 * Math.cos(u * Math.PI), H = 23 + 45 * mix(u, e, .7), th = (H - 12) / 24 * Math.PI * 2, el = Math.cos(th), x = -Math.sin(th); // 23:00 → 20:00 через два дня
      d = smooth(-.1, .32, el); k = Math.exp(-((el / .24) ** 2)); sun.position.set(C.x + x * R, C.y + el * R * (tall() ? 1.12 : .8), C.z); luna.position.set(C.x - x * R, C.y - el * R * (tall() ? 1.12 : .8), C.z); sun.visible = el > -.35; luna.visible = el < .35;
      hh.setAttribute('transform', `rotate(${H * 30})`); mm.setAttribute('transform', `rotate(${(H - 23) * 120})`);
      amb.value = mix(.62, 1.05, d); disc.value = 0; const up = el > 0 ? 1 : -1; moonDir.set(x * up, Math.max(Math.abs(el), .14), .5).normalize(); paint();
      hemi.intensity = mix(.75, 1.25, d); moon.intensity = mix(1.7, 3.1, d) * smooth(0, .16, Math.abs(el)); city.value = 1 - d; for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) ON.value[i] = Math.min(ON.value[i], 1) * 0 + want[i] * (1 - d);
      if (!said && H > 48) { said = true; say(...TEXT.days2); }
      return t > DUR + .5;
    },
  };
})();

/* ───────── Режиссёр: что происходит и куда смотрит камера ───────── */
glowPoints(under, 0); glowPoints(glows, 4);
let turn = 0, seen = false, phase, dest, n, T = 0, tp, ride, idx, dpr, aspect = 1, size = 22, stand = null, goal, bt = 1, bd = 1, curve = null, sayT, btnT;
const feet = [{ x: -.34 }, { x: .34 }], mid = { z: 0 }, want = new Array(16).fill(0), pos = V(), look = V(), p0 = V(), l0 = V(), gp = V(), gl = V(), focus = V(), key = V(), aimAt = V();
const aim = { x: 0, y: 0, tx: 0, ty: 0 }, moonHome = moonDir.clone(), moonLake = V(.93, .23, -.2).normalize(), baseY = coco.position.y;
const fov = () => camera.fov * Math.PI / 180, tall = () => aspect < 1;

/* откуда смотрим */
const shots = {
  phone() { const a = Math.sin(T * .1) * .05; gp.set(4 + a * 60, 23, 52); gl.set(0, tall() ? 5 : 4, -18); },
  walk() { // сначала сапоги в профиль, с первых шагов камера уходит им за спину
    const q = ease(turn), d = 1.6 / (tall() ? mix(.25, .27, q) : .33) / (2 * Math.tan(fov() / 2)), f = mix(-1.98, -.36, q);
    gp.set(Math.sin(f) * d, mix(1.05, .85 + d * .1, q), mid.z + Math.cos(f) * d); gl.set(mix(.1, d * .2, q), mix(tall() ? 1.35 : 1.05, tall() ? 1.8 : 1.5, q), mid.z - mix(.12, 3.2, q)); },
  city() { const k = tall() ? 1.08 : 1, a = Math.sin(T * .12) * .06; gp.set(3 + a * 50, 25 * k, 47 * k); gl.set(0, tall() ? 1 : 2, -17); },
  court() { const a = Math.sin(T * .2) * .9; gp.set(COURT.x + 1.2 + a * .6, tall() ? 6.4 : 5, COURT.z + (tall() ? 17 : 14.5)); gl.set(COURT.x, tall() ? 1 : 1.1, COURT.z - 1); },
  amma() { const q = smooth(.5, 5, phase === 'amma' ? tp : 0), z = smooth(0, 1.6, phase === 'amma' && hk.g.s !== 'idle' ? tp - 1.5 : 0), d = mix(tall() ? 10 : 9.2, tall() ? 5.8 : 5.6, q); gp.set(AMMA.x - d, mix(1.95, 2.1, q), AMMA.z + mix(1.5, .1, q)); gl.set(AMMA.x, mix(tall() ? 2.95 : 2.15, tall() ? 2.15 : 1.9, q), AMMA.z + mix(.1, -.82, q)); },
  lake() { const q = smooth(0, 14, phase === 'lake' ? tp : 0); gp.set(LAKE.x - 10.6 + q * 1.2, 2.9 - q * .3, LAKE.z + 3.9 - q * 1.6); gl.set(LAKE.x + 6, tall() ? 1.9 : 2.7, LAKE.z - .9); },
  cabin() { gp.set(LAKE.x + .3, 1.27, LAKE.z - .02); gl.set(LAKE.x + 10, 2.25, LAKE.z - 2 + Math.sin(T * .3) * .15); },
  home() { const q = smooth(0, 6, phase === 'home' ? tp : 0); gp.set(door.x + (tall() ? 8.8 : 8.2) - q * .8, 1.9, door.z + 2.3 - q * .5); gl.set(door.x, tall() ? 3.0 : 2.7, door.z + .1); },
  days() { const k = tall() ? 1 : .86, a = Math.sin(T * .14) * 2.5; gp.set(a, 33 * k, 66 * k); gl.set(0, tall() ? 8 : 9, -26); },
  trick() { const d = tall() ? 6 : 5.4; gp.set(spot.x + spot.nx * d + spot.nz * 1.2, 2.2, spot.z + spot.nz * d - spot.nx * 1.2); gl.set(spot.x - spot.nx + spot.nz * .7, tall() ? 2.0 : 1.95, spot.z - spot.nz - spot.nx * .7); },
  ride() {
    const p = at(Math.max(ride, 0)), q = smooth(.42, .97, ride / LEN), k = tall() ? 1.16 : 1.36, a = Math.sin(T * .16) * .05 * q;
    gp.set(mix(1.4, a * 40, q), mix(3.1, 32 * k, q), mix(RZ + 19.4, RZ + 25 * k, q));
    gl.set(mix(p.x * .75, 0, q), mix(1.3, 0, q), mix(p.z, RZ - (tall() ? 5 : 7), q));
  },
  coco() { const a = Math.sin(T * .22) * .16, d = tall() ? 2.75 : 3.5; gp.set(a, baseY + TOP + (tall() ? .8 : 1), COCO.z + d); gl.set(0, baseY + TOP + (tall() ? .52 : .7), COCO.z); },
};
/* как летим и что вокруг: свет, луна, тени, где стоят сапоги */
const trip = {
  phone: { dur: 0, amb: .52, size: 34, at: () => focus.set(0, 0, 4) },
  court: { dur: 6, by: [[-30, 40, 48], [-60, 24, 28]], amb: .62, size: 13, at: () => focus.set(COURT.x, 0, COURT.z), on: [14] },
  walk: { dur: 6.5, by: [[-50, 34, 24], [-1, 26, 26]], amb: .3, size: 7, at: () => focus.set(0, 0, mid.z - 2) },
  city: { dur: 6.5, amb: .7, size: 34, at: () => focus.set(0, 0, 4) },
  amma: { dur: 5.5, by: [[0, 30, 34], [-3, 24, 8]], amb: .46, size: 10, at: () => focus.set(5, 0, AMMA.z), boots: [5.75, null, -3.0, 1.25], on: [13] },
  lake: { dur: 7, by: [[-1, 40, -2], [47, 27, -11]], amb: .34, size: 14, at: () => focus.set(LAKE.x, 0, LAKE.z), on: [15] },
  home: { dur: 0, amb: .4, size: 10, at: () => focus.set(door.x + 3, 0, door.z) },
  days: { dur: 4, by: [[4, 12, door.z + 8], [3, 32, 34]], amb: .62, size: 46, at: () => focus.set(0, 0, -8) },
  trick: { dur: 5.5, by: [[0, 34, 34], [spot.x + spot.nx * 10, 12, spot.z + spot.nz * 12]], amb: .7, size: 16, at: () => focus.set(spot.x, 0, spot.z - 3), boots: [1.3, null, -30.3, 1.0], on: [11, 12] },
  ride: { dur: 3.2, amb: .7, size: 26, at: () => focus.set(0, 0, RZ - 4), on: [11, 12] },
  coco: { dur: 5.5, by: [[0, 26, -4], [0, 7, -15]], amb: .5, size: 5, at: () => focus.set(0, 0, COCO.z) },
};
function cut(name, dur, by) { p0.copy(pos); l0.copy(look); goal = shots[name]; bt = 0; bd = still ? 0 : dur; if (!dur) { moonDir.copy(moonHome); amb.value = trip[name].amb; } curve = by ? by.map(q => V(...q)) : null; }
function say(a, b = '') {
  clearTimeout(sayT); talk.classList.add('off');
  sayT = setTimeout(() => { $('say').textContent = a; $('sub').textContent = b; talk.classList.remove('off'); }, 420);
}
function button(t, wait = 0) {
  clearTimeout(btnT); if (wait) { nav.classList.add('off'); go.tabIndex = -1; btnT = setTimeout(() => button(t), still ? 300 : wait); return; }
  nav.classList.toggle('off', !t); if (t) go.textContent = t; go.tabIndex = t ? 0 : -1;
}
function fly(name) { skip.hidden = true; phase = 'fly'; dest = name; tp = 0; if (name === 'ride') ride = -.001; cut(name, trip[name].dur, trip[name].by); say('', ''); button(''); }
function land() {
  phase = dest; tp = 0; if (trip[dest].boots) stand = dest;
  if (phase === 'ride') { ride = 0; say(...TEXT.rink); } else if (phase !== 'walk') say(...TEXT[phase]);
  if (phase === 'court') { rally.reset(); button('Удар!', 900); }
  if (phase === 'walk') { say(TEXT.ask); button('Сделать шаг', 900); }
  if (phase === 'amma') button('Взять кальян', 2600);
  if (phase === 'lake') button('Сесть в машину', 3000);
  if (phase === 'home') { bye.reset(); button('Помахать', 1600); }
  if (phase === 'days') cycle.start();
  if (phase === 'trick') { trick.reset(); button('Тормози!', 1600); }
  if (phase === 'coco') button('Открыть', 2400);
}
function reset() {
  phase = 'phone'; dest = 'phone'; n = 0; turn = 0; seen = false; inbox.reset(); cycle.stop(); disc.value = 1; scratch.reset(); fog.hide(); hk.reset(); bye.reset(); trick.reset(); rally.reset(); tp = 0; ride = -1; idx = -1; stand = null; mid.z = 21; want.fill(0); ON.value.fill(0); amb.value = .45; city.value = .5; head.value = -5; size = 34; moonDir.copy(moonHome);
  feet.forEach((f, i) => { f.z = f.from = f.to = 21 - i * .12; f.t = 1; }); prints.splice(0).forEach(p => scene.remove(p));
  papers.forEach(p => { p.visible = false; p.userData = { out: 0, read: 0 }; }); goal = shots.phone; curve = null; bt = bd = 1; goal(); pos.copy(gp); look.copy(gl);
}
const note = t => { $('sub').textContent = t; };
/* стираем билет */
let rubbing = false;
const uvOf = e => { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); return ray.intersectObject(papers[LUCKY])[0]?.uv; };
const canRub = () => phase === 'notes' && idx === LUCKY && !scratch.done && papers[LUCKY].userData.read > .9;
function win() { scratch.finish(); rubbing = false; $('read').textContent = NOTES[LUCKY].filter((_, i) => i !== 2).join(' '); glitter.burst(papers[LUCKY].position, 130, 1.25); button('Дальше', 1500); }
addEventListener('pointerdown', e => { if (!canRub() || e.target === go) return; const q = uvOf(e); if (q) { rubbing = true; scratch.rub(q.x, q.y, true); } });
addEventListener('pointermove', e => { if (!rubbing || !canRub()) return; const q = uvOf(e); if (!q) { scratch.lift(); return; } scratch.rub(q.x, q.y); if (Math.random() < .35) { ray.ray.at(1.28, v1); glitter.burst(v1, 1, .35); } if (scratch.part > .58) win(); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { rubbing = false; scratch.lift(); });
function hit() {
  const how = rally.swing(); if (!how) return;
  if (how === 'early') { if (rally.g.mode === 'in') note('Рано, дождись зелёного кольца'); return; }
  note((how === 'top' ? 'Идеально! ' : 'Есть! ') + 'Отбито ' + rally.g.hits + ' из ' + rally.WIN); if (rally.g.mode === 'last') { button(''); skip.hidden = true; }
}
const skip = $('skip'); skip.addEventListener('click', e => { e.stopPropagation(); skip.hidden = true; if (phase === 'court') fly('walk'); });
addEventListener('pointerdown', e => { if (phase === 'court' && rally.g.mode !== 'won' && e.target !== skip && !nav.classList.contains('off')) hit(); });
addEventListener('pointerdown', e => { if (phase === 'amma' && hk.g.s === 'her' && e.target === go) hk.press(); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (phase === 'amma' && hk.g.s === 'her' && hk.g.hold) { if (hk.release()) button(''); else note('Подержи чуть дольше'); } });

/* телефон с приглашением */
const inbox = (() => {
  const box = $('phone'), list = $('chat'), chips = $('chips'); let timers = [];
  const later = (f, t) => timers.push(setTimeout(f, still ? 60 : t)), row = (t, me) => { const p = document.createElement('p'); p.className = me ? 'me' : 'he'; p.textContent = t; list.append(p); list.scrollTop = 1e4; return p; };
  const he = (t, f) => { const d = row('', false); d.classList.add('dots'); d.innerHTML = '<i></i><i></i><i></i>'; later(() => { d.classList.remove('dots'); d.textContent = t; f && later(f, 500); }, 1100); };
  const ask = opts => { chips.replaceChildren(...opts.map(([t, f]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = ev => { ev.stopPropagation(); chips.replaceChildren(); row(t, true); f(); }; return b; })); };
  const leave = () => { box.classList.add('off'); fly('court'); };
  return { reset() { timers.splice(0).forEach(clearTimeout); list.replaceChildren(); chips.replaceChildren(); box.classList.remove('off');
    later(() => he('Привет, не хочешь сыграть в теннис?', () => ask([
      ['Я за 🙌', () => later(() => he('Тогда до встречи на корте', () => later(leave, 900)), 500)],
      ['Сегодня никак', () => later(() => he('Понял, без проблем) Напиши, когда будет удобно', () => ask([['Давай на следующей неделе', () => later(() => he('Договорились', () => later(leave, 900)), 500)]])), 500)],
    ])), 700); } };
})();

/* запотевшее стекло */
const fogMaker = () => {
  const c = $('fog'), x = c.getContext('2d'); let on = false, last = null, len = 0, drips = [], t0 = 0, shut = 0, then = null;
  const paint = () => { const w = c.width = Math.round(innerWidth * .75), h = c.height = Math.round(innerHeight * .75); x.globalCompositeOperation = 'source-over'; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(150,152,205,.93)'); g.addColorStop(.55, 'rgba(188,184,222,.93)'); g.addColorStop(1, 'rgba(120,118,178,.95)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const a = Math.random() * w, b = Math.random() * h, r = 40 + Math.random() * 120, q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(${Math.random() < .5 ? '225,220,245' : '110,110,170'},.13)`); q.addColorStop(1, 'rgba(200,200,230,0)'); x.fillStyle = q; x.fillRect(a - r, b - r, r * 2, r * 2); }
    for (let i = 0; i < 900; i++) { const a = Math.random() * w, b = Math.random() * h, r = .5 + Math.random() ** 3 * 2.6; x.fillStyle = 'rgba(240,240,255,.34)'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = 'rgba(70,70,130,.22)'; x.beginPath(); x.arc(a + r * .3, b + r * .4, r * .7, 0, 7); x.fill(); } };
  const wipe = (a, b, r) => { x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; for (const [w, o] of [[r * 1.5, .25], [r, 1]]) { x.strokeStyle = `rgba(0,0,0,${o})`; x.lineWidth = w; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0] + .01, b[1]); x.stroke(); } };
  const P = e => [e.clientX * .75, e.clientY * .75];
  c.addEventListener('pointerdown', e => { last = P(e); wipe(last, last, 25); try { c.setPointerCapture(e.pointerId); } catch {} });
  c.addEventListener('pointermove', e => { if (!last || shut > 0) return; const p = P(e), d = Math.hypot(p[0] - last[0], p[1] - last[1]); wipe(last, p, 25); len += d; if (Math.random() < d / 260) drips.push([p[0], p[1] + 10, 2 + Math.random() * 2.5, 60 + Math.random() * 170]); last = p; });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => last = null);
  return { close(f) { shut = .8; then = f; last = null; }, show() { shut = 0; paint(); on = true; len = 0; drips = []; t0 = 0; c.classList.add('on'); }, hide() { on = false; c.classList.remove('on'); }, get on() { return on; }, get len() { return len; },
    tick(dt) { if (!on) return ''; if (shut > 0) { shut -= dt; x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(172,170,215,${Math.min(1, dt * 5)})`; x.fillRect(0, 0, c.width, c.height); if (shut <= 0 && then) { const f = then; then = null; f(); } return ''; } const a = t0; t0 += dt; drips = drips.filter(d => { if (d[3] <= 0) return false; const s = Math.min(d[3], dt * (26 + d[2] * 16)); wipe([d[0], d[1]], [d[0] + (Math.random() - .5) * .7, d[1] + s], d[2]); d[1] += s; d[3] -= s; return true; }); return (len > innerWidth * .9 && a > 2) || t0 > 9 ? 'ok' : ''; } };
};
const fog = fogMaker();
const ray = new THREE.Raycaster();
function tap(e) {
  if (phase === 'walk') {
    const f = feet[n % 2 ? 0 : 1]; if (feet.some(q => q.t < .7) || n >= STEPS) return;
    n++; f.from = f.z; f.to = 21 - n * 1.16; f.t = 0; f.k = n;
    if (n === 1) button('Ещё шаг'); if (TEXT.steps[n]) say(...[TEXT.steps[n]]); if (n === STEPS) button('');
    return;
  }
  if (phase === 'court' && rally.g.mode !== 'won') { if (!e || !e.detail) hit(); return; } // касания ловит pointerdown, клавиатуру — здесь
  if (nav.classList.contains('off') && phase !== 'fin') return;
  if (['phone', 'cabin', 'amma', 'home', 'trick'].includes(phase) && e && e.detail && e.target !== go) return; // здесь работает только кнопка
  if (phase === 'court') fly('walk');
  else if (phase === 'city') fly('amma');
  else if (phase === 'amma') {
    const h = hk.g.s;
    if (h === 'idle') { hk.start(); note('Держи кнопку, чтобы затянуться'); button('Затянуться'); }
    else if (h === 'her' && !hk.g.hold && (!e || !e.detail)) { hk.press(); setTimeout(() => hk.release() && button(''), 900); }
    else if (h === 'give') { hk.pass(); say('Теперь моя очередь', ''); button(''); }
    else if (h === 'ko' || h === 'done') fly('lake');
  }
  else if (phase === 'lake') { phase = 'cabin'; tp = 0; cut('cabin', 2.6); say('', ''); button(''); setTimeout(() => { if (phase === 'cabin') { fog.show(); say(...TEXT.cabin); } }, still ? 100 : 1500); }
  else if (phase === 'cabin') { button(''); say('', ''); fog.close(() => { fly('home'); setTimeout(() => fog.hide(), still ? 50 : 500); }); } // стекло запотевает снова, а за ним уже дом
  else if (phase === 'home') { if (bye.g.s === 'idle') { bye.wave(); button(''); } else fly('days'); }
  else if (phase === 'trick') { if (trick.g.s === 'idle') { trick.go(); note('Тормози, тормози...'); button(''); } else fly('ride'); }
  else if (phase === 'end') fly('coco');
  else if (phase === 'coco') { phase = 'notes'; tp = 0; idx = -1; say(...TEXT.open); button('Прочитать', 3400); }
  else if (phase === 'notes') {
    if (idx === LUCKY && e && e.detail && e.target !== go) return; // здесь палец стирает слой
    if (idx === LUCKY && !scratch.done) { win(); return; }
    idx++; if (idx === 0) say('', '');
    if (idx < NOTES.length) { $('read').textContent = NOTES[idx].slice(0, 2).join(' '); if (idx === LUCKY) { $('read').textContent = 'Счастливый билет. Сотри слой пальцем или нажми кнопку'; say('И самая главная', ''); button('Открыть сразу', 5000); } else button(idx === LUCKY - 1 ? 'Последняя' : 'Следующая'); }
    else { idx = -1; phase = 'fin'; tp = 0; say(...TEXT.fin); button('Пройти ещё раз', 3200); }
  } else if (phase === 'fin') {
    if (!e || e.target === go) { if (!nav.classList.contains('off')) { reset(); say(TEXT.ask); button('Сделать шаг'); } return; }
    if (idx >= 0) { idx = -1; say(...TEXT.fin); return; }
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const hit = ray.intersectObjects(papers)[0]; if (hit) { idx = papers.indexOf(hit.object); say('', ''); }
  }
}
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), v1 = V(), v2 = V(), warmHemi = col('#e8b9b0'), coolHemi = hemi.color.clone();
function advance(dt) {
  T += dt; tp += dt; time.value += still ? dt * .12 : dt;
  const scenePhase = phase === 'fly' ? dest : phase === 'cabin' ? 'lake' : phase === 'end' ? 'ride' : phase === 'notes' || phase === 'fin' ? 'coco' : phase, tr = trip[scenePhase], half = phase !== 'fly' || tp > bd * .5;
  /* шаги */
  if (phase === 'fly' && tp > bd * .55 && tr.boots) stand = dest;
  feet.forEach((f, i) => {
    const b = boots[i], s = i ? 1 : -1; b.visible = !['phone', 'court'].includes(scenePhase) && !(phase === 'fly' && dest === 'walk' && !half);
    if (stand) { const [x, y, z, r] = trip[stand].boots, c = Math.cos(r), d = Math.sin(r), X = x + c * s * .17 + d * i * .05, Z = z - d * s * .17; b.scale.set(s * .56, .56, .56); b.rotation.set(0, r + s * -.12, 0); b.position.set(X, y ?? height(X, Z) - .01, Z); return; }
    b.scale.set(s * 1.12, 1.12, 1.12); b.rotation.y = Math.PI + s * -.1;
    if (f.t < 1) {
      f.t = Math.min(1, f.t + dt / .62); f.z = mix(f.from, f.to, ease(f.t));
      if (f.t === 1) { print(f.x, f.z - .1); dust.puff(f.x, height(f.x, f.z) + .02, f.z - .2); want[f.k - 1] = 1; if (f.k === STEPS) setTimeout(() => { if (phase === 'walk') { phase = 'city'; dest = 'city'; tp = 0; cut('city', trip.city.dur); button(''); } }, still ? 200 : 900); }
    }
    const a = Math.sin(f.t * Math.PI), r = f.t;
    b.position.set(f.x, height(f.x, f.z) + a * .42 - .012, f.z);
    b.rotation.x = r < 1 ? (r < .45 ? smooth(0, .3, r) * (1 - smooth(.3, .6, r)) * -.55 : smooth(.5, .75, r) * (1 - smooth(.85, 1, r)) * .3) : 0;
  });
  turn = phase === 'walk' || phase === 'city' ? damp(turn, clamp(n / 2), 1.5, dt) : scenePhase === 'walk' ? 0 : turn;
  mid.z = damp(mid.z, (feet[0].z + feet[1].z) / 2, 2.6, dt);
  /* сцены */
  if (phase === 'city') {
    city.value = still ? 1 : Math.max(city.value, smooth(.6, 6, tp)); for (let i = 0; i < 10; i++) if (tp > .3 + i * .16) want[i] = 1;
    if (tp > 3.2 && tp - dt <= 3.2) say(...TEXT.title); if (tp > 4.4 && tp - dt <= 4.4) button('В Амму'); if (tp > 3.4) want[12] = 1;
  } else if (!['phone', 'court', 'walk'].includes(scenePhase)) city.value = 1;
  if (phase === 'fly') { if (half) (tr.on || []).forEach(i => want[i] = 1); if (tp >= bd * .86 + (still ? .3 : 0)) land(); }
  if (phase === 'ride' || phase === 'end') {
    const a = ride; ride += dt * 8.4 * (phase === 'end' ? 1 : smooth(0, 1.6, tp)); if (still) ride = LEN - .01;
    if (phase === 'ride' && a < LEN * .6 && ride >= LEN * .6) say(...TEXT.loop);
    if (phase === 'ride' && ride >= LEN - .02) { phase = 'end'; tp = 0; button('Ещё одна остановка', 1800); }
    head.value = ride;
  }
  /* что сейчас видно */
  court.visible = scenePhase === 'court' || (phase === 'fly' && dest === 'walk' && !half); home.visible = scenePhase === 'home' || scenePhase === 'days'; coco.visible = scenePhase === 'coco' || (scenePhase === 'ride' && phase !== 'fly'); car.visible = scenePhase === 'lake';
  const riding = scenePhase === 'ride' || scenePhase === 'trick' || (phase === 'fly' && dest === 'coco' && !half) || scenePhase === 'coco'; pair.forEach(p => p.run.forEach(r => r.g.visible = riding));
  if (court.visible) {
    const ev = rally.tick(dt, phase === 'court' && tp > .9);
    if (ev === 'miss') { note('Почти! Лови следующий'); if (rally.g.miss >= 2) skip.hidden = false; }
    if (ev === 'won') { say(...TEXT.game); skip.hidden = true; button('Дальше', 1500); }
  }
  const speed = phase === 'ride' ? (still ? .5 : smooth(0, 1.6, tp)) : ride > 0 ? (still ? .5 : 1) : 0; if (scenePhase === 'coco' && !still) { ride += dt * 6; head.value = ride; }
  const s = Math.max(ride, 0); if (riding && scenePhase !== 'trick') pair.forEach(p => p.run.forEach(r => r(s, p.side, still ? 1 : T, speed)));
  if (scenePhase === 'trick') { const ev = trick.tick(dt); if (ev === 'ten') { say(...TEXT.ten); button('Поехали', 3200); } }
  if (scenePhase === 'amma') { const ev = hk.tick(dt); if (ev === 'auto') button(''); if (ev === 'puffed') { say(...TEXT.puff); button('Передать кальян', 700); } if (ev === 'ko') { say(...TEXT.ko); button('Поехали', 4200); } }
  if (home.visible) { const ev = bye.tick(dt); if (ev === 'lit') { note(''); button('Дальше', 1200); } }
  if (phase === 'cabin' && fog.tick(dt) && !seen) { seen = true; note('Красиво'); button('Домой', 300); }
  if (coco.visible) cards.forEach(c => c.visible = false);
  pairIn.forEach((d, i) => { const k = i % 2 ? 1 : 0; if (i === 1) return; d.g.rotation.z = Math.sin(T * 1.1 + k * 2) * .02; d.g.children.length && (d.g.rotation.x = Math.sin(T * .8 + k * 1.7) * .035); });
  /* машина подъезжает к воде */
  if (car.visible) {
    const q = scenePhase !== 'lake' ? 1 : still ? 1 : phase === 'fly' ? smooth(0, 1, clamp((tp - 1.6) / (bd * 1.06 - 1.6))) : 1, prev = car.position.x, x = Math.max(mix(47.5, LAKE.x, 1 - (1 - q) ** 1.5), phase === 'lake' || phase === 'cabin' ? prev || 0 : 0), g = height(x, LAKE.z);
    car.position.set(x, g + .02, LAKE.z); car.rotation.z = (height(x + 1.4, LAKE.z) - height(x - 1.4, LAKE.z)) / 2.8; wheels.forEach(w => w.rotation.z = -x / .35);
    tracks.forEach(t => t.scale.x = Math.max(x - 1.6 - 47, .01));
  }
  /* кокос открывается, бумажки вылетают */
  if (scenePhase === 'coco') {
    const open = phase === 'coco' || phase === 'fly' ? 0 : still || phase === 'fin' ? 1 : clamp(tp / 1.5 + (idx >= 0 ? 1 : 0)), a = ease(open);
    lid.position.set(-.34 * smooth(.25, 1, a), .515 + Math.sin(a * Math.PI) * .42 - .5 * smooth(.45, 1, a), .22 * smooth(.25, 1, a)); lid.rotation.z = a * .5; lid.rotation.x = -a * .3;
    flame.scale.y = .042 * (1 + .15 * Math.sin(T * 11) + .1 * Math.sin(T * 17.3));
    papers.forEach((p, i) => {
      const u = p.userData, on = phase === 'notes' || phase === 'fin'; u.out = on ? (still ? 1 : damp(u.out, tp > .7 + i * .2 || idx >= 0 || phase === 'fin' ? 1 : 0, 2.1, dt)) : 0; u.read = still ? +(idx === i) : damp(u.read, idx === i ? 1 : 0, 3.4, dt); u.fin = damp(u.fin || 0, phase === 'fin' ? 1 : 0, 2.2, dt);
      p.visible = u.out > .01; if (!p.visible) return;
      const o = i / 5 * Math.PI * 2 + T * .22, sp = (1 - u.out) * 7; v1.set(-.05 + Math.cos(o + sp) * .5, TOP + 1.12 + Math.sin(T * .9 + i * 1.9) * .05 + (i % 2) * .17, Math.sin(o + sp) * .34 - .1);
      const top = i === LUCKY, wob = Math.sin(T * .8 + i) * .012; if (tall()) v2.set(top ? 0 : (i % 2 ? .5 : -.5), TOP + (top ? 1.04 : i < 2 ? 1.33 : .76) + wob, top ? .42 : .2); else v2.set(top ? 0 : [-1.27, -.72, .72, 1.27][i], TOP + (top ? 1.0 : .98) + wob, top ? .3 : .1); v1.lerp(v2, ease(u.fin)); v1.lerp(v2.set(-.2, TOP + .42, .08), (1 - u.out) ** 1.6); v1.x += COCO.x; v1.y += baseY; v1.z += COCO.z;
      e1.set(Math.sin(T * 1.1 + i) * .3 * (1 - u.fin) + sp * .7, Math.sin(T * .7 + i * 2) * .55 * (1 - u.fin) + sp, Math.sin(T * .9 + i * 1.3) * mix(.28, .05, u.fin) + (i - 2) * .03); p.quaternion.setFromEuler(e1);
      const r = ease(u.read), dist = 1.3; q1.copy(camera.quaternion); p.quaternion.slerp(q1, Math.max(r, u.fin * .7)); camera.getWorldDirection(v2).multiplyScalar(dist).add(camera.position); p.position.lerpVectors(v1, v2, r);
      const small = mix(top ? .6 : .46, tall() ? (top ? .88 : .66) : top ? 1.12 : .8, u.fin); p.scale.setScalar(mix(mix(.06, small, u.out), tall() ? 1 : 1.02, r));
    });
  } else if (phase !== 'fly') papers.forEach(p => p.visible = false);
  want.forEach((w, i) => { ON.value[i] = damp(ON.value[i], w, i > 9 ? 1.6 : 6, dt); });
  lamps.forEach((p, i) => glass.setColorAt(i, tmpC.copy(glassOff).lerp(glassOn, ON.value[i]))); glass.instanceColor.needsUpdate = true; globeMat.color.copy(glassOff).lerp(globeOn, ON.value[11]);
  /* воздух и луна */
  amb.value = damp(amb.value, phase === 'walk' ? .3 + n * .03 : half ? tr.amb : amb.value, .9, dt);
  if (half) { moonDir.lerp(scenePhase === 'lake' ? moonLake : moonHome, still ? 1 : 1 - Math.exp(-1.6 * dt)).normalize(); }
  hemi.intensity = .16 + .95 * amb.value; moon.intensity = .7 + 1.9 * amb.value; scene.fog.color.copy(FOG).multiplyScalar(mix(.3, 1, amb.value)); hemi.color.lerp(phase === 'notes' || phase === 'fin' ? warmHemi : coolHemi, 1 - Math.exp(-.8 * dt));
  hills.forEach(h => h.material.color.copy(h.userData.c).multiplyScalar(mix(.3, 1, amb.value)));
  disc.value = damp(disc.value, phase === 'days' || (phase === 'fly' && dest === 'days') ? 0 : 1, 2.5, dt);
  if (phase === 'days') { if (still ? tp > 2.4 : cycle.tick(tp)) { cycle.stop(); fly('trick'); } }
  /* тёплый свет сцены */
  let power = 0;
  if (scenePhase === 'walk' || scenePhase === 'city') { const lamp = lamps[Math.min(Math.max(n - 1, 0), 9)]; key.set(lamp.x * .92, lamp.y + 4.15, lamp.z); aimAt.set(0, .3, mid.z - .4); power = 46 * ON.value[0]; if (phase === 'walk' && n > 1) key.lerpVectors(lampLight.position, key, 1 - Math.exp(-3 * dt)); }
  else if (scenePhase === 'court') { key.set(COURT.x - 5, 9, COURT.z + 7); aimAt.set(COURT.x, 0, COURT.z + 1); power = 210 * ON.value[14]; }
  else if (scenePhase === 'amma') { key.set(AMMA.x - 6.5, 6, AMMA.z + 4); aimAt.set(AMMA.x, 1, AMMA.z); power = 34 * ON.value[13]; }
  else if (scenePhase === 'home') { const f = bye.g.s === 'wave' ? .35 + .65 * +(Math.sin(bye.g.t * 9) > -.2) : 1; key.set(door.x + 8.5, 1.1, door.z + 5.5); aimAt.set(door.x, .9, door.z); power = phase === 'fly' ? 0 : 62 * f * smooth(0, 1, tp); }
  else if (scenePhase === 'lake') { key.set(car.position.x + 2.5, .95, LAKE.z); aimAt.set(car.position.x + 9, -.4, LAKE.z); power = 190 * ON.value[15]; }
  else if (scenePhase === 'coco') { key.set(-1.7, baseY + 3.4, COCO.z + 2.1); aimAt.set(0, baseY + TOP + .2, COCO.z); power = phase === 'fly' ? 0 : 15 * smooth(0, 1.5, phase === 'coco' ? tp : 9); }
  lampLight.position.copy(key); lampLight.target.position.copy(aimAt); lampLight.intensity = power; lampLight.visible = power > .01;
  if (riding && scenePhase === 'ride') { const q = at(s); pairLight.position.set(q.x, 2.6, q.z); pairLight.intensity = 26 * ON.value[11]; }
  else if (scenePhase === 'trick') { pairLight.position.set(spot.x + spot.nx * 2, 3.4, spot.z + spot.nz * 2); pairLight.intensity = 22 * ON.value[11]; }
  else if (scenePhase === 'home') { pairLight.position.set(door.x + .7, door.y + 2.1, door.z + .6); pairLight.intensity = 3; }
  else if (scenePhase === 'amma') { pairLight.position.set(AMMA.x + 1.2, 2.25, AMMA.z - .92); pairLight.intensity = 9 * ON.value[13]; }
  else if (scenePhase === 'lake') { pairLight.position.set(car.position.x - .2, 1.28, LAKE.z); pairLight.intensity = 3.2 * ON.value[15]; }
  else if (scenePhase === 'coco') { pairLight.position.set(-.55, baseY + TOP + .3, COCO.z + .45); pairLight.intensity = .9 + .12 * Math.sin(T * 9) + .08 * Math.sin(T * 14.7); } else pairLight.intensity = 0;
  /* камера */
  goal(); bt = Math.min(bd, bt + dt); const e = bd ? ease(bt / bd) : 1;
  if (bt >= bd) { pos.copy(gp); look.copy(gl); }
  else { look.lerpVectors(l0, gl, e); if (curve) { const f = 1 - e; pos.set(0, 0, 0).addScaledVector(p0, f * f * f).addScaledVector(curve[0], 3 * f * f * e).addScaledVector(curve[1], 3 * f * e * e).addScaledVector(gp, e * e * e); } else pos.lerpVectors(p0, gp, e); }
  aim.x = damp(aim.x, aim.tx, 2.5, dt); aim.y = damp(aim.y, aim.ty, 2.5, dt);
  const far = pos.distanceTo(look) * .05, bob = Math.min(far, .5) * .12; camera.position.set(pos.x + aim.x * far + Math.sin(T * .5) * bob, Math.max(pos.y - aim.y * far * .7 + Math.sin(T * .37) * bob, .5), pos.z); camera.lookAt(look); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  /* тени следуют за действием */
  if (phase === 'walk') { size = 7; focus.set(0, 0, mid.z - 2); } else { if (half) { size = damp(size, tr.size, 2.5, dt); tr.at(); } }
  if (phase === 'walk' || focus.distanceTo(moon.target.position) > 25) moon.target.position.copy(focus); else moon.target.position.lerp(focus, 1 - Math.exp(-2.5 * dt));
  moon.position.copy(moon.target.position).addScaledVector(moonDir, 70);
  const c = moon.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 5; c.far = 150; c.updateProjectionMatrix();
  dust.tick(dt); fume.tick(dt); glitter.tick(dt); scratch.tick(dt);
}
function draw() { renderer.render(scene, camera); }
function resize() {
  const w = innerWidth, h = innerHeight; aspect = w / h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = aspect; camera.fov = aspect < 1 ? clamp(2 * Math.atan(Math.tan(.297) / aspect) * 57.3, 42, 64) : 42; camera.updateProjectionMatrix();
  view.value = h * dpr / (2 * Math.tan(fov() / 2));
}
dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2);
resize(); reset(); addEventListener('resize', resize);
addEventListener('click', tap);
addEventListener('keydown', e => { if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) tap(); });
addEventListener('pointermove', e => { aim.tx = e.clientX / innerWidth * 2 - 1; aim.ty = e.clientY / innerHeight * 2 - 1; });

let last = 0, slow = 0, count = 0, run = true;
function frame(t) {
  if (!run) return; requestAnimationFrame(frame);
  const raw = (t - last) / 1000; last = t; if (document.hidden) return;
  advance(Math.min(raw, .05)); draw();
  if (raw < .5) { slow += raw; if (++count === 45) { if (slow / count > .026 && dpr > .85) { dpr = Math.max(.85, dpr * .82); resize(); } slow = count = 0; } }
}
advance(.001); draw(); canvas.classList.add('on'); requestAnimationFrame(frame);
window.walk = { stop() { run = false; }, advance, draw, tap, fly, get state() { return { rub: +scratch.part.toFixed(2), hk: hk.g.s, bye: bye.g.s, trick: trick.g.s, game: rally.g.mode, v: +rally.g.v.toFixed(2), hits: rally.g.hits, phase, tp: +tp.toFixed(1), idx, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; } }; // для проверки
}
