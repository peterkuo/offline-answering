# offline-answering 素材與授權

起始程式、通用翻譯與工具來自本機 `webapp-kit`，包含既有 MIT 授權的共用部分，保留原聲明。主畫面圖示由 `tools/icons.mjs` 程式繪製，內頁卡帶與按鍵圖示皆為原創線條 SVG，字型使用系統字型，按鍵音、嗶聲與掛斷「喀噠」聲皆由 Web Audio API 即時合成，無任何外部素材或執行期 CDN。TaiOne 僅作個人筆名，商標已查核過，不再重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| `webapp-kit` 起始範本與 18 語系共用殼 | TaiOne / MIT License | 保留著作權與授權聲明 | `LICENSE`、`offline.html`（2026-12-25） |
| `offline-answering` 產品程式、SVG、圖示產生器與 Web Audio 合成音效 | TaiOne / MIT License（原創） | 保留著作權與授權聲明 | `LICENSE`、`offline.html`（2026-12-25） |
| ITU-T DTMF 雙音頻率標準常數 | 公開電信技術標準（非受著作權保護之數值） | 自由實作 | `app.js`（2026-12-25） |

## 歷史版本

每次封存核對原版 `LICENSE`、第三方素材與再散布條件，保留原始署名及完整授權。首版 `v001 · Beta` 無前次公開版本，`history/index.json` 為 `[]`。歷史檔不載入統計。

## 瀏覽統計（2026-12-25）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽。未散布第三方統計程式。固定路徑 `/offline-answering/` 與標題 `offline-answering`，排除網址參數、操作與輸入。服務會處理 IP 與瀏覽器資訊以辨識工作階段。見[隱私說明](https://www.goatcounter.com/help/privacy)和[使用條款](https://www.goatcounter.com/help/terms)。本機預覽、`file://` 與下載版 `offline.html` 不啟用。

## 麥克風與隱私聲明

僅在使用者切換至「本機即時波形」並主動按下「撥出」後呼叫 `navigator.mediaDevices.getUserMedia({ audio: ... })`。串流僅送入 `AnalyserNode` 繪製即時波形，不接 `AudioContext.destination`、不使用 `MediaRecorder`、不建立音訊檔、不上傳或儲存任何音訊。
