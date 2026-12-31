import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
const $ = s => document.querySelector(s), cv = $('#vue'), rad = a => a * Math.PI / 180;
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(Math.min(devicePixelRatio, 1.6)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
const S = new THREE.Scene(); S.background = new THREE.Color(0xcfd8dc); S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .8;
const cam = new THREE.PerspectiveCamera(32, 1, 5, 6000), ctl = new OrbitControls(cam, cv); ctl.enableDamping = true; ctl.maxDistance = 2600;
const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(-260, 480, 330); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -350, right: 350, top: 350, bottom: -350, near: 50, far: 1300 }); k.shadow.normalBias = .5; k.shadow.bias = -.0004; S.add(k);
const bureau = new THREE.Mesh(new THREE.BoxGeometry(900, 30, 560), new THREE.MeshStandardMaterial({ color: 0xb98d5f, roughness: .7 })); bureau.receiveShadow = true; bureau.visible = false; S.add(bureau);
const M = (color, roughness, x) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...x }), MAT = { NOIR: M(0x24262a, .55), ROUGE: M(0xb9261a, .45), GLACE: M(0xa9d3da, .35), PETROLE: M(0x0f5a6b, .5), ARGENT: M(0xb4d3da, .35), BLANC: M(0xeeeeee, .5), GRIS: M(0x8e9196, .5) };
// grain de cuir sur la jante (a l'impression : reglage « surface floue » fine)
const CUIR = M(0x1f2023, .62); CUIR.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP; vec3 h3(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float cel(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),o=g+h3(i+g)-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return smoothstep(0.,.35,sqrt(b)-sqrt(a));}`)
  .replace('#include <normal_fragment_maps>', `if(length(vP.xz)>95.5){float v=cel(vP*.75);vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);float loin=clamp(1.6-length(dx)*2.2,0.,1.);vec3 gr=sign(dt)*(dFdx(v)*r1+dFdy(v)*r2);normal=normalize(abs(dt)*normal+gr*.16*loin);}`); };
const G = new THREE.Group(); G.rotation.x = -Math.PI / 2; S.add(G);
const o = {}; let info = {}, jour = '', th = 0, but = 0, tir = { D: 0, G: 0, K: 0 }, p = { D: 0, G: 0, K: 0 }, e = 0, ec = 0, demo = true, logo = null, manette = true;
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), autour = (axe, a, x, y, z) => T(x, y, z).multiply(new THREE.Matrix4()['makeRotation' + axe](a)).multiply(T(-x, -y, -z));
async function charge() {
  let j; try { j = await (await fetch('m/scene.json')).json(); } catch { return; } if (j.jour === jour) return; jour = j.jour;
  for (const [n, d] of Object.entries(j.p)) { if (info[n]?.h === d.h) { info[n] = d; continue; }
    const r = await fetch(`m/${n}.bin`); if (!r.ok) continue;
    const b = new THREE.InterleavedBuffer(new Int16Array(await r.arrayBuffer()), 6), g = new THREE.BufferGeometry(), q = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) for (let c = 0; c < 3; c++) q[i * 3 + c] = d.lo[c] + b.array[i * 6 + c] / 32767 * d.e;
    g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 3, true));
    if (o[n]) { G.remove(o[n]); o[n].geometry.dispose(); } const m = new THREE.Mesh(g, n === 'volant' ? CUIR : MAT[d.c]); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); o[n] = m; info[n] = d; }
  for (const n in o) if (!j.p[n]) { G.remove(o[n]); delete o[n]; delete info[n]; }
  const L = Object.keys(info).filter(n => n.startsWith('logo_')).map(n => n.slice(5)); if (L.length) { const s = $('#logo'), v = logo || L[0]; s.hidden = false; s.innerHTML = L.map(n => `<option>${n}</option>`).join(''); s.value = L.includes(v) ? v : L[0]; logo = s.value; }
  if (j.bureau) { bureau.visible = true; bureau.scale.y = j.bureau[2] / 30; bureau.position.set(0, j.bureau[1] - j.bureau[2] / 2, -j.bureau[0] - 280); }
  $('#msg').textContent = j.msg || '';
}
const V = { joueur: [[-170, 150, 800], [0, -10, 0]], cote: [[800, 140, 60], [0, -20, -30]], arriere: [[430, 330, -760], [0, -30, -40]] };
function vue(n) { const v = V[n], z = innerWidth / innerHeight < 1 ? 1.35 : 1; ctl.target.set(...v[1]); cam.position.set(...v[0]).multiplyScalar(z); document.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === n)); }
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => vue(b.dataset.v)); vue('joueur');
const stop = () => { demo = false; $('#demo').setAttribute('aria-pressed', 'false'); };
$('#v').oninput = x => { stop(); but = +x.target.value; }; $('#demo').onclick = () => { demo = !demo; $('#demo').setAttribute('aria-pressed', demo); if (!demo) { but = 0; tir.D = tir.G = tir.K = 0; } };
for (const [id, c] of [['gaz', 'D'], ['frein', 'G'], ['klaxon', 'K']]) { const b = $('#' + id), f = v => () => { if (v) stop(); tir[c] = v; b.classList.toggle('on', !!v); }; b.onpointerdown = f(1); b.onpointerup = b.onpointerleave = b.onpointercancel = f(0); b.onkeydown = x => { if (x.key === ' ' || x.key === 'Enter') f(1)(); }; b.onkeyup = f(0); }
$('#man').onclick = x => { manette = !manette; x.target.setAttribute('aria-pressed', manette); }; $('#ecl').onclick = x => { e = e ? 0 : 1; x.target.setAttribute('aria-pressed', !!e); }; $('#logo').onchange = x => logo = x.target.value;
function rendu(t) {
  if (demo) { but = 75 * Math.sin(t / 1400); tir.D = Math.sin(t / 900) > .2 ? 1 : 0; tir.G = Math.sin(t / 900) < -.5 ? 1 : 0; tir.K = t % 5000 < 350 ? 1 : 0; }
  th += (but - th) * .15; for (const c in p) p[c] += (tir[c] - p[c]) * .2; ec += (e - ec) * .12;
  for (const [n, m] of Object.entries(o)) { const d = info[n]; let A = new THREE.Matrix4();
    if (d.b) A = autour('Y', -Math.asin(d.cr * th / 90 / 60) * -1, d.piv[0], 0, d.piv[1]);
    if (d.pal) A = autour('X', -rad(8) * p[d.pal], 0, d.piv[0], d.piv[1]);
    if (d.gac) A = autour('X', -rad(16) * p[d.gac], 0, d.piv[0], d.piv[1]);
    if (d.st) A = autour('Z', Math.asin(d.cr * th / 90 / (d.piv[1] - 33)), d.piv[0], d.piv[1], 0);
    if (d.kl) A = T(0, 3.2 * p.K, 0);
    if (d.bk) A = autour('X', -Math.asin(Math.max(0, 3.2 * p.K - .3) / -d.piv[1]), 0, d.piv[0], d.piv[1]);
    if (d.t) A = new THREE.Matrix4().makeRotationY(rad(th)).multiply(A);
    m.matrix.copy(T(...(d.x || [0, 0, 0]).map(v => v * ec)).multiply(A)); m.visible = !(d.m && !manette) && !(/^(logo|trait)_/.test(n) && n.split('_').slice(1).join('_') !== logo); }
  $('#deg').textContent = Math.round(th) + '\u00b0'; if (demo) $('#v').value = th;
  const w = cv.clientWidth, h = cv.clientHeight; if (cv._w !== w || cv._h !== h) { cv._w = w; cv._h = h; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  ctl.update(); R.render(S, cam);
}
R.setAnimationLoop(rendu); addEventListener('blur', () => { tir.D = tir.G = tir.K = 0; }); window.__ = { set: (a, d, g) => { stop(); but = th = a; tir.D = p.D = d; tir.G = p.G = g; }, vue, cam, ctl };
await charge();
