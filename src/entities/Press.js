import { config } from '../config.js';
import { Enemy } from './Enemy.js';

// 記者意念：飄在空中，跟玩家保持距離繞圈，定時射閃光彈。
// 變異記者一次射三發綠色藥水彈。
export class Press extends Enemy {
  constructor(game, tex, x, z, mutant, mobs) {
    const C = config.press, V = C.mutant;
    super(game, tex, config.atlas.press, x, z, {
      size: mutant ? V.size : C.size,
      radius: C.radius,
      hp: Math.round((mutant ? V.hp : C.hp) * mobs.hp),
      speed: (mutant ? V.speed : C.speed) * mobs.speed,
      mutant, glow: V.glow, tint: V.tint,
      dmg: mobs.dmg,
      xp: mobs.xp * config.level.pressXp * (mutant ? config.level.mutantXp : 1),
    });
    this.lift = C.hover;
    this.fireT = 1 + Math.random() * C.fireEvery;
    this.orbit = Math.random() < 0.5 ? 1 : -1;
  }

  update(dt) {
    const C = config.press;
    const g = this.game, p = g.player;
    if (this.dying) return this.updateDying(dt);
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz) || 1e-4;
    this.stun -= dt;
    this.act -= dt;
    if (this.stun > 0) this.knockback(dt);
    else if (!p.dead) {
      // 太遠就靠近、太近就退開，距離剛好就繞圈
      const [near, far] = C.keepDist;
      const radial = d > far ? 1 : d < near ? -1 : 0;
      const ux = dx / d, uz = dz / d;
      const vx = ux * radial + -uz * this.orbit * 0.6;
      const vz = uz * radial + ux * this.orbit * 0.6;
      this.x += vx * this.speed * dt;
      this.z += vz * this.speed * dt;
      this.fireT -= dt;
      if (this.fireT <= 0 && d < far + 4) {
        this.fireT = C.fireEvery * (0.8 + Math.random() * 0.4);
        this.act = 0.35;
        const sp = C.shotSpeed;
        if (this.mutant) {
          for (const k of [-1, 0, 1]) {
            const a = Math.atan2(dz, dx) + k * C.spread;
            g.enemyShots.fire(this.x, this.z, Math.cos(a), Math.sin(a), sp, this.dmg, '#7dff6a');
          }
        } else g.enemyShots.fire(this.x, this.z, dx, dz, sp, this.dmg, '#fff3a0');
        g.audio.flash();
      }
    }
    g.world.col.resolve(this, C.radius);
    if (Math.abs(dx) > 0.2) this.face = Math.sign(dx);
  }

  bob(time) {
    return Math.sin(time * 2.4 + this.phase) * 0.25;
  }
}
