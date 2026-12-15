import * as THREE from 'three';
import { config } from '../config.js';
import { Boss } from '../entities/Boss.js';
import { canvasTex } from '../utils/textures.js';

const deg = Math.PI / 180;

/** 頭目的家：地區中心再往外（遠離地圖中心）40 公尺 */
export function bossHome(region, world) {
  const c = world.centers[region.id];
  const a = region.angle * deg;
  return { x: c.x + Math.sin(a) * 40, z: c.z + Math.cos(a) * 40 };
}

// 管理五區頭目、掉落的大音符與中央的最終魔王
export class Bosses {
  constructor(game, tex) {
    this.game = game;
    this.tex = tex; // { fan, press }
    this.list = [];
    this.notes = []; // 地上還沒撿的大音符
    this.noteTex = canvasTex(128, 128, (g) => {
      g.shadowColor = '#ffe27a';
      g.shadowBlur = 24;
      g.fillStyle = '#fff6c0';
      g.font = 'bold 100px serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('♫', 64, 68);
    });
    for (const r of config.regions) this.buildArena(r);
  }

  /** 競技場：地上一圈地區顏色的石環 */
  buildArena(r) {
    const h = bossHome(r, this.game.world);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(config.boss.arena - 0.6, config.boss.arena, 72),
      new THREE.MeshBasicMaterial({ color: r.boss.color, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(h.x, 0.03, h.z);
    this.game.scene.add(ring);
  }

  /** 依存檔建立頭目（沒打倒過的、或復活時間到了的）與還沒撿的大音符 */
  setup(prog) {
    this.clear();
    this.prog = prog;
    for (const r of config.regions) {
      const h = bossHome(r, this.game.world);
      if (!prog.notes.includes(r.id) && prog.bosses.includes(r.id)) this.dropNote(r.id, h.x, h.z);
      if (!prog.bosses.includes(r.id) || this.due(r.id)) this.spawnBoss(r.id);
    }
    if (prog.notes.length >= config.center.notesNeeded) {
      this.game.world.openBarrier();
      if (!prog.finalDone || this.due('center')) this.spawnBoss('center');
    }
  }

  openCenter() {
    this.game.world.openBarrier();
    if (!this.list.some((b) => b.final)) this.spawnBoss('center');
  }

  /** 復活時間到了嗎（沒排復活就是 false） */
  due(id) {
    const at = this.prog?.respawnAt[id];
    return at !== undefined && this.prog.playTime >= at;
  }

  spawnBoss(id) {
    if (this.list.some((b) => b.regionId === id && b.alive)) return null;
    if (this.prog) delete this.prog.respawnAt[id];
    if (id === 'center') {
      const b = new Boss(this.game, config.center.boss, { x: 0, z: 0 }, this.tex.press, 'center');
      this.list.push(b);
      return b;
    }
    const r = config.regions.find((q) => q.id === id);
    const b = new Boss(this.game, r.boss, bossHome(r, this.game.world), this.tex[r.boss.kind], r.id);
    this.list.push(b);
    return b;
  }

  /** 打倒後排定復活時間 */
  scheduleRespawn(id) {
    const [a, b] = config.boss.respawn;
    this.prog.respawnAt[id] = this.prog.playTime + a + Math.random() * (b - a);
  }

  /** 檢查有沒有頭目該復活了；玩家還在那個頭目圈裡就先等 */
  checkRespawn() {
    const p = this.game.player, B = config.boss;
    for (const id of Object.keys(this.prog.respawnAt)) {
      if (!this.due(id)) continue;
      const home = id === 'center' ? { x: 0, z: 0 } : bossHome(config.regions.find((q) => q.id === id), this.game.world);
      if (Math.hypot(p.x - home.x, p.z - home.z) < B.arena + B.keepOut + 6) continue;
      const b = this.spawnBoss(id);
      if (b) this.game.onBossRespawn(b);
    }
  }

  dropNote(regionId, x, z) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.noteTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    m.scale.setScalar(config.bigNote.size);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 30, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    beam.position.set(x, 15, z);
    this.game.scene.add(m, beam);
    this.notes.push({ regionId, x, z, m, beam, t: 0 });
  }

  /** (x,z) 在哪個頭目的禁區裡（頭目圈＋keepOut），沒有就回傳 null。只算還沒打倒的頭目 */
  zoneAt(x, z, extra = 0) {
    const B = config.boss;
    for (const b of this.list) {
      if (!b.alive) continue;
      const r = B.arena + B.keepOut + extra;
      const dx = x - b.home.x, dz = z - b.home.z;
      if (dx * dx + dz * dz < r * r) return b;
    }
    return null;
  }

  fighting() {
    return this.list.some((b) => b.fighting);
  }

  /** 正在打的頭目（給血條用） */
  active() {
    return this.list.find((b) => b.fighting) || null;
  }

  update(dt, camQ) {
    const g = this.game, p = g.player;
    this.checkT = (this.checkT || 0) - dt;
    if (this.checkT <= 0) {
      this.checkT = 1;
      this.checkRespawn();
    }
    for (const b of this.list) b.update(dt);
    this.list = this.list.filter((b) => !b.gone);
    for (const n of this.notes) {
      n.t += dt;
      n.m.position.set(n.x, 1.6 + Math.sin(n.t * 2.5) * 0.25, n.z);
      n.m.quaternion.copy(camQ);
      n.beam.material.opacity = 0.18 + Math.sin(n.t * 3) * 0.08;
      if (!p.dead && Math.hypot(p.x - n.x, p.z - n.z) < config.bigNote.radius) {
        n.got = true;
        g.scene.remove(n.m, n.beam);
        g.onBigNote(n.regionId);
      }
    }
    this.notes = this.notes.filter((n) => !n.got);
  }

  render(time, camQ) {
    for (const b of this.list) b.render(time, camQ);
  }

  clear() {
    for (const b of this.list) b.remove();
    for (const n of this.notes) this.game.scene.remove(n.m, n.beam);
    this.list = [];
    this.notes = [];
  }
}
