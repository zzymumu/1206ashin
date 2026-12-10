# Voice Memos audio uploads

Upload the recording files for this phone into this folder only.

## File naming
- Use unique English names with numbers and hyphens.
- 1128 example: `1128-001.m4a`, `1128-002.m4a`
- 1206 example: `1206-001.m4a`, `1206-002.m4a`
- Keep the `.m4a` extension.

## Important
After uploading audio files, add a matching entry for each file to the sibling file:
`../manifest.json`

Each entry needs:
- `id`: unique ID, e.g. `1128-001` or `1206-001`
- `title`: display title in Voice Memos
- `category`: usually `一般`
- `recordedAt`: recording date/time in ISO 8601 format
- `duration`: length in seconds
- `src`: path beginning with `assets/voice-memos/audio/`

Do not rename or delete `manifest.json`. Audio files uploaded to this folder will not appear in the app until their entries are added to the manifest.
