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
    gun: { cooldown: 0.15, speed: 26, life: 0.7, damage: 2.5, size: 0.5, perPickup: 15, maxAmmo: 99 },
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
    skyBlend: 1.5, // 換地區時天空顏色過渡速度
    // 中央最終舞台：集滿大音符才會打開
    centerBarrier: 40,
  },

  // angle：地區中心的方位（度），0 = 正南（鏡頭這一側），順時針
  // level：建議等級；sky：天空與霧的顏色；light：環境光強度
  // mobs：max 同時最多幾隻、mutant 變異比例、hp／speed 倍率
  // pickups：發光物體數量
  regions: [
    { id: 'grass', name: '大草原地區', angle: 0, level: 1, tier: 1, ground: '#7fb35a', accent: '#a9d67a', sky: '#8fc4ec', light: 1.4,
      mobs: { max: 8, mutant: 0.2, hp: 1, speed: 1, press: 0.15, dmg: 1, xp: 6 }, pickups: 10,
      boss: { name: '草原執念', tint: '#c8ffb8', kind: 'fan', hp: 60, dmg: 2, shots: 8, volley: 5, color: '#9cff6a' } },
    { id: 'lean', name: '45 度地區', angle: 72, level: 15, tier: 2, ground: '#c9b27a', accent: '#e2cf98', sky: '#e9c48a', light: 1.35,
      mobs: { max: 9, mutant: 0.3, hp: 1.6, speed: 1.05, press: 0.25, dmg: 2, xp: 14 }, pickups: 10,
      boss: { name: '斜影怪', tint: '#ffe0a0', kind: 'press', hp: 170, dmg: 4, shots: 8, diagonal: true, volley: 5, color: '#ffcf6e' } },
    { id: 'silver', name: '斃勒地區', angle: 144, level: 30, tier: 3, ground: '#b9c2cf', accent: '#e6ebf2', sky: '#d4dcea', light: 1.5,
      mobs: { max: 9, mutant: 0.3, hp: 2.4, speed: 1.1, press: 0.3, dmg: 3, xp: 24 }, pickups: 28,
      boss: { name: '銀色手套魔', tint: '#e6ecff', kind: 'press', hp: 320, dmg: 6, shots: 16, volley: 5, color: '#ffffff' } },
    { id: 'horror', name: '恐怖森林', angle: 216, level: 45, tier: 4, ground: '#3b3346', accent: '#57486a', sky: '#241a33', light: 0.7,
      mobs: { max: 10, mutant: 0.45, hp: 3.4, speed: 1.15, press: 0.3, dmg: 4, xp: 34 }, pickups: 10,
      boss: { name: '驚悚夜魔', tint: '#c8a0ff', kind: 'fan', hp: 520, dmg: 8, shots: 12, volley: 5, color: '#b6ff7a' } },
    { id: 'ballad', name: '抒情地區', angle: 288, level: 60, tier: 5, ground: '#f2b8cf', accent: '#ffd6e6', sky: '#ffc6dc', light: 1.45,
      mobs: { max: 15, mutant: 0.5, hp: 4.6, speed: 1.2, press: 0.25, dmg: 5, xp: 46 }, pickups: 12,
      boss: { name: '狂愛女王', tint: '#ffb3d6', kind: 'fan', hp: 760, dmg: 10, shots: 14, volley: 5, color: '#ff4d8d' } },
  ],
  center: { id: 'center', name: '最終舞台', level: 75, tier: 6, sky: '#3a2f5a', light: 1, notesNeeded: 5,
    mobs: { max: 0, mutant: 1, hp: 6, speed: 1.25, press: 0.3, dmg: 6, xp: 60 },
    boss: { name: '邪惡公司老闆', tint: '#ffffff', kind: 'press', hp: 1000, dmg: 8, shots: 16, volley: 5, color: '#7dff6a', final: true } },
  // 地區之間的小路
  wild: { sky: '#9cc6e0', light: 1.3 },

  // 記者意念：飄在空中，保持距離射閃光彈；變異記者一次射三發綠色藥水彈
  press: {
    size: 2.4, radius: 0.5, hp: 2, speed: 2.2, hover: 2.2,
    keepDist: [7, 11], fireEvery: 2.2, shotSpeed: 9, spread: 0.32,
    mutant: { size: 2.8, hp: 4, speed: 2.8, glow: '#7dff6a', tint: '#b6ff9a' },
  },

  // 變異粉絲的撲擊
  lunge: { range: [3, 7], warn: 0.45, time: 0.35, speed: 13, cooldown: 2.6 },

  // 敵人的子彈：飛在腰的高度，跳起來或後仰閃避可以躲掉
  enemyShot: { height: 1.2, hitRadius: 0.75, jumpClear: 1.1, life: 3, size: 0.8 },

  boss: {
    size: 4.6, radius: 1.3,
    keepOut: 4, // 頭目圈外再多這麼多公尺，一般敵人都進不來、也不會在這裡生出來
    wake: 18, leash: 34, arena: 24,
    speed: 3.2, chargeSpeed: 15, chargeWarn: 0.8, chargeTime: 0.6,
    touch: 2.4, pushPlayer: 3,
    restBetween: [1.2, 2],
    drinkAt: 0.5, // 最終魔王血量剩一半時喝藥水
    drinkBoost: { speed: 1.2, scale: 1.2, fire: 0.85 }, // fire：招式間隔倍率（越小越密）
    // 衝撞完會頭暈一下，這段時間受到的傷害加倍，是反擊的好時機
    dizzy: 1.6, dizzyMul: 1.6,
    // 打倒後幾秒復活（隨機落在這個範圍）。復活時玩家如果在頭目圈裡，會等玩家離開再出現
    respawn: [165, 195],
  },
  bigNote: { size: 2.2, radius: 1.6 },

  // 超級麥克風：隨機出現的清場武器，撿到可以存起來，按下去畫面上的敵人全倒
  superMic: {
    dropChance: 0.03, // 擊倒敵人時掉落的機率
    every: [70, 140], // 另外每隔這麼多秒，在玩家附近隨機冒出一支
    dist: [8, 14],
    life: 40, // 放在地上多久沒撿會消失
    max: 3, // 最多存幾支
    radius: 34, // 清場範圍（整個畫面）
    bossDamage: 0.2, // 頭目扣最大血量的比例
    size: 1.7,
  },

  // 節奏值：擊倒敵人、完美閃避會累積，滿了可以放全場安可
  rhythm: { perKill: 4, perBossHit: 0.5, perfectDodge: 15, max: 100 },
  encore: { radius: 20, bossDamage: 0.12 }, // 頭目扣最大血量的比例

  // 等級與經驗值
  level: {
    max: 100,
    xpBase: 8, xpPerLevel: 4, // 升到下一級要 xpBase + 等級 × xpPerLevel
    mutantXp: 2, // 變異敵人經驗值倍數
    pressXp: 1.3,
    bossXp: 25, // 頭目經驗值 = 該區擊倒經驗值 × bossXp
    // 每升一級的成長
    hpPer: 1, // 最大生命 +1
    dmgPer: 0.04, // 傷害 +4%
    speedPer: 0.003, // 移動速度 +0.3%
    ratePer: 0.008, // 射速 +0.8%
    healOnLevel: 0.3, // 升級時回復最大生命的 30%
    // 攻擊範圍隨等級擴大
    rangePer: 0.012, // 射程（子彈飛行時間）每級 +1.2%，Lv100 約 2.2 倍
    sizePer: 0.01, // 子彈大小與命中範圍每級 +1%，Lv100 約 2 倍
    // 音符一次射出的數量（扇形散開）
    spread: [
      { lv: 1, n: 1 },
      { lv: 20, n: 3 },
      { lv: 45, n: 5 },
      { lv: 70, n: 7 },
    ],
    spreadAngle: 0.18, // 每發之間的角度（弧度）
    spreadDamage: 0.35, // 多發時，每多一發總傷害只多 35%（全部打在同一隻身上不會變成好幾倍）
  },

  // 小音符：散落在各地區，撿到得經驗值，過一陣子重新出現
  smallNote: { perRegion: 40, radius: 1, size: 0.75, xp: 0.5, respawn: 90 }, // xp：該區擊倒經驗值的倍數

  save: { key: 'moonstep3.progress', introKey: 'moonstep3.intro', every: 8 },

  minimap: { size: 132, sizeSmall: 104, fanRange: 30 },
  arrow: { showBeyond: 14, ammoBelow: 6 }, // 子彈少於這個數、最近的發光物體又在畫面外，就顯示指向箭頭
};

export const REGION_BY_ID = Object.fromEntries(config.regions.map((r) => [r.id, r]));
