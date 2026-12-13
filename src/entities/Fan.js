import { config } from '../config.js';
import { Enemy } from './Enemy.js';

// 粉絲意念：追著玩家跑。碰到玩家會把玩家推開、自己往後彈，不會黏在身上。
// 變異粉絲（喝了藥水）有綠光、比較硬、比較快，還會先閃一下再撲過來。
export class Fan extends Enemy {
  constructor(game, tex, x, z, mutant, mobs) {
    const C = config.fan, V = C.mutant;
    super(game, tex, config.atlas.fan, x, z, {
      size: mutant ? V.size : C.size,
      radius: C.radius,
      hp: Math.round((mutant ? V.hp : C.hp) * mobs.hp),
      speed: (mutant ? V.speed : C.speed) * mobs.speed,
      mutant, glow: V.glow, tint: V.tint,
      dmg: mobs.dmg,
      xp: mobs.xp * (mutant ? config.level.mutantXp : 1),
    });
    this.lungeCd = 1 + Math.random() * 2;
    this.lungeWarn = 0;
    this.lungeT = 0;
  }

  update(dt) {
    const C = config.fan, L = config.lunge;
    const g = this.game, p = g.player;
    if (this.dying) return this.updateDying(dt);
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz) || 1e-4;
    this.stun -= dt;
    this.act -= dt;
    this.lungeCd -= dt;

    if (this.stun > 0) {
      this.knockback(dt);
      if (this.lungeWarn > 0) this.sprite.mat.color.set(C.mutant.tint);
      this.lungeWarn = this.lungeT = 0;
    } else if (this.lungeWarn > 0) {
      // 撲擊前停一下、閃白光
      this.lungeWarn -= dt;
      this.sprite.mat.color.set(Math.floor(this.lungeWarn * 20) % 2 ? '#ffffff' : '#7dff6a');
      if (this.lungeWarn <= 0) {
        this.lungeT = L.time;
        this.ldx = dx / d;
        this.ldz = dz / d;
        this.sprite.mat.color.set(C.mutant.tint);
      }
    } else if (this.lungeT > 0) {
      this.lungeT -= dt;
      this.act = 0.1;
      this.x += this.ldx * L.speed * dt;
      this.z += this.ldz * L.speed * dt;
    } else if (this.mutant && this.lungeCd <= 0 && d > L.range[0] && d < L.range[1] && !p.dead) {
      this.lungeWarn = L.warn;
      this.lungeCd = L.cooldown;
    } else if (d > C.touch * 0.9 && d < C.chaseRange && !p.dead) {
      this.x += (dx / d) * this.speed * dt;
      this.z += (dz / d) * this.speed * dt;
    }
    g.world.col.resolve(this, C.radius);
    if (Math.abs(dx) > 0.2) this.face = Math.sign(dx);

    // 碰到玩家：推開玩家、自己往後彈
    if (d < C.touch && p.y < 1.2 && this.stun <= 0 && !p.dead) {
      if (p.dodgeT > 0) g.onPerfectDodge(this.x, this.z);
      else {
        p.damage(this.dmg);
        p.x = this.x + (dx / d) * C.pushPlayer;
        p.z = this.z + (dz / d) * C.pushPlayer;
        g.world.col.resolve(p, config.player.radius);
      }
      this.kbx = (-dx / d) * C.bounce;
      this.kbz = (-dz / d) * C.bounce;
      this.stun = C.hitStun;
      this.lungeT = 0;
    }
  }
}
