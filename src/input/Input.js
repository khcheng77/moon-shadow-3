// 鍵盤＋手機搖桿＋按鈕。一律用 Pointer Events，以 pointerId 區分多點觸控。
const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run',
  Space: 'jump',
  KeyJ: 'note',
  KeyI: 'gun',
  KeyK: 'dash',
  KeyL: 'dodge',
  KeyU: 'ult',
  KeyO: 'mic',
};

export const BUTTONS = [
  { id: 'note', label: '♪' },
  { id: 'jump', label: '跳' },
  { id: 'gun', label: '槍' },
  { id: 'dash', label: '衝' },
  { id: 'dodge', label: '閃' },
  { id: 'ult', label: '安可' },
  { id: 'mic', label: '麥克風' },
];

export class Input {
  constructor(root) {
    this.touch = matchMedia('(pointer:coarse)').matches;
    this.down = {}; // 目前按住
    this.tap = {}; // 這一步之內按下過（快速點一下也不會漏掉）
    this.joy = { x: 0, y: 0, id: null };

    addEventListener('keydown', (e) => {
      const k = KEYMAP[e.code];
      if (k) {
        if (!e.repeat) this.tap[k] = true;
        this.down[k] = true;
        e.preventDefault();
      }
    });
    addEventListener('keyup', (e) => {
      const k = KEYMAP[e.code];
      if (k) this.down[k] = false;
    });
    addEventListener('blur', () => {
      this.down = {};
    });

    this.buildTouch(root);
  }

  buildTouch(root) {
    const pad = document.createElement('div');
    pad.className = 'touchpad';
    pad.innerHTML =
      '<div class="joy"><i></i></div>' +
      BUTTONS.map((b) => `<button class="tbtn t-${b.id}" data-k="${b.id}">${b.label}</button>`).join('');
    root.append(pad);
    this.pad = pad;

    const joy = pad.querySelector('.joy');
    const knob = joy.firstElementChild;
    const move = (e) => {
      if (e.pointerId !== this.joy.id) return;
      const r = joy.getBoundingClientRect();
      const rad = r.width * 0.42;
      let dx = (e.clientX - r.left - r.width / 2) / rad;
      let dy = (e.clientY - r.top - r.height / 2) / rad;
      const l = Math.hypot(dx, dy);
      if (l > 1) {
        dx /= l;
        dy /= l;
      }
      this.joy.x = dx;
      this.joy.y = dy;
      knob.style.transform = `translate(${dx * rad * 0.75}px,${dy * rad * 0.75}px)`;
    };
    const end = (e) => {
      if (e.pointerId !== this.joy.id) return;
      this.joy.id = null;
      this.joy.x = this.joy.y = 0;
      knob.style.transform = '';
    };
    joy.addEventListener('pointerdown', (e) => {
      this.joy.id = e.pointerId;
      joy.setPointerCapture(e.pointerId);
      move(e);
    });
    joy.addEventListener('pointermove', move);
    joy.addEventListener('pointerup', end);
    joy.addEventListener('pointercancel', end);

    pad.querySelectorAll('.tbtn').forEach((b) => {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        this.down[k] = true;
        this.tap[k] = true;
      });
      ['pointerup', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => (this.down[k] = false)));
    });
  }

  /** 移動方向（x 右正、z 下正），長度最多 1 */
  axis() {
    let x = (this.down.right ? 1 : 0) - (this.down.left ? 1 : 0) + this.joy.x;
    let z = (this.down.down ? 1 : 0) - (this.down.up ? 1 : 0) + this.joy.y;
    const l = Math.hypot(x, z);
    if (l > 1) {
      x /= l;
      z /= l;
    }
    return { x, z, len: Math.min(1, l) };
  }

  held(k) {
    return !!this.down[k];
  }

  /** 這一步剛按下 */
  pressed(k) {
    return !!this.tap[k];
  }

  /** 每個邏輯步結束時呼叫 */
  endStep() {
    this.tap = {};
  }

  stickRun(threshold) {
    return Math.hypot(this.joy.x, this.joy.y) > threshold;
  }

  setGunReady(on) {
    this.pad.querySelector('.t-gun')?.classList.toggle('dim', !on);
  }

  setUltReady(on) {
    this.pad.querySelector('.t-ult')?.classList.toggle('ready', on);
  }

  /** 超級麥克風按鈕：有存就顯示，並標出支數 */
  setMics(n) {
    const b = this.pad.querySelector('.t-mic');
    if (!b || b.dataset.n === String(n)) return;
    b.dataset.n = n;
    b.classList.toggle('ready', n > 0);
    b.textContent = n > 1 ? `麥克風×${n}` : '麥克風';
  }

  show(on) {
    this.pad.classList.toggle('on', on && this.touch);
  }
}
