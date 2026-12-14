import { config } from '../config.js';

// 右上角的小地圖：整張地圖一次看完（鏡頭不轉，所以上方永遠是北）
export class Minimap {
  constructor(root, world) {
    this.world = world;
    const small = innerWidth <= 520;
    this.px = small ? config.minimap.sizeSmall : config.minimap.size;
    const dpr = Math.min(devicePixelRatio, 2);
    const cv = document.createElement('canvas');
    cv.className = 'minimap';
    cv.width = cv.height = this.px * dpr;
    cv.style.width = cv.style.height = `${this.px}px`;
    root.append(cv);
    this.cv = cv;
    this.g = cv.getContext('2d');
    this.g.scale(dpr, dpr);
    this.scale = this.px / (config.world.regionDist * 2 + config.world.regionRadius * 2 + 8);
    this.bg = this.drawStatic(dpr);
  }

  toMap(x, z) {
    return [this.px / 2 + x * this.scale, this.px / 2 + z * this.scale];
  }

  drawStatic(dpr) {
    const c = document.createElement('canvas');
    c.width = c.height = this.px * dpr;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    g.fillStyle = '#0b1430';
    g.beginPath();
    g.arc(this.px / 2, this.px / 2, this.px / 2, 0, 7);
    g.fill();
    const R = config.world.regionRadius * this.scale;
    for (const r of config.regions) {
      const [x, y] = this.toMap(this.world.centers[r.id].x, this.world.centers[r.id].z);
      g.fillStyle = r.ground;
      g.beginPath();
      g.arc(x, y, R, 0, 7);
      g.fill();
    }
    g.strokeStyle = '#ffffff55';
    g.lineWidth = 1.5;
    for (const r of config.regions) {
      const [x, y] = this.toMap(this.world.centers[r.id].x, this.world.centers[r.id].z);
      g.beginPath();
      g.moveTo(this.px / 2, this.px / 2);
      g.lineTo(x, y);
      g.stroke();
    }
    g.fillStyle = '#2a2440';
    g.strokeStyle = '#9ff3ff';
    g.beginPath();
    g.arc(this.px / 2, this.px / 2, config.world.centerBarrier * this.scale, 0, 7);
    g.fill();
    g.stroke();
    return c;
  }

  update(game) {
    const g = this.g, p = game.player;
    g.clearRect(0, 0, this.px, this.px);
    g.drawImage(this.bg, 0, 0, this.px, this.px);
    // 發光物體
    g.fillStyle = '#ffe27a';
    for (const o of game.pickups.list) {
      if (!o.m) continue;
      const [x, y] = this.toMap(o.x, o.z);
      g.fillRect(x - 1, y - 1, 2.2, 2.2);
    }
    // 頭目（還沒打倒的）與地上的大音符
    for (const b of game.bosses.list) {
      if (!b.alive) continue;
      const [x, y] = this.toMap(b.x, b.z);
      g.fillStyle = b.final ? '#7dff6a' : '#ff3b5c';
      g.strokeStyle = '#000';
      g.beginPath();
      g.arc(x, y, 3.4, 0, 7);
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#fff6c0';
    g.font = 'bold 10px serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const n of game.bosses.notes) {
      const [x, y] = this.toMap(n.x, n.z);
      g.fillText('♫', x, y);
    }
    // 超級麥克風（彩虹點）
    for (const o of game.superMic.list) {
      const [x, y] = this.toMap(o.x, o.z);
      g.fillStyle = `hsl(${(game.time * 200) % 360},100%,65%)`;
      g.beginPath();
      g.arc(x, y, 3, 0, 7);
      g.fill();
    }
    // 附近的敵人
    for (const e of game.spawner.list) {
      if (!e.alive || Math.hypot(e.x - p.x, e.z - p.z) > config.minimap.fanRange) continue;
      const [x, y] = this.toMap(e.x, e.z);
      g.fillStyle = e.mutant ? '#7dff6a' : '#ff5d7a';
      g.fillRect(x - 1.2, y - 1.2, 2.5, 2.5);
    }
    // 玩家：白色箭頭指向移動方向
    const [x, y] = this.toMap(p.x, p.z);
    const a = Math.atan2(p.dirz, p.dirx);
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = '#fff';
    g.strokeStyle = '#000';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(5, 0);
    g.lineTo(-3.5, 3.2);
    g.lineTo(-1.8, 0);
    g.lineTo(-3.5, -3.2);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }

  show(on) {
    this.cv.classList.toggle('on', on);
  }
}
