import * as THREE from 'three';
import { canvasTex } from '../utils/textures.js';

// 五大地區的佈景。除了敵人，地區裡的東西都照主題變。
// 每個 builder：(world, region, center, rng) => void

const Lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
const deg = Math.PI / 180;

/* ---------- 共用零件 ---------- */
const TRUNK = new THREE.CylinderGeometry(0.2, 0.26, 1, 6);
const BLOB = new THREE.IcosahedronGeometry(1.3, 0);
const BLOB_S = new THREE.IcosahedronGeometry(0.95, 0);
const ROCK = new THREE.DodecahedronGeometry(1, 0);

function leafyTrees(w, list, trunk, leaf1, leaf2) {
  return w.instanced(list, [
    { geo: TRUNK, mat: Lam(trunk), y: 0.5 },
    { geo: BLOB, mat: Lam(leaf1), y: 2 },
    { geo: BLOB_S, mat: Lam(leaf2), y: 2.9 },
  ]);
}

function rocks(w, list, color) {
  return w.instanced(list, [{ geo: ROCK, mat: Lam(color), y: 0.35, sy: 0.7 }]);
}

/** 在地區中心附近放小東西（不擋路、不投影） */
function flowers(w, c, r, n, colors, geo) {
  const list = [];
  for (let i = 0; i < n; i++) list.push({ ...w.randomIn(c, r, 2), s: 0.6 + r() * 0.5, rot: r() * 6 });
  w.instanced(list, [{ geo: geo || new THREE.ConeGeometry(0.16, 0.35, 5), mat: new THREE.MeshLambertMaterial(), y: 0.17, colors: (o, i) => colors[i % colors.length] }], { shadow: false });
}

function lamp(w, x, z, { pole = '#222', light = '#ffe9a0', lean = 0 } = {}) {
  const gp = new THREE.Group();
  gp.position.set(x, 0, z);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3), Lam(pole));
  p.position.y = 1.5;
  p.castShadow = true;
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: light }));
  l.position.y = 3.05;
  gp.add(p, l);
  gp.rotation.z = -lean;
  w.scene.add(gp);
  w.col.add(x, z, 0.3);
}

/* ---------- 大草原：最基本的地區 ---------- */
function grass(w, reg, c, r) {
  // 池塘
  const pond = { x: c.x - 26, z: c.z + 8, r: 9 };
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(pond.r, 40),
    new THREE.MeshLambertMaterial({ color: '#4a8ec2', emissive: '#16324a', polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -1 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(pond.x, 0.01, pond.z);
  w.scene.add(water);
  w.col.add(pond.x, pond.z, pond.r - 0.6);

  [
    [c.x + 22, c.z - 14, 6, 5, 3.4, '#b5523b'],
    [c.x + 30, c.z + 4, 5, 5, 3, '#c9a06a'],
    [c.x - 22, c.z - 22, 6, 4, 3.2, '#8a5a3a'],
    [c.x + 14, c.z + 30, 5, 4, 3, '#a6603e'],
  ].forEach(([x, z, ww, d, h, roof]) => w.house(x, z, ww, d, h, { roof }));

  windmill(w, c.x - 10, c.z - 40);
  leafyTrees(w, w.scatter(c, r, 110, { rad: 0.9, scale: [0.8, 1.4] }), '#6b4a2a', '#4f8f3a', '#66a84a');
  rocks(w, w.scatter(c, r, 40, { rad: 0.85, scale: [0.5, 1.4], margin: 3, gap: 0.5 }), '#9a9a94');
  flowers(w, c, r, 260, ['#ffe066', '#ff8fb1', '#ffffff', '#b9a6ff']);
}

function windmill(w, x, z) {
  const gp = new THREE.Group();
  gp.position.set(x, 0, z);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 8, 8), Lam('#efe6d2'));
  tower.position.y = 4;
  tower.castShadow = tower.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2, 8), Lam('#b5523b'));
  cap.position.y = 9;
  cap.castShadow = true;
  const hub = new THREE.Group();
  hub.position.set(0, 7.2, 2.1);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5, 0.1), Lam('#d9cba8'));
    blade.position.y = 2.5;
    blade.castShadow = true;
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    arm.add(blade);
    hub.add(arm);
  }
  gp.add(tower, cap, hub);
  w.scene.add(gp);
  w.col.add(x, z, 2.6);
  w.anim.push((t) => (hub.rotation.z = t * 0.6));
}

