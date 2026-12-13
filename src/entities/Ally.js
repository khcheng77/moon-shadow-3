import { config } from '../config.js';
import { Billboard } from './Billboard.js';

const A = config.allyFrame;

// 站在大草原出生點旁邊的川普：走近會聊天，平常面向玩家
export class Ally {
  constructor(game, tex, x, z) {
    this.game = game;
    this.x = x;
    this.z = z;
    this.sprite = new Billboard(tex, config.atlas.ally, 2.8);
    this.sprite.root.position.set(x, 0, z);
    game.scene.add(this.sprite.root);
    game.world.col.add(x, z, 0.7);
    this.near = false;
    this.chatI = 0;
  }

  update() {
    const p = this.game.player;
    const d = Math.hypot(p.x - this.x, p.z - this.z);
    const near = d < 3;
    // 走近（從遠處走過來）才聊天，避免一直重複
    if (near && !this.near) this.game.onAllyNear();
    this.near = near ? true : d < 4.5 ? this.near : false;
  }

  render(time, camQ) {
    const p = this.game.player;
    const s = this.sprite;
    s.frame(this.near ? A.surprise : A.happy);
    s.face(p.x > this.x ? 1 : -1);
    s.mesh.position.y = Math.abs(Math.sin(time * 2)) * 0.05;
    s.faceCamera(camQ);
  }
}
