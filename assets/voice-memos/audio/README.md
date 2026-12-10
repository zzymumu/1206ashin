# Voice Memos audio uploads

Upload this phone's MP3 recordings into this folder only.

## File naming
- Use unique English names with numbers and hyphens.
- Examples: `1206-001.mp3`, `1206-002.mp3`
- Keep the `.mp3` extension.

## Important
After uploading audio files, add a matching entry for each file to the sibling file:
`../manifest.json`

Each entry needs:
- `id`: unique ID, e.g. `1206-001`
- `title`: display title in Voice Memos
- `category`: usually `一般`
- `recordedAt`: recording date/time in ISO 8601 format
- `duration`: length in seconds
- `src`: path beginning with `assets/voice-memos/audio/`, ending in the exact MP3 filename

Do not rename or delete `manifest.json`. Uploaded audio files will not appear in the app until their entries are added to the manifest.
