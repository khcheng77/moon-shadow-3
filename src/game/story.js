import { ALLY } from '../config.js';

// 劇情文字集中在這裡。台詞格式：[說話的人, 內容]
// 說話的人：'mj'、'boss'、'ally:表情'（surprise／question／angry／happy）

/** 開場動畫：每幕一句字幕，img 是要顯示的角色圖（portraits 的 key） */
export const INTRO = [
  { t: '現代，某個安靜的夜晚……', bg: 'radial-gradient(circle at 50% 30%,#1a2a5a,#05030c 70%)', scene: 'city' },
  { t: '邪惡公司的老闆，一直想奪取 Michael 的音樂之力。', bg: 'linear-gradient(#1a0d2a,#05030c)', scene: 'boss' },
  { t: '趁 Michael 熟睡的時候，老闆把他的音樂之力偷走了。', bg: 'radial-gradient(circle at 50% 70%,#2a1840,#05030c 70%)', scene: 'steal' },
  { t: '老闆還和瘋狂科學家繼續合作，做出更多變異藥水。', bg: 'radial-gradient(circle at 50% 60%,#0e3a1e,#05030c 70%)', scene: 'potion' },
  { t: `Michael 醒來之後，又去找${ALLY}求助。`, bg: 'radial-gradient(ellipse at 50% 100%,#2a1840,#05030c 70%)', scene: 'meet' },
  { t: `${ALLY}把更多神奇的發光物體，散布到五大地區。`, bg: 'radial-gradient(circle,#0a1a3a,#05030c 70%)', scene: 'globe' },
  { t: '打倒五個地區的頭目，拿回五個大音符，奪回音樂之力！', bg: 'radial-gradient(ellipse at 50% 100%,#2a1840,#05030c 70%)', scene: 'title' },
];

export const STORY = {
  start: (keys) => [
    ['ally:surprise', '麥克？你的音樂之力怎麼不見了？'],
    ['mj', '我睡一覺起來，全被老闆偷走了。他把力量分成五個大音符，交給五個地區的頭目看守。'],
    ['ally:happy', '別擔心。我已經把發光物體撒到五大地區了，碰到就能拿到靈魂手槍。'],
    ['ally:happy', `地上的小音符也記得撿，可以慢慢找回你的力量。${keys.gun}開槍，節奏值滿了${keys.ult}放全場安可！`],
    ['ally:question', '先從大草原開始吧。頭目在草原最外圍的競技場，地上有一圈綠色的光。'],
    ['mj', '好，我去把音樂搶回來。'],
  ],
  // 拿到各區的大音符
  note: {
    grass: [['ally:happy', '第一個大音符就在大草原！草原執念這種程度，對你來說只是暖身。']],
    lean: [['ally:question', '45 度地區的東西全部是斜的……你怎麼還站得那麼直？'], ['mj', '那是我的拿手動作。']],
    silver: [['ally:happy', '銀色的大音符！斃勒地區的發光物體最多，子彈不夠就回去那裡補。']],
    horror: [['ally:surprise', '你居然從恐怖森林活著出來了！那裡連我都不敢去。']],
    ballad: [['ally:angry', '抒情地區的粉絲多到誇張，老闆一定給他們喝了一大堆藥水！'], ['mj', '幸好音符比粉絲多。']],
  },
  remain: (n) => [['ally:question', `還差 ${n} 個大音符。小地圖上可以看到每個地區，等級不夠的話先撿小音符、打手下練一練。`]],
  open: [
    ['ally:surprise', '五個大音符都到齊了！地圖中央的音符結界打開了！'],
    ['mj', '老闆就在最終舞台。'],
    ['ally:angry', '他手上還有最後一瓶變異藥水，小心！'],
  ],
  final: [
    ['boss', '你竟然把五個大音符都拿回去了！'],
    ['mj', '把音樂之力還給我。'],
    ['boss', '想要？那就來拿！我還有最後一瓶變異藥水！'],
  ],
  ending: [
    ['ally:happy', '你做到了，麥克！音樂之力回來了！'],
    ['mj', '謝謝你。這次的舞台，換大家一起跳。'],
  ],
  // 回去找川普聊天
  chat: [
    [['ally:happy', '發光物體被撿走之後，過一陣子會在原地再出現。']],
    [['ally:question', '身上冒綠光的是喝了藥水的變異敵人，會先閃一下再撲過來，看到就後仰閃避！']],
    [['ally:happy', '後仰閃避剛好躲過攻擊，節奏值會一口氣漲很多。']],
    [['ally:question', '記者的閃光彈飛在腰的高度，跳起來就能躲。']],
    [['ally:surprise', '每個地區的入口都有寫建議等級，等級不夠就先練功。']],
    [['ally:happy', '等級越高，音符飛得越遠、越大顆，還會一次射好幾發。']],
    [['ally:happy', '看到彩虹色的超級麥克風一定要撿！存起來，危險的時候一次清光整個畫面。']],
  ],
};
