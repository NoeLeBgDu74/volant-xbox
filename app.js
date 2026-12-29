import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
const $ = s => document.querySelector(s), cv = $('#vue'), rad = a => a * Math.PI / 180, calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 1.6)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
const S = new THREE.Scene(); S.background = new THREE.Color(0xcfd8dc); S.fog = new THREE.Fog(0xcfd8dc, 1100, 2400); S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .8;
const cam = new THREE.PerspectiveCamera(32, 1, 5, 5000), ctl = new OrbitControls(cam, cv); ctl.enableDamping = true; ctl.maxPolarAngle = 1.75; ctl.minDistance = 180; ctl.maxDistance = 1500;
const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(-260, 480, 330); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -350, right: 350, top: 350, bottom: -350, near: 50, far: 1300 }); k.shadow.normalBias = .5; k.shadow.bias = -.0004; S.add(k);
const bureau = new THREE.Mesh(new THREE.BoxGeometry(900, 30, 560), new THREE.MeshStandardMaterial({ color: 0xb98d5f, roughness: .7 })); bureau.position.set(0, -140.2, 98 - 280); bureau.receiveShadow = true; S.add(bureau);
const M = (color, roughness, x) => new THREE.MeshStandardMaterial({ color, roughness, ...x }), MAT = { NOIR: M(0x24262a, .55), ROUGE: M(0xb9261a, .45), GLACE: M(0x7cc7d2, .35), PETROLE: M(0x0f5a6b, .5), ARGENT: M(0xb4d3da, .35) }, verre = M(0x24262a, .5, { transparent: true, opacity: .16, depthWrite: false });
const G = new THREE.Group(); G.rotation.x = -Math.PI / 2; S.add(G);           // repere du modele : z en haut, joueur en -y
const o = {}, info = await (await fetch('m/scene.json')).json();
await Promise.all(Object.entries(info).map(async ([n, d]) => {
  const r = await fetch(`m/${n}.bin`); if (!r.ok) { $('#msg').textContent = 'Une pièce n’a pas pu se charger. Recharge la page.'; throw Error(n); }
  const b = new THREE.InterleavedBuffer(new Int16Array(await r.arrayBuffer()), 6), g = new THREE.BufferGeometry(), q = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) for (let j = 0; j < 3; j++) q[i * 3 + j] = d.lo[j] + b.array[i * 6 + j] / 32767 * d.e;
  g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 3, true));
  const m = new THREE.Mesh(g, MAT[d.c]); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); o[n] = m;
}));
const elast = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1, 10), M(0xd8b45a, .8)); m.castShadow = true; G.add(m); return m; });
// --- memes equations que simul.py ---
const P1 = [-92, 75], P2 = [-6, 56], ZB = 90, R0 = 39.5;
const dicho = (f, a, b) => { let fa = f(a); for (let i = 0; i < 40; i++) { const m = (a + b) / 2, v = f(m); if (v * fa > 0) { a = m; fa = v; } else b = m; } return (a + b) / 2; };
const levier = th => dicho(b => { const x = -R0 + 70 * Math.sin(b), z = -70 + 70 * Math.cos(b), t = (Math.atan2(z, x) + 2 * Math.PI) % (2 * Math.PI) - Math.PI + th; return Math.hypot(x, z) - (R0 - 8 * t / (Math.PI / 2)); }, -.25, .25);
const bielle = q => { const y = P2[0] - 34 * Math.sin(q), z = P2[1] + 34 * Math.cos(q), w = dicho(w => Math.hypot(y - P1[0] + 15 * Math.sin(w), z - P1[1] - 15 * Math.cos(w)) - 86, -.6, .3), y1 = P1[0] - 15 * Math.sin(w), z1 = P1[1] + 15 * Math.cos(w); return { w, a: Math.atan2(z - z1, y - y1), y1, z1 }; };
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), autour = (axe, a, x, y, z) => T(x, y, z).multiply(new THREE.Matrix4()['makeRotation' + axe](a)).multiply(T(-x, -y, -z));
const ECL = { volant: -150, insigne: -190, clavette: -110, palD: -75, palG: -75, came: 75, levier: 130, goupille: 105, fourche: 165, pivot: 190, corps: 250, stick: 250, boutons: 250, abxy: 250, gachD: 250, gachG: 250, berceau: 330, crochet: 330, mol1: 330, mol2: 330, mol3: 330, dos: 390 }, HAUT = { crochet: 60, mol3: 100, bieD: 60, bieG: 60, renD: 45, renG: 45, axe1: 30, axe2: 20, clips: 30, bras: 0, mol1: 40, mol2: 40 };
let th = 0, cible = 0, e = 0, demo = !calme, ec = 0; const p = { D: 0, G: 0 }, tir = { D: 0, G: 0 }, cles = {};
function pose() {
  const t = rad(th), b = levier(t), dx = 70 * Math.sin(b), rot = autour('Y', t, 0, 0, 0), le = autour('Y', b, -R0, 0, -70), mx = { volant: rot, insigne: rot, clavette: rot, arbre: rot, bras: rot, came: rot, levier: le, fourche: le, goupille: le, stick: autour('Z', Math.asin(dx / 25), -R0, 54, 0) };
  for (const c of ['D', 'G']) { const q = -p[c] * 8 / 91, r = bielle(q); mx['ren' + c] = autour('X', q, 0, ...P2); mx['pal' + c] = autour('X', r.w, 0, ...P1); mx['bie' + c] = T(0, r.y1 - P1[0], r.z1 - ZB).multiply(autour('X', r.a, 0, P1[0], ZB)); mx['gach' + c] = autour('X', -p[c] * 8 / 28, 0, 60, 12); }
  for (const n in o) { o[n].matrix.copy(T(0, (ECL[n] || 0) * e, (HAUT[n] || 0) * e)).multiply(mx[n] || new THREE.Matrix4()); }
  const h = new THREE.Vector3(0, -77.5, -31).applyMatrix4(rot); elast.forEach((m, i) => { const f = new THREE.Vector3(i ? 51 : -51, -79, -70), d = f.clone().sub(h); m.position.copy(h).addScaledVector(d, .5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.visible = e < .02; });
  $('#deg').textContent = Math.round(th) + '°'; $('#st').textContent = (Math.abs(dx) < .05 ? '0,0' : Math.abs(dx).toFixed(1).replace('.', ',')) + ' mm' + (dx > .05 ? ' à droite' : dx < -.05 ? ' à gauche' : '');
}
const VUES = { joueur: [[-270, 170, 560], [0, -45, 20]], eclate: [[1050, 330, 260], [0, 0, -90]], arriere: [[370, 260, -520], [0, -30, 0]], stick: [[-300, 130, -150], [-25, -5, -20]], cote: [[760, 40, 0], [0, -35, 0]] };
let vol = null; function vue(n, sec) { const s = Math.max(1, 1.25 / cam.aspect), [a, c] = VUES[n].map(v => new THREE.Vector3(...v)); a.sub(c).multiplyScalar(s).add(c); if (sec || calme) { cam.position.copy(a); ctl.target.copy(c); } else vol = { a, c }; }
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => vue(b.dataset.v)); ctl.addEventListener('start', () => vol = null);
const stop = () => { demo = false; $('#demo').setAttribute('aria-pressed', 'false'); };
$('#v').oninput = ev => { stop(); cible = +ev.target.value; };
for (const [id, c] of [['#gaz', 'D'], ['#frein', 'G']]) { const b = $(id), f = v => () => { if (v) stop(); tir[c] = v; }; b.onpointerdown = ev => { b.setPointerCapture(ev.pointerId); f(1)(); }; b.onpointerup = b.onpointercancel = b.onblur = f(0); b.onkeydown = ev => { if (ev.key === ' ' || ev.key === 'Enter') f(1)(); }; b.onkeyup = f(0); }
const bascule = (id, f) => $(id).onclick = ev => { const v = ev.currentTarget.getAttribute('aria-pressed') !== 'true'; ev.currentTarget.setAttribute('aria-pressed', v); f(v); };
bascule('#demo', v => { demo = v; if (!v) { cible = 0; tir.D = tir.G = 0; } }); bascule('#rayon', v => { for (const n of ['chassis', 'berceau', 'crochet', 'corps']) o[n].material = v ? verre : MAT[info[n].c]; for (const n of ['chassis', 'berceau', 'crochet', 'corps']) o[n].castShadow = !v; }); bascule('#eclate', v => { ec = +v; bureau.visible = !v; vue(v ? 'eclate' : 'joueur'); });
const FL = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 }; addEventListener('keydown', ev => { if (FL[ev.key] && ev.target.id !== 'v') { ev.preventDefault(); stop(); cles[ev.key] = 1; } }); addEventListener('keyup', ev => { if (cles[ev.key]) { delete cles[ev.key]; if (ev.key === 'ArrowUp') tir.D = 0; if (ev.key === 'ArrowDown') tir.G = 0; if (/Left|Right/.test(ev.key)) cible = 0; } }); addEventListener('blur', () => { for (const c in cles) delete cles[c]; tir.D = tir.G = 0; });
function taille() { const r = $('#scene').getBoundingClientRect(); R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); } new ResizeObserver(taille).observe($('#scene')); taille(); vue('joueur', true); $('#msg').textContent = '';
let t0 = performance.now(), tt = 0; function pas(dt) {
  if (demo) { tt += dt; cible = 80 * Math.sin(tt * .9) * Math.min(1, tt); tir.D = Math.cos(tt * .9 * 2) > .1 ? 1 : 0; tir.G = Math.cos(tt * .9 * 2) < -.6 ? 1 : 0; }
  if (cles.ArrowLeft) cible = -90; if (cles.ArrowRight) cible = 90; if (cles.ArrowUp) tir.D = 1; if (cles.ArrowDown) tir.G = 1;
  const l = v => 1 - Math.exp(-dt * v); th += (cible - th) * l(9); for (const c of 'DG') p[c] += (tir[c] - p[c]) * l(12); e += (ec - e) * l(calme ? 99 : 4); if (document.activeElement !== $('#v') || demo) $('#v').value = th;
  if (vol) { cam.position.lerp(vol.a, l(5)); ctl.target.lerp(vol.c, l(5)); if (cam.position.distanceTo(vol.a) < 1) vol = null; } pose(); ctl.update(); }
function boucle(t) { pas(Math.min(.05, (t - t0) / 1000)); t0 = t; R.render(S, cam); requestAnimationFrame(boucle); } requestAnimationFrame(boucle);
window.__volant = { o, etat: () => ({ th, e, p: { ...p }, demo }), pas, rendu: () => R.render(S, cam), vue };