/* ---------- 45 度地區：樹和東西都往後傾斜 45 度 ---------- */
function lean(w, reg, c, r) {
  const T = 45 * deg; // 全部往右倒 45 度
  const trees = w.scatter(c, r, 100, { rad: 0.9, scale: [0.8, 1.4] }).map((o) => ({ ...o, lean: T }));
  leafyTrees(w, trees, '#5a3a1e', '#9a8a2e', '#c2ae3e');
  rocks(w, w.scatter(c, r, 35, { rad: 0.85, scale: [0.5, 1.3], margin: 3, gap: 0.5 }).map((o) => ({ ...o, lean: T })), '#a08a6a');

  const houses = [
    [c.x - 20, c.z - 16, 6, 5, 4, '#2a2a2a'],
    [c.x + 24, c.z - 8, 5, 5, 3.6, '#3a2a4a'],
    [c.x - 6, c.z + 28, 6, 4, 3.4, '#2a3a4a'],
    [c.x + 30, c.z + 22, 5, 4, 3, '#4a2a2a'],
    [c.x - 34, c.z + 10, 5, 5, 3.4, '#2a2a2a'],
  ];
  houses.forEach(([x, z, ww, d, h, roof]) => w.house(x, z, ww, d, h, { wall: '#f2e2c0', roof, lean: T }));

  // 傾斜的路燈：一整排
  for (let k = -3; k <= 3; k++) {
    if (k === 0) continue;
    lamp(w, c.x + k * 6, c.z - 32, { lean: T });
  }
  // 中央的黑帽雕像（往前傾的人形剪影，致敬經典動作）
  const statue = new THREE.Group();
  statue.position.set(c.x + 6, 0, c.z + 2);
  statue.rotation.y = -Math.PI / 2; // 側面對著鏡頭，往前傾的姿勢才看得出來
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.3, 1, 8), Lam('#d9c9a0'));
  base.position.y = 0.5;
  const body = new THREE.Group();
  body.position.y = 1;
  body.rotation.x = -T;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.6, 0.5), Lam('#202020'));
  torso.position.y = 1.3;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 12), Lam('#111'));
  hat.position.y = 3;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 16), Lam('#111'));
  brim.position.y = 2.78;
  body.add(torso, hat, brim);
  statue.add(base, body);
  statue.traverse((m) => (m.castShadow = true));
  w.scene.add(statue);
  w.col.add(statue.position.x, statue.position.z, 2.3);
  flowers(w, c, r, 160, ['#e8d27a', '#f5e7b8', '#c9a64a']);
}

