import { config } from '../config.js';

// 固定時間步長：邏輯每步 1/60 秒，跟幀率無關；渲染每幀一次
export class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.acc = 0;
    this.last = 0;
    this.frame = this.frame.bind(this);
  }

  start() {
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  frame(now) {
    const { step, maxSteps } = config.loop;
    let dt = (now - this.last) / 1000;
    this.last = now;
    dt = Math.min(dt, step * maxSteps);
    this.acc += dt;
    while (this.acc >= step) {
      this.update(step);
      this.acc -= step;
    }
    this.render(dt);
    requestAnimationFrame(this.frame);
  }
}
