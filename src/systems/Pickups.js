import { config } from '../config.js';
import { fxTextures } from '../utils/textures.js';
import { glowQuad } from './Effects.js';

// 神奇發光物體：碰到就拿到靈魂手槍，每個 +15 發。被撿走後過一陣子在原地重新出現。
export class Pickups {
  constructor(game, spots) {
    this.game = game;
    this.list = spots.map((p) => ({ ...p, m: null, t: Math.random() * 6, wait: 0 }));
    for (const o of this.list) this.show(o);
  }

  show(o) {
    o.m = glowQuad(this.game.scene, fxTextures().orb, config.pickup.size);
  }

  update(dt, camQ) {
    const g = this.game;
    const p = g.player;
    const C = config.pickup;
    for (const o of this.list) {
      if (!o.m) {
        o.wait -= dt;
        if (o.wait <= 0) this.show(o);
        continue;
      }
      o.t += dt;
      o.m.position.set(o.x, 1 + Math.sin(o.t * 3) * 0.2, o.z);
      o.m.quaternion.copy(camQ);
      const sc = C.size * (1 + Math.sin(o.t * 6) * 0.08);
      o.m.scale.set(sc, sc, 1);
      if (!p.dead && Math.hypot(p.x - o.x, p.z - o.z) < C.radius && p.y < 2) {
        g.scene.remove(o.m);
        o.m = null;
        o.wait = C.respawn;
        const G = config.player.gun;
        const first = !p.gotGun;
        p.gotGun = true;
        p.ammo = Math.min(G.maxAmmo, p.ammo + G.perPickup);
        g.audio.pick();
        g.fx.burst(o.x, 1, o.z, '#ffe27a', 18);
        g.hud.say(first ? `獲得靈魂手槍！${g.input.touch ? '按「槍」' : '按 I'}開火` : `子彈 +${G.perPickup}`);
      }
    }
  }

  /** 最近的發光物體（給指向箭頭用） */
  nearest(x, z) {
    let best = null, bd = Infinity;
    for (const o of this.list) {
      if (!o.m) continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    return best;
  }
}
