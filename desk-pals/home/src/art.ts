import { Path, Script } from 'scripting'
import { restingFrame, actionBox, outfitBox, bathBox } from './layout'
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


// Keep at most one clothing sheet open while resolving a companion's two poses.
export function tailor(id: Person, look: number) {
  let clothes: UIImage | null = null
  if (look > 0) {
    try { clothes = asset(id + '-look' + look) } catch {}
  }
  return (asleep: boolean, frame: number): UIImage | null => {
    if (!clothes) return null
    const b = outfitBox(id, asleep, frame)
    const u = clothes.width / 864
    try {
      return clothes.croppedTo({x:b.x*u, y:b.y*u, width:b.width*u, height:b.height*u}) ?? null
    } catch { return null }
  }
}

let bathSheet: UIImage | null = null
export function bathLayer(slot: number) {
  if (!bathSheet) bathSheet = asset('bath')
  const r = bathBox(slot)
  const u = bathSheet.width / 1152
  const image = bathSheet.croppedTo({x:r.x*u,y:r.y*u,width:r.width*u,height:r.height*u})
  if (!image) throw new Error('浴室素材無法讀取。')
  return image
}
export function bathHead(id: Person, face: number) {
  const p = portrait(id, false, face)
  const head = p.croppedTo({x:0,y:0,width:p.width,height:Math.round(p.height*241/350)})
  if (!head) throw new Error('表情素材無法讀取。')
  return head
}

// Only water, bubbles and the toy change. One small atlas for both companions.
let waterSheet: UIImage | null = null
export function waterLayer(slot: number, beat: number) {
  if (!waterSheet) waterSheet = asset('water')
  const cell = waterSheet.width / 3
  return waterSheet.croppedTo({x:cell*beat, y:cell*slot, width:cell, height:cell})
}
