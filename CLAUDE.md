# study-orbit（自學星圖前台）專屬規則

- 改完 `src/` 一律 `python3 build.py` 再 `node --test test/*.test.mjs`，`index.html` 與 src 一起提交。
- **3D 地圖以 `src/map3d/` 為準**（真實景日式萌版，2026-12-25 換正式頁；規格 `../ClassOS_v3.5_藍圖/SPEC_自學星圖_P4真實景3D地圖.md`）。居民與動物、四季日夜、地圖排法、快速前往列是老師定案，不可自行更動；要變快只准降清晰度，不准減內容。`map3d/` 不可直接讀 DATA／APP（build.py 會擋）。
- 出事時全班退回平面地圖：`src/boot.js` 的 `MAP3D_ON` 改 `false` 再建置推送。整頁退回舊版：`git checkout 68af9ba -- index.html`＋推送（`src/` 不動，下次 build 會蓋回新版）。
- 大改版要先出預覽頁：`build.py` 的 `WIP` 改 `True`，只寫 `preview/wip/index.html`；換正式頁後改回 `False` 並刪預覽頁。
- **`src/rules.mjs` 勿手改**：正本在 `../class-website/scripts/classos/study-orbit/rules.mjs`，改正本後跑 build.py（測試會比對）。
- 本站只讀班網 `data/study-orbit/`；**不得放任何座號以外的學生資料**，畫面只顯示座號。
- 預覽：拷到 scratchpad 模擬 Pages 目錄（`/study-orbit/` 與 `/class-website/data/` 並列）再起伺服器；量 RWD 用無頭 Chromium（預覽窗格在背景時量測不算數）。
- 規格與施作紀錄：`../ClassOS_v3.5_藍圖/SPEC_自學星圖_P2前台與線上紀錄.md` §13、§15。