/* ---------- 斃勒地區：全部銀色，發光物體特別多 ---------- */
function silver(w, reg, c, r) {
  const metal = (color) => new THREE.MeshPhongMaterial({ color, specular: '#ffffff', shininess: 90, flatShading: true });
  const trees = w.scatter(c, r, 80, { rad: 0.9, scale: [0.8, 1.4] });
  w.instanced(trees, [
    { geo: TRUNK, mat: metal('#8f98a6'), y: 0.5 },
    { geo: new THREE.OctahedronGeometry(1.3, 0), mat: metal('#d6dde8'), y: 2.1 },
    { geo: new THREE.OctahedronGeometry(0.9, 0), mat: metal('#eef2f8'), y: 3 },
  ]);
  w.instanced(w.scatter(c, r, 30, { rad: 0.85, scale: [0.5, 1.2], margin: 3, gap: 0.5 }), [{ geo: ROCK, mat: metal('#c4ccd8'), y: 0.35, sy: 0.7 }]);

  const wall = metal('#c9d1dd'), roof = metal('#8f98a6');
  [
    [c.x - 26, c.z - 18, 6, 5, 4],
    [c.x + 28, c.z - 14, 5, 5, 3.6],
    [c.x + 24, c.z + 26, 6, 4, 3.4],
    [c.x - 28, c.z + 22, 5, 4, 3.4],
  ].forEach(([x, z, ww, d, h]) => w.house(x, z, ww, d, h, { wall, roof, door: '#5a6070' }));

  // 會亮的地磚：踩到的那一格會亮起來，慢慢暗下去
  const N = 9, S = 2.2;
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(S - 0.15, 0.08, S - 0.15), new THREE.MeshBasicMaterial(), N * N);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const ox = c.x - ((N - 1) * S) / 2, oz = c.z - ((N - 1) * S) / 2 - 10;
  const glow = new Float32Array(N * N);
  const base = ['#dfe6f0', '#b8c2d2'];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      m4.makeTranslation(ox + i * S, 0.04, oz + j * S);
      tiles.setMatrixAt(i * N + j, m4);
      tiles.setColorAt(i * N + j, col.set(base[(i + j) % 2]));
    }
  tiles.receiveShadow = true;
  w.scene.add(tiles);
  const lit = new THREE.Color('#fff6c0');
  w.anim.push((t, dt, game) => {
    if (!game) return;
    const p = game.player;
    const i = Math.round((p.x - ox) / S), j = Math.round((p.z - oz) / S);
    if (i >= 0 && i < N && j >= 0 && j < N && p.y <= 0.1) glow[i * N + j] = 1;
    for (let k = 0; k < N * N; k++) {
      if (glow[k] <= 0) continue;
      glow[k] = Math.max(0, glow[k] - dt * 0.8);
      col.set(base[(Math.floor(k / N) + (k % N)) % 2]).lerp(lit, glow[k]);
      tiles.setColorAt(k, col);
    }
    tiles.instanceColor.needsUpdate = true;
  });

  // 亮片：地上一閃一閃
  const sparkTex = canvasTex(32, 32, (g) => {
    const rg = g.createRadialGradient(16, 16, 1, 16, 16, 15);
    rg.addColorStop(0, '#fff');
    rg.addColorStop(1, '#fff0');
    g.fillStyle = rg;
    g.fillRect(0, 0, 32, 32);
  });
  const n = 220, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p = w.randomIn(c, r, 2);
    pos.set([p.x, 0.15 + r() * 0.4, p.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sparks = new THREE.Points(g, new THREE.PointsMaterial({ map: sparkTex, size: 0.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  w.scene.add(sparks);
  w.anim.push((t) => (sparks.material.opacity = 0.55 + Math.sin(t * 5) * 0.35));
}

/* ---------- 恐怖森林：一切看起來都很恐怖 ---------- */
function horror(w, reg, c, r) {
  // 枯樹：樹幹＋三根歪掉的枝枒
  const trees = w.scatter(c, r, 120, { rad: 0.7, scale: [0.9, 1.6] });
  const bark = Lam('#2a2028');
  const branch = new THREE.CylinderGeometry(0.06, 0.12, 1.6, 5);
  w.instanced(trees, [
    { geo: new THREE.CylinderGeometry(0.18, 0.35, 3.2, 6), mat: bark, y: 1.6 },
    { geo: branch, mat: bark, y: 2.8, x: 0.5, rz: -0.9 },
    { geo: branch, mat: bark, y: 2.4, x: -0.45, rz: 1.1, sy: 0.8 },
    { geo: branch, mat: bark, y: 3.3, z: 0.4, rx: 0.9, sy: 0.7 },
  ]);
  // 墓碑
  const graves = w.scatter(c, r, 45, { rad: 0.6, scale: [0.8, 1.2], gap: 0.6 });
  w.instanced(graves, [
    { geo: new THREE.BoxGeometry(0.9, 1.3, 0.25), mat: Lam('#6a6478'), y: 0.65 },
    { geo: new THREE.CylinderGeometry(0.45, 0.45, 0.25, 10, 1, false, 0, Math.PI), mat: Lam('#6a6478'), y: 1.3, rx: Math.PI / 2, rz: Math.PI / 2 },
  ]);
  // 南瓜燈：會發光
  const pumpkins = w.scatter(c, r, 30, { rad: 0.5, gap: 0.5 });
  w.instanced(pumpkins, [
    { geo: new THREE.SphereGeometry(0.5, 8, 6), mat: new THREE.MeshLambertMaterial({ color: '#ff7a1a', emissive: '#a83a00' }), y: 0.4, sy: 0.8 },
  ]);
  // 鬼屋：黑牆、會閃的綠色窗戶
  const winTex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#1a1420';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#9cff6a';
    g.shadowColor = '#9cff6a';
    g.shadowBlur = 14;
    g.fillRect(20, 30, 30, 36);
    g.fillRect(78, 30, 30, 36);
    g.shadowBlur = 0;
    g.fillStyle = '#1a1420';
    g.fillRect(52, 80, 24, 48);
  });
  const front = new THREE.MeshLambertMaterial({ map: winTex, emissive: '#9cff6a', emissiveMap: winTex, emissiveIntensity: 0.8 });
  [
    [c.x - 22, c.z - 20, 7, 5, 5],
    [c.x + 26, c.z - 4, 6, 5, 4.4],
    [c.x - 4, c.z + 30, 6, 5, 4],
  ].forEach(([x, z, ww, d, h]) => w.house(x, z, ww, d, h, { wall: '#2e2636', roof: '#15101c', front }));
  w.anim.push((t) => (front.emissiveIntensity = Math.sin(t * 7) > 0.85 ? 0.15 : 0.8));

  // 飄在樹林裡的鬼火
  const wisps = [];
  for (let i = 0; i < 14; i++) {
    const p = w.randomIn(c, r, 6);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: '#b6ff7a' }));
    w.scene.add(m);
    wisps.push({ m, ...p, ph: r() * 6 });
  }
  w.anim.push((t) => wisps.forEach((o) => o.m.position.set(o.x + Math.sin(t * 0.7 + o.ph) * 2, 1.6 + Math.sin(t * 2 + o.ph) * 0.4, o.z + Math.cos(t * 0.5 + o.ph) * 2)));
}

