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
- 儲存庫：`https://github.com/peterkuo/offline-answering`（公開，`main` 分支）
- Pages 來源：`main` 根目錄 `/`
- 正式網址：`https://peterkuo.github.io/offline-answering/`
- 備註：目前本機 `gh` OAuth token 未含 `workflow` scope，首版推送已移除 `.github/workflows/verify.yml`（本機與發布前仍完整執行 `node --test tools/verify.mjs`、`stability-lint`、`stability-smoke`）。

## 本次狀態（已建倉，正在推送並啟用 Pages）
- `node tools/icons.mjs`：已產生原創極簡雙捲盤卡帶圖示（`180`/`192`/`512` PNG）。
- `node tools/offline.mjs`：已產生可獨立離線執行的 `offline.html`。
- `node --test tools/verify.mjs`：20/20 通過（含零留存靜態守衛、18 語系、`directory-names.json`、R042 `#otherApps` 與意見箱白名單、`site.js` 更新防護）。
- `node ../webapp-kit/tools/stability-lint.mjs offline-answering --strict`：PASS（0 error, 0 warn）。
- `node ../webapp-kit/tools/stability-smoke.mjs offline-answering`：PASS（5/5 gates）。
- 無頭瀏覽器 E2E 實測（15/15 通過）：涵蓋 `zh-TW` 390×844 單手觸控區（全數 ≥44×44px、零水平溢位）、撥號／退格／接通／輸入時雙捲盤實際轉動／掛斷替換 `<textarea>` 節點清空復原棧並顯示「已經掛斷了」／`localStorage` 零使用者資料、麥克風拒權平滑降級並保留提示、「？」頂端分享鈕＋音效開關＋意見箱與 `#otherApps` 連結、`de` 長字與 `ar` RTL 零溢位、桌機 1280×800 雙欄配置、`file://` 直開 `offline.html` 互動正常、0 筆 `console.error`/`pageerror`。
- 待辦：待 `gh-throttle.mjs` 冷卻結束後建倉推送至 `peterkuo/offline-answering`、啟用 GitHub Pages、驗收正式站、送入 `publish-app.mjs --publish --auto-queue` 投遞箱並補完最終線上網址紀錄。
