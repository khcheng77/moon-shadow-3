// 音效全部即時合成（第一次點擊後才啟用），沿用第一、二代的音色
const SCALE = [523, 587, 659, 784, 880, 1047, 880, 784];

export class Audio {
  constructor() {
    this.ac = null;
    this.muted = false;
    this.noteI = 0;
    this.nextBeat = 0;
    this.beatN = 0;
    this.playing = false; // 只有遊戲進行中才打拍子
  }

  init() {
    if (this.ac) return;
    try {
      this.ac = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ac.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ac.destination);
      this.nextBeat = this.ac.currentTime + 0.1;
      setInterval(() => this.beat(), 50);
    } catch {
      this.ac = null;
    }
  }

  tone(f, d, type = 'square', v = 0.15, slide) {
    if (!this.ac || this.muted) return;
    const t = this.ac.currentTime;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + d + 0.02);
  }

  seq(freqs, gap, d, type, v) {
    freqs.forEach((f, i) => setTimeout(() => this.tone(f, d, type, v), i * gap));
  }

  shoot() { this.tone(SCALE[this.noteI++ % SCALE.length], 0.12, 'triangle', 0.18); }
  hit() { this.tone(220, 0.08, 'square', 0.1, 110); }
  kill() { this.tone(660, 0.15, 'triangle', 0.15, 1320); }
  hurt() { this.tone(300, 0.3, 'sawtooth', 0.15, 80); }
  jump() { this.tone(400, 0.12, 'sine', 0.12, 800); }
  dash() { this.tone(900, 0.15, 'sawtooth', 0.06, 200); }
  dodge() { this.tone(600, 0.1, 'sine', 0.08, 300); }
  gun() { this.tone(1400, 0.05, 'square', 0.12, 300); this.tone(160, 0.12, 'sawtooth', 0.2, 50); }
  empty() { this.tone(1800, 0.03, 'square', 0.06); }
  pick() { this.seq([784, 988, 1175, 1568], 50, 0.12, 'triangle', 0.14); }
  flash() { this.tone(1200, 0.06, 'square', 0.05, 2400); }
  drink() { this.tone(200, 0.6, 'sawtooth', 0.14, 600); setTimeout(() => this.tone(90, 0.6, 'square', 0.12, 40), 300); }
  ult() { this.seq([523, 659, 784, 1047, 1319], 70, 0.3, 'square', 0.1); }
  perfect() { this.seq([1047, 1319, 1568], 60, 0.15, 'triangle', 0.15); }
  levelUp() { this.seq([523, 659, 784, 1047, 784, 1047], 80, 0.18, 'triangle', 0.15); }
  boss() { this.tone(110, 0.5, 'sawtooth', 0.15, 55); }
  bigNote() { this.seq([784, 988, 1175, 1568, 1976], 90, 0.3, 'triangle', 0.16); }
  note() { this.tone(1568, 0.06, 'triangle', 0.07, 2093); }
  region() { this.seq([523, 659, 784, 1047], 90, 0.25, 'triangle', 0.12); }

  // 背景節拍：大鼓＋貝斯，112 BPM
  beat() {
    if (!this.ac) return;
    const spb = 60 / 112;
    while (this.nextBeat < this.ac.currentTime + 0.12) {
      const t = this.nextBeat;
      if (!this.muted && this.playing) {
        const o = this.ac.createOscillator();
        const g = this.ac.createGain();
        o.frequency.setValueAtTime(140, t);
        o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
        g.gain.setValueAtTime(this.beatN % 2 ? 0.12 : 0.25, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g);
        g.connect(this.master);
        o.start(t);
        o.stop(t + 0.2);
        const bass = [55, 55, 65, 49][Math.floor(this.beatN / 4) % 4];
        const b = this.ac.createOscillator();
        const bg = this.ac.createGain();
        b.type = 'triangle';
        b.frequency.value = bass * (this.beatN % 2 ? 2 : 1);
        bg.gain.setValueAtTime(0.08, t + spb / 2);
        bg.gain.exponentialRampToValueAtTime(0.001, t + spb * 0.95);
        b.connect(bg);
        bg.connect(this.master);
        b.start(t + spb / 2);
        b.stop(t + spb);
      }
      this.nextBeat += spb;
      this.beatN++;
    }
  }
}
