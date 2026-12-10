# Apple Music / MusicKit setup

The in-app player uses Apple's official MusicKit on the Web. Each player authorizes their own Apple Account; the project does not share a maintainer's Apple Music login or Music User Token.

## 1. Apple Developer setup

An Apple Developer Program account with permission to manage identifiers and keys is required.

Create a separate Media ID for each project in Certificates, Identifiers & Profiles → Identifiers → + → Media IDs:

- 1128: com.zzymumu.1128.music
- 1206: com.zzymumu.1206.music

Enable the MusicKit service for each Media ID and register it. Then create a Media Services private key for each project, enable MusicKit, associate it with the matching Media ID, and download the .p8 key. Save each Key ID and the Apple Developer Team ID.

Apple's setup guide: https://developer.apple.com/help/account/capabilities/create-a-media-identifier-and-private-key/

## 2. Add Cloudflare Worker secrets

Do not commit .p8 files, private keys, developer tokens, or Music User Tokens to GitHub or the frontend.

In Cloudflare Dashboard, open Workers & Pages, select the corresponding Worker, then Settings → Variables and Secrets → Add → Secret. Add these three secrets to each Worker:

- APPLE_MUSIC_TEAM_ID: your Apple Developer Team ID
- APPLE_MUSIC_KEY_ID: the Key ID for that project's MusicKit key
- APPLE_MUSIC_PRIVATE_KEY: the complete contents of that project's .p8 private-key file

Workers:

- 1128: 1128hbd-line-ai
- 1206: 1206ashin-line-ai

Use the 1128 Media ID/key only for the 1128 Worker, and the 1206 Media ID/key only for the 1206 Worker. Keep the key private.

## 3. Verify

After the Worker has been deployed with the secrets, open:

- https://1128hbd-line-ai.332128272.workers.dev/music/developer-token
- https://1206ashin-line-ai.332128272.workers.dev/music/developer-token

A successful response contains ok: true and a short-lived developerToken. Do not share or publish the token. If the endpoint reports that credentials are not configured, check that all three secrets were added to that Worker.

The frontend loads the official MusicKit JS library from Apple's CDN. Players tap 連接帳號 once and authorize their own Apple Music account. Full-song playback requires an active Apple Music subscription and is subject to catalog availability in the player's storefront.
