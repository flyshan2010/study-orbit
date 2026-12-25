# 自學星圖（study-orbit）

學生自學闖關的前台。純靜態、零相依、`noindex`；GitHub Pages：`https://flyshan2010.github.io/study-orbit/`。

- **題本**：從班網讀 `../class-website/data/study-orbit/`（班網同步產生，公開、無學生資料）。本站只讀。
- **規則**：`src/rules.mjs` 由 `build.py` 從班網正本 `class-website/scripts/classos/study-orbit/rules.mjs` 複製，**勿手改**。
- **建置**：`python3 build.py` → `index.html`；測試：`node --test test/*.test.mjs`。
- **目前階段**：全班使用中（登入、上傳、排行榜、島心試煉、百鍊之塔都已上線）；2026-12-25 地圖換成真實景 3D 日式萌版（P4）。
- 規格正本（不在本 repo，都在 `班級事務/ClassOS_v3.5_藍圖/`）：`SPEC_自學星圖_P2前台與線上紀錄.md`、P3，地圖看 `SPEC_自學星圖_P4真實景3D地圖.md`。

| 檔案 | 內容 |
|---|---|
| `src/shell.html`、`src/style.css`、`src/map.css` | 頁面骨架與樣式；`map.css` 只放地圖的樣式 |
| `assets/poster-*.webp` | 四季開場圖（3D 地圖畫好前先看到的圖） |
| `src/data.js` | 讀題本檔、排出地圖資料、依班網行事曆判斷「這次要考／考過了／不考試」 |
| `src/map3d/` | 真實景 3D 地圖（WebGL2），只露出 `MAP3D`：`mod.js` 外殼、`geo.js`／`props.js` 造型、`world.js` 島與場景、`life.js` 居民與動物、`render.js` 繪圖、`view.js` 鏡頭與操作 |
| `src/map.js` | 平面地圖（3D 跑不動時的退路）、四季與節氣 |
| `src/play.mjs` | 出題與判題（純函式，有測試） |
| `src/game.js` | 闖關畫面、秘笈卡、故事卡、複習卡冊 |
| `src/app.js` | 存檔、作答事件、側欄、「接著玩」下一關 |
| `src/api.js`、`src/sync.mjs` | 登入、上傳與合併紀錄 |
| `src/tower.js`、`src/chart.mjs` | 百鍊之塔、自學情況圖表 |
| `src/music.js` | 各區背景音樂與音效（程式合成，無音檔） |
| `src/boot.js` | 開機；3D 失敗自動改平面地圖；`MAP3D_ON=false`＝全班退回平面地圖 |
