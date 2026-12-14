import { config } from '../config.js';
import { fxTextures } from '../utils/textures.js';
import { glowQuad } from './Effects.js';

// 玩家的音符與子彈：朝面向的方向（八方向都可以）直線飛。
// 等級越高：飛得越遠、越大顆、命中範圍越大；音符還會一次射好幾發（扇形）。
export class Shots {
  constructor(game) {
    this.game = game;
    this.list = [];
  }

  fire(p, gun, st) {
    const S = gun ? config.player.gun : config.player.note;
    const tex = gun ? fxTextures().bullet : fxTextures().note;
    const n = gun ? 1 : st.spread;
    const base = Math.atan2(p.dirz, p.dirx);
    const each = (1 + (n - 1) * config.level.spreadDamage) / n; // 每發分到的傷害比例
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * config.level.spreadAngle;
      const dx = Math.cos(a), dz = Math.sin(a);
      const m = glowQuad(this.game.scene, tex, S.size * st.size);
      this.list.push({
        m,
        x: p.x + dx * 0.8,
        z: p.z + dz * 0.8,
        y: p.y + config.player.shotHeight,
        vx: dx * S.speed,
        vz: dz * S.speed,
        life: S.life * st.range,
        dmg: S.damage * st.dmg * each,
        hit: 0.4 * st.size,
        gun,
      });
    }
    if (gun) this.game.fx.burst(p.x + p.dirx, p.y + config.player.shotHeight, p.z + p.dirz, '#ffe27a', 4);
  }

  update(dt, camQ) {
    const g = this.game;
    for (const s of this.list) {
      s.life -= dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.m.position.set(s.x, s.y, s.z);
      s.m.quaternion.copy(camQ);
      if (g.world.col.hit(s.x, s.z, 0.1)) {
        s.life = 0;
        g.fx.burst(s.x, s.y, s.z, s.gun ? '#ffe27a' : '#9ff3ff', 4);
      }
      if (s.life <= 0) continue;
      for (const e of g.targets()) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - s.x, e.z - s.z) < s.hit + e.size * 0.2) {
          e.damage(s.dmg, s.vx, s.vz);
          g.fx.burst(s.x, s.y, s.z, s.gun ? '#ffe27a' : '#9ff3ff', 6);
          s.life = 0;
          break;
        }
      }
    }
    for (const s of this.list) if (s.life <= 0) g.scene.remove(s.m);
    this.list = this.list.filter((s) => s.life > 0);
  }

  clear() {
    for (const s of this.list) this.game.scene.remove(s.m);
    this.list = [];
  }
}
