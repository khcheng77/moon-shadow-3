import { config } from '../config.js';
import { Fan } from '../entities/Fan.js';
import { Press } from '../entities/Press.js';

// 在玩家周圍（畫面外）補敵人。數量、變異比例、記者比例、血量、速度看地區（config.regions[].mobs）。
export const mobsAt = (world, x, z) => (world.regionAt(x, z) || config.regions[0]).mobs;

export class Spawner {
  constructor(game, tex) {
    this.game = game;
    this.tex = tex; // { fan, press }
    this.list = [];
    this.timer = 0;
  }

  update(dt) {
    const S = config.spawner;
    const g = this.game;
    const p = g.player;
    // 玩家進了頭目圈：附近的雜魚全部散掉，頭目戰是一對一
    const inZone = g.bosses.zoneAt(p.x, p.z);
    for (const e of this.list) {
      e.update(dt);
      if (!e.alive) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) > S.despawnDist) e.remove();
      else if (inZone) e.vanish();
      else this.keepOut(e);
    }
    this.list = this.list.filter((e) => !e.gone);

    this.timer -= dt;
    const alive = this.list.filter((e) => e.alive).length;
    const max = inZone || g.bosses.fighting() ? 0 : mobsAt(g.world, p.x, p.z).max;
    if (this.timer <= 0 && alive < max && !p.dead) {
      this.timer = S.interval;
      this.spawnNear(p);
    }
  }

  spawnNear(p) {
    const S = config.spawner;
    const col = this.game.world.col;
    for (let tries = 0; tries < 8; tries++) {
      const a = Math.random() * Math.PI * 2;
      const d = S.minDist + Math.random() * (S.maxDist - S.minDist);
      const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      if (!col.inside(x, z, 1) || !col.free(x, z, 1) || this.game.bosses.zoneAt(x, z, 6)) continue;
      const mobs = mobsAt(this.game.world, x, z);
      if (!mobs.max) continue;
      this.spawn(x, z, Math.random() < mobs.mutant, mobs, Math.random() < mobs.press);
      return;
    }
  }

  spawn(x, z, mutant, mobs, press = false) {
    const e = press ? new Press(this.game, this.tex.press, x, z, mutant, mobs) : new Fan(this.game, this.tex.fan, x, z, mutant, mobs);
    this.list.push(e);
    return e;
  }

  /** 雜魚不能走進頭目圈：碰到邊界就被推回去 */
  keepOut(e) {
    const b = this.game.bosses.zoneAt(e.x, e.z);
    if (!b) return;
    const B = config.boss, r = B.arena + B.keepOut;
    const dx = e.x - b.home.x, dz = e.z - b.home.z, d = Math.hypot(dx, dz) || 1;
    e.x = b.home.x + (dx / d) * r;
    e.z = b.home.z + (dz / d) * r;
  }

  /** 全場安可、超級麥克風：半徑內的敵人全部倒下 */
  blast(x, z, r) {
    let n = 0;
    for (const e of this.list)
      if (e.alive && Math.hypot(e.x - x, e.z - z) < r) {
        e.kill();
        n++;
      }
    return n;
  }

  render(time, camQ) {
    for (const e of this.list) e.render(time, camQ);
  }

  clear() {
    for (const e of this.list) if (!e.gone) e.remove();
    this.list = [];
  }
}
