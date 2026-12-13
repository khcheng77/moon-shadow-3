import { config } from '../config.js';

// 左上：生命；右上：擊退數、子彈、暫停；中間：地區名稱與提示
export class Hud {
  constructor(root) {
    const el = document.createElement('div');
    el.className = 'hud';
    el.innerHTML = `
      <div class="hp"><b>月影</b><div class="bar"><i></i></div><span class="hpn"></span></div>
      <div class="right"><span class="kills">擊退 0</span><span class="ammo"></span>
        <button class="hbtn b-mute" aria-label="靜音">♪</button><button class="hbtn b-pause" aria-label="暫停">❚❚</button></div>
      <div class="region"><div class="rn"></div><div class="rl"></div></div>
      <div class="msg"></div>`;
    root.append(el);
    this.el = el;
    this.q = (s) => el.querySelector(s);
    this.msgT = 0;
    this.regionT = 0;
  }

  update(dt, p, kills) {
    const max = config.player.hp;
    this.q('.bar i').style.width = `${(p.hp / max) * 100}%`;
    this.q('.hpn').textContent = `${p.hp}/${max}`;
    this.q('.kills').textContent = `擊退 ${kills}`;
    this.q('.ammo').textContent = p.gotGun ? `子彈 ${p.ammo}` : '';
    if (this.msgT > 0 && (this.msgT -= dt) <= 0) this.q('.msg').classList.remove('on');
    if (this.regionT > 0 && (this.regionT -= dt) <= 0) this.q('.region').classList.remove('on');
  }

  say(text, t = 2.2) {
    const m = this.q('.msg');
    m.textContent = text;
    m.classList.add('on');
    this.msgT = t;
  }

  region(name, level) {
    this.q('.rn').textContent = name;
    this.q('.rl').textContent = level ? `建議等級 Lv${level}` : '';
    this.q('.region').classList.add('on');
    this.regionT = 3;
  }

  show(on) {
    this.el.classList.toggle('on', on);
  }
}