/* ---------- 抒情地區：全部粉色，櫻花樹 ---------- */
function ballad(w, reg, c, r) {
  const trees = w.scatter(c, r, 100, { rad: 0.9, scale: [0.9, 1.4] });
  w.instanced(trees, [
    { geo: TRUNK, mat: Lam('#7a4a5a'), y: 0.6, sy: 1.2 },
    { geo: BLOB, mat: Lam('#ffb3cf'), y: 2.2, sx: 1.2, sy: 0.9 },
    { geo: BLOB_S, mat: Lam('#ffd1e3'), y: 3, x: 0.4 },
    { geo: BLOB_S, mat: Lam('#ff9cc2'), y: 2.5, x: -0.7, z: 0.3, sx: 0.8 },
  ]);
  rocks(w, w.scatter(c, r, 30, { rad: 0.85, scale: [0.5, 1.2], margin: 3, gap: 0.5 }), '#f0a8c4');
  [
    [c.x - 24, c.z - 12, 6, 5, 3.6, '#e05a8a'],
    [c.x + 26, c.z - 18, 5, 5, 3.4, '#ff8fb1'],
    [c.x + 20, c.z + 26, 6, 4, 3.2, '#d94c7c'],
    [c.x - 26, c.z + 24, 5, 4, 3, '#ff7aa8'],
  ].forEach(([x, z, ww, d, h, roof]) => w.house(x, z, ww, d, h, { wall: '#ffe3ee', roof, door: '#b0506e' }));
  // 心形噴泉
  const fx = c.x, fz = c.z - 8;
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 0.8, 24), Lam('#ffd6e6'));
  basin.position.set(fx, 0.4, fz);
  basin.castShadow = basin.receiveShadow = true;
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.6, 24), new THREE.MeshLambertMaterial({ color: '#ff9cc2', emissive: '#7a2a4a' }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(fx, 0.82, fz);
  const hs = new THREE.Shape();
  hs.moveTo(0, -1);
  hs.bezierCurveTo(-0.2, -0.75, -1.1, -0.35, -1.1, 0.25);
  hs.bezierCurveTo(-1.1, 0.75, -0.5, 0.95, 0, 0.5);
  hs.bezierCurveTo(0.5, 0.95, 1.1, 0.75, 1.1, 0.25);
  hs.bezierCurveTo(1.1, -0.35, 0.2, -0.75, 0, -1);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 16 });
  hg.center();
  const heart = new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ color: '#ff4d8d', emissive: '#80173f' }));
  heart.position.set(fx, 2.6, fz);
  heart.castShadow = true;
  w.scene.add(basin, water, heart);
  w.col.add(fx, fz, 4.4);
  w.anim.push((t) => (heart.rotation.y = t));
  flowers(w, c, r, 260, ['#ff8fb1', '#ffd6e6', '#ffffff', '#ff4d8d']);

  // 飄落的櫻花瓣：只在玩家附近
  const n = 400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([(r() - 0.5) * 60, r() * 14, (r() - 0.5) * 60], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const petalTex = canvasTex(32, 32, (gg) => {
    gg.fillStyle = '#fff';
    gg.beginPath();
    gg.ellipse(16, 16, 13, 8, 0.6, 0, 7);
    gg.fill();
  });
  const petals = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffb3cf', map: petalTex, size: 0.28, transparent: true, alphaTest: 0.3, depthWrite: false }));
  petals.frustumCulled = false;
  w.scene.add(petals);
  w.anim.push((t, dt, game) => {
    if (!game) return;
    const p = game.player;
    const here = game.region === reg;
    petals.visible = here;
    if (!here) return;
    const a = g.attributes.position.array;
    if (!petals.userData.ready) {
      // 第一次進來：把花瓣撒在玩家周圍
      petals.userData.ready = true;
      for (let i = 0; i < n; i++) {
        a[i * 3] += p.x;
        a[i * 3 + 2] += p.z;
      }
    }
    for (let i = 0; i < n; i++) {
      let y = a[i * 3 + 1] - dt * (0.8 + (i % 4) * 0.2);
      if (y < 0) {
        y = 14;
        a[i * 3] = p.x + (Math.random() - 0.5) * 60;
        a[i * 3 + 2] = p.z + (Math.random() - 0.5) * 60;
      }
      a[i * 3 + 1] = y;
      a[i * 3] += Math.sin(t + i) * dt * 0.6;
    }
    g.attributes.position.needsUpdate = true;
  });
}

export const BUILDERS = { grass, lean, silver, horror, ballad };
