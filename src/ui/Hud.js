import * as THREE from 'three';
import { config } from '../config.js';

// 左上：生命、等級與經驗值、節奏值、大音符；右上：擊退數、子彈、按鈕；上方中間：頭目血條
export class Hud {
  constructor(root) {
    const el = document.createElement('div');
    el.className = 'hud';
    el.innerHTML = `
      <div class="hp">
        <div class="row"><b class="lv">Lv 1</b><div class="bar"><i></i></div><span class="hpn"></span></div>
        <div class="row"><span class="tag">EXP</span><div class="bar xp"><i></i></div></div>
        <div class="row"><span class="tag">節奏</span><div class="bar rh"><i></i></div><span class="stars"></span></div>
      </div>
      <div class="right"><span class="kills">擊退 0</span><span class="ammo"></span><span class="mics"></span>
        <button class="hbtn b-mute" aria-label="靜音">♪</button><button class="hbtn b-pause" aria-label="暫停">❚❚</button></div>
      <div class="boss"><div class="bn"></div><div class="bar"><i></i></div></div>
      <div class="region"><div class="rn"></div><div class="rl"></div></div>
      <div class="msg"></div>
      <div class="pops"></div>`;
    root.append(el);
    this.el = el;
    this.q = (s) => el.querySelector(s);
    this.msgT = 0;
    this.regionT = 0;
    this.v = new THREE.Vector3();
  }

  bind(game) {
    this.game = game;
  }

  update(dt) {
    const g = this.game, p = g.player, prog = g.prog, st = prog.stats();
    this.q('.lv').textContent = `Lv ${prog.level}`;
    this.q('.bar i').style.width = `${(p.hp / st.hpMax) * 100}%`;
    this.q('.hpn').textContent = `${Math.ceil(p.hp)}/${st.hpMax}`;
    this.q('.xp i').style.width = prog.level >= config.level.max ? '100%' : `${(prog.xp / prog.need()) * 100}%`;
    const rh = this.q('.rh');
    rh.firstElementChild.style.width = `${p.rhythm}%`;
    rh.classList.toggle('full', p.rhythm >= config.rhythm.max);
    this.q('.stars').textContent = config.regions.map((r) => (prog.notes.includes(r.id) ? '♫' : '·')).join('');
    this.q('.kills').textContent = `擊退 ${prog.kills}`;
    this.q('.ammo').textContent = p.gotGun ? `子彈 ${p.ammo}` : '';
    this.q('.mics').textContent = p.mics ? `🎤×${p.mics}` : '';
    const b = g.bosses.active();
    this.q('.boss').classList.toggle('on', !!b);
    if (b) {
      this.q('.bn').textContent = b.def.name + (b.mutated ? '（變異）' : '');
      this.q('.boss i').style.width = `${(b.hp / b.hpMax) * 100}%`;
    }
    if (this.msgT > 0 && (this.msgT -= dt) <= 0) this.q('.msg').classList.remove('on');
    if (this.regionT > 0 && (this.regionT -= dt) <= 0) this.q('.region').classList.remove('on');
  }

  say(text, t = 2.2) {
    const m = this.q('.msg');
    m.textContent = text;
    m.classList.add('on');
    this.msgT = t;
  }

  region(name, sub) {
    this.q('.rn').textContent = name;
    this.q('.rl').textContent = sub || '';
    this.q('.region').classList.add('on');
    this.regionT = 3;
  }

  /** 在世界座標的位置冒出一行字 */
  pop(x, z, text, color = '#fff', y = 2.6) {
    const cam = this.game.camera.cam;
    this.v.set(x, y, z).project(cam);
    if (this.v.z > 1) return;
    const d = document.createElement('div');
    d.className = 'pop';
    d.textContent = text;
    d.style.color = color;
    d.style.left = `${(this.v.x * 0.5 + 0.5) * innerWidth}px`;
    d.style.top = `${(-this.v.y * 0.5 + 0.5) * innerHeight}px`;
    this.q('.pops').append(d);
    setTimeout(() => d.remove(), 900);
  }

  show(on) {
    this.el.classList.toggle('on', on);
  }
}
