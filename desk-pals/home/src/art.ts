import { Path, Script } from 'scripting'
import type { Person } from './replies'

// Mask only the white area connected to the outside of the printed portrait.
// Do not key out enclosed whites, e.g. the glints in the eyes and the shoes.
function exteriorMask(width: number, height: number, rgba: Uint8Array) {
  if (rgba.length !== width * height * 4) throw new Error('無法讀取圖像色彩')
  const queue = new Int32Array(width * height)
  let head = 0, tail = 0
  function mark(p: number) {
    const i = p * 4
    if (rgba[i + 3] && Math.min(rgba[i], rgba[i+1], rgba[i+2]) >= 188) {
      rgba[i+3] = 0
      queue[tail++] = p
    }
  }
  for (let x = 0; x < width; x++) {
    mark(x)
    mark((height - 1) * width + x)
  }
  for (let y = 0; y < height; y++) {
    mark(width * y)
    mark(width * (y + 1) - 1)
  }
  while (head < tail) {
    const p = queue[head++]
    if (p % width !== 0) mark(p - 1)
    if (p % width !== width - 1) mark(p + 1)
    if (p >= width) mark(p - width)
    if (p + width < width * height) mark(p + width)
  }
  if (tail < 0.02 * width * height || tail > 0.76 * width * height) throw new Error('圖像邊界不完整')
}

export function portrait(id: Person): UIImage {
  const path = Path.join(FileManager.appGroupDocumentsDirectory, 'PocketPals-' + id + '-mask-v1.png')
  if (FileManager.existsSync(path)) {
    const cached = UIImage.fromFile(path)
    if (cached) return cached
  }
  const image = UIImage.fromFile(Path.join(Script.directory, 'art', id + '.png'))
  if (!image) throw new Error('找不到 ' + id + ' 圖檔，請重新匯入完整安裝包。')
  const refWidth = id === '1128' ? 1774 : 1254
  const x = id === '1128' ? 162 : 123
  const w = id === '1128' ? 748 : 1050
  const cut = image.croppedTo({
    x: image.width * x / refWidth, y: 0, width: image.width * w / refWidth, height: image.height
  })
  const small = cut?.preparingThumbnail({width: 420, height: 490})
  if (!small) throw new Error('圖檔讀取失敗，請重新執行。')
  const pixels = small.getPixelData()
  const rgba = pixels?.data.toUint8Array()
  if (!pixels || !rgba) throw new Error('請更新 Scripting 後再試。')
  const {width, height} = pixels
  exteriorMask(width, height, rgba)
  const view = typeof UIImage.fromRGBA === 'function'
    ? UIImage.fromRGBA(width, height, rgba)
    : UIImage.fromPixels({width, height, data: rgba})
  try {
    const png = view.toPNGData()
    if (png) FileManager.writeAsDataSync(path, png)
  } catch {
    // The in-memory view can still render even if caching is unavailable.
  }
  return view
}
