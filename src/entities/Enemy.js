import { config } from '../config.js';
import { Billboard } from './Billboard.js';

const M = config.mobFrame;

// 一般敵人的共同部分：紙片、受傷後退、倒地淡出、經驗值
export class Enemy {
  constructor(game, tex, sheet, x, z, { size, hp, speed, mutant, glow, tint, dmg, xp, radius }) {
    this.game = game;
    this.mutant = mutant;
    this.size = size;
    this.radius = radius;
    this.sprite = new Billboard(tex, sheet, size, mutant ? { glow, tint } : {});
    game.scene.add(this.sprite.root);
    Object.assign(this, {
      x, z, hp, hpMax: hp, speed, dmg, xp,
      face: -1, stun: 0, kbx: 0, kbz: 0,
      dying: 0, gone: false, act: 0,
      phase: Math.random() * 6,
      lift: 0, // 紙片離地高度（記者飄在空中）
    });
  }

  get alive() {
    return !this.dying && !this.gone;
  }

  /** 受傷後退（stun 期間由這裡移動） */
  knockback(dt) {
    this.x += this.kbx * dt;
    this.z += this.kbz * dt;
    this.kbx *= 0.9;
    this.kbz *= 0.9;
  }

  damage(n, vx = 0, vz = 0) {
    if (!this.alive) return;
    this.hp -= n;
    this.stun = Math.max(this.stun, 0.25);
    this.kbx = vx * 0.15;
    this.kbz = vz * 0.15;
    if (this.hp <= 0) this.kill();
    else this.game.audio.hit();
  }

  kill() {
    if (!this.alive) return;
    this.dying = 1;
    this.sprite.mat.transparent = true;
    this.game.onKill(this);
  }

  updateDying(dt) {
    this.dying -= dt;
    this.lift = Math.max(0, this.lift - dt * 6);
    if (this.dying <= 0) this.remove();
  }

  frameNow(time) {
    if (this.dying) return M.down;
    if (this.stun > 0) return M.hurt;
    if (this.act > 0) return M.act;
    return Math.floor(time * 4 + this.phase) % 2 ? M.act : M.idle;
  }

  render(time, camQ) {
    const s = this.sprite;
    s.frame(this.frameNow(time));
    if (this.dying) s.mat.opacity = Math.max(0, this.dying);
    s.face(this.face);
    s.root.position.set(this.x, 0, this.z);
    s.mesh.position.y = this.lift + (this.dying ? 0 : this.bob(time));
    s.setShadow(this.lift);
    s.faceCamera(camQ);
  }

  bob(time) {
    return Math.abs(Math.sin(time * 6 + this.phase)) * 0.08;
  }

  /** 不給經驗值，冒一陣煙消失（進頭目圈時清場用） */
  vanish() {
    if (!this.alive) return;
    this.game.fx.burst(this.x, 1 + this.lift, this.z, '#c8c8d8', 8);
    this.dying = 0.4;
    this.sprite.mat.transparent = true;
  }

  remove() {
    this.gone = true;
    this.sprite.dispose();
  }
}
