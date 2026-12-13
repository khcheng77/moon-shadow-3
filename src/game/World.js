import * as THREE from 'three';
import { config } from '../config.js';
import { groundTexture } from '../utils/textures.js';
import { Collision } from '../systems/Collision.js';

const deg = Math.PI / 180;

/** 地區中心座標。angle 0 = 正南（+z，鏡頭這一側），順時針 */
export function regionCenter(region) {
  const a = region.angle * deg;
  const d = config.world.regionDist;
  return { x: Math.sin(a) * d, z: Math.cos(a) * d };
}

// 固定種子亂數：每次進來地圖都一樣
function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.col = new Collision();
    this.pickupSpots = [];
    this.anim = []; // 每幀要更新的東西（風車等）
    this.centers = Object.fromEntries(config.regions.map((r) => [r.id, regionCenter(r)]));

    this.buildGround();
    for (const r of config.regions) {
      if (!config.world.openRegions.includes(r.id)) continue;
      const c = this.centers[r.id];
      this.col.bounds.push({ x: c.x, z: c.z, r: config.world.regionRadius });
      if (r.id === 'grass') this.buildGrass(r, c);
    }
    this.buildGate();
  }

  /** 位置屬於哪個地區（中央、某個地區，或 null＝地區之間的小路） */
  regionAt(x, z) {
    if (Math.hypot(x, z) < config.world.centerRadius) return config.center;
    let best = null, bd = Infinity;
    for (const r of config.regions) {
      const c = this.centers[r.id];
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < config.world.regionRadius && d < bd) {
        bd = d;
        best = r;
      }
    }
    return best;
  }

  spawnPoint() {
    const c = this.centers[config.world.spawnRegion];
    return { x: c.x, z: c.z + 22 };
  }

  buildGround() {
    const W = config.world.size;
    const wild = groundTexture('#5f7f4a', '#7a9a5c');
    wild.repeat.set(W / 8, W / 8);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshLambertMaterial({ map: wild }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 每個地區一塊自己顏色的圓形地面
    const R = config.world.regionRadius;
    config.regions.forEach((r, i) => {
      const t = groundTexture(r.ground, r.accent);
      t.repeat.set(R / 4, R / 4);
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(R, 64),
        new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -1 }),
      );
      const c = this.centers[r.id];
      m.rotation.x = -Math.PI / 2;
      m.position.set(c.x, 0.002, c.z);
      m.receiveShadow = true;
      this.scene.add(m);
    });

    // 中央最終舞台（暫時是一塊深色圓形石板）
    const stage = new THREE.Mesh(
      new THREE.CircleGeometry(config.world.centerRadius, 48),
      new THREE.MeshLambertMaterial({ color: '#2a2440', polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -1 }),
    );
    stage.rotation.x = -Math.PI / 2;
    stage.position.y = 0.004;
    stage.receiveShadow = true;
    this.scene.add(stage);

    // 從中央通往各地區的石板路
    const roadMat = new THREE.MeshLambertMaterial({ color: '#8a8478', polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -1 });
    for (const r of config.regions) {
      const len = config.world.regionDist;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(5, len), roadMat);
      const a = r.angle * deg;
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = a; // 讓路沿著地區方向延伸
      m.position.set((Math.sin(a) * len) / 2, 0.006, (Math.cos(a) * len) / 2);
      m.receiveShadow = true;
      this.scene.add(m);
    }
  }

  /** 大草原：樹、石頭、農舍、風車、池塘、發光物體 */
  buildGrass(region, c) {
    const r = rng(1337);
    const R = config.world.regionRadius;
    const spawn = this.spawnPoint();
    // 這些地方不放障礙物：出生點、往中央的路
    const keepClear = (x, z, rad) =>
      Math.hypot(x - spawn.x, z - spawn.z) < 10 + rad ||
      (Math.abs(x - c.x) < 4.5 + rad && z < c.z + 30);
    const pos = (margin) => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * (R - margin);
      return { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d };
    };

    // 池塘
    const pond = { x: c.x - 26, z: c.z + 8, r: 9 };
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(pond.r, 40),
      new THREE.MeshLambertMaterial({ color: '#4a8ec2', emissive: '#16324a', polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -1 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(pond.x, 0.01, pond.z);
    this.scene.add(water);
    this.col.add(pond.x, pond.z, pond.r - 0.6);

    // 農舍
    const houses = [
      [c.x + 22, c.z - 14, 6, 5, 3.4, '#b5523b'],
      [c.x + 30, c.z + 4, 5, 5, 3, '#c9a06a'],
      [c.x - 22, c.z - 22, 6, 4, 3.2, '#8a5a3a'],
      [c.x + 14, c.z + 30, 5, 4, 3, '#a6603e'],
    ];
    houses.forEach((h) => this.house(...h));

    // 風車（地標）
    this.windmill(c.x - 8, c.z - 40);

    // 樹（InstancedMesh：三個部件共用同一組矩陣）
    const trees = [];
    for (let i = 0; i < 400 && trees.length < 110; i++) {
      const p = pos(4);
      const s = 0.8 + r() * 0.6;
      const rad = 0.9 * s;
      if (keepClear(p.x, p.z, rad) || !this.col.free(p.x, p.z, rad + 1)) continue;
      this.col.add(p.x, p.z, rad);
      trees.push({ ...p, s, rot: r() * Math.PI });
    }
    this.instanced(trees, [
      { geo: new THREE.CylinderGeometry(0.2, 0.26, 1, 6), mat: new THREE.MeshLambertMaterial({ color: '#6b4a2a' }), y: 0.5, sy: 1 },
      { geo: new THREE.IcosahedronGeometry(1.3, 0), mat: new THREE.MeshLambertMaterial({ color: '#4f8f3a', flatShading: true }), y: 2, sy: 1 },
      { geo: new THREE.IcosahedronGeometry(0.95, 0), mat: new THREE.MeshLambertMaterial({ color: '#66a84a', flatShading: true }), y: 2.9, sy: 1 },
    ]);

    // 石頭
    const rocks = [];
    for (let i = 0; i < 200 && rocks.length < 40; i++) {
      const p = pos(3);
      const s = 0.5 + r() * 0.9;
      if (keepClear(p.x, p.z, s) || !this.col.free(p.x, p.z, s + 0.5)) continue;
      this.col.add(p.x, p.z, s * 0.85);
      rocks.push({ ...p, s, rot: r() * 6 });
    }
    this.instanced(rocks, [
      { geo: new THREE.DodecahedronGeometry(1, 0), mat: new THREE.MeshLambertMaterial({ color: '#9a9a94', flatShading: true }), y: 0.35, sy: 0.7 },
    ]);

    // 小花（不擋路、不投影）
    const flowers = [];
    for (let i = 0; i < 260; i++) {
      const p = pos(2);
      flowers.push({ ...p, s: 0.6 + r() * 0.5, rot: r() * 6, color: ['#ffe066', '#ff8fb1', '#ffffff', '#b9a6ff'][i % 4] });
    }
    const fg = new THREE.ConeGeometry(0.16, 0.35, 5);
    const fm = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial(), flowers.length);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    flowers.forEach((f, i) => {
      m4.makeTranslation(f.x, 0.17 * f.s, f.z).scale(new THREE.Vector3(f.s, f.s, f.s));
      fm.setMatrixAt(i, m4);
      fm.setColorAt(i, col.set(f.color));
    });
    this.scene.add(fm);

    // 外圍矮樹叢圍出地區邊界
    const ring = [];
    const n = Math.floor((2 * Math.PI * R) / 2.4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      // 北邊（往中央）留一個缺口，由大門擋住
      const north = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) + Math.PI / 2) < 0.07;
      if (north) continue;
      ring.push({ x: c.x + Math.cos(a) * (R + 0.5), z: c.z + Math.sin(a) * (R + 0.5), s: 1 + r() * 0.5, rot: r() * 6 });
    }
    this.instanced(ring, [
      { geo: new THREE.IcosahedronGeometry(1.4, 0), mat: new THREE.MeshLambertMaterial({ color: '#3f7a32', flatShading: true }), y: 0.9, sy: 0.8 },
    ]);

    // 發光物體的位置（固定，被撿走後過一陣子會重新出現）
    for (let i = 0; i < 200 && this.pickupSpots.length < 10; i++) {
      const p = pos(8);
      if (!this.col.free(p.x, p.z, 2) || Math.hypot(p.x - spawn.x, p.z - spawn.z) < 12) continue;
      if (this.pickupSpots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 18)) continue;
      this.pickupSpots.push(p);
    }
    // 出生點附近保證一個
    this.pickupSpots.unshift({ x: spawn.x + 5, z: spawn.z - 5 });
  }

  /** 草原北邊通往中央的大門：第 1 階段還沒開放，用發光的音符結界擋住 */
  buildGate() {
    const c = this.centers.grass;
    const R = config.world.regionRadius;
    const z = c.z - R;
    const postMat = new THREE.MeshLambertMaterial({ color: '#e8e0c8' });
    [-4, 4].forEach((dx) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 1), postMat);
      p.position.set(c.x + dx, 2, z);
      p.castShadow = true;
      this.scene.add(p);
      this.col.add(c.x + dx, z, 0.8);
    });
    const barrier = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 3.5),
      new THREE.MeshBasicMaterial({ color: '#9ff3ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
    );
    barrier.position.set(c.x, 1.75, z);
    this.scene.add(barrier);
    this.anim.push((t) => (barrier.material.opacity = 0.25 + Math.sin(t * 3) * 0.1));
    this.gate = { x: c.x, z };
  }

  house(x, z, w, d, h, col) {
    const gp = new THREE.Group();
    gp.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: '#efe6d2' }));
    body.position.y = h / 2;
    body.castShadow = body.receiveShadow = true;
    gp.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.7, 4), new THREE.MeshLambertMaterial({ color: col, flatShading: true }));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + h * 0.35;
    roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.castShadow = true;
    gp.add(roof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.8), new THREE.MeshLambertMaterial({ color: '#5a3a22' }));
    door.position.set(0, 0.9, d / 2 + 0.01);
    gp.add(door);
    this.scene.add(gp);
    this.col.add(x, z, Math.max(w, d) * 0.62);
  }

  windmill(x, z) {
    const gp = new THREE.Group();
    gp.position.set(x, 0, z);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 8, 8), new THREE.MeshLambertMaterial({ color: '#efe6d2', flatShading: true }));
    tower.position.y = 4;
    tower.castShadow = tower.receiveShadow = true;
    gp.add(tower);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2, 8), new THREE.MeshLambertMaterial({ color: '#b5523b', flatShading: true }));
    cap.position.y = 9;
    cap.castShadow = true;
    gp.add(cap);
    const hub = new THREE.Group();
    hub.position.set(0, 7.2, 2.1);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5, 0.1), new THREE.MeshLambertMaterial({ color: '#d9cba8' }));
      blade.position.y = 2.5;
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      arm.add(blade);
      blade.castShadow = true;
      hub.add(arm);
    }
    gp.add(hub);
    this.scene.add(gp);
    this.col.add(x, z, 2.6);
    this.anim.push((t) => (hub.rotation.z = t * 0.6));
  }

  /** 一組物件用 InstancedMesh 畫：parts 每個部件一個 InstancedMesh，共用同一組位置 */
  instanced(list, parts) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const part of parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
      list.forEach((o, i) => {
        q.setFromEuler(e.set(0, o.rot || 0, 0));
        v.set(o.x, part.y * o.s, o.z);
        s.set(o.s, o.s * part.sy, o.s);
        im.setMatrixAt(i, m4.compose(v, q, s));
      });
      im.castShadow = true;
      im.receiveShadow = true;
      this.scene.add(im);
    }
  }

  update(t) {
    for (const f of this.anim) f(t);
  }
}
