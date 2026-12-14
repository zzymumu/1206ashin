import { Path, Script } from 'scripting'
import { restingFrame } from './layout'
import type { Person } from './replies'

// Portraits are ordinary transparent PNGs, usable with older Scripting releases.
function asset(name: string): UIImage {
  const image = UIImage.fromFile(Path.join(Script.directory, 'art', name + '.png'))
  if (!image) throw new Error('找不到 ' + name + '.png，請重新匯入完整安裝包。')
  return image
}

let sheet: UIImage | null = null

export function portrait(id: Person, asleep = false): UIImage {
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
