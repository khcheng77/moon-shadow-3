import * as THREE from 'three';
import { config } from '../config.js';
import { World } from './World.js';
import { GameLoop } from './GameLoop.js';
import { Player } from '../entities/Player.js';
import { Input } from '../input/Input.js';
import { Audio } from '../systems/Audio.js';
import { CameraFollow } from '../systems/CameraFollow.js';
import { Shots } from '../systems/Shots.js';
import { Pickups } from '../systems/Pickups.js';
import { Spawner } from '../systems/Spawner.js';
import { Effects } from '../systems/Effects.js';
import { Hud } from '../ui/Hud.js';
import { Menus } from '../ui/Menus.js';
import { Minimap } from '../ui/Minimap.js';
import { Guide } from '../systems/Guide.js';

export class Game {
  constructor(root, textures) {
    this.root = root;
    this.state = 'title'; // title | play | pause | down
    this.time = 0;
    this.kills = 0;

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

    this.world = new World(scene);
    const spawn = this.world.spawnPoint();
    this.player = new Player(this, textures.hero, spawn);
    this.shots = new Shots(this);
    this.pickups = new Pickups(this, this.world.pickupSpots);
    this.spawner = new Spawner(this, textures.fan);
    this.region = null;
    this.notes = 0; // 大音符數（第 3 階段接上）
    this.minimap = new Minimap(root, this.world);
    this.guide = new Guide(scene);
    this.barrierMsgT = 0;

    this.camera.snap(spawn.x, spawn.z);
    this.bindUi();
    addEventListener('resize', () => this.resize());
    this.resize();

    this.loop = new GameLoop((dt) => this.update(dt), (dt) => this.render(dt));
    this.menus.show('title');
    this.loop.start();
  }

  bindUi() {
    const m = this.menus;
    m.on('.b-start', () => this.start());
    m.on('.b-resume', () => this.togglePause());
    m.on('.b-title', () => this.toTitle());
    m.on('.b-revive', () => this.revive());
    this.hud.q('.b-pause').addEventListener('click', () => this.togglePause());
    this.hud.q('.b-mute').addEventListener('click', () => this.toggleMute());
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' || e.code === 'Escape') this.togglePause();
      else if (e.code === 'KeyM') this.toggleMute();
      else if ((e.code === 'Enter' || e.code === 'Space') && this.state === 'title') this.start();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'play') this.togglePause();
    });
  }

  setState(s) {
    this.state = s;
    const playing = s === 'play';
    this.audio.playing = playing;
    this.hud.show(s !== 'title');
    this.minimap.show(s !== 'title');
    this.input.show(playing);
  }

  start() {
    this.audio.init();
    this.menus.show(null);
    this.setState('play');
    if (!this.region) this.enterRegion();
  }

  togglePause() {
    if (this.state === 'play') {
      this.setState('pause');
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

  toTitle() {
    this.setState('title');
    this.menus.show('title');
  }

  onPlayerDown() {
    setTimeout(() => {
      if (this.state !== 'play') return;
      this.setState('down');
      this.menus.show('down');
    }, 1300);
  }

  revive() {
    const spawn = this.world.spawnPoint();
    this.spawner.clear();
    this.shots.clear();
    const keep = { ammo: this.player.ammo, gotGun: this.player.gotGun };
    this.player.reset(spawn);
    Object.assign(this.player, keep);
    this.player.inv = 2;
    this.camera.snap(spawn.x, spawn.z);
    this.menus.show(null);
    this.setState('play');
  }

  onKill(e) {
    this.kills++;
    this.audio.kill();
    this.fx.burst(e.x, 1.2, e.z, e.mutant ? '#7dff6a' : '#ff8fb1', 14);
  }

  shake(t) {
    this.camera.shake(t);
  }

  enterRegion() {
    const r = this.world.regionAt(this.player.x, this.player.z);
    if (r === this.region) return;
    this.region = r;
    const look = r || config.wild;
    this.sky.target.set(look.sky);
    this.sky.lightTarget = look.light;
    if (r) {
      this.hud.region(r.name, r.level);
      if (this.state === 'play') this.audio.region();
    }
  }

  /** 走到中央結界旁邊時提示還差幾個大音符 */
  checkBarrier(dt) {
    this.barrierMsgT -= dt;
    const p = this.player;
    const need = config.center.notesNeeded;
    if (this.barrierMsgT <= 0 && this.notes < need && Math.hypot(p.x, p.z) < config.world.centerBarrier + 1.5) {
      this.hud.say(`音符結界：還需要 ${need - this.notes} 個大音符`, 2.5);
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

  /** 固定步長的邏輯更新 */
  update(dt) {
    if (this.state !== 'play') {
      this.input.endStep();
      return;
    }
    this.time += dt;
    this.player.update(dt, this.input);
    this.spawner.update(dt);
    this.shots.update(dt, this.camQ);
    this.pickups.update(dt, this.camQ);
    this.enterRegion();
    this.checkBarrier(dt);
    this.input.setGunReady(this.player.ammo > 0);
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
    this.spawner.render(this.time, this.camQ);
    this.world.update(this.time, fdt, this);
    this.guide.update(this);
    this.blendSky(dt);
    this.hud.update(dt, p, this.kills);
    if (this.state !== 'title') this.minimap.update(this);
    this.sun.position.set(p.x - 14, 30, p.z + 12);
    this.sun.target.position.set(p.x, 0, p.z);
    this.renderer.render(this.scene, this.camera.cam);
  }
}
