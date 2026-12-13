import { config } from '../config.js';
import { canvasTex } from '../utils/textures.js';
import { glowQuad } from './Effects.js';

// 敵人的子彈：記者的閃光彈、變異藥水彈、頭目的彈幕。
// 飛在腰的高度：跳起來、後仰閃避都能躲掉；後仰閃避剛好躲過算「完美閃避」，加節奏值。
const texCache = {};
function shotTex(color) {
  if (!texCache[color])
    texCache[color] = canvasTex(48, 48, (g) => {
      const r = g.createRadialGradient(24, 24, 2, 24, 24, 23);
      r.addColorStop(0, '#fff');
      r.addColorStop(0.35, color);
      r.addColorStop(1, color + '00');
      g.fillStyle = r;
      g.fillRect(0, 0, 48, 48);
    });
  return texCache[color];
}

export class EnemyShots {
  constructor(game) {
    this.game = game;
    this.list = [];
  }

  /** 從 (x,z) 往 (dx,dz) 方向射出 */
  fire(x, z, dx, dz, speed, dmg, color = '#fff3a0', size) {
    const S = config.enemyShot;
    const l = Math.hypot(dx, dz) || 1;
    const m = glowQuad(this.game.scene, shotTex(color), size || S.size);
    this.list.push({ m, x, z, vx: (dx / l) * speed, vz: (dz / l) * speed, life: S.life, dmg, color, grazed: false });
  }

  /** 一圈子彈 */
  ring(x, z, n, speed, dmg, color, offset = 0) {
    for (let i = 0; i < n; i++) {
      const a = offset + (i / n) * Math.PI * 2;
      this.fire(x, z, Math.cos(a), Math.sin(a), speed, dmg, color);
    }
  }

  update(dt, camQ) {
    const S = config.enemyShot;
    const g = this.game, p = g.player;
    for (const s of this.list) {
      s.life -= dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.m.position.set(s.x, S.height, s.z);
      s.m.quaternion.copy(camQ);
      if (g.world.col.hit(s.x, s.z, 0.05)) s.life = 0;
      if (s.life <= 0 || p.dead) continue;
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d < S.hitRadius) {
        if (p.y > S.jumpClear) continue; // 跳過去了
        if (p.dodgeT > 0) {
          if (!s.grazed) {
            s.grazed = true;
            g.onPerfectDodge(s.x, s.z);
          }
          continue;
        }
        if (p.damage(s.dmg)) {
          g.fx.burst(s.x, S.height, s.z, s.color, 8);
          s.life = 0;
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
