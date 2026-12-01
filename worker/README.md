# 1206 阿信 LINE AI Worker

這是 `1206ashin` 專用的獨立 Cloudflare Worker，與 `1128hbd-line-ai` 完全分開部署、分開設定。阿信核心人設、故事存檔、聊天記憶和創作者管理資料仍保留在 1206 專案。

## 玩家自己的 AI API（BYOK）

- 玩家在 iPhone **設定 → AI 模型設定** 自行選擇 DeepSeek、OpenAI 或自訂 OpenAI 相容 Chat Completions 服務。
- 玩家自行填入 API Key、模型名稱，以及可選的圖片理解模型。
- 預設模型欄位：DeepSeek 使用 `deepseek-v4-pro`，圖片模型預設 `deepseek-flash`；OpenAI 預設填入 `gpt-4.1-mini`，玩家可自行修改。
- 聊天請求由瀏覽器帶上玩家自己的 API 設定，Worker 僅在當次請求中轉送，不把 Key 寫入 Cloudflare Secrets、KV、GitHub 或應用程式資料庫，也不應記錄 request body。
- Worker 不再讀取或回退使用管理者的 `DEEPSEEK_API_KEY`。
- 玩家設定保存在自己的瀏覽器本機；不會跨裝置同步。請使用可撤銷、可設定額度的專用 API Key。
- 圖片訊息使用玩家填寫的圖片模型；若留空則沿用聊天模型。所選模型必須支援視覺輸入。

## 玩家自己的語音服務（選填）

- 玩家可在同一頁填入自己的 GuluGulu／FuwaFuwa TTS API Key 和音色 ID。
- Worker 不再使用管理者的 `GULUGULU_API_KEY` 或 `GULUGULU_VOICE_ID`。
- 沒有填語音設定時，文字聊天仍可使用；語音請求會回傳文字，不會使用管理者的語音額度。

## 玩家上傳的模擬器文件

- 在 LINE → 我的故事 → 建立／編輯故事設定中，可上傳 TXT、MD、JSON、CSV、PDF、DOCX。
- 每個故事最多 8 份，每份最多 12 MB；文字擷取後每份最多保留 25,000 字。
- PDF 由 PDF.js 解析，DOCX 由 Mammoth 解析；原始檔案不會上傳到 Worker。
- 擷取文字保存在玩家瀏覽器的 IndexedDB，並以故事 ID 分開保存；切換故事不會混用文件。
- 只有勾選「納入」的文件文字會隨聊天請求送入 AI 上下文。Worker 對每次請求最多接收 8 份、合計 36,000 字。
- 文件作為目前故事的補充參考；與玩家目前明確設定或最新指示衝突時，以目前明確設定和最新指示為準。

## 公開玩家開放狀態

- 1206 公開手機入口已重新開放。
- Worker 的 `PLAYER_AI_MAINTENANCE` 設為 `false`，公開 `/chat` 和 `/test-api` 可供玩家使用。
- 每位玩家必須在 iPhone **設定 → AI 模型設定** 填入自己的 AI API Key 和模型；沒有設定時，聊天不會使用專案管理者的 API Key。
- 語音為選用功能；玩家需自行填入 GuluGulu／FuwaFuwa TTS API Key 和音色 ID。未設定語音時仍可使用文字聊天。
- 玩家 API 設定保存在各自瀏覽器本機，不會跨裝置同步。請勿要求玩家提供或共用自己的 API Key。

## 專案管理者私人測試入口

- 私人測試網址：`https://zzymumu.github.io/1206ashin/?owner-test=1`
- 這不是公開入口：頁面會要求原本的創作者管理密碼，並透過 `/admin/login` 取得 12 小時有效的簽章 Session。簽章直接使用同一個 `ADMIN_PASSWORD`，不再需要另外設定 `ADMIN_SESSION_SECRET`。
- Worker 的 `/owner-test/session`、`/owner-test/chat`、`/owner-test/test-api` 每次都會使用 `ADMIN_PASSWORD` 驗證簽章 Session；沒有有效登入時一律回傳 401。
- 私人測試登入只把 Session 暫存在目前瀏覽器分頁的 `sessionStorage`，不會把密碼或 Token 放進網址。
- 私人測試入口仍可用於管理者排查；一般玩家請使用正式網址，不要分享管理者測試密碼或登入中的測試分頁。
- 請勿把私人測試密碼或已登入的測試分頁交給玩家。測試完成可點右上角「私人測試模式 · 登出」，或直接關閉分頁。

## Endpoint

- Health: `https://1206ashin-line-ai.332128272.workers.dev/health`
- Chat: `https://1206ashin-line-ai.332128272.workers.dev/chat`
- API connection test: `https://1206ashin-line-ai.332128272.workers.dev/test-api`（目前維護期間同樣封鎖）

## GitHub Actions 部署憑證

在 GitHub 的 `zzymumu/1206ashin` 倉庫：

**Settings → Secrets and variables → Actions → New repository secret**

新增：

- `CLOUDFLARE_API_TOKEN`：有 Workers Scripts Edit 權限的 Cloudflare API Token
- `CLOUDFLARE_ACCOUNT_ID`：Cloudflare Account ID

這兩項只用於 GitHub Actions 部署 Worker，與玩家 AI API Key 無關。若 1128 倉庫已經有這兩個值，仍需在 1206 倉庫獨立新增。

## 創作者管理

既有創作者登入與 `STORY_KV` 公共模板功能保留。只需在 Cloudflare Worker Secret 設定 `ADMIN_PASSWORD`；它同時用於密碼驗證與 Session 簽章，不再需要 `ADMIN_SESSION_SECRET`。`STORY_KV` 綁定仍獨立管理；不要把玩家的 API Key 或私人故事文件放入公共 KV。

## 自動部署

- 修改 `index.html` 會觸發 GitHub Pages 部署，但前端維護畫面仍會保留。
- 修改 `worker/index.js` 會觸發 1206 專用 Worker 部署；本次版本保留 `PLAYER_AI_MAINTENANCE = true`，部署後仍不會開放聊天或 API 測試。
- 1206 與 1128 的 Worker、API 設定和資料庫互不共用。
