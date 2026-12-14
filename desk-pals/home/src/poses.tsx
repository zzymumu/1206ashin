import { Ellipse, Image, Path2D, PathShape, Text, ZStack } from 'scripting'
import type { Person } from './replies'
import { outline, lids, maskLayout, peekLayout } from './layout'

export function sleeping(id: Person, w: number, h: number) {
  const bear = id === '1128'
  const d = maskLayout(id, w, h)
  const size = Math.min(w,h)
  function pathFor(rows: number[][]) {
    const path = new Path2D()
    for (const row of rows) {
      const point = (i: number) => ({ x: d.w * row[i] / 100, y: d.h * row[i + 1] / 40 })
      if (row.length === 2) path.move(point(0))
      else path.addCurve(point(4), point(0), point(2))
    }
    return path
  }
  const frame = {width: d.w, height: d.h}
  const mask = pathFor(outline)
  mask.closeSubpath()
  return (
    <ZStack frame={{width: w, height: h}} allowsHitTesting={false} accessibilityHidden={true}>
      <ZStack frame={frame} offset={{x:d.x,y:d.y}}>
        <PathShape path={mask} frame={frame} fill={bear ? '#BC4860' : '#354774'} />
        <PathShape path={mask} frame={frame} stroke={{shapeStyle:'#251C28', strokeStyle:{lineWidth:size*0.01}}} />
        <PathShape path={pathFor(lids)} frame={frame} stroke={{shapeStyle:'#FFF4DC', strokeStyle:{lineWidth:size*0.016,lineCap:'round'}}} />
        <Image systemName={bear ? 'heart.fill' : 'star.fill'} foregroundStyle="#FFE5A6"
          font={size*0.053} offset={{x:0,y:-d.h*0.07}} />
      </ZStack>
      <Text foregroundStyle={bear ? '#9B2B4E' : '#374F8E'} font={size*0.123} fontWeight="bold"
        shadow={{color:'#FFFFFF',radius:1.5}} rotationEffect={-12} offset={{x:size*0.335,y:-size*0.373}}>zZ</Text>
    </ZStack>
  )
}

export function peeking(image: UIImage, pose: string, width: number, height: number) {
  const d = peekLayout(pose, width, height)
  function hand(x: number, y: number) {
    return <Ellipse fill="#FFE2D7" stroke={{shapeStyle:'#211B22', strokeStyle:{lineWidth:d.size*0.012}}}
      frame={{width:d.handWidth,height:d.handHeight}} offset={{x,y}} />
  }
  return (
    <ZStack frame={{width,height}} clipped={true} allowsHitTesting={false} accessibilityHidden={true}>
      <Image image={image} resizable scaleToFit widgetAccentedRenderingMode="fullColor"
        frame={{width:d.size,height:d.size}} rotationEffect={d.angle} offset={{x:d.x,y:d.y}} />
      {hand(d.ax,d.ay)}
      {hand(d.bx,d.by)}
    </ZStack>
  )
}
