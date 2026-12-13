import { config } from '../config.js';
import { fxTextures } from '../utils/textures.js';
import { glowQuad } from './Effects.js';

// 玩家的音符與子彈：朝面向的方向（八方向都可以）直線飛
export class Shots {
  constructor(game) {
    this.game = game;
    this.list = [];
  }

  fire(p, gun, mul = 1) {
    const S = gun ? config.player.gun : config.player.note;
    const tex = gun ? fxTextures().bullet : fxTextures().note;
    const m = glowQuad(this.game.scene, tex, S.size);
    this.list.push({
      m,
      x: p.x + p.dirx * 0.8,
      z: p.z + p.dirz * 0.8,
      y: p.y + config.player.shotHeight,
      vx: p.dirx * S.speed,
      vz: p.dirz * S.speed,
      life: S.life,
      dmg: S.damage * mul,
      gun,
    });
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
        if (Math.hypot(e.x - s.x, e.z - s.z) < 0.4 + e.size * 0.2) {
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
