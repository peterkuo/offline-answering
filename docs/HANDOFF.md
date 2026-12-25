# offline-answering 專案交接

## 目標與使用情境
- 深夜給逝者、舊人或說不出口委屈的 100% 本機零留存「空椅」空間。
- 極簡老式答錄機介面：選填撥號（視覺與 DTMF 音，不真的打電話），接通嗶聲後支援：①「靜默打字磁帶模式」（免麥克風權限，輸入文字時卡帶慢速捲動）；②「本機即時波形模式」（可選麥克風即時聲波，絕不錄音、絕不存檔）。按下掛斷後，一聲清脆「喀噠」即刻徹底抹除號碼、文字（含撤銷歷史）、波形與麥克風連線，只留一句「已經掛斷了」。
- 主要裝置：全裝置通用，行動裝置優先（手機單手拇指友善、按鈕 ≥ 44×44px），桌機與橫向自動切換為雙欄機身配置。

## 施工前查核與適用條件
- 查核日期：2026-12-25。已完整閱讀 `webApp/AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`。
- 總控對話已轉達使用者全權授權：自主設計、實作、驗收、本機 Git、GitHub Pages 發布、送入 `webApps` 公開目錄投遞箱與標準收尾。
- 適用判斷：
  - R053 分享二分：純個人即時工具 → 分享鈕置於「？」說明頁頂端，僅分享乾淨網址。
  - R042 署名與他站連結：頁首 `v001 · Beta by TaiOne`（不可點擊純文字、`dir="ltr"`），「？」底部保留「查看 TaiOne 的其他應用程式 ↗」與統一意見許願箱連結。
  - R020 無聲音訊防休眠：嚴禁使用，Web Audio 用畢即回收。
  - 捷徑與多份安裝：零留存工具無個人設定組合需保存，不適用 Siri 捷徑與多份資料隔離，故維持乾淨 `./` 入口。

## 檔案分工、資料保存、版本與快取機制
- 核心檔案：`index.html`、`style.css`、`app.js`、`locales.js`（18 語系全翻譯）、`site.js`、`download.js`、`versions.js`、`sw.js`、`version.js`（`v001`）、`manifest.webmanifest`、`icons/app-{180,192,512}.png`、`offline.html`、`history/index.json`（`[]`）。
- 儲存鍵：僅 `offline-answering.prefs`（`{ schemaVersion: 1, lang, sound }`），完整包覆 `try/catch` 並具損毀 JSON 自癒能力。使用者號碼、文字與麥克風串流 100% 僅留當下記憶體。
- 預覽版號：首版 `v001`（畫面標記 `v001 · Beta`）。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/offline.mjs` 產生完全自包含的 `offline.html`（內含完整 MIT `LICENSE`，排除 `site.js`／`download.js`／`versions.js`，僅白名單放行 `#feedback` 與 `#otherApps` 兩個外部連結）。
- 授權與素材詳見 `docs/RIGHTS.md`；全部程式、SVG、圖示產生器與 Web Audio 音效均為原創 MIT。

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/offline-answering`（公開，`main` 分支，首版推送提交 `2854633ea479be84f13c7dd475680f949fe27597`）
- Pages 來源：`main` 根目錄 `/`（`https_enforced: true`）
- 正式網址：`https://peterkuo.github.io/offline-answering/`
- Pages 建置回條：`gh api repos/peterkuo/offline-answering/pages/builds/latest` 回報 `status: "built"`、`commit: "2854633ea479be84f13c7dd475680f949fe27597"`、`error: null`。
- 備註：目前本機 `gh` OAuth token 未含 `workflow` scope，首版推送已移除 `.github/workflows/verify.yml`（本機與發布前仍完整執行 `node --test tools/verify.mjs`、`stability-lint`、`stability-smoke`）。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄狀態
- Local 測試清單（`webApps.html`）：已登記 `offline-answering`（顯示名「離線答錄機」）並執行 `--refresh`。
- GitHub 公開目錄（`webApps`）：已透過 `publish-app.mjs offline-answering --sync --queue`（避免受本機 `github.io` 連線逾時與 `webApps` 並行搶鎖影響）送入 `directory_queue` 投遞箱，待 `webApps` 專屬窗口執行 `flush` 合併上線；建議公開目錄同步加上 `Beta` 標籤。

## 統計、搜尋驗證及索引狀態
- GoatCounter：程式已內建固定端點 `/offline-answering/`（僅正式站線上頂層可見時送出一次，排除網址參數、片段與輸入）；尚未於後台查驗入帳。
- Google Search Console：尚未設定驗證標籤（首版不沿用其他網站驗證碼）。

## 已測項目與結果、實機待測項目
- `node tools/icons.mjs`：已產生原創極簡雙捲盤卡帶圖示（`180`/`192`/`512` PNG）。
- `node tools/offline.mjs`：已產生可獨立離線執行的 `offline.html`。
- `node --test tools/verify.mjs`：20/20 通過（含零留存靜態守衛、18 語系、`directory-names.json`、R042 `#otherApps` 與意見箱白名單、`site.js` 更新防護）。
- `node ../webapp-kit/tools/stability-lint.mjs offline-answering --strict`：PASS（0 error, 0 warn）。
- `node ../webapp-kit/tools/stability-smoke.mjs offline-answering`：PASS（5/5 gates）。
- 無頭瀏覽器 E2E 實測（15/15 通過）：涵蓋 `zh-TW` 390×844 單手觸控區（全數 ≥44×44px、零水平溢位）、撥號／退格／接通／輸入時雙捲盤實際轉動／掛斷替換 `<textarea>` 節點清空復原棧並顯示「已經掛斷了」／`localStorage` 零使用者資料、麥克風拒權平滑降級並保留提示、「？」頂端分享鈕＋音效開關＋意見箱與 `#otherApps` 連結、`de` 長字與 `ar` RTL 零溢位、桌機 1280×800 雙欄配置、`file://` 直開 `offline.html` 互動正常、0 筆 `console.error`/`pageerror`。
- 實機與線上待測項目：
  - 本機網路對 `peterkuo.github.io` 逾時（`/offline-answering/` 與 `/webApps/` 皆逾時，屬環境網路限制），尚未於此環境直接驗證正式站 HTTP 200 畫面。
  - 待實機驗收：iOS Safari / 主畫面版與 Android Chrome 的安全區留白、硬體靜音鍵對 Web Audio 合成音效影響、實際麥克風權限授權與即時聲波顯示、單手長時間握持手感。
  - 轉正式版（移除 `Beta` 標記）前須通過 `webapp-kit/docs/PERSONA-QA.md` 5 角色黑盒假人驗貨。

## 已知限制與下一步
- 本機 `gh` OAuth token 缺 `workflow` scope，CI 自動化檔 `.github/workflows/verify.yml` 已暫移除；如需啟用 GitHub Actions 驗證，補授 `workflow` scope 後可從範本補回。
- 下一步：由 `webApps` 專屬窗口執行 `node tools/directory-queue.mjs flush` 將 `offline-answering`（`v001 · Beta`）合併公告至公開目錄；並於手機實機掃描開啟正式網址複驗。
