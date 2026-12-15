import { config } from '../config.js';

// 等級、經驗值、能力值，以及存檔
export class Progression {
  constructor(game) {
    this.game = game;
    this.reset();
  }

  reset() {
    this.level = 1;
    this.xp = 0;
    this.notes = []; // 拿到的大音符（地區 id）
    this.bosses = []; // 打倒的頭目（地區 id）
    this.kills = 0;
    this.playTime = 0;
    this.seen = {}; // 看過的劇情
    this.finalDone = false;
    this.respawnAt = {}; // 頭目 id → 遊玩時間到幾秒時復活
  }

  /** 升到下一級要多少經驗值 */
  need(lv = this.level) {
    const L = config.level;
    return L.xpBase + lv * L.xpPerLevel;
  }

  /** 目前等級的能力值 */
  stats() {
    const L = config.level, P = config.player, n = this.level - 1;
    let spread = 1;
    for (const s of L.spread) if (this.level >= s.lv) spread = s.n;
    return {
      hpMax: P.hp + n * L.hpPer,
      dmg: 1 + n * L.dmgPer,
      speed: 1 + n * L.speedPer,
      rate: 1 + n * L.ratePer,
      range: 1 + n * L.rangePer,
      size: 1 + n * L.sizePer,
      spread,
    };
  }

  gain(amount, x, z) {
    if (this.level >= config.level.max || amount <= 0) return;
    this.xp += amount;
    const g = this.game;
    if (x !== undefined) g.hud.pop(x, z, `+${Math.round(amount)} EXP`, '#bff6ff');
    let up = false;
    while (this.level < config.level.max && this.xp >= this.need()) {
      this.xp -= this.need();
      this.level++;
      up = true;
    }
    if (this.level >= config.level.max) this.xp = 0;
    if (up) {
      const p = g.player;
      const st = this.stats();
      p.hp = Math.min(st.hpMax, p.hp + Math.ceil(st.hpMax * config.level.healOnLevel));
      g.onLevelUp(this.level);
    }
  }

  /* ---------- 存檔 ---------- */
  save() {
    const p = this.game.player;
    const data = {
      v: 1,
      level: this.level, xp: this.xp,
      notes: this.notes, bosses: this.bosses, kills: this.kills,
      playTime: Math.round(this.playTime), seen: this.seen, finalDone: this.finalDone, respawnAt: this.respawnAt,
      hp: p.hp, ammo: p.ammo, gotGun: p.gotGun, mics: p.mics,
      x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10,
    };
    try {
      localStorage.setItem(config.save.key, JSON.stringify(data));
    } catch {
      /* 無痕模式等情況存不了，就不存 */
    }
  }

  static load() {
    try {
      const d = JSON.parse(localStorage.getItem(config.save.key) || 'null');
      return d && d.v === 1 ? d : null;
    } catch {
      return null;
    }
  }

  static clear() {
    try {
      localStorage.removeItem(config.save.key);
    } catch {
      /* 略過 */
    }
  }

  apply(d) {
    Object.assign(this, {
      level: d.level, xp: d.xp, notes: d.notes || [], bosses: d.bosses || [],
      kills: d.kills || 0, playTime: d.playTime || 0, seen: d.seen || {}, finalDone: !!d.finalDone,
      respawnAt: d.respawnAt || {},
    });
  }
}
