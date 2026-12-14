import type { Person } from './replies'

// Relative to the displayed portrait. The sleep mask is a separate accessory view.
export const outline = [
  [0,18], [0,4,10,0,22,0], [34,0,40,3,50,3], [60,3,66,0,78,0],
  [90,0,100,4,100,18], [100,30,92,40,78,40], [60,40,60,29,50,29],
  [40,29,40,40,22,40], [8,40,0,30,0,18]
]
export const lids = [[13,18],[17,26,29,26,33,18],[67,18],[71,26,83,26,87,18]]
export function maskLayout(id: Person, width: number, height: number) {
  const bear = id === '1128'
  const ratio = bear ? 748/887 : 1050/1254
  const w = Math.min(width, height * ratio), h = w / ratio
  return {
    w: w * (bear ? 0.55 : 0.60), h: h * (bear ? 0.183 : 0.172),
    x: w * (bear ? 0.036 : -0.033), y: h * (bear ? 0.063 : 0.039)
  }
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
