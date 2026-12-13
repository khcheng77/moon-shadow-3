import { config } from '../config.js';
import { Fan } from '../entities/Fan.js';

// 在玩家周圍（畫面外）補粉絲。變異比例看地區（第 1 階段只有草原）。
const MUTANT_RATE = { grass: 0.2, lean: 0.3, silver: 0.3, horror: 0.4, ballad: 0.5 };

export class Spawner {
  constructor(game, fanTex) {
    this.game = game;
    this.fanTex = fanTex;
    this.list = [];
    this.timer = 0;
  }

  update(dt) {
    const S = config.spawner;
    const g = this.game;
    const p = g.player;
    for (const e of this.list) {
      e.update(dt);
      if (e.alive && Math.hypot(e.x - p.x, e.z - p.z) > S.despawnDist) e.remove();
    }
    this.list = this.list.filter((e) => !e.gone);

    this.timer -= dt;
    const alive = this.list.filter((e) => e.alive).length;
    if (this.timer <= 0 && alive < S.maxAlive && !p.dead) {
      this.timer = S.interval;
      this.spawnNear(p);
    }
  }

  spawnNear(p) {
    const S = config.spawner;
    const col = this.game.world.col;
    for (let tries = 0; tries < 8; tries++) {
      const a = Math.random() * Math.PI * 2;
      const d = S.minDist + Math.random() * (S.maxDist - S.minDist);
      const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      if (!col.inside(x, z, 1) || !col.free(x, z, 1)) continue;
      const region = this.game.world.regionAt(x, z);
      const mut = Math.random() < (MUTANT_RATE[region?.id] ?? 0.2);
      this.list.push(new Fan(this.game, this.fanTex, x, z, mut));
      return;
    }
  }

  render(time, camQ) {
    for (const e of this.list) e.render(time, camQ);
  }

  clear() {
    for (const e of this.list) e.remove();
    this.list = [];
  }
}
