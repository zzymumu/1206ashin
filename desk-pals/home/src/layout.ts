import type { Person } from './replies'

// Integer coordinates in the bundled transparent sprite sheet.
// The gap at y=627 separates the two sleeping poses.
export function restingFrame(id: Person) {
  return id === '1128'
    ? {x: 132, y: 2, width: 874, height: 624}
    : {x: 148, y: 641, width: 982, height: 612}
}

export function peekLayout(pose: string, width: number, height: number) {
  const sign = pose === 'left' ? -1 : pose === 'right' ? 1 : 0
  const size = Math.min(width, height)
  return {
    angle: -sign * 26, x: width * sign * 0.37, y: sign ? height * 0.01 : height * 0.245,
    size, handWidth: size * 0.135, handHeight: size * 0.115,
    ax: sign ? sign * (width / 2 - size * 0.045) : -size * 0.20,
    ay: sign ? size * 0.18 : height / 2 - size * 0.042,
    bx: sign ? sign * (width / 2 - size * 0.045) : size * 0.20,
    by: sign ? size * 0.33 : height / 2 - size * 0.042
  }
}

// The two expression sheets share a 3-by-3 grid. Size is in points for UIImage
// and in natural pixels for the preview.
export function actionBox(frame: number, width: number, height: number) {
  const x = frame % 3, y = Math.floor(frame / 3)
  const left = Math.round(width * x / 3), top = Math.round(height * y / 3)
  return { x: left, y: top, width: Math.round(width * (x+1) / 3) - left,
    height: Math.round(height * (y+1) / 3) - top }
}
export function propAtLeft(id: Person, frame: number) {
  return id === '1128' || (id === '1206' && frame === 2)
}
