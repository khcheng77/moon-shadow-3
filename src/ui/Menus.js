// 標題、暫停、倒下三個面板
export class Menus {
  constructor(root, touch) {
    const keys = touch
      ? '左下搖桿移動（推到底跑步）｜♪ 音符｜槍 開槍｜跳｜衝 衝刺｜閃 後仰閃避'
      : 'WASD／方向鍵 移動（Shift 跑步）｜J 音符｜I 開槍｜Space 跳｜K 衝刺｜L 後仰閃避｜P 暫停｜M 靜音';
    const el = document.createElement('div');
    el.className = 'menus';
    el.innerHTML = `
      <section class="panel p-title">
        <h1>月影舞步 3</h1>
        <p class="sub">音樂之力</p>
        <p>五大地區試玩版（第 2 階段）。碰到發光物體拿到靈魂手槍，把追過來的粉絲意念打退。右上角的小地圖可以看到每個地區和發光物體。</p>
        <button class="big b-start">開始</button>
        <p class="keys">${keys}</p>
      </section>
      <section class="panel p-pause">
        <h2>暫停</h2>
        <button class="big b-resume">繼續</button>
        <button class="b-title">回到標題</button>
        <p class="keys">${keys}</p>
      </section>
      <section class="panel p-down">
        <h2>Michael 倒下了</h2>
        <p>回到大草原入口重新出發。</p>
        <button class="big b-revive">再站起來</button>
      </section>`;
    root.append(el);
    this.el = el;
  }

  on(sel, fn) {
    this.el.querySelector(sel).addEventListener('click', fn);
  }

  show(name) {
    this.el.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.classList.contains(`p-${name}`)));
    this.el.classList.toggle('on', !!name);
  }
}
