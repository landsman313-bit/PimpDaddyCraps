import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { W, H, zones, spot, puck, draw, chipsFor, CHIPS } from './layout.js';
const D = .42, HD = D / 2, STEP = 1 / 120, CH = .07, CR = .235;
const FACES = [3, 4, 1, 6, 2, 5], N = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a => new THREE.Vector3(...a));
const rnd = (a, b) => a + Math.random() * (b - a);
function top(q) { let b = 0, m = -2; const v = new THREE.Vector3(); N.forEach((n, i) => { const y = v.copy(n).applyQuaternion(q).y; if (y > m) { m = y; b = i; } }); return { face: b, dot: m }; }
const seat = (landed, value) => new THREE.Quaternion().setFromUnitVectors(N[FACES.indexOf(value)], N[landed]);

/* Work out the whole throw first, then play it back. The numbers come from the random generator, never from the throw. */
export function simulate(aim, stacks) {
  const w = new CANNON.World({ gravity: new CANNON.Vec3(0, -30, 0) }); w.solver.iterations = 20;
  const md = new CANNON.Material(), mf = new CANNON.Material(), mw = new CANNON.Material();
  w.addContactMaterial(new CANNON.ContactMaterial(md, mf, { friction: .38, restitution: .36 })); w.addContactMaterial(new CANNON.ContactMaterial(md, mw, { friction: .25, restitution: .42 })); w.addContactMaterial(new CANNON.ContactMaterial(md, md, { friction: .1, restitution: .4 }));
  const plane = (n, p, m) => { const b = new CANNON.Body({ mass: 0, material: m, shape: new CANNON.Plane() }); b.quaternion.setFromVectors(new CANNON.Vec3(0, 0, 1), new CANNON.Vec3(...n)); b.position.set(...p); w.addBody(b); return b; };
  plane([0, 1, 0], [0, 0, 0], mf); const walls = [plane([-1, 0, 0], [W / 2 - .13, 0, 0], mw), plane([1, 0, 0], [-W / 2 + .1, 0, 0], mw), plane([0, 0, 1], [0, 0, -H / 2 + .05], mw), plane([0, 0, -1], [0, 0, H / 2 - .05], mw)];
  for (const s of stacks) { const b = new CANNON.Body({ mass: 0, material: mf, shape: new CANNON.Box(new CANNON.Vec3(CR, s.h / 2, CR)) }); b.position.set(s.x, s.h / 2, s.z); w.addBody(b); }
  const p = aim.power, dice = [0, 1].map(i => {
    const b = new CANNON.Body({ mass: 1, material: md, shape: new CANNON.Box(new CANNON.Vec3(HD, HD, HD)), linearDamping: .12, angularDamping: .18 });
    b.position.set(-W / 2 + .85 + i * .1, .75 + i * .12, aim.z + (i - .5) * .48); b.quaternion.setFromEuler(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    b.velocity.set((14.5 + 5.5 * p) * rnd(.96, 1.05), rnd(2, 3.6), aim.side * 4 + rnd(-.9, .9)); b.angularVelocity.set(rnd(-14, 14), rnd(-10, 10), -rnd(8, 26)); w.addBody(b); return b;
  });
  const frames = [], hits = []; let calm = 0, back = false, high = false;
  dice.forEach(b => b.addEventListener('collide', e => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 1.2) hits.push([frames.length * STEP, Math.min(1, v / 14), walls.includes(e.body) ? 1 : 0]); if (e.body === walls[0]) { back = true; if (b.position.y > .8) high = true; b.kick = true; } }));
  for (let i = 0; i < 600; i++) {
    frames.push(dice.map(b => [b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w])); w.step(STEP);
    dice.forEach(b => { if (b.kick) { b.kick = false; b.velocity.y += rnd(0, 2.6); b.velocity.z += rnd(-2.6, 2.6); b.angularVelocity.x += rnd(-16, 16); b.angularVelocity.z += rnd(-12, 12); } });
    calm = dice.every(b => b.velocity.length() < .07 && b.angularVelocity.length() < .15) ? calm + 1 : 0; if (calm > 10) break;
  }
  const end = frames[frames.length - 1], tops = end.map(f => top(new THREE.Quaternion(f[3], f[4], f[5], f[6])));
  const ok = calm > 10 && back && !high && tops.every(t => t.dot > .999) && end.every(f => Math.abs(f[1] - HD) < .03 && f[0] > -.6);
  return { frames, hits, tops: tops.map(t => t.face), ok, why: calm <= 10 ? 'never settled' : !back ? 'missed back wall' : high ? 'too high' : tops.some(t => t.dot <= .999) ? 'leaning' : end.some(f => Math.abs(f[1] - HD) >= .03) ? 'on chips' : 'short' };
}
const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const PIPS = { 1: [[.5,.5]], 2: [[.27,.27],[.73,.73]], 3: [[.25,.25],[.5,.5],[.75,.75]], 4: [[.27,.27],[.73,.27],[.27,.73],[.73,.73]], 5: [[.26,.26],[.74,.26],[.5,.5],[.26,.74],[.74,.74]], 6: [[.28,.23],[.72,.23],[.28,.5],[.72,.5],[.28,.77],[.72,.77]] };
const face = v => tex(cvs(256, 256, (g, S) => { const r = g.createRadialGradient(S/2, S/2, S*.1, S/2, S/2, S*.75); r.addColorStop(0, '#d8142a'); r.addColorStop(1, '#a00614'); g.fillStyle = r; g.fillRect(0, 0, S, S); g.fillStyle = '#fffdf6'; for (const [x, y] of PIPS[v]) { g.beginPath(); g.arc(x * S, y * S, S * (v === 1 ? .115 : .095), 0, 7); g.fill(); } }));

