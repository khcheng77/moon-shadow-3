// 所有可調數值集中在這裡。程式碼裡不要寫魔術數字。
// 開發模式下可以在 console 用 __config 即時調整，例如 __config.player.walk = 6

// 協助 Michael 的角色名稱集中在這裡；公開發布時可改成代稱（例如「金髮總統」）
export const ALLY = '川普';

export const config = {
  render: {
    maxPixelRatio: 2,
    shadowMapSize: 2048,
    shadowRange: 26, // 陰影只算玩家周圍這個半徑
    fogNear: 32,
    fogFar: 70,
  },

  camera: {
    offset: [0, 15, 17], // 固定斜俯視（約 40 度往下看），只跟著平移、不旋轉
    fov: 38,
    fovPortrait: 52, // 直式螢幕
    follow: 6, // 跟隨速度（越大越緊）
    lookHeight: 1,
  },

  loop: {
    step: 1 / 60, // 固定時間步長
    maxSteps: 5, // 一幀最多補幾步，避免切回分頁時暴衝
  },

  // 圖集格子
  atlas: {
    hero: { file: 'atlas.webp', cols: 4, rows: 3, faceRight: true },
    fan: { file: 'fan.webp', cols: 2, rows: 2, faceRight: false },
    press: { file: 'press.webp', cols: 2, rows: 2, faceRight: false },
    ally: { file: 'ally.webp', cols: 2, rows: 2, faceRight: false },
  },
  // 主角姿勢 → 格子編號
  heroFrame: { idle: 0, hurt: 1, down: 2, win: 3, walk: 4, jump: 5, dash: 6, run: 7, attack: 8, dodge: 9 },
  // 粉絲、記者：0 待機、1 動作、2 受傷、3 倒地
  mobFrame: { idle: 0, act: 1, hurt: 2, down: 3 },
  // 川普：0 驚訝、1 疑問、2 生氣、3 開心
  allyFrame: { surprise: 0, question: 1, angry: 2, happy: 3 },

  player: {
    size: 2.6, // 紙片高度（公尺）
    radius: 0.45, // 碰撞半徑
    hp: 30,
    walk: 4.6,
    run: 7.5,
    runStick: 0.9, // 搖桿推到這個比例以上就算跑步
    jump: 9.5,
    gravity: 26,
    invincible: 1.2, // 受傷後無敵秒數
    hurtTime: 0.35,
    dash: { speed: 18, time: 0.22, cooldown: 1 },
    dodge: { time: 0.45, cooldown: 0.55 }, // 後仰閃避期間不會被打到
    note: { cooldown: 0.22, speed: 15, life: 0.9, damage: 1, size: 0.9 },
    gun: { cooldown: 0.15, speed: 26, life: 0.7, damage: 2, size: 0.5, perPickup: 15, maxAmmo: 99 },
    shotHeight: 1.3,
  },

  fan: {
    size: 2.4,
    radius: 0.5,
    hp: 3,
    speed: 2.6,
    chaseRange: 24, // 超過這個距離就不追
    touch: 1.4, // 碰到玩家的距離
    pushPlayer: 1.5, // 把玩家推開到這個距離
    bounce: 6, // 自己往後彈的速度
    hitStun: 0.3,
    mutant: { size: 3, hp: 6, speed: 3.6, glow: '#7dff6a', tint: '#b6ff9a' },
  },

  spawner: {
    maxAlive: 8,
    interval: 1.6, // 少於上限時，每隔幾秒補一隻
    minDist: 16,
    maxDist: 22,
    despawnDist: 40, // 離玩家太遠就回收
  },

  pickup: {
    radius: 1, // 碰到發光物體的距離
    size: 1.3,
    respawn: 20, // 被撿走後幾秒在原地重新出現
  },

  // 開放世界：中央是最終魔王區，五大地區像花瓣圍在外面
  world: {
    size: 460, // 地面邊長
    centerRadius: 40,
    regionDist: 130, // 地區中心離地圖中心的距離
    regionRadius: 82,
    spawnRegion: 'grass',
    // 第 1 階段只開放草原區，其他地區之後的階段才開
    openRegions: ['grass'],
  },

  // angle：地區中心的方位（度），0 = 正南（鏡頭這一側），順時針
  // level：建議等級
  regions: [
    { id: 'grass', name: '大草原地區', angle: 0, level: 1, ground: '#7fb35a', accent: '#a9d67a' },
    { id: 'lean', name: '45 度地區', angle: 72, level: 15, ground: '#c9b27a', accent: '#e2cf98' },
    { id: 'silver', name: '斃勒地區', angle: 144, level: 30, ground: '#b9c2cf', accent: '#e6ebf2' },
    { id: 'horror', name: '恐怖森林', angle: 216, level: 45, ground: '#3b3346', accent: '#57486a' },
    { id: 'ballad', name: '抒情地區', angle: 288, level: 60, ground: '#f2b8cf', accent: '#ffd6e6' },
  ],
  center: { id: 'center', name: '最終舞台', level: 75 },
};

export const REGION_BY_ID = Object.fromEntries(config.regions.map((r) => [r.id, r]));
