# 1206 · 陳信宏 iPhone

A standalone iPhone-style simulator project for the December 6 version.

## Included

- iPhone-style lock screen, four-digit passcode unlock (**1206**), home screen, dock, and Control Center
- Separate lock-screen and home-screen wallpapers; both can be changed and are saved locally in the browser
- Basic phone apps and app navigation
- LINE with one contact: 陳信宏
- Text LINE chat with locally saved message history and shared-memory context
- Dedicated Chen Xinhong AI Worker using DeepSeek V4 Pro for text and DeepSeek Flash for image turns
- No voice generation or voice calls in this phase

## AI setup

The frontend calls the separate Worker at:

`https://1206ashin-line-ai.332128272.workers.dev/chat`

Deployment and API-key setup instructions are in [worker/README.md](worker/README.md).

The 1206 Worker, prompt, and secrets are independent from the 1128hbd project.

## Deploy

GitHub Pages deploys automatically from `main` through `.github/workflows/pages.yml`.
The AI Worker deploys through `.github/workflows/cloudflare-worker.yml` after Cloudflare deployment secrets are added to this repository.
