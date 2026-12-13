import * as THREE from 'three';
import { fxTextures } from '../utils/textures.js';

// 紙片人：平面錨點在腳底，每幀轉成鏡頭朝向（鏡頭不旋轉，所以所有紙片共用一個朝向）。
// 換姿勢靠 texture offset，左右翻轉靠 scale.x。腳下放圓形假影子，跳起來時影子留在地上。
const planeGeo = new THREE.PlaneGeometry(1, 1);
planeGeo.translate(0, 0.5, 0);
const flatGeo = new THREE.PlaneGeometry(1, 1);

export class Billboard {
  /**
   * @param {THREE.Texture} base 圖集
   * @param {{cols:number, rows:number, faceRight:boolean}} sheet
   * @param {number} size 高度（公尺）
   * @param {{glow?:string, tint?:string}} [opt]
   */
  constructor(base, sheet, size, opt = {}) {
    const fx = fxTextures();
    this.cols = sheet.cols;
    this.rows = sheet.rows;
    this.faceRight = sheet.faceRight;
    this.size = size;
    this.tex = base.clone();
    this.tex.repeat.set(1 / this.cols, 1 / this.rows);
    this.tex.needsUpdate = true;

    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.45, side: THREE.DoubleSide });
    if (opt.tint) this.mat.color.set(opt.tint);
    this.mesh = new THREE.Mesh(planeGeo, this.mat);
    this.mesh.scale.set(size, size, 1);

    this.root = new THREE.Group();
    this.root.add(this.mesh);

    this.shadow = new THREE.Mesh(
      flatGeo,
      new THREE.MeshBasicMaterial({ map: fx.blob, transparent: true, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.02;
    this.root.add(this.shadow);
    this.setShadow(0);

    if (opt.glow) {
      const g = new THREE.Mesh(
        planeGeo,
        new THREE.MeshBasicMaterial({
          map: fx.glow,
          color: opt.glow,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      g.position.z = -0.02;
      g.scale.set(1.1, 1.05, 1);
      this.mesh.add(g);
    }
    this.frame(0);
  }

  frame(i) {
    if (i === this._f) return;
    this._f = i;
    this.tex.offset.set((i % this.cols) / this.cols, 1 - (Math.floor(i / this.cols) + 1) / this.rows);
  }

  /** dir：+1 朝右、-1 朝左（不管圖原本朝哪邊） */
  face(dir) {
    const flip = this.faceRight ? dir : -dir;
    this.mesh.scale.x = this.size * flip;
  }

  /** 高度越高，假影子越小 */
  setShadow(height) {
    const k = 1 / (1 + height * 0.3);
    this.shadow.scale.set(this.size * 0.5 * k, this.size * 0.22 * k, 1);
  }

  faceCamera(q) {
    this.mesh.quaternion.copy(q);
  }

  dispose() {
    this.root.removeFromParent();
    this.tex.dispose();
    this.mat.dispose();
    this.shadow.material.dispose();
  }
}
