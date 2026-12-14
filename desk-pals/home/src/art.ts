import { Path, Script } from 'scripting'
import { restingFrame, actionBox } from './layout'
import type { Person } from './replies'

// Portraits are ordinary transparent PNGs, usable with older Scripting releases.
function asset(name: string): UIImage {
  const image = UIImage.fromFile(Path.join(Script.directory, 'art', name + '.png'))
  if (!image) throw new Error('找不到 ' + name + '.png，請重新匯入完整安裝包。')
  return image
}

let sheet: UIImage | null = null

function posePath(id: Person, frame: number) {
  return Path.join(FileManager.appGroupDocumentsDirectory, 'PocketPals-1.2-' + id + '-' + frame + '.png')
}

// Keep only a single 418 point tile per speaker in the Home Screen extension.
// The app can prepare this cache once. It is optional and never required at runtime.
export function prepareFaces(id: Person) {
  const faces = asset(id + '-faces')
  for (let frame = 0; frame < 9; frame++) {
    const tile = faces.croppedTo(actionBox(frame, faces.width, faces.height))
    if (!tile) throw new Error(id + ' 表情圖檔無法讀取。')
    try {
      const png = tile.toPNGData()
      if (png) FileManager.writeAsDataSync(posePath(id, frame), png)
    } catch {
      // Some extensions can't access the cache. Use the bundled sheet directly.
    }
  }
}

function expression(id: Person, frame: number) {
  try {
    const path = posePath(id, frame)
    const cached = FileManager.existsSync(path) ? UIImage.fromFile(path) : null
    if (cached) return cached
  } catch {}
  const faces = asset(id + '-faces')
  return faces.croppedTo(actionBox(frame, faces.width, faces.height))
}

export function portrait(id: Person, asleep = false, frame = -1): UIImage {
  if (!asleep && frame >= 0 && frame < 9) {
    try {
      const reaction = expression(id, frame)
      if (reaction) return reaction
    } catch {}
  }
  if (!asleep) return asset(id + '-front')
  if (!sheet) sheet = asset('rest')
  const box = restingFrame(id)
  const unit = sheet.width / 1254
  const image = sheet.croppedTo({
    x: box.x * unit, y: box.y * unit,
    width: box.width * unit, height: box.height * unit
  })
  if (!image) throw new Error('睡姿圖檔讀取失敗，請重新匯入完整安裝包。')
  return image.preparingThumbnail({width: 570, height: 410}) ?? image
}
