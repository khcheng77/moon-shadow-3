// 標題、確認、暫停、倒下、結局面板
export class Menus {
  constructor(root, touch) {
    const keys = touch
      ? '左下搖桿移動（推到底跑步）｜♪ 音符｜槍 開槍｜跳｜衝 衝刺｜閃 後仰閃避｜安可（節奏值滿）｜麥克風（撿到超級麥克風）'
      : 'WASD／方向鍵 移動（Shift 跑步）｜J 音符｜I 開槍｜Space 跳｜K 衝刺｜L 後仰閃避｜U 全場安可｜O 超級麥克風｜P 暫停｜M 靜音';
    const el = document.createElement('div');
    el.className = 'menus';
    el.innerHTML = `
      <section class="panel p-title">
        <h1>月影舞步 3</h1>
        <p class="sub">音樂之力</p>
        <button class="big b-cont">繼續</button>
        <button class="big b-new">新遊戲</button>
        <button class="b-intro">看開場動畫</button>
        <p class="keys">${keys}</p>
      </section>
      <section class="panel p-confirm">
        <h2>重新開始？</h2>
        <p>目前的等級和大音符都會清掉。</p>
        <button class="big b-yes">確定重新開始</button>
        <button class="b-no">取消</button>
      </section>
      <section class="panel p-pause">
        <h2>暫停</h2>
        <p class="pinfo"></p>
        <button class="big b-resume">繼續</button>
        <button class="b-title">存檔並回到標題</button>
        <p class="keys">${keys}</p>
      </section>
      <section class="panel p-down">
        <h2>Michael 倒下了</h2>
        <p>等級和大音符都還在，回到這個地區的入口重新出發。</p>
        <button class="big b-revive">再站起來</button>
      </section>
      <section class="panel p-win">
        <h1>音樂之力回來了！</h1>
        <p class="wtxt"></p>
        <button class="big b-explore">繼續探索</button>
        <button class="b-wtitle">回到標題</button>
      </section>`;
    root.append(el);
    this.el = el;
  }

  q(sel) {
    return this.el.querySelector(sel);
  }

  on(sel, fn) {
    this.q(sel).addEventListener('click', fn);
  }

  show(name) {
    this.el.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.classList.contains(`p-${name}`)));
    this.el.classList.toggle('on', !!name);
  }
}
