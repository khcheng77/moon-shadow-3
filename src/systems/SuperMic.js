import * as THREE from 'three';
import { config } from '../config.js';
import { canvasTex } from '../utils/textures.js';

// 超級麥克風：隨機出現的清場武器。
// 出現方式：擊倒敵人時小機率掉落，另外每隔一段時間在玩家附近冒出一支。
// 撿到先存起來（最多 3 支），按下去：整個畫面的敵人全倒、敵人子彈消失、頭目扣一大截血。
export class SuperMic {
  constructor(game) {
    this.game = game;
    this.list = [];
    this.timer = this.nextTime();
    this.tex = canvasTex(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 10, 64, 64, 62);
      r.addColorStop(0, '#ffffffcc');
      r.addColorStop(1, '#ffffff00');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
      // 麥克風：彩虹網罩＋黑色握把
      const rb = g.createLinearGradient(40, 20, 88, 64);
      ['#ff4d6d', '#ffd166', '#7dff6a', '#4dd2ff', '#b06bff'].forEach((c, i) => rb.addColorStop(i / 4, c));
      g.fillStyle = rb;
      g.beginPath();
      g.arc(64, 44, 22, 0, 7);
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = '#222';
      g.beginPath();
      g.moveTo(54, 64);
      g.lineTo(74, 64);
      g.lineTo(69, 112);
      g.lineTo(59, 112);
      g.closePath();
      g.fill();
      g.strokeStyle = '#ffd166';
      g.stroke();
    });
    // 放出去時擴散的彩虹衝擊波
    this.wave = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 64),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    this.wave.rotation.x = -Math.PI / 2;
    this.wave.visible = false;
    game.scene.add(this.wave);
    this.waveT = 0;
  }

  nextTime() {
    const [a, b] = config.superMic.every;
    return a + Math.random() * (b - a);
  }

  /** 在 (x,z) 放一支 */
  drop(x, z) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }),
    );
    m.scale.setScalar(config.superMic.size);
    this.game.scene.add(m);
    this.list.push({ x, z, m, t: 0, life: config.superMic.life });
  }

  /** 擊倒敵人時呼叫：小機率掉落 */
  onKill(e) {
    if (Math.random() < config.superMic.dropChance && !this.game.bosses.zoneAt(e.x, e.z)) this.drop(e.x, e.z);
  }

  update(dt, camQ) {
    const g = this.game, p = g.player, C = config.superMic;
    // 定時在玩家附近冒出一支（頭目圈裡不出）
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = this.nextTime();
      for (let k = 0; k < 10; k++) {
        const a = Math.random() * Math.PI * 2, d = C.dist[0] + Math.random() * (C.dist[1] - C.dist[0]);
        const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        if (!g.world.col.inside(x, z, 1) || !g.world.col.free(x, z, 1) || g.bosses.zoneAt(x, z)) continue;
        this.drop(x, z);
        g.hud.say('超級麥克風出現了！', 2);
        break;
      }
    }
    for (const o of this.list) {
      o.t += dt;
      o.life -= dt;
      o.m.position.set(o.x, 1.2 + Math.sin(o.t * 3) * 0.2, o.z);
      o.m.quaternion.copy(camQ);
      o.m.rotateZ(Math.sin(o.t * 4) * 0.25);
      o.m.visible = o.life > 8 || Math.floor(o.t * 8) % 2 === 0; // 快消失時閃爍
      if (!p.dead && Math.hypot(p.x - o.x, p.z - o.z) < 1.2) {
        if (p.mics < C.max) {
          p.mics++;
          o.life = 0;
          g.audio.pick();
          g.fx.burst(o.x, 1.2, o.z, '#ffd166', 20);
          g.hud.say(`撿到超級麥克風！（${p.mics}/${C.max}）${g.input.touch ? '按「麥克風」' : '按 O '}清場`, 2.6);
        } else if (!o.warned) {
          o.warned = true;
          g.hud.say(`超級麥克風最多帶 ${C.max} 支`, 2);
        }
      }
      if (o.life <= 0) g.scene.remove(o.m);
    }
    this.list = this.list.filter((o) => o.life > 0);
  }

  /** 每幀：衝擊波動畫 */
  render(dt, p) {
    if (this.waveT <= 0) return;
    this.waveT -= dt;
    const k = 1 - this.waveT / 0.7;
    const r = config.superMic.radius * k;
    this.wave.visible = this.waveT > 0;
    this.wave.position.set(p.x, 0.2, p.z);
    this.wave.scale.setScalar(Math.max(0.1, r));
    this.wave.material.opacity = 1 - k;
    this.wave.material.color.setHSL(k, 1, 0.6);
  }

  /** 放出衝擊波（效果由 Game.superBlast 處理） */
  playWave() {
    this.waveT = 0.7;
    this.wave.visible = true;
  }

  clear() {
    for (const o of this.list) this.game.scene.remove(o.m);
    this.list = [];
  }
}
