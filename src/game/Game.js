import * as THREE from 'three';
import { config } from '../config.js';
import { World } from './World.js';
import { GameLoop } from './GameLoop.js';
import { STORY } from './story.js';
import { Player } from '../entities/Player.js';
import { Ally } from '../entities/Ally.js';
import { Input } from '../input/Input.js';
import { Audio } from '../systems/Audio.js';
import { CameraFollow } from '../systems/CameraFollow.js';
import { Shots } from '../systems/Shots.js';
import { EnemyShots } from '../systems/EnemyShots.js';
import { Pickups } from '../systems/Pickups.js';
import { Spawner } from '../systems/Spawner.js';
import { Bosses } from '../systems/Bosses.js';
import { SmallNotes } from '../systems/SmallNotes.js';
import { SuperMic } from '../systems/SuperMic.js';
import { Progression } from '../systems/Progression.js';
import { Effects } from '../systems/Effects.js';
import { Guide } from '../systems/Guide.js';
import { Hud } from '../ui/Hud.js';
import { Menus } from '../ui/Menus.js';
import { Minimap } from '../ui/Minimap.js';
import { Dialog, Intro, cropFrame } from '../ui/Story.js';

export class Game {
  constructor(root, textures) {
    this.root = root;
    this.state = 'title'; // title | intro | play | talk | pause | down | win
    this.time = 0;

    // 渲染器與場景
    const R = new THREE.WebGLRenderer({ antialias: true });
    R.setPixelRatio(Math.min(devicePixelRatio, config.render.maxPixelRatio));
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFShadowMap;
    root.append(R.domElement);
    this.renderer = R;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#8fc4ec');
    scene.fog = new THREE.Fog('#8fc4ec', config.render.fogNear, config.render.fogFar);
    this.scene = scene;

    this.hemi = new THREE.HemisphereLight('#dff1ff', '#5a6a3a', 1.4);
    scene.add(this.hemi);
    this.sky = { color: new THREE.Color('#8fc4ec'), target: new THREE.Color('#8fc4ec'), light: 1.4, lightTarget: 1.4 };
    const sun = new THREE.DirectionalLight('#fff4dc', 2);
    sun.castShadow = true;
    const S = config.render.shadowRange;
    sun.shadow.mapSize.set(config.render.shadowMapSize, config.render.shadowMapSize);
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 90 });
    sun.shadow.bias = -0.0005;
    scene.add(sun, sun.target);
    this.sun = sun;

    this.camera = new CameraFollow();
    this.camQ = new THREE.Quaternion();

    this.audio = new Audio();
    this.input = new Input(root);
    this.hud = new Hud(root);
    this.menus = new Menus(root, this.input.touch);
    this.fx = new Effects(scene);
    this.prog = new Progression(this);

    // 對話與開場用的頭像
    const A = config.atlas, H = config.heroFrame, AF = config.allyFrame;
    this.portraits = {
      mj: cropFrame(textures.hero, A.hero, H.idle),
      mj_down: cropFrame(textures.hero, A.hero, H.down),
      mj_win: cropFrame(textures.hero, A.hero, H.win),
      boss: cropFrame(textures.press, A.press, 0),
      ...Object.fromEntries(Object.entries(AF).map(([k, i]) => [`ally_${k}`, cropFrame(textures.ally, A.ally, i)])),
    };
    this.dialog = new Dialog(root, this.portraits);
    this.intro = new Intro(root, this.portraits, this.audio);
    this.flash = document.createElement('div');
    this.flash.className = 'flash';
    root.append(this.flash);

    this.world = new World(scene);
    const spawn = this.world.spawnPoint();
    this.player = new Player(this, textures.hero, spawn);
    this.ally = new Ally(this, textures.ally, spawn.x - 5, spawn.z - 6);
    this.shots = new Shots(this);
    this.enemyShots = new EnemyShots(this);
    this.pickups = new Pickups(this, this.world.pickupSpots);
    this.spawner = new Spawner(this, { fan: textures.fan, press: textures.press });
    this.bosses = new Bosses(this, { fan: textures.fan, press: textures.press });
    this.smallNotes = new SmallNotes(this);
    this.superMic = new SuperMic(this);
    this.region = null;
    this.minimap = new Minimap(root, this.world);
    this.guide = new Guide(scene);
    this.hud.bind(this);
    this.barrierMsgT = 0;
    this.saveT = 0;
    this.perfectT = 0;

    this.camera.snap(spawn.x, spawn.z);
    this.bindUi();
    addEventListener('resize', () => this.resize());
    this.resize();

    this.loop = new GameLoop((dt) => this.update(dt), (dt) => this.render(dt));
    this.toTitle();
    this.loop.start();
  }

  get keys() {
    return this.input.touch ? { gun: '按「槍」', ult: '按「安可」', mic: '按「麥克風」' } : { gun: '按 I ', ult: '按 U ', mic: '按 O ' };
  }

  /* ---------- 流程 ---------- */
  bindUi() {
    const m = this.menus;
    m.on('.b-new', () => (Progression.load() ? m.show('confirm') : this.newGame()));
    m.on('.b-yes', () => this.newGame());
    m.on('.b-no', () => m.show('title'));
    m.on('.b-cont', () => this.continueGame());
    m.on('.b-intro', () => this.playIntro(() => this.toTitle()));
    m.on('.b-resume', () => this.togglePause());
    m.on('.b-title', () => {
      this.prog.save();
      this.toTitle();
    });
    m.on('.b-revive', () => this.revive());
    m.on('.b-explore', () => {
      m.show(null);
      this.setState('play');
    });
    m.on('.b-wtitle', () => this.toTitle());
    this.hud.q('.b-pause').addEventListener('click', () => this.togglePause());
    this.hud.q('.b-mute').addEventListener('click', () => this.toggleMute());
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' || e.code === 'Escape') this.togglePause();
      else if (e.code === 'KeyM') this.toggleMute();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'play') this.togglePause();
    });
    addEventListener('pagehide', () => {
      if (['play', 'pause', 'talk'].includes(this.state)) this.prog.save();
    });
  }

  setState(s) {
    this.state = s;
    const inGame = !['title', 'intro'].includes(s);
    this.audio.playing = s === 'play';
    this.hud.show(inGame);
    this.minimap.show(inGame);
    this.input.show(s === 'play');
  }

  toTitle() {
    this.setState('title');
    const d = Progression.load();
    const c = this.menus.q('.b-cont');
    c.style.display = d ? '' : 'none';
    if (d) c.textContent = `繼續（Lv ${d.level}，大音符 ${d.notes.length}/5）`;
    this.menus.show('title');
  }

  playIntro(done) {
    this.audio.init();
    this.menus.show(null);
    this.setState('intro');
    this.intro.play(() => {
      try {
        localStorage.setItem(config.save.introKey, '1');
      } catch {
        /* 略過 */
      }
      done();
    });
  }

  newGame() {
    this.audio.init();
    Progression.clear();
    this.prog.reset();
    this.resetWorld();
    const sp = this.world.spawnPoint();
    this.player.mics = 0;
    this.player.reset(sp);
    this.player.hp = this.prog.stats().hpMax;
    this.camera.snap(sp.x, sp.z);
    let seen = false;
    try {
      seen = !!localStorage.getItem(config.save.introKey);
    } catch {
      /* 略過 */
    }
    const go = () => {
      this.menus.show(null);
      this.setState('play');
      this.region = null;
      this.enterRegion();
      this.talk(STORY.start(this.keys), () => (this.prog.seen.start = true));
    };
    if (seen) go();
    else this.playIntro(go);
  }

  continueGame() {
    const d = Progression.load();
    if (!d) return this.newGame();
    this.audio.init();
    this.prog.apply(d);
    this.resetWorld();
    const p = this.player;
    const sp = this.world.col.inside(d.x, d.z, 0.5) && this.world.col.free(d.x, d.z, 0.6) ? { x: d.x, z: d.z } : this.world.spawnPoint();
    p.reset(sp);
    p.hp = Math.min(this.prog.stats().hpMax, d.hp || this.prog.stats().hpMax);
    p.ammo = d.ammo || 0;
    p.gotGun = !!d.gotGun;
    p.mics = d.mics || 0;
    this.camera.snap(sp.x, sp.z);
    this.menus.show(null);
    this.setState('play');
    this.region = null;
    this.enterRegion();
  }

  /** 依目前的進度重建頭目、柱子、結界 */
  resetWorld() {
    this.spawner.clear();
    this.shots.clear();
    this.enemyShots.clear();
    this.superMic.clear();
    this.bosses.setup(this.prog);
    for (const id of this.prog.notes) this.world.lightPillar(id);
  }

  talk(lines, done) {
    this.setState('talk');
    this.input.down = {};
    this.dialog.play(lines, () => {
      if (this.state === 'talk') this.setState('play');
      done && done();
    });
  }

  togglePause() {
    if (this.state === 'play') {
      this.setState('pause');
      const pr = this.prog;
      this.menus.q('.pinfo').textContent = `Lv ${pr.level}｜大音符 ${pr.notes.length}/5｜擊退 ${pr.kills}`;
      this.menus.show('pause');
    } else if (this.state === 'pause') {
      this.menus.show(null);
      this.setState('play');
    }
  }

  toggleMute() {
    this.audio.init();
    this.audio.muted = !this.audio.muted;
    this.hud.q('.b-mute').classList.toggle('dim', this.audio.muted);
  }

  onPlayerDown() {
    this.prog.save();
    setTimeout(() => {
      if (this.state !== 'play') return;
      this.setState('down');
      this.menus.show('down');
    }, 1300);
  }

  revive() {
    const sp = this.world.respawnPoint(this.region?.id);
    this.spawner.clear();
    this.shots.clear();
    this.enemyShots.clear();
    const p = this.player;
    const keep = { ammo: p.ammo, gotGun: p.gotGun };
    p.reset(sp);
    Object.assign(p, keep);
    p.hp = this.prog.stats().hpMax;
    p.inv = 2;
    this.camera.snap(sp.x, sp.z);
    this.menus.show(null);
    this.setState('play');
    this.prog.save();
  }

  /* ---------- 遊戲事件 ---------- */
  onKill(e) {
    this.prog.kills++;
    this.audio.kill();
    this.fx.burst(e.x, 1.2 + (e.lift || 0), e.z, e.mutant ? '#7dff6a' : '#ff8fb1', 14);
    this.addRhythm(config.rhythm.perKill);
    this.prog.gain(e.xp, e.x, e.z);
    this.superMic.onKill(e);
  }

  /** 超級麥克風：整個畫面的敵人全倒、敵人子彈消失、頭目扣一大截血 */
  superBlast() {
    const p = this.player, C = config.superMic;
    p.mics--;
    this.superMic.playWave();
    this.audio.ult();
    setTimeout(() => this.audio.bigNote(), 150);
    this.shake(0.8);
    this.flash.classList.remove('go', 'rainbow');
    void this.flash.offsetWidth;
    this.flash.classList.add('go', 'rainbow');
    this.enemyShots.clear();
    const n = this.spawner.blast(p.x, p.z, C.radius);
    for (const b of this.bosses.list) if (b.alive && Math.hypot(b.x - p.x, b.z - p.z) < C.radius) b.damage(b.hpMax * C.bossDamage);
    this.hud.pop(p.x, p.z, n ? `超級麥克風！${n} 個全倒` : '超級麥克風！', '#ffd166', 3.6);
    this.prog.save();
  }

  onSmallNote(n) {
    this.audio.note();
    this.fx.burst(n.x, 0.8, n.z, '#ffe9a0', 6);
    this.prog.gain(n.region.mobs.xp * config.smallNote.xp, n.x, n.z);
  }

  onPerfectDodge(x, z) {
    if (this.perfectT > 0) return;
    this.perfectT = 0.4;
    this.addRhythm(config.rhythm.perfectDodge);
    this.audio.perfect();
    this.hud.pop(this.player.x, this.player.z, '完美閃避！', '#ffd166', 3);
  }

  addRhythm(n) {
    const p = this.player;
    const was = p.rhythm >= config.rhythm.max;
    p.rhythm = Math.min(config.rhythm.max, p.rhythm + n);
    if (!was && p.rhythm >= config.rhythm.max) this.hud.say(`節奏值滿了！${this.keys.ult}放全場安可`);
  }

  /** 全場安可：附近敵人全倒、敵方子彈消失、頭目受重擊 */
  encore() {
    const p = this.player, E = config.encore;
    p.rhythm = 0;
    this.audio.ult();
    this.shake(0.4);
    this.flash.classList.remove('go');
    void this.flash.offsetWidth;
    this.flash.classList.add('go');
    this.enemyShots.clear();
    this.spawner.blast(p.x, p.z, E.radius);
    for (const b of this.bosses.list) if (b.fighting && Math.hypot(b.x - p.x, b.z - p.z) < E.radius) b.damage(b.hpMax * E.bossDamage);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.fx.burst(p.x + Math.cos(a) * 3, 1.5, p.z + Math.sin(a) * 3, '#ffd166', 3);
    }
    this.hud.pop(p.x, p.z, '全場安可！', '#ffd166', 3.4);
  }

  onLevelUp(lv) {
    this.audio.levelUp();
    this.fx.burst(this.player.x, 1.5, this.player.z, '#bff6ff', 24);
    const sp = config.level.spread.find((s) => s.lv === lv);
    this.hud.say(sp ? `升級！Lv ${lv}　音符一次射 ${sp.n} 發！` : `升級！Lv ${lv}　攻擊範圍擴大`, 2.4);
    this.prog.save();
  }

  onBossWake(b) {
    this.audio.boss();
    this.hud.region(b.def.name, b.final ? '最終魔王' : `${this.regionName(b.regionId)}的頭目`);
    if (b.final && !this.prog.seen.final) {
      this.prog.seen.final = true;
      this.talk(STORY.final);
    }
  }

  onBossSleep(b) {
    if (!this.player.dead) this.hud.say(`${b.def.name}回到競技場，血量回滿了`);
  }

  onBossHit() {
    this.addRhythm(config.rhythm.perBossHit);
  }

  onBossDrank(b) {
    this.shake(0.5);
    this.fx.burst(b.x, 3, b.z, '#7dff6a', 30);
    this.hud.say('老闆喝下最後一瓶變異藥水！', 2.5);
  }

  onBossDefeated(b) {
    this.shake(0.6);
    this.fx.burst(b.x, 2.5, b.z, b.def.color, 40);
    const mobs = (b.final ? config.center : config.regions.find((r) => r.id === b.regionId)).mobs;
    this.prog.gain(mobs.xp * config.level.bossXp, b.x, b.z);
    this.enemyShots.clear();
    const pr = this.prog;
    const first = b.final ? !pr.finalDone : !pr.bosses.includes(b.regionId);
    this.bosses.scheduleRespawn(b.regionId);
    if (first && b.final) {
      pr.finalDone = true;
      setTimeout(() => this.talk(STORY.ending, () => this.win()), 1800);
    } else if (first) {
      pr.bosses.push(b.regionId);
      this.bosses.dropNote(b.regionId, b.x, b.z);
      this.hud.say('大音符掉出來了！快去撿！', 3);
    } else {
      // 復活的頭目再打倒一次：沒有大音符，改掉一支超級麥克風
      this.superMic.drop(b.x, b.z);
      this.hud.say(`打倒${b.def.name}！掉出超級麥克風，約 3 分鐘後牠會再復活`, 3);
    }
    pr.save();
  }

  onBossRespawn(b) {
    this.audio.boss();
    const where = b.final ? '最終舞台' : this.regionName(b.regionId);
    this.hud.say(`${b.def.name}在${where}復活了！`, 3);
  }

  onBigNote(regionId) {
    const pr = this.prog;
    if (!pr.notes.includes(regionId)) pr.notes.push(regionId);
    this.world.lightPillar(regionId);
    this.audio.bigNote();
    this.fx.burst(this.player.x, 1.6, this.player.z, '#ffe27a', 30);
    this.player.hp = pr.stats().hpMax;
    pr.save();
    const left = config.center.notesNeeded - pr.notes.length;
    const lines = [...(STORY.note[regionId] || []), ...(left > 0 ? STORY.remain(left) : STORY.open)];
    this.talk(lines, () => {
      if (left <= 0) {
        this.bosses.openCenter();
        this.hud.say('中央的音符結界消失了！', 3);
      }
    });
  }

  onAllyNear() {
    if (this.state !== 'play') return;
    const chat = STORY.chat;
    const lines = this.prog.notes.length >= config.center.notesNeeded && !this.prog.finalDone ? STORY.open.slice(2) : chat[this.ally.chatI++ % chat.length];
    this.talk(lines);
  }

  win() {
    const pr = this.prog;
    const m = Math.floor(pr.playTime / 60);
    this.setState('win');
    this.menus.q('.wtxt').textContent = `Lv ${pr.level}｜擊退 ${pr.kills} 個手下｜遊玩時間 ${m} 分鐘。之後還可以繼續在五大地區練到 Lv ${config.level.max}。`;
    this.menus.show('win');
  }

  regionName(id) {
    return config.regions.find((r) => r.id === id)?.name || '';
  }

  shake(t) {
    this.camera.shake(t);
  }

  /** 玩家打得到的東西 */
  targets() {
    return this.spawner.list.concat(this.bosses.list);
  }

  enterRegion() {
    const r = this.world.regionAt(this.player.x, this.player.z);
    if (r === this.region) return;
    this.region = r;
    const look = r || config.wild;
    this.sky.target.set(look.sky);
    this.sky.lightTarget = look.light;
    if (r) {
      const low = this.prog.level < r.level;
      this.hud.region(r.name, `建議等級 Lv${r.level}${low ? '（等級不夠，小心！）' : ''}`);
      if (this.state === 'play') this.audio.region();
    }
  }

  /** 走到中央結界旁邊時提示還差幾個大音符 */
  checkBarrier(dt) {
    this.barrierMsgT -= dt;
    const p = this.player;
    const need = config.center.notesNeeded;
    const have = this.prog.notes.length;
    if (this.barrierMsgT <= 0 && have < need && Math.hypot(p.x, p.z) < config.world.centerBarrier + 1.5) {
      this.hud.say(`音符結界：還需要 ${need - have} 個大音符`, 2.5);
      this.barrierMsgT = 4;
    }
  }

  blendSky(dt) {
    const k = 1 - Math.exp(-config.world.skyBlend * dt);
    const S = this.sky;
    S.color.lerp(S.target, k);
    S.light += (S.lightTarget - S.light) * k;
    this.scene.background.copy(S.color);
    this.scene.fog.color.copy(S.color);
    this.hemi.intensity = S.light;
    this.sun.intensity = S.light * 1.4;
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h);
    this.camera.resize(w, h);
  }

  /* ---------- 迴圈 ---------- */
  /** 固定步長的邏輯更新 */
  update(dt) {
    if (this.state !== 'play') {
      this.input.endStep();
      return;
    }
    this.time += dt;
    this.prog.playTime += dt;
    this.perfectT -= dt;
    const p = this.player;
    p.update(dt, this.input);
    this.ally.update();
    this.spawner.update(dt);
    this.bosses.update(dt, this.camQ);
    this.shots.update(dt, this.camQ);
    this.enemyShots.update(dt, this.camQ);
    this.pickups.update(dt, this.camQ);
    this.superMic.update(dt, this.camQ);
    this.smallNotes.update(dt, this.time);
    this.enterRegion();
    this.checkBarrier(dt);
    this.input.setGunReady(p.ammo > 0);
    this.input.setUltReady(p.rhythm >= config.rhythm.max);
    this.input.setMics(p.mics);
    if ((this.saveT -= dt) <= 0 && !p.dead) {
      this.saveT = config.save.every;
      this.prog.save();
    }
    this.input.endStep();
  }

  /** 每幀渲染（特效、動畫用實際經過時間） */
  render(dt) {
    const p = this.player;
    const live = this.state === 'play';
    const fdt = live ? dt : 0;
    this.camera.update(dt, p.x, p.z);
    this.camQ.copy(this.camera.cam.quaternion);
    this.fx.update(fdt, this.camQ);
    p.render(this.time, fdt, this.camQ);
    this.ally.render(this.time, this.camQ);
    this.spawner.render(this.time, this.camQ);
    this.bosses.render(this.time, this.camQ);
    this.superMic.render(fdt, p);
    this.world.update(this.time, fdt, this);
    this.guide.update(this);
    this.blendSky(dt);
    if (this.hud.el.classList.contains('on')) {
      this.hud.update(dt);
      this.minimap.update(this);
    }
    this.sun.position.set(p.x - 14, 30, p.z + 12);
    this.sun.target.position.set(p.x, 0, p.z);
    this.renderer.render(this.scene, this.camera.cam);
  }
}
