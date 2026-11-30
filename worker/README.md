# 1206 阿信 LINE AI Worker

這是 `1206ashin` 專用的獨立 Cloudflare Worker，與 `1128hbd-line-ai` 分開部署、分開設定。

## AI 人設與模型

- 對話角色：陳信宏／阿信，已經和玩家是戀人。
- 語言：繁體中文、軟軟的台灣國語；平時很少爆粗口。
- 文字模型：`deepseek-v4-pro`
- 圖片／自訂貼圖辨識：`deepseek-flash`
- 本階段不生成語音、不接電話、不使用語音克隆。
- 聊天歷史、共同記憶和手機當地時間由 1206 前端傳入；API Key 只保存在 Cloudflare Worker Secret。

## Endpoint

- Health: `https://1206ashin-line-ai.332128272.workers.dev/health`
- Chat: `https://1206ashin-line-ai.332128272.workers.dev/chat`

## 一次性設定

### 1. GitHub Actions 部署憑證

在 GitHub 的 `zzymumu/1206ashin` 倉庫：

**Settings → Secrets and variables → Actions → New repository secret**

新增：

- `CLOUDFLARE_API_TOKEN`：有 Workers Scripts Edit 權限的 Cloudflare API Token
- `CLOUDFLARE_ACCOUNT_ID`：Cloudflare Account ID

如果 1128 倉庫已經有這兩個值，可以在 Cloudflare/GitHub 的原始設定處取用，再分別新增到 1206 倉庫；GitHub 不會自動把一個倉庫的 Secrets 分享給另一個倉庫。

### 2. DeepSeek API Key

Worker 首次部署後，進入 Cloudflare：

**Workers & Pages → 1206ashin-line-ai → Settings → Variables and Secrets → Add**

新增 Secret：

- Name: `DEEPSEEK_API_KEY`
- Value: 你的 DeepSeek API Key

可以使用你原本的 DeepSeek Key，但必須在這個新 Worker 裡獨立新增；不要把 Key 寫進前端或提交到 GitHub。

可選的普通環境變數：

- `DEEPSEEK_MODEL`：預設 `deepseek-v4-pro`
- `DEEPSEEK_VISION_MODEL`：預設 `deepseek-flash`

## 自動部署

新增或修改 `worker/index.js` 後，GitHub Actions 會自動部署 Worker。若還沒有設定 Cloudflare GitHub Secrets，部署工作流程會安全跳過；GitHub Pages 仍可獨立部署。
