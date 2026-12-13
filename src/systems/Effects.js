import * as THREE from 'three';
import { fxTextures } from '../utils/textures.js';

// 發亮的小平面（音符、子彈、發光物體、火花）都用這個做
const quad = new THREE.PlaneGeometry(1, 1);
export function glowQuad(scene, tex, size, color) {
  const m = new THREE.Mesh(
    quad,
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: color || '#ffffff' }),
  );
  m.scale.set(size, size, 1);
  scene.add(m);
  return m;
}

// 火花粒子：共用一個材質，數量有上限
export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.parts = [];
    this.tex = fxTextures().spark;
    this.mats = new Map();
  }

  mat(color) {
    if (!this.mats.has(color))
      this.mats.set(color, new THREE.MeshBasicMaterial({ map: this.tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    return this.mats.get(color);
  }

  burst(x, y, z, color, n = 12) {
    for (let i = 0; i < n && this.parts.length < 200; i++) {
      const m = new THREE.Mesh(quad, this.mat(color));
      m.scale.setScalar(0.22);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
      this.parts.push({ m, x, y, z, vx: Math.cos(a) * s, vy: 2 + Math.random() * 5, vz: Math.sin(a) * s, life: 0.5 + Math.random() * 0.3 });
    }
  }

  update(dt, camQ) {
    for (const p of this.parts) {
      p.life -= dt;
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.m.position.set(p.x, p.y, p.z);
      p.m.quaternion.copy(camQ);
      p.m.scale.setScalar(0.22 * Math.min(1, p.life * 3));
      if (p.life <= 0) this.scene.remove(p.m);
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }
}
