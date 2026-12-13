import * as THREE from 'three';
import { config } from '../config.js';
import { canvasTex } from '../utils/textures.js';
import { rng } from '../game/World.js';

// 小音符：散落在各地區，撿到得經驗值（該區擊倒經驗值 × 0.5），過一陣子在原地重新出現。
// 全部用一個 Points 畫，只有一次 draw call。
export class SmallNotes {
  constructor(game) {
    this.game = game;
    const w = game.world, S = config.smallNote;
    this.list = [];
    config.regions.forEach((r, i) => {
      const c = w.centers[r.id];
      const rand = rng(9000 + i * 97);
      for (let k = 0; k < S.perRegion * 6 && this.list.filter((n) => n.region === r).length < S.perRegion; k++) {
        const p = w.randomIn(c, rand, 4);
        if (!w.col.free(p.x, p.z, 1)) continue;
        this.list.push({ ...p, region: r, wait: 0, ph: rand() * 6 });
      }
    });
    const pos = new Float32Array(this.list.length * 3);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const tex = canvasTex(64, 64, (g) => {
      g.shadowColor = '#ffd166';
      g.shadowBlur = 10;
      g.fillStyle = '#ffe9a0';
      g.font = 'bold 50px serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('♪', 32, 34);
    });
    this.points = new THREE.Points(this.geo, new THREE.PointsMaterial({ map: tex, size: S.size, transparent: true, alphaTest: 0.2, depthWrite: false }));
    this.points.frustumCulled = false;
    game.scene.add(this.points);
  }

  update(dt, time) {
    const g = this.game, p = g.player, S = config.smallNote;
    const a = this.geo.attributes.position.array;
    this.list.forEach((n, i) => {
      if (n.wait > 0) {
        n.wait -= dt;
        a[i * 3 + 1] = -50;
        return;
      }
      a[i * 3] = n.x;
      a[i * 3 + 1] = 0.7 + Math.sin(time * 3 + n.ph) * 0.15;
      a[i * 3 + 2] = n.z;
      if (!p.dead && Math.abs(p.x - n.x) < S.radius && Math.abs(p.z - n.z) < S.radius) {
        n.wait = S.respawn;
        g.onSmallNote(n);
      }
    });
    this.geo.attributes.position.needsUpdate = true;
  }

  /** 附近還沒撿的小音符（小地圖用） */
  visible() {
    return this.list.filter((n) => n.wait <= 0);
  }
}
