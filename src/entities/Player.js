import { config } from '../config.js';
import { Billboard } from './Billboard.js';

const F = config.heroFrame;

export class Player {
  constructor(game, atlas, spawn) {
    this.game = game;
    const P = config.player;
    this.sprite = new Billboard(atlas, config.atlas.hero, P.size);
    game.scene.add(this.sprite.root);
    // 衝刺殘影：三張共用同一張圖集的紙片
    this.afters = Array.from({ length: 4 }, () => {
      const b = new Billboard(atlas, config.atlas.hero, P.size);
      b.shadow.visible = false;
      b.mat.transparent = true;
      b.mat.color.set('#9ff3ff');
      b.root.visible = false;
      game.scene.add(b.root);
      return { b, t: 0 };
    });
    this.reset(spawn);
  }

  reset(spawn) {
    Object.assign(this, {
      x: spawn.x, z: spawn.z, y: 0, vy: 0,
      face: 1, dirx: 1, dirz: 0,
      hp: config.player.hp,
      rhythm: 0,
      mics: this.mics || 0, // 超級麥克風（倒下重來也保留）
      inv: 0, hurt: 0, atkPose: 0,
      noteCd: 0, gunCd: 0,
      dashT: 0, dashCd: 0, dodgeT: 0, dodgeCd: 0, afterT: 0,
      ammo: 0, gotGun: false,
      moving: false, running: false, dead: false,
    });
  }

  get grounded() {
    return this.y <= 0;
  }

  update(dt, input) {
    const P = config.player;
    const g = this.game;
    this.inv -= dt; this.hurt -= dt; this.atkPose -= dt;
    this.noteCd -= dt; this.gunCd -= dt; this.dashCd -= dt; this.dodgeCd -= dt;

    if (this.dead) {
      this.vy -= P.gravity * dt;
      this.y = Math.max(0, this.y + this.vy * dt);
      return;
    }

    const st = g.prog.stats();
    const ax = input.axis();
    this.moving = ax.len > 0.1;
    if (this.moving) {
      this.dirx = ax.x / ax.len;
      this.dirz = ax.z / ax.len;
      if (Math.abs(ax.x) > 0.15) this.face = Math.sign(ax.x);
    }
    this.running = input.held('run') || input.stickRun(P.runStick);

    // 衝刺：朝目前方向高速移動一小段
    if (input.pressed('dash') && this.dashCd <= 0 && this.hurt <= 0) {
      this.dashT = P.dash.time;
      this.dashCd = P.dash.cooldown;
      this.dodgeT = 0;
      g.audio.dash();
    }
    // 後仰閃避：原地後仰，這段時間不會被打到
    if (input.pressed('dodge') && this.grounded && this.dodgeCd <= 0 && this.dashT <= 0) {
      this.dodgeT = P.dodge.time;
      this.dodgeCd = P.dodge.cooldown;
      g.audio.dodge();
    }

    if (this.dashT > 0) {
      this.dashT -= dt;
      this.x += this.dirx * P.dash.speed * dt;
      this.z += this.dirz * P.dash.speed * dt;
      this.afterT -= dt;
      if (this.afterT <= 0) {
        this.afterT = 0.04;
        const a = this.afters.find((a) => a.t <= 0);
        if (a) {
          a.t = 0.25;
          a.b.root.position.set(this.x, 0, this.z);
          a.b.mesh.position.y = this.y;
          a.b.frame(F.dash);
          a.b.face(this.face);
          a.b.root.visible = true;
        }
      }
    } else if (this.dodgeT > 0) {
      this.dodgeT -= dt;
    } else if (this.hurt <= 0 && this.moving) {
      const spd = (this.running ? P.run : P.walk) * ax.len * st.speed;
      this.x += this.dirx * spd * dt;
      this.z += this.dirz * spd * dt;
    }
    g.world.col.resolve(this, P.radius);

    // 跳躍
    if (input.pressed('jump') && this.grounded && this.dodgeT <= 0) {
      this.vy = P.jump;
      g.audio.jump();
    }
    if (this.dashT <= 0) this.vy -= P.gravity * dt;
    this.y = Math.max(0, this.y + this.vy * dt);
    if (this.y <= 0) this.vy = 0;

    // 攻擊：音符（按住連發）與手槍（一次一發）並存
    const busy = this.hurt > 0 || this.dodgeT > 0;
    if (input.held('note') && this.noteCd <= 0 && !busy) {
      this.noteCd = P.note.cooldown / st.rate;
      this.atkPose = 0.18;
      g.shots.fire(this, false, st);
      g.audio.shoot();
    }
    if (input.pressed('gun') && this.gunCd <= 0 && !busy) {
      if (this.ammo > 0) {
        this.ammo--;
        this.gunCd = P.gun.cooldown;
        this.atkPose = 0.14;
        g.shots.fire(this, true, st);
        g.audio.gun();
        g.shake(0.05);
      } else {
        g.audio.empty();
        g.hud.say(this.gotGun ? '沒子彈了！再找發光物體' : '先碰到發光物體才有槍');
        this.gunCd = 0.4;
      }
    }
    if (input.pressed('ult') && this.rhythm >= config.rhythm.max && !busy) g.encore();
    if (input.pressed('mic') && !busy) {
      if (this.mics > 0) g.superBlast();
      else g.hud.say('還沒有超級麥克風');
    }
  }

  /** 被敵人碰到：扣血、無敵一段時間 */
  damage(n = 1) {
    if (this.inv > 0 || this.dead || this.dodgeT > 0) return false;
    this.hp -= n;
    this.inv = config.player.invincible;
    this.hurt = config.player.hurtTime;
    this.dashT = 0;
    this.game.audio.hurt();
    this.game.shake(0.25);
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.game.onPlayerDown();
    }
    return true;
  }

  render(time, dt, camQ) {
    const s = this.sprite;
    let f = F.idle;
    if (this.dead) f = F.down;
    else if (this.hurt > 0) f = F.hurt;
    else if (this.dashT > 0) f = F.dash;
    else if (this.dodgeT > 0) f = F.dodge;
    else if (this.atkPose > 0) f = F.attack;
    else if (!this.grounded) f = F.jump;
    else if (this.moving) f = this.running ? F.run : F.walk;
    s.frame(f);
    s.face(this.face);
    let bob = 0;
    if (f === F.walk || f === F.idle) bob = Math.sin(time * (f === F.walk ? 12 : 4)) * 0.05;
    if (f === F.run) bob = Math.abs(Math.sin(time * 14)) * 0.07;
    s.root.position.set(this.x, 0, this.z);
    s.mesh.position.y = this.y + bob;
    s.setShadow(this.y);
    s.mesh.visible = !(this.inv > 0 && !this.dead && Math.floor(time * 20) % 2);
    s.faceCamera(camQ);
    for (const a of this.afters) {
      if (a.t <= 0) continue;
      a.t -= dt;
      a.b.mat.opacity = Math.max(0, a.t * 2.4);
      a.b.faceCamera(camQ);
      if (a.t <= 0) a.b.root.visible = false;
    }
  }
}
