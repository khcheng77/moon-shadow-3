import { config } from '../config.js';
import { Billboard } from './Billboard.js';

const M = config.mobFrame;

// 粉絲意念：追著玩家跑。碰到玩家會把玩家推開、自己往後彈，不會黏在身上。
// 變異粉絲（喝了藥水）有綠光、比較硬、比較快。
export class Fan {
  constructor(game, tex, x, z, mutant, mobs = { hp: 1, speed: 1 }) {
    const C = config.fan;
    const V = C.mutant;
    this.game = game;
    this.mutant = mutant;
    this.size = mutant ? V.size : C.size;
    this.sprite = new Billboard(tex, config.atlas.fan, this.size, mutant ? { glow: V.glow, tint: V.tint } : {});
    game.scene.add(this.sprite.root);
    Object.assign(this, {
      x, z,
      hp: Math.round((mutant ? V.hp : C.hp) * mobs.hp),
      speed: (mutant ? V.speed : C.speed) * mobs.speed,
      face: -1, stun: 0, kbx: 0, kbz: 0,
      dying: 0, gone: false,
      phase: Math.random() * 6,
    });
  }

  get alive() {
    return !this.dying && !this.gone;
  }

  update(dt) {
    const C = config.fan;
    const p = this.game.player;
    if (this.dying) {
      this.dying -= dt;
      if (this.dying <= 0) this.remove();
      return;
    }
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz) || 1e-4;
    this.stun -= dt;
    if (this.stun > 0) {
      this.x += this.kbx * dt;
      this.z += this.kbz * dt;
      this.kbx *= 0.9;
      this.kbz *= 0.9;
    } else if (d > C.touch * 0.9 && d < C.chaseRange && !p.dead) {
      this.x += (dx / d) * this.speed * dt;
      this.z += (dz / d) * this.speed * dt;
    }
    this.game.world.col.resolve(this, C.radius);
    if (Math.abs(dx) > 0.2) this.face = Math.sign(dx);

    // 碰到玩家：推開玩家、自己往後彈
    if (d < C.touch && p.y < 1.2 && this.stun <= 0 && !p.dead) {
      const hit = p.damage(1);
      if (hit || p.dodgeT <= 0) {
        p.x = this.x + (dx / d) * C.pushPlayer;
        p.z = this.z + (dz / d) * C.pushPlayer;
        this.game.world.col.resolve(p, config.player.radius);
      }
      this.kbx = (-dx / d) * C.bounce;
      this.kbz = (-dz / d) * C.bounce;
      this.stun = C.hitStun;
    }
  }

  /** 被打中 */
  damage(n, vx, vz) {
    if (!this.alive) return;
    this.hp -= n;
    this.stun = 0.25;
    this.kbx = vx * 0.15;
    this.kbz = vz * 0.15;
    if (this.hp <= 0) {
      this.dying = 1;
      this.sprite.mat.transparent = true;
      this.game.onKill(this);
    } else this.game.audio.hit();
  }

  render(time, camQ) {
    const s = this.sprite;
    if (this.dying) {
      s.frame(M.down);
      s.mat.opacity = Math.max(0, this.dying);
    } else s.frame(this.stun > 0 ? M.hurt : Math.floor(time * 4 + this.phase) % 2 ? M.act : M.idle);
    s.face(this.face);
    s.root.position.set(this.x, 0, this.z);
    s.mesh.position.y = this.dying ? 0 : Math.abs(Math.sin(time * 6 + this.phase)) * 0.08;
    s.faceCamera(camQ);
  }

  remove() {
    this.gone = true;
    this.sprite.dispose();
  }
}
