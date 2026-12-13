import { ALLY } from '../config.js';
import { INTRO } from '../game/story.js';

// 對話框與開場動畫（HTML 疊在畫面上）

/** 從圖集切出一格，做成頭像圖片 */
export function cropFrame(tex, sheet, index, flip = false) {
  const img = tex.image;
  const cw = img.width / sheet.cols, ch = img.height / sheet.rows;
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const g = c.getContext('2d');
  if (flip) {
    g.translate(cw, 0);
    g.scale(-1, 1);
  }
  g.drawImage(img, (index % sheet.cols) * cw, Math.floor(index / sheet.cols) * ch, cw, ch, 0, 0, cw, ch);
  return c.toDataURL('image/webp', 0.9);
}

export class Dialog {
  constructor(root, portraits) {
    this.portraits = portraits;
    const el = document.createElement('div');
    el.className = 'talk';
    el.innerHTML = '<img alt=""><div class="tbody"><b></b><p></p><span class="tnext">▼</span></div>';
    root.append(el);
    this.el = el;
    this.queue = [];
    this.timer = null;
    el.addEventListener('click', () => this.advance());
    addEventListener('keydown', (e) => {
      if (!this.open) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyJ') {
        e.preventDefault();
        this.advance();
      }
    });
  }

  speaker(k) {
    const [who, face] = k.split(':');
    if (who === 'mj') return ['Michael', this.portraits.mj];
    if (who === 'ally') return [ALLY, this.portraits['ally_' + (face || 'happy')]];
    return ['邪惡公司老闆', this.portraits.boss];
  }

  /** 播放一串台詞，播完呼叫 done */
  play(lines, done) {
    this.queue = lines.slice();
    this.done = done;
    this.open = true;
    this.next();
  }

  next() {
    const ln = this.queue.shift();
    if (!ln) {
      this.open = false;
      this.el.classList.remove('on');
      const d = this.done;
      this.done = null;
      d && d();
      return;
    }
    const [name, img] = this.speaker(ln[0]);
    this.full = ln[1];
    this.typing = true;
    this.el.querySelector('b').textContent = name;
    this.el.querySelector('img').src = img;
    const p = this.el.querySelector('p');
    p.textContent = '';
    this.el.classList.add('on');
    let i = 0;
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      p.textContent = this.full.slice(0, ++i);
      if (i >= this.full.length) {
        clearInterval(this.timer);
        this.typing = false;
      }
    }, 40);
  }

  advance() {
    if (!this.open) return;
    if (this.typing) {
      clearInterval(this.timer);
      this.el.querySelector('p').textContent = this.full;
      this.typing = false;
      return;
    }
    this.next();
  }
}

export class Intro {
  constructor(root, portraits, audio) {
    this.portraits = portraits;
    this.audio = audio;
    const el = document.createElement('div');
    el.className = 'intro';
    el.innerHTML = '<div class="iscene"></div><div class="itext"></div><button class="iskip">跳過 ▶▶</button>';
    root.append(el);
    this.el = el;
    el.addEventListener('click', (e) => {
      if (e.target.classList.contains('iskip')) return this.end();
      if (this.typing) this.finishTyping();
      else this.next();
    });
    addEventListener('keydown', (e) => {
      if (!this.playing) return;
      if (e.code === 'Escape') this.end();
      else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (this.typing) this.finishTyping();
        else this.next();
      }
    });
  }

  play(done) {
    this.done = done;
    this.playing = true;
    this.i = -1;
    this.el.classList.add('on');
    this.next();
  }

  html(scene) {
    const P = this.portraits;
    const flakes = (n) =>
      Array.from({ length: n }, () => `<i class="star" style="left:${Math.random() * 100}%;top:${Math.random() * 70}%;animation-delay:${-Math.random() * 3}s"></i>`).join('');
    const notes = (n) =>
      Array.from({ length: n }, (_, k) => `<span class="fly" style="left:${40 + Math.random() * 20}%;top:${45 + Math.random() * 10}%;--dx:${(Math.random() - 0.3) * 60}vw;--dy:${-20 - Math.random() * 30}vh;animation-delay:${k * 0.25}s">♪</span>`).join('');
    switch (scene) {
      case 'city':
        return flakes(60) + Array.from({ length: 12 }, (_, i) => `<div class="bld" style="left:${i * 8.5}%;height:${20 + Math.random() * 40}%"></div>`).join('') + '<div class="moon"></div>';
      case 'boss':
        return `<img class="ifig mid" src="${P.boss}" alt=""><div class="eyes"></div>`;
      case 'steal':
        return `<img class="ifig mid sleep" src="${P.mj_down}" alt="">${notes(10)}<div class="zz">Z z z</div>`;
      case 'potion':
        return `<img class="ifig left" src="${P.boss}" alt="">` + Array.from({ length: 5 }, (_, k) => `<div class="bottle" style="left:${50 + k * 8}%;animation-delay:${k * 0.2}s"></div>`).join('');
      case 'meet':
        return `<img class="ifig left" src="${P.mj}" alt=""><img class="ifig right" src="${P.ally_surprise}" alt="">`;
      case 'globe':
        return `<img class="ifig right small" src="${P.ally_happy}" alt=""><div class="globe">${['#7fb35a', '#c9b27a', '#b9c2cf', '#57486a', '#f2b8cf'].map((c, k) => `<i style="background:${c};left:${50 + Math.sin(k * 1.257) * 32}%;top:${50 - Math.cos(k * 1.257) * 32}%;animation-delay:${0.4 + k * 0.35}s"></i>`).join('')}</div>`;
      default:
        return `<div class="spot"></div><img class="ifig mid" src="${P.mj_win}" alt=""><div class="ititle">月影舞步 3<small>音樂之力</small></div>`;
    }
  }

  next() {
    clearTimeout(this.auto);
    this.i++;
    if (this.i >= INTRO.length) return this.end();
    const sc = INTRO[this.i];
    const s = this.el.querySelector('.iscene');
    s.style.background = sc.bg;
    s.innerHTML = this.html(sc.scene);
    this.full = sc.t;
    this.typing = true;
    const tx = this.el.querySelector('.itext');
    tx.textContent = '';
    let k = 0;
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      tx.textContent = this.full.slice(0, ++k);
      if (k % 2) this.audio.tone(880 + Math.random() * 200, 0.03, 'square', 0.03);
      if (k >= this.full.length) this.finishTyping();
    }, 75);
  }

  finishTyping() {
    clearInterval(this.timer);
    this.el.querySelector('.itext').textContent = this.full;
    this.typing = false;
    clearTimeout(this.auto);
    this.auto = setTimeout(() => this.playing && this.next(), 2600);
  }

  end() {
    clearInterval(this.timer);
    clearTimeout(this.auto);
    this.playing = false;
    this.el.classList.remove('on');
    this.el.querySelector('.iscene').innerHTML = '';
    const d = this.done;
    this.done = null;
    d && d();
  }
}
