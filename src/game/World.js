import * as THREE from 'three';
import { config } from '../config.js';
import { groundTexture } from '../utils/textures.js';
import { Collision } from '../systems/Collision.js';
import { BUILDERS } from './regionBuilders.js';
import { bossHome } from '../systems/Bosses.js';

const deg = Math.PI / 180;

/** 地區中心座標。angle 0 = 正南（+z，鏡頭這一側），順時針 */
export function regionCenter(region) {
  const a = region.angle * deg;
  const d = config.world.regionDist;
  return { x: Math.sin(a) * d, z: Math.cos(a) * d };
}

// 固定種子亂數：每次進來地圖都一樣
export function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.col = new Collision();
    this.pickupSpots = [];
    this.anim = []; // 每幀要更新的東西：(time, dt, game) => void
    this.centers = Object.fromEntries(config.regions.map((r) => [r.id, regionCenter(r)]));
    const W = config.world;

    // 可以走的範圍：五個地區圓＋中央外圈（地區彼此有重疊，可以直接走過去）
    for (const r of config.regions) {
      const c = this.centers[r.id];
      this.col.bounds.push({ x: c.x, z: c.z, r: W.regionRadius });
    }
    this.col.bounds.push({ x: 0, z: 0, r: W.regionDist - W.regionRadius + 6 });

    this.buildGround();
    this.buildCenter();
    config.regions.forEach((r, i) => {
      const c = this.centers[r.id];
      BUILDERS[r.id](this, r, c, rng(1000 + i * 7919));
      this.scatterPickups(r, c, rng(5000 + i * 31));
    });
    this.buildHedges(rng(42));
  }

  /** 位置屬於哪個地區（中央、某個地區，或 null＝地區之間） */
  regionAt(x, z) {
    if (Math.hypot(x, z) < config.world.centerRadius + 4) return config.center;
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
    return { x: c.x, z: c.z - 20 }; // 地區中心靠中央那一側（頭目在外側，離得遠）
  }

  /** 在地區裡隨機找一個位置（margin 是離邊界的距離） */
  randomIn(c, r, margin = 4) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * (config.world.regionRadius - margin);
    return { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d };
  }

  /** 出生點與石板路要留空 */
  reserved(x, z, rad) {
    const sp = this.spawnPoint();
    if (Math.hypot(x - sp.x, z - sp.z) < 10 + rad) return true;
    if (Math.hypot(x, z) < config.world.centerBarrier + 6 + rad) return true;
    // 頭目競技場中間留空
    for (const r of config.regions) {
      const h = bossHome(r, this);
      if (Math.hypot(x - h.x, z - h.z) < 12 + rad) return true;
    }
    for (const r of config.regions) {
      const c = this.centers[r.id];
      const len = Math.hypot(c.x, c.z);
      const ux = c.x / len, uz = c.z / len;
      const t = x * ux + z * uz;
      if (t < 0 || t > len + 10) continue;
      if (Math.abs(x * uz - z * ux) < 4 + rad) return true;
    }
    return false;
  }

  /** 撒一批物件：回傳成功放下的位置（solid 的會登記碰撞） */
  scatter(c, r, count, { rad, scale = [1, 1], margin = 4, gap = 1, solid = true, tries = 8 }) {
    const out = [];
    for (let i = 0; i < count * tries && out.length < count; i++) {
      const p = this.randomIn(c, r, margin);
      const s = scale[0] + r() * (scale[1] - scale[0]);
      const rr = rad * s;
      if (this.reserved(p.x, p.z, rr) || !this.col.free(p.x, p.z, rr + gap)) continue;
      if (solid) this.col.add(p.x, p.z, rr);
      out.push({ ...p, s, rot: r() * Math.PI * 2 });
    }
    return out;
  }

  buildGround() {
    const W = config.world.size;
    const wild = groundTexture('#5f7f4a', '#7a9a5c');
    wild.repeat.set(W / 8, W / 8);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshLambertMaterial({ map: wild }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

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

  /** 中央最終舞台：還沒集滿大音符前，有一層音符結界擋住 */
  buildCenter() {
    const W = config.world;
    const stage = new THREE.Mesh(
      new THREE.CircleGeometry(W.centerRadius + 6, 48),
      new THREE.MeshLambertMaterial({ color: '#2a2440', polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -1 }),
    );
    stage.rotation.x = -Math.PI / 2;
    stage.position.y = 0.004;
    stage.receiveShadow = true;
    this.scene.add(stage);

    // 五根柱子：每拿到一個大音符就點亮一根（第 3 階段接上）
    this.pillars = config.regions.map((r) => {
      const a = r.angle * deg;
      const x = Math.sin(a) * (W.centerBarrier + 3), z = Math.cos(a) * (W.centerBarrier + 3);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 5, 8), new THREE.MeshLambertMaterial({ color: '#4a4466' }));
      p.position.set(x + Math.cos(a) * 4, 2.5, z - Math.sin(a) * 4); // 放在路的旁邊，不擋路
      p.castShadow = true;
      this.scene.add(p);
      this.col.add(p.position.x, p.position.z, 1);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), new THREE.MeshBasicMaterial({ color: '#555' }));
      gem.position.set(p.position.x, 5.8, p.position.z);
      this.scene.add(gem);
      return { gem, lit: false };
    });

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(W.centerBarrier, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#9ff3ff', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    dome.scale.y = 0.45;
    this.scene.add(dome);
    // 結界底部發光的環
    const ring = new THREE.Mesh(new THREE.TorusGeometry(W.centerBarrier, 0.25, 6, 96), new THREE.MeshBasicMaterial({ color: '#bff6ff' }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.3;
    this.scene.add(ring);
    this.dome = dome;
    this.domeRing = ring;
    this.domeCollider = this.col.add(0, 0, W.centerBarrier);
    // 結界裡面的魔王塔（暫代）
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3, 6, 14, 6), new THREE.MeshLambertMaterial({ color: '#1a1428', flatShading: true }));
    tower.position.y = 7;
    tower.castShadow = true;
    this.scene.add(tower);
    this.tower = tower;
    this.anim.push((t) => {
      dome.material.opacity = 0.22 + Math.sin(t * 2) * 0.08;
      this.pillars.forEach((p, i) => (p.gem.rotation.y = t + i));
    });
  }

  /** 第 i 根柱子點亮（拿到該區的大音符） */
  lightPillar(regionId) {
    const i = config.regions.findIndex((r) => r.id === regionId);
    const p = this.pillars[i];
    if (!p || p.lit) return;
    p.lit = true;
    p.gem.material.color.set(config.regions[i].boss.color);
  }

  /** 集滿大音符：結界消失，魔王塔沉下去 */
  openBarrier() {
    this.barrierOpen = true;
    this.dome.visible = false;
    this.domeRing.visible = false;
    this.tower.visible = false;
    this.domeCollider.r = 0;
  }

  /** 倒下後回到該地區靠中央那一側的石板路上 */
  respawnPoint(regionId) {
    const r = config.regions.find((q) => q.id === regionId);
    if (!r) return this.spawnPoint();
    if (regionId === config.world.spawnRegion) return this.spawnPoint();
    const a = r.angle * deg, d = config.world.regionDist - 24;
    return { x: Math.sin(a) * d, z: Math.cos(a) * d };
  }

  /** 外圍矮樹叢：沿每個地區邊緣種，但不擋住地區之間互通的地方 */
  buildHedges(r) {
    const R = config.world.regionRadius;
    const pts = [];
    for (const reg of config.regions) {
      const c = this.centers[reg.id];
      const n = Math.floor((2 * Math.PI * R) / 2.4);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const x = c.x + Math.cos(a) * (R + 0.6), z = c.z + Math.sin(a) * (R + 0.6);
        const inOther = this.col.bounds.some((b) => (b.x !== c.x || b.z !== c.z) && Math.hypot(x - b.x, z - b.z) < b.r - 0.5);
        if (inOther) continue;
        pts.push({ x, z, s: 1 + r() * 0.5, rot: r() * 6, hedge: reg.id });
      }
    }
    this.instanced(pts, [
      { geo: new THREE.IcosahedronGeometry(1.4, 0), mat: new THREE.MeshLambertMaterial({ flatShading: true }), y: 0.9, sy: 0.8,
        colors: (o) => HEDGE[o.hedge] || '#3f6a32' },
    ]);
  }

  /** 發光物體的位置（固定，被撿走後過一陣子會重新出現） */
  scatterPickups(reg, c, r) {
    const spots = [];
    const minGap = reg.pickups > 15 ? 9 : 18;
    for (let i = 0; i < 500 && spots.length < reg.pickups; i++) {
      const p = this.randomIn(c, r, 8);
      if (!this.col.free(p.x, p.z, 2)) continue;
      if (spots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < minGap)) continue;
      spots.push(p);
    }
    if (reg.id === config.world.spawnRegion) {
      const sp = this.spawnPoint();
      spots.unshift({ x: sp.x + 5, z: sp.z - 5 });
    }
    this.pickupSpots.push(...spots);
  }

  house(x, z, w, d, h, { wall = '#efe6d2', roof = '#b5523b', door = '#5a3a22', lean = 0, front = null } = {}) {
    const gp = new THREE.Group();
    gp.position.set(x, 0, z);
    const wallMat = wall.isMaterial ? wall : new THREE.MeshLambertMaterial({ color: wall });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [wallMat, wallMat, wallMat, wallMat, front || wallMat, wallMat]);
    body.position.y = h / 2;
    body.castShadow = body.receiveShadow = true;
    gp.add(body);
    const roofMat = roof.isMaterial ? roof : new THREE.MeshLambertMaterial({ color: roof, flatShading: true });
    const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.7, 4), roofMat);
    rf.rotation.y = Math.PI / 4;
    rf.position.y = h + h * 0.35;
    rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    rf.castShadow = true;
    gp.add(rf);
    if (!front) {
      const dr = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.8), new THREE.MeshLambertMaterial({ color: door }));
      dr.position.set(0, 0.9, d / 2 + 0.01);
      gp.add(dr);
    }
    gp.rotation.z = -lean; // 往右傾斜（鏡頭固定，往側邊倒才看得出來）
    this.scene.add(gp);
    this.col.add(x, z, Math.max(w, d) * 0.62);
    return gp;
  }

  /** 一組物件用 InstancedMesh 畫：每個部件一個 InstancedMesh，共用同一組位置。
   *  物件可帶 lean（往右傾斜的弧度）、rot（轉向）、s（大小）。
   *  部件可帶 x／y／z 偏移、rx／rz 自身旋轉、sx／sy／sz 縮放、colors(o,i) 每個實例的顏色。 */
  instanced(list, parts, { shadow = true } = {}) {
    const out = [];
    if (!list.length) return out;
    const m4 = new THREE.Matrix4(), local = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    const qz = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
    for (const part of parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
      list.forEach((o, i) => {
        local.compose(
          v.set(part.x || 0, part.y, part.z || 0),
          q.setFromEuler(e.set(part.rx || 0, part.ry || 0, part.rz || 0)),
          s.set(part.sx || 1, part.sy || 1, part.sz || part.sx || 1),
        );
        q.setFromEuler(e.set(0, o.rot || 0, 0));
        if (o.lean) q.premultiply(qz.setFromAxisAngle(Z, -o.lean)); // 先轉向，再整個往右倒
        m4.compose(v.set(o.x, 0, o.z), q, s.setScalar(o.s || 1));
        im.setMatrixAt(i, m4.multiply(local));
        if (part.colors) im.setColorAt(i, col.set(part.colors(o, i)));
      });
      im.castShadow = shadow && part.shadow !== false;
      im.receiveShadow = true;
      this.scene.add(im);
      out.push(im);
    }
    return out;
  }

  update(t, dt, game) {
    for (const f of this.anim) f(t, dt, game);
  }
}

// 各地區邊緣樹叢的顏色
const HEDGE = { grass: '#3f6a32', lean: '#7a8a3a', silver: '#a9b3c2', horror: '#2a2236', ballad: '#e98fb3' };
