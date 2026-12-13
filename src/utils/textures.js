import * as THREE from 'three';

// 用 canvas 畫出來的小貼圖（特效、發光物體、假影子）
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const radial = (stops) => (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 1, w / 2, w / 2, w / 2 - 1);
  stops.forEach(([o, c]) => r.addColorStop(o, c));
  g.fillStyle = r;
  g.fillRect(0, 0, w, w);
};

let cache = null;
export function fxTextures() {
  if (cache) return cache;
  cache = {
    blob: canvasTex(64, 64, radial([[0, '#000a'], [1, '#0000']])),
    glow: canvasTex(128, 128, radial([[0, '#ffffff88'], [1, '#ffffff00']])),
    orb: canvasTex(96, 96, radial([[0, '#fff'], [0.3, '#fff3a0'], [0.65, '#ffd16677'], [1, '#ffd16600']])),
    bullet: canvasTex(32, 32, radial([[0, '#fff'], [0.4, '#ffe27a'], [1, '#ffd16600']])),
    spark: canvasTex(32, 32, radial([[0, '#fff'], [0.5, '#ffffffaa'], [1, '#fff0']])),
    note: canvasTex(64, 64, (g) => {
      g.shadowColor = '#3ff0ff';
      g.shadowBlur = 14;
      g.fillStyle = '#c9fbff';
      g.font = 'bold 48px serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('♪', 32, 34);
    }),
  };
  return cache;
}

// 草地：底色加上深淺不一的小點
export function groundTexture(base, accent) {
  const t = canvasTex(512, 512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2200; i++) {
      g.globalAlpha = 0.25 + Math.random() * 0.3;
      g.fillStyle = Math.random() < 0.5 ? accent : '#00000033';
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      g.fillRect(x, y, 2, 3 + Math.random() * 4);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