export function createTable(cv, cb) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1b1512); const cam = new THREE.PerspectiveCamera(30, 1, .1, 80);
  { const e = new THREE.Scene(); e.background = new THREE.Color(0x14100c); const b = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe9c8).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; b(10, 2, 0, 8, 3, 5); b(3, 6, -9, 4, 0, 2.5); b(3, 6, 9, 4, 0, 2.5); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, .03).texture; scene.environmentIntensity = .5; }
  scene.add(new THREE.HemisphereLight(0xfff2dc, 0x2a1c10, .85));
  const key = new THREE.DirectionalLight(0xfff0d4, 2.5); key.position.set(-4, 12, 5); key.castShadow = true; key.shadow.mapSize.set(4096, 2048); Object.assign(key.shadow.camera, { left: -8.5, right: 8.5, top: 5, bottom: -5, near: 2, far: 24 }); key.shadow.bias = -.0005; key.shadow.normalBias = .015; key.shadow.radius = 4; scene.add(key);
  /* felt */
  const S = renderer.capabilities.maxTextureSize >= 8192 && innerWidth > 700 ? 292 : 200, fc = document.createElement('canvas'); fc.width = W * S; fc.height = H * S; const ft = tex(fc); ft.anisotropy = 16;
  const felt = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: ft, roughness: .96, envMapIntensity: .3 })); felt.rotation.x = -Math.PI / 2; felt.receiveShadow = true; scene.add(felt);
  /* walls and rail */
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const ringMesh = (out, r1, inn, r2, depth, mat, y, bevel) => { const s = rr(W + out, H + out, r1); s.holes.push(rr(W + inn, H + inn, r2)); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, curveSegments: 14, bevelEnabled: !!bevel, bevelSize: bevel || 0, bevelThickness: bevel || 0, bevelSegments: 6 }), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const wood = tex(cvs(512, 512, (g, s) => { g.fillStyle = '#7a4222'; g.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '50,22,10' : '190,120,70'},${Math.random() * .22})`; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); const y = Math.random() * s; g.moveTo(0, y); g.bezierCurveTo(s * .3, y + rnd(-12, 12), s * .6, y + rnd(-12, 12), s, y); g.stroke(); } })); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(.25, .25);
  const mWood = new THREE.MeshPhysicalMaterial({ map: wood, roughness: .35, clearcoat: .8, clearcoatRoughness: .15 }), mPad = new THREE.MeshStandardMaterial({ color: 0x5a1a1c, roughness: .42 }), mIn = new THREE.MeshStandardMaterial({ color: 0x0c4a30, roughness: .95 }), mBrass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: .28 });
  ringMesh(.4, .5, 0, .35, .52, mIn, 0); ringMesh(1.3, .8, .36, .5, .86, mWood, -.36); ringMesh(.72, .55, .1, .4, .1, mPad, .52, .06); ringMesh(.9, .62, .84, .6, .1, mBrass, .5);
  /* diamond rubber on both end walls */
  { const g = new THREE.ConeGeometry(.135, .13, 4); g.rotateY(Math.PI / 4); g.rotateZ(Math.PI / 2); const cols = 24, rows = 2, im = new THREE.InstancedMesh(g, mIn, cols * rows * 2), o = new THREE.Object3D(); let i = 0; for (const s of [1, -1]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { o.position.set(s * (W / 2 - .06), .12 + r * .165, -H / 2 + .42 + c * (H - .84) / (cols - 1)); o.rotation.set(0, s > 0 ? 0 : Math.PI, 0); o.updateMatrix(); im.setMatrixAt(i++, o.matrix); } im.receiveShadow = true; scene.add(im); }
  /* chips */
  const chipMats = new Map(); const chipMat = c => { if (chipMats.has(c[0])) return chipMats.get(c[0]);
    const side = tex(cvs(512, 32, (g, w, h) => { g.fillStyle = c[1]; g.fillRect(0, 0, w, h); g.fillStyle = c[2]; for (let i = 0; i < 8; i++) g.fillRect(i * w / 8, 0, w / 22, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, 3); })), t = tex(cvs(128, 128, (g, s) => { g.fillStyle = c[1]; g.fillRect(0, 0, s, s); g.strokeStyle = c[2]; g.lineWidth = 12; g.setLineDash([s * .19, s * .2]); g.beginPath(); g.arc(s / 2, s / 2, s * .43, 0, 7); g.stroke(); g.setLineDash([]); g.lineWidth = 2; g.beginPath(); g.arc(s / 2, s / 2, s * .31, 0, 7); g.stroke(); g.fillStyle = c[2]; g.font = '700 ' + (c[0] > 99 ? 34 : 44) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c[0] === 1000 ? '1K' : c[0], s / 2, s / 2 + 2); }));
    const m = [new THREE.MeshStandardMaterial({ map: side, roughness: .5 }), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })]; chipMats.set(c[0], m); return m; };
  const chipGeo = new THREE.CylinderGeometry(CR, CR, CH * .94, 28); chipGeo.rotateY(Math.PI / 2);
  const stackG = new THREE.Group(); scene.add(stackG); let stacks = [], mode = 'regular', zs = zones(mode), live = [];
  const label = s => { const t = tex(cvs(192, 64, (g, w, h) => { g.fillStyle = 'rgba(18,14,11,.88)'; g.beginPath(); g.roundRect(2, 6, w - 4, h - 12, 18); g.fill(); g.fillStyle = '#ffe9bd'; g.font = '700 36px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2 + 2); })); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); sp.scale.set(.78, .26, 1); sp.renderOrder = 5; return sp; };
  /* puck */
  const pk = v => tex(cvs(128, 128, (g, s) => { g.fillStyle = v ? '#fbf8f0' : '#161412'; g.fillRect(0, 0, s, s); g.fillStyle = v ? '#161412' : '#fbf8f0'; g.font = '700 52px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v ? 'ON' : 'OFF', s / 2, s / 2); })), pOn = new THREE.MeshStandardMaterial({ map: pk(1), roughness: .4 }), pOff = new THREE.MeshStandardMaterial({ map: pk(0), roughness: .4 }), pSide = new THREE.MeshStandardMaterial({ color: 0x222222 });
  const pg = new THREE.CylinderGeometry(.25, .25, .08, 32); pg.rotateY(Math.PI / 2); const puckM = new THREE.Mesh(pg, [pSide, pOff, pOff]); puckM.castShadow = true; scene.add(puckM);
  /* dice */
  const dg = new RoundedBoxGeometry(D, D, D, 4, .032), dm = FACES.map(v => new THREE.MeshPhysicalMaterial({ map: face(v), roughness: .18, clearcoat: 1, clearcoatRoughness: .05, emissive: 0x4a0008, emissiveIntensity: .3 })), dice = [0, 1].map(() => { const m = new THREE.Mesh(dg, dm); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  const HOME = [[-W / 2 + 2.78, HD, 1.88], [-W / 2 + 3.3, HD, 1.95]]; const homePose = i => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i ? -.35 : .3, 0)); let shown = [4, 3];
  const showHome = () => dice.forEach((m, i) => { m.position.set(...HOME[i]); m.quaternion.copy(homePose(i)).multiply(seat(2, shown[i])); });
  const hi = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .2, depthWrite: false })); hi.rotation.x = -Math.PI / 2; hi.position.y = .006; hi.visible = false; scene.add(hi);

  /* camera */
  const VIEWS = { whole: [-W / 2 - .7, W / 2 + .7, -H / 2 - .5, H / 2 + .5, 75], numbers: [-3.3, W / 2 + .1, -H / 2, H / 2 + .25, 74], props: [-W / 2 - .1, -3, -H / 2, H / 2 + .25, 74] };
  let view = 'whole', cur = { p: new THREE.Vector3(), t: new THREE.Vector3() }, goal = null, follow = true;
  function fit(name) { const [x0, x1, z0, z1, deg] = VIEWS[name], a = deg * Math.PI / 180, dir = new THREE.Vector3(0, Math.sin(a), Math.cos(a)), t = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2), c = cam.clone(), v = new THREE.Vector3(); let lo = 2, hi2 = 70, best = null; 
    for (let i = 0; i < 26; i++) { const d = (lo + hi2) / 2; let sh = 0, ok; for (let k = 0; k < 4; k++) { const tt = t.clone(); tt.z += sh; c.position.copy(tt).addScaledVector(dir, d); c.lookAt(tt); c.updateMatrixWorld(); let mnY = 9, mxY = -9, mxX = 0; for (const x of [x0, x1]) for (const z of [z0, z1]) { v.set(x, name === 'whole' ? .5 : 0, z).project(c); mnY = Math.min(mnY, v.y); mxY = Math.max(mxY, v.y); mxX = Math.max(mxX, Math.abs(v.x)); } ok = mxX < .985 && mxY - mnY < 1.95; best = ok ? { p: c.position.clone(), t: tt } : best; if (Math.abs(mxY + mnY) < .01) break; sh -= (mxY + mnY) / 2 * d * .27; } if (ok) hi2 = d; else lo = d; } return best || { p: new THREE.Vector3(0, 14, 9), t }; }
  const setCam = () => { cam.position.copy(cur.p); cam.lookAt(cur.t); };
  let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  let run = null, homeAt = 0, drops = [], down = null;
  function loop(now) {
    raf = 0; let busy = false;
    if (run) {
      const t = Math.max(0, now - run.t0) / 1000, F = run.sim.frames, end = F.length * STEP, f = Math.min(t / STEP, F.length - 1), i = Math.floor(f), j = Math.min(i + 1, F.length - 1), k = f - i, qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
      dice.forEach((m, d) => { const a = F[i][d], b = F[j][d]; m.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); qa.set(a[3], a[4], a[5], a[6]); qb.set(b[3], b[4], b[5], b[6]); m.quaternion.copy(qa.slerp(qb, k)).multiply(run.seats[d]); });
      while (run.h < run.sim.hits.length && run.sim.hits[run.h][0] <= t) { cb.sound && cb.sound('dice', run.sim.hits[run.h][1], run.sim.hits[run.h][2]); run.h++; }
      if (follow) { const c = dice[0].position.clone().add(dice[1].position).multiplyScalar(.5), z = Math.min(1, t / end); const sp = dice[0].position.distanceTo(dice[1].position), up = 7.4 - 1.6 * z + Math.max(0, sp - 1.2) * 1.3 * Math.max(1, 1.5 / cam.aspect); goal = { p: new THREE.Vector3(c.x - 2.2 * (1 - z), up, c.z + up * .62), t: new THREE.Vector3(c.x + .4 * (1 - z), 0, c.z), k: 9 }; }
      if (t >= end && !run.done) { run.done = true; const d = run.done_; if (d) d(); } if (t < end + (run.hold || .9)) busy = true; else { run = null; goal = { ...fit(view), k: 5 }; homeAt = now + 500; }
      busy = true;
    }
    if (homeAt && now >= homeAt) { homeAt = 0; showHome(); } if (homeAt) busy = true;
    for (const d of drops) { const t = Math.min(1, (now - d.t) / 170); d.m.position.y = d.y + (1 - t) * (1 - t) * .8; } drops = drops.filter(d => now - d.t < 170); if (drops.length) busy = true;
    if (goal) { const k = 1 - Math.exp(-(goal.k || 6) * Math.min(.05, (now - (loop.l || now)) / 1000 + .001)); cur.p.lerp(goal.p, k); cur.t.lerp(goal.t, k); if (cur.p.distanceTo(goal.p) < .004 && !run) { cur.p.copy(goal.p); cur.t.copy(goal.t); goal = null; } else busy = true; setCam(); }
    loop.l = now; renderer.render(scene, cam); if (busy) kick(); else loop.l = 0;
  }
  function resize() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!run) { const f = fit(view); cur = { p: f.p, t: f.t }; goal = null; setCam(); } kick(); }
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const pick = e => { const r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); for (const s of stacks) { const b = new THREE.Box3(new THREE.Vector3(s.x - CR, 0, s.z - CR), new THREE.Vector3(s.x + CR, s.h + .02, s.z + CR)); if (ray.ray.intersectsBox(b)) return { key: s.key, stack: true }; } if (!ray.ray.intersectPlane(flat, hit)) return null; const x = hit.x + W / 2, y = hit.z + H / 2, z = zs.find(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h); return { x, y, key: z && z.key, zone: z }; };
  const onDice = e => { const r = cv.getBoundingClientRect(); return dice.some(m => { const v = m.position.clone().project(cam); return Math.hypot((v.x + 1) / 2 * r.width + r.left - e.clientX, (1 - v.y) / 2 * r.height + r.top - e.clientY) < Math.max(26, r.width * .03); }); };
  cv.style.touchAction = 'manipulation';
  cv.addEventListener('pointerdown', e => { if (run || e.button) return; if (!homeAt && onDice(e)) { down = { x: e.clientX, y: e.clientY, tr: [[e.clientX, e.clientY, performance.now()]] }; cv.setPointerCapture(e.pointerId); cv.style.touchAction = 'none'; e.preventDefault(); } });
  cv.addEventListener('touchmove', e => { if (down) e.preventDefault(); }, { passive: false });
  cv.addEventListener('pointermove', e => {
    if (down) { down.tr.push([e.clientX, e.clientY, performance.now()]); if (down.tr.length > 8) down.tr.shift(); const p = pick(e); if (p && p.x !== undefined) dice.forEach((m, i) => { m.position.set(Math.max(-W / 2 + .3, Math.min(-2.5, hit.x + i * .4)), .5, Math.max(-H / 2 + .3, Math.min(H / 2 - .3, hit.z + i * .15))); }); kick(); return; }
    if (e.pointerType === 'touch' || run) return; const d = onDice(e), p = d ? null : pick(e), z = p && p.zone; cv.style.cursor = d ? 'grab' : p && p.key ? 'pointer' : 'default'; const v = !!z; if (v) { hi.scale.set(z.w, z.h, 1); hi.position.x = z.x + z.w / 2 - W / 2; hi.position.z = z.y + z.h / 2 - H / 2; } if (v || hi.visible !== v) { hi.visible = v; kick(); } cb.hover && cb.hover(p && p.key, e);
  });
  const release = e => { if (!down) return; const tr = down.tr, a = tr[0], b = tr[tr.length - 1], dt = Math.max(16, b[2] - a[2]) / 1000, r = cv.getBoundingClientRect(), vx = (b[0] - a[0]) / r.width / dt, vy = (b[1] - a[1]) / r.width / dt; down = null; cv.style.touchAction = 'manipulation'; const z = Math.max(-1.8, Math.min(1.8, dice[0].position.z)); if (vx > .25) cb.flick({ power: Math.min(1, vx / 3), side: Math.max(-1, Math.min(1, vy / Math.max(vx, .4))), z }); else { showHome(); kick(); cb.flickMiss && cb.flickMiss(); } };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', () => { if (down) { down = null; showHome(); kick(); } });
  let sup = 0; cv.addEventListener('click', e => { if (run || performance.now() < sup || onDice(e)) return; const p = pick(e); if (p && p.key) cb.bet(p.key, false); });
  cv.addEventListener('pointerleave', () => { if (hi.visible) { hi.visible = false; kick(); } cb.hover && cb.hover(null); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cb.lost && cb.lost(); });
  const paint = () => { draw(fc.getContext('2d'), S, mode); ft.needsUpdate = true; mIn.color.set(mode === 'crapless' ? 0x0d3a66 : 0x0c4a30); kick(); };
  paint(); if (document.fonts) document.fonts.load('700 40px Oswald').then(paint, () => {}); showHome(); new ResizeObserver(resize).observe(cv); resize();
  return {
    setMode(m) { mode = m; zs = zones(m); paint(); },
    repaint() { zs = zones(mode); paint(); },
    setView(v) { view = v; goal = { ...fit(v), k: 6 }; kick(); }, setFollow(v) { follow = v; },
    setBets(bets, point) {
      const old = new Map(stacks.map(s => [s.key, s.amt])); stackG.children.slice().forEach(o => { stackG.remove(o); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); stacks = []; const now = performance.now(); drops = [];
      for (const k in bets) { const [x, y] = spot(mode, k, zs), wx = x - W / 2, wz = y - H / 2, cs = chipsFor(bets[k]); cs.forEach((c, i) => { const m = new THREE.Mesh(chipGeo, chipMat(c)); const yy = CH / 2 + i * CH; m.position.set(wx + rnd(-.008, .008), yy, wz + rnd(-.008, .008)); m.rotation.y = rnd(-.3, .3); m.castShadow = m.receiveShadow = true; stackG.add(m); if ((old.get(k) || 0) < bets[k] && i === cs.length - 1) drops.push({ m, y: yy, t: now }); }); const h = cs.length * CH, l = label('$' + bets[k].toLocaleString()); l.position.set(wx, h + .1, wz + .27); stackG.add(l); stacks.push({ key: k, amt: bets[k], x: wx, z: wz, h }); }
      const [px, py] = puck(mode, point, zs); puckM.position.set(px - W / 2, .045, py - H / 2); puckM.material = [pSide, point ? pOn : pOff, point ? pOn : pOff]; kick();
    },
    throwDice(vals, aim, done, quick) { homeAt = 0; let s = null; for (let i = 0; i < 60; i++) { s = simulate(aim, i < 45 ? stacks : []); if (s.ok) break; aim = { ...aim, power: Math.min(1, aim.power + .02) }; } if (!s.ok) { shown = vals; showHome(); kick(); done(); return; } shown = vals; hi.visible = false; run = { sim: s, seats: s.tops.map((f, i) => seat(f, vals[i])), t0: performance.now(), h: 0, done_: done, hold: quick ? .35 : 1.1 }; kick(); },
    keyAt(e) { if (run) return null; const p = pick(e); return onDice(e) && !(p && p.stack) ? null : p && p.key; },
    skip() { if (run && !run.done) run.t0 = performance.now() - run.sim.frames.length * STEP * 1000; }, busy: () => !!run && !run.done,
    read: () => dice.map(m => FACES[top(m.quaternion).face]), test: (aim) => simulate(aim, stacks), screen: (x, y) => { const v = new THREE.Vector3(x - W / 2, 0, y - H / 2).project(cam), r = cv.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top]; }, zones: () => zs
  };
}
