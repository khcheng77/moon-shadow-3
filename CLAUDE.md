# 月影舞步 3 — 專案約定

《月影舞步》第三代：開放世界 3D 動作網頁遊戲。Michael 在一張大地圖上自由移動，鏡頭固定斜俯視，角色是紙片人（billboard）。
**桌機與手機瀏覽器都要能玩。** 開工前先讀 `HANDOFF.md`。

## 技術約定

- **Vite + Three.js（npm，0.187）**，純 JavaScript（ES modules）。不用 TypeScript，不用遊戲框架，**不用 Rapier**（障礙物一律圓形碰撞）。
- **依功能拆檔**：
  - `src/main.js` 進入點，只負責載入圖集與啟動
  - `src/config.js` **所有可調數值**（地區、建議等級、速度、血量、冷卻…）
  - `src/game/` 遊戲主體、迴圈、世界
  - `src/entities/` 玩家、敵人、紙片人基底
  - `src/systems/` 碰撞、鏡頭、射擊、發光物體、生怪、特效、音效
  - `src/input/` 鍵盤、搖桿、按鈕
  - `src/ui/` HUD、面板
  - `src/utils/` 與遊戲無關的小工具
- **紙片人**（`entities/Billboard.js`）：平面錨點在腳底、每幀複製鏡頭朝向、`MeshBasicMaterial` + `alphaTest .45`、換姿勢靠 texture offset、左右翻轉靠 `scale.x`、腳下圓形假影子。建築與樹用真的陰影。之後有 3D 模型再逐隻替換。
- **鏡頭**：偏移 (0,15,17)，fov 38（直式 52），只平移不旋轉。
- **遊戲迴圈**：固定步長 1/60 秒更新邏輯（`Game.update`），渲染每幀一次（`Game.render`）。
- **輸入**：Pointer Events，以 `pointerId` 分多點觸控。`pressed()` 用「這一步內按過」判定，快速點一下不會漏。
- **手機效能**：樹、石頭用 InstancedMesh；陰影只算玩家周圍；pixelRatio 上限 2。
- **存檔鍵**用 `moonstep3.*`，不要和第一、二代撞到。

## 分階段計畫（一次一階段，完成後推到 main、停下等使用者試玩）

1. ✅ 專案骨架：Vite 專案、config、固定步長、Actions 部署、大草原區、衝刺與後仰閃避
2. ✅ 大地圖：五區地形與主題（45 度、斃勒、恐怖森林、抒情）、區域邊界、小地圖與指向箭頭
3. ✅ 戰鬥內容：記者、變異敵人的特殊招式、五區頭目、大音符、全場安可
4. ✅ 成長系統：小音符、等級 1–100、經驗值（小音符＋擊倒敵人＋頭目）、HUD、存檔
5. ✅ 劇情：開場動畫、川普對話、中央最終魔王、結局

## 常用指令

```bash
npm install
npm run dev      # 開發伺服器（已開 host，可用手機連同網段測試）
npm run build    # 產出 dist/
```

開發模式下 console 有 `__game`（遊戲實例）與 `__config`（即時調數值）。

## 發布

推到 `main` 後，`.github/workflows/deploy-pages.yml` 會 build 並部署到 GitHub Pages。
儲存庫 Settings → Pages → Source 要選 **GitHub Actions**（不是 Deploy from a branch）。
