import * as THREE from 'three';
import { config } from '../config.js';

// 腳下的指向箭頭：子彈快用完、最近的發光物體又不在畫面裡時，指出方向
export class Guide {
  constructor(scene) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.55);
    shape.lineTo(0.45, 0);
    shape.lineTo(0.16, 0);
    shape.lineTo(0.16, -0.45);
    shape.lineTo(-0.16, -0.45);
    shape.lineTo(-0.16, 0);
    shape.lineTo(-0.45, 0);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2); // 平放在地上，箭頭指向 -z
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.85, depthWrite: false }));
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  update(game) {
    const p = game.player;
    const A = config.arrow;
    const o = game.pickups.nearest(p.x, p.z);
    const need = p.ammo < A.ammoBelow && o && !p.dead;
    const d = o ? Math.hypot(o.x - p.x, o.z - p.z) : 0;
    this.mesh.visible = !!(need && d > A.showBeyond);
    if (!this.mesh.visible) return;
    const dx = (o.x - p.x) / d, dz = (o.z - p.z) / d;
    this.mesh.position.set(p.x + dx * 1.8, 0.05, p.z + dz * 1.8);
    this.mesh.rotation.y = Math.atan2(-dx, -dz);
    this.mesh.material.opacity = 0.55 + Math.sin(game.time * 6) * 0.3;
  }
}
