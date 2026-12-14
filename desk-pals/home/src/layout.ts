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


// Each optional clothing atlas matches the original poses, including sleep.
// 9 reactions in the upper grid. The seated and sleeping pieces share the last row.
export function outfitBox(id: Person, asleep: boolean, frame: number) {
  const bear = id === '1128'
  if (asleep) return {x:260,y:864,width:bear?437:491,height:bear?312:306}
  if (frame < 0 || frame >= 9) return {x:0,y:864,width:bear?248:246,height:294}
  return {x:frame%3*288,y:Math.floor(frame/3)*288,width:288,height:288}
}

// Head and bath decorations share a 384-unit square on the web and in WidgetKit.
// Never place a full-length, undressed sprite behind the water.
export function washLayout(id: Person, phase: number, shower: boolean, talking: boolean) {
  const bear = id === '1128'
  const slot = phase === 3 ? (bear ? 6 : 7) : (shower ? 3 : 0) + phase
  if (shower && phase < 3) {
    const face = (talking ? [0,5,4] : [4,0,0])[phase]
    return {slot,face,x:bear?28:39,y:face===0?44:49,width:285,height:196}
  }
  const face = (talking ? [5,4,0,0] : [0,0,4,4])[phase]
  const x = bear ? (face === 0 ? -3 : 0) : (face === 4 ? 6 : 8)
  return { slot, face, x, y: face === 0 ? -3 : 5, width: 350, height: 241 }
}
export function bathBox(slot: number) {
  return {x:slot % 3 * 384, y:Math.floor(slot / 3) * 384, width:384, height:384}
}
