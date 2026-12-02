# 1206 Ashin Worker

The Worker serves the 1206 LINE AI endpoints and the separate 1206 player social system.

## Player social database

The social API uses a dedicated Cloudflare D1 database named `1206ashin-player-social`, bound as `DB`. The deployment workflow provisions the database, applies `migrations/0001_player_social.sql`, and deploys the Worker.

The repository Actions secret `CLOUDFLARE_API_TOKEN` must include these Cloudflare Account permissions:

- Workers Scripts: Edit
- Workers KV Storage: Edit
- D1: Edit

The secret `CLOUDFLARE_ACCOUNT_ID` must point to the account that owns the existing `STORY_KV` namespace. If the workflow reports HTTP 401 from the D1 API, replace `CLOUDFLARE_API_TOKEN` in this repository's Settings → Secrets and variables → Actions with a token that includes Account D1: Edit, then rerun **Deploy 1206 Ashin LINE AI Worker**.

The 1206 social database is separate from 1128. Player accounts, LINE IDs, friend requests, conversations, group membership, and group avatars are not shared between the two projects.
