import * as THREE from 'three';
import { config } from '../config.js';

// 固定斜俯視：只跟著玩家平移，不旋轉。所有紙片人共用鏡頭的朝向。
export class CameraFollow {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(config.camera.fov, 1, 0.1, 220);
    this.offset = new THREE.Vector3(...config.camera.offset);
    this.target = new THREE.Vector3();
    this.shakeT = 0;
  }

  resize(w, h) {
    this.cam.aspect = w / h;
    this.cam.fov = w < h ? config.camera.fovPortrait : config.camera.fov;
    this.cam.updateProjectionMatrix();
  }

  snap(x, z) {
    this.target.set(x, 0, z);
    this.cam.position.copy(this.target).add(this.offset);
    this.look();
  }

  update(dt, x, z) {
    this.target.set(x, 0, z).add(this.offset);
    this.cam.position.lerp(this.target, 1 - Math.exp(-config.camera.follow * dt));
    this.look();
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = this.shakeT * 0.6;
      this.cam.position.x += (Math.random() - 0.5) * k;
      this.cam.position.y += (Math.random() - 0.5) * k;
    }
  }

  look() {
    const c = this.cam.position;
    this.cam.lookAt(c.x - this.offset.x, config.camera.lookHeight, c.z - this.offset.z);
  }

  shake(t) {
    this.shakeT = Math.max(this.shakeT, t);
  }
}
