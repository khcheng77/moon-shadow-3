import * as THREE from 'three';
import { config } from '../config.js';
import { Billboard } from './Billboard.js';

const M = config.mobFrame;

// 頭目：每區一隻，守在地區外側的競技場。最終魔王（老闆）在中央，血量剩一半會喝變異藥水。
// 招式輪流出：衝撞（地上先出紅圈）、一圈彈幕、瞄準連射、追擊。頭目戰是一對一，不叫手下。
export class Boss {
  constructor(game, def, home, tex, regionId) {
    const B = config.boss;
    this.game = game;
    this.def = def;
    this.regionId = regionId;
    this.final = !!def.final;
    this.home = home;
    this.size = this.final ? B.size * 1.3 : B.size;
    const sheet = def.kind === 'press' ? config.atlas.press : config.atlas.fan;
    this.sprite = new Billboard(tex, sheet, this.size, { glow: def.color, tint: def.tint });
    game.scene.add(this.sprite.root);
    Object.assign(this, {
      x: home.x, z: home.z, hp: def.hp, hpMax: def.hp,
      state: 'sleep', t: 0, face: -1, stun: 0, act: 0,
      step: 0, speedMul: 1, fireMul: 1, mutated: false, dying: 0, gone: false,
    });

    // 衝撞前地上的紅色警示圈
    this.warn = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1, 40),
      new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.warn.rotation.x = -Math.PI / 2;
    this.warn.visible = false;
    game.scene.add(this.warn);
  }

  get alive() {
    return !this.dying && !this.gone;
  }

  get fighting() {
    return this.alive && this.state !== 'sleep';
  }

  update(dt) {
    const B = config.boss, g = this.game, p = g.player;
    if (this.dying) {
      this.dying -= dt;
      if (this.dying <= 0) this.remove();
      return;
    }
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz) || 1e-4;
    const fromHome = Math.hypot(p.x - this.home.x, p.z - this.home.z);
    this.stun -= dt;
    this.act -= dt;
    if (Math.abs(dx) > 0.3 && this.state !== 'charge') this.face = Math.sign(dx);

    if (this.state === 'sleep') {
      // 玩家靠近就醒來
      if (fromHome < B.wake && !p.dead) this.wake();
      return;
    }
    // 玩家跑遠或倒下：回家、回滿血
    if (fromHome > B.leash || p.dead) {
      this.sleep();
      return;
    }

    this.t -= dt;
    const spd = B.speed * this.speedMul;
    switch (this.state) {
      case 'rest': // 慢慢逼近
        if (d > 3) this.move(dx / d, dz / d, spd * 0.6, dt);
        if (this.t <= 0) this.nextMove();
        break;
      case 'chase':
        if (d > 2) this.move(dx / d, dz / d, spd * 1.3, dt);
        if (this.t <= 0) this.rest();
        break;
      case 'warn': {
        this.warn.visible = true;
        const k = 1 - this.t / B.chargeWarn;
        this.warn.scale.setScalar(this.size * 0.5 * (0.6 + k * 0.6));
        this.warn.position.set(this.x, 0.05, this.z);
        if (this.t <= 0) {
          this.warn.visible = false;
          this.state = 'charge';
          this.t = B.chargeTime;
          this.cx = dx / d;
          this.cz = dz / d;
          g.audio.dash();
        }
        break;
      }
      case 'charge':
        this.act = 0.1;
        this.move(this.cx, this.cz, B.chargeSpeed * this.speedMul, dt);
        if (this.t <= 0) {
          this.state = 'dizzy';
          this.t = B.dizzy;
          g.hud.pop(this.x, this.z, '破綻！', '#ffd166', this.size + 0.5);
        }
        break;
      case 'dizzy': // 頭暈：站著不動，受到的傷害加倍
        if (this.t <= 0) this.rest();
        break;
      case 'drink':
        this.act = 0.2;
        if (this.t <= 0) {
          this.mutated = true;
          const D = B.drinkBoost;
          this.speedMul = D.speed;
          this.fireMul = D.fire;
          this.size *= D.scale;
          this.sprite.size = this.size;
          this.sprite.mesh.scale.set(this.size, this.size, 1);
          this.sprite.mat.color.set('#b6ff9a');
          g.onBossDrank(this);
          this.fireRing();
          this.fireVolley(4);
          this.rest();
        }
        break;
    }

    // 碰到玩家
    if (d < B.touch * (this.size / B.size) && p.y < 2 && !p.dead && this.state !== 'dizzy') {
      if (p.dodgeT > 0) g.onPerfectDodge(this.x, this.z);
      else if (p.damage(this.def.dmg)) {
        p.x = this.x + (dx / d) * B.pushPlayer * (this.size / B.size);
        p.z = this.z + (dz / d) * B.pushPlayer * (this.size / B.size);
        g.world.col.resolve(p, config.player.radius);
      }
    }
  }

  move(ux, uz, spd, dt) {
    const B = config.boss;
    this.x += ux * spd * dt;
    this.z += uz * spd * dt;
    // 不離開競技場
    const hx = this.x - this.home.x, hz = this.z - this.home.z, hd = Math.hypot(hx, hz);
    if (hd > B.arena) {
      this.x = this.home.x + (hx / hd) * B.arena;
      this.z = this.home.z + (hz / hd) * B.arena;
    }
    this.game.world.col.resolve(this, B.radius);
  }

  wake() {
    this.state = 'rest';
    this.t = 1.2;
    this.game.onBossWake(this);
  }

  sleep() {
    this.state = 'sleep';
    this.warn.visible = false;
    this.x = this.home.x;
    this.z = this.home.z;
    this.hp = this.hpMax;
    if (this.mutated) {
      // 最終魔王重來時恢復原狀
      this.mutated = false;
      this.speedMul = this.fireMul = 1;
      this.size = config.boss.size * 1.3;
      this.sprite.size = this.size;
      this.sprite.mesh.scale.set(this.size, this.size, 1);
      this.sprite.mat.color.set(this.def.tint);
    }
    this.game.onBossSleep(this);
  }

  rest() {
    const [a, b] = config.boss.restBetween;
    this.state = 'rest';
    this.t = (a + Math.random() * (b - a)) * this.fireMul;
  }

  nextMove() {
    const B = config.boss;
    const seq = ['warn', 'ring', 'chase', 'warn', 'volley', 'ring'];
    const m = seq[this.step++ % seq.length];
    if (m === 'warn') {
      this.state = 'warn';
      this.t = B.chargeWarn;
    } else if (m === 'chase') {
      this.state = 'chase';
      this.t = 1.6;
    } else if (m === 'ring') {
      this.fireRing();
      this.rest();
    } else {
      this.fireVolley(this.mutated ? 4 : 3);
      this.rest();
    }
  }

  /** 一圈彈幕：45 度頭目射斜線、斃勒頭目兩圈、其他照數量 */
  fireRing() {
    const g = this.game, def = this.def;
    const sp = config.press.shotSpeed * 0.9;
    const col = this.mutated ? '#7dff6a' : def.color;
    const n = def.shots + (this.mutated ? 6 : 0);
    this.act = 0.4;
    if (def.diagonal) {
      for (const off of [Math.PI / 4, 0]) setTimeout(() => this.alive && g.enemyShots.ring(this.x, this.z, 8, sp, def.dmg, col, off), off ? 0 : 450);
      for (const k of [-1, 1]) g.enemyShots.fire(this.x, this.z, k, -k, sp * 1.2, def.dmg, col);
    } else {
      const off = Math.random() * Math.PI;
      g.enemyShots.ring(this.x, this.z, n, sp, def.dmg, col, off);
      if (n >= 14 || this.final) setTimeout(() => this.alive && g.enemyShots.ring(this.x, this.z, n, sp, def.dmg, col, off + Math.PI / n), 500);
    }
    g.audio.flash();
  }

  /** 瞄準連射：朝玩家射扇形彈，連續幾波（每波重新瞄準） */
  fireVolley(waves) {
    const g = this.game, def = this.def;
    const col = this.mutated ? '#7dff6a' : def.color;
    const n = def.volley + (this.mutated ? 2 : 0);
    for (let w = 0; w < waves; w++)
      setTimeout(() => {
        if (!this.alive || this.state === 'sleep') return;
        const p = g.player;
        const base = Math.atan2(p.z - this.z, p.x - this.x);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.16;
          g.enemyShots.fire(this.x, this.z, Math.cos(a), Math.sin(a), config.press.shotSpeed * 1.1, def.dmg, col);
        }
        g.audio.flash();
      }, w * 380);
    this.act = 0.5;
  }

  damage(n) {
    if (!this.alive || this.state === 'sleep') {
      if (this.state === 'sleep') this.wake();
      if (!this.alive) return;
    }
    if (this.state === 'dizzy') n *= config.boss.dizzyMul;
    this.hp -= n;
    this.stun = 0.12;
    // 傷害數字：累積一小段時間再跳一次，避免太多
    this.dmgAcc = (this.dmgAcc || 0) + n;
    const now = performance.now();
    if (!this.dmgAt || now - this.dmgAt > 250) {
      this.dmgAt = now;
      this.game.hud.pop(this.x + (Math.random() - 0.5) * 2, this.z, `-${Math.round(this.dmgAcc)}`, this.state === 'dizzy' ? '#ffd166' : '#ffffff', this.size * 0.8);
      this.dmgAcc = 0;
    }
    this.game.audio.hit();
    this.game.onBossHit(this);
    if (this.final && !this.mutated && this.state !== 'drink' && this.hp <= this.hpMax * config.boss.drinkAt) {
      this.state = 'drink';
      this.t = 1.6;
      this.warn.visible = false;
      this.game.audio.drink();
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.dying = 1.5;
      this.warn.visible = false;
      this.sprite.mat.transparent = true;
      this.game.onBossDefeated(this);
    }
  }

  render(time, camQ) {
    const s = this.sprite;
    let f = Math.floor(time * 3) % 2 ? M.act : M.idle;
    if (this.dying) f = M.down;
    else if (this.stun > 0) f = M.hurt;
    else if (this.state === 'dizzy') f = M.hurt;
    else if (this.act > 0 || this.state === 'warn') f = M.act;
    s.frame(f);
    if (this.dying) s.mat.opacity = Math.max(0, this.dying / 1.5);
    s.face(this.face);
    s.root.position.set(this.x, 0, this.z);
    const hover = this.def.kind === 'press' ? 0.8 + Math.sin(time * 2) * 0.3 : Math.abs(Math.sin(time * 4)) * 0.15;
    s.mesh.position.y = this.dying ? 0 : hover;
    // 頭暈時左右搖晃
    s.mesh.position.x = this.state === 'dizzy' ? Math.sin(time * 18) * 0.15 : 0;
    s.setShadow(hover);
    s.mesh.visible = !(this.stun > 0 && Math.floor(time * 30) % 2);
    s.faceCamera(camQ);
  }

  remove() {
    this.gone = true;
    this.sprite.dispose();
    this.warn.removeFromParent();
  }
}
