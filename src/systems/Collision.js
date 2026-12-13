// 圓形障礙物碰撞。地圖大、障礙物多，所以用網格分桶，只檢查附近的格子。
const CELL = 8;

export class Collision {
  constructor() {
    this.grid = new Map();
    this.bounds = []; // 可以走的範圍（圓形，玩家必須在其中一個裡面）
  }

  key(ix, iz) {
    return ix * 100003 + iz;
  }

  add(x, z, r) {
    const c = { x, z, r };
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
    const z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
    for (let ix = x0; ix <= x1; ix++)
      for (let iz = z0; iz <= z1; iz++) {
        const k = this.key(ix, iz);
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push(c);
      }
    return c;
  }

  /** 這個位置附近有沒有東西（放置物件時避免重疊） */
  free(x, z, r) {
    return !this.hit(x, z, r);
  }

  hit(x, z, r) {
    const ix = Math.floor(x / CELL), iz = Math.floor(z / CELL);
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const list = this.grid.get(this.key(ix + dx, iz + dz));
        if (!list) continue;
        for (const c of list) {
          if (c.r <= 0) continue; // 停用的障礙物（例如打開的結界）
          const ddx = x - c.x, ddz = z - c.z, m = c.r + r;
          if (ddx * ddx + ddz * ddz < m * m) return c;
        }
      }
    return null;
  }

  /** 把 obj（有 x、z）推出障礙物外，回傳有沒有撞到 */
  resolve(obj, r) {
    let hitAny = false;
    for (let i = 0; i < 3; i++) {
      const c = this.hit(obj.x, obj.z, r);
      if (!c) break;
      hitAny = true;
      const dx = obj.x - c.x, dz = obj.z - c.z;
      const d = Math.hypot(dx, dz) || 1e-4;
      const push = c.r + r - d;
      obj.x += (dx / d) * push;
      obj.z += (dz / d) * push;
    }
    this.keepInside(obj, r);
    return hitAny;
  }

  /** 可以走的範圍：在任何一個 bounds 圓裡面就好；都不在就拉回最近的那個 */
  keepInside(obj, r) {
    if (!this.bounds.length) return;
    let best = null, bestOut = Infinity;
    for (const b of this.bounds) {
      const d = Math.hypot(obj.x - b.x, obj.z - b.z);
      const out = d - (b.r - r);
      if (out <= 0) return;
      if (out < bestOut) {
        bestOut = out;
        best = { b, d };
      }
    }
    const { b, d } = best;
    const k = (b.r - r) / d;
    obj.x = b.x + (obj.x - b.x) * k;
    obj.z = b.z + (obj.z - b.z) * k;
  }

  inside(x, z, margin = 0) {
    return this.bounds.some((b) => Math.hypot(x - b.x, z - b.z) < b.r - margin);
  }
}
