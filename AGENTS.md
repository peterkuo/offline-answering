# offline-answering 專案規則

此為獨立的 GitHub Pages 純靜態 Web App「離線答錄機」（Offline Answering），首版 `v001 · Beta`。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節（`TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`）。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新（`node ../webapp-kit/tools/audit.mjs changes offline-answering`），再按固定順序查 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一層與第二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。
- 寫入前先以 `node ../webapp-kit/tools/lock.mjs acquire offline-answering <識別> <摘要>` 取得鎖，收尾時釋放鎖（絕不把 token 寫入文件、Git 或公開回覆）。
- 本專案為純個人即時工具（R053）：**分享按鈕置於「？」說明頁頂端**，只分享乾淨正式網址，絕不夾帶號碼或文字；主畫面不放分享鈕、不放廣告與心靈雞湯文案。
- **零留存底線**：禁止使用 `MediaRecorder`、`sessionStorage`、`IndexedDB`、`cookie`、`Blob` 保存任何使用者輸入／音訊；`localStorage` 僅允許儲存 `offline-answering.prefs`（`schemaVersion: 1`、`lang`、`sound`）。掛斷時必須替換 `#tapeInput` 節點清掉復原棧、立即 `track.stop()`、清空畫布並回收 `AudioContext`。
- 版號 `version.js` 嚴守三位數 `v001` 格式；首版 `Beta` 階段僅在頁首版號旁顯示低調 `· Beta`。轉正式版（移除 `Beta`）前須通過 `webapp-kit/docs/PERSONA-QA.md` 5 角色黑盒假人驗貨。
- 預覽與測試：`node tools/prepare-preview.mjs`、`node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs offline-answering`、`node ../webapp-kit/tools/stability-smoke.mjs offline-answering`。
- 發布：`node ../webapp-kit/tools/publish-app.mjs offline-answering --publish --auto-queue`（遵守 `gh-throttle.mjs` 建倉節流）。
