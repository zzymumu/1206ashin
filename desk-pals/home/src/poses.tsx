import { Ellipse, Image, ZStack } from 'scripting'
import { peekLayout } from './layout'

export function peeking(image: UIImage, garment: UIImage | null, pose: string, width: number, height: number) {
  const d = peekLayout(pose, width, height)
  function hand(x: number, y: number) {
    return <Ellipse fill="#FFE2D7" stroke={{shapeStyle:'#211B22', strokeStyle:{lineWidth:d.size*0.012}}}
      frame={{width:d.handWidth,height:d.handHeight}} offset={{x,y}} />
  }
  return (
    <ZStack frame={{width,height}} clipped={true} allowsHitTesting={false} accessibilityHidden={true}>
      <Image image={image} resizable scaleToFit widgetAccentedRenderingMode="fullColor"
        frame={{width:d.size,height:d.size}} rotationEffect={d.angle} offset={{x:d.x,y:d.y}} />
      {garment ? <Image image={garment} resizable scaleToFit widgetAccentedRenderingMode="fullColor"
        frame={{width:d.size,height:d.size}} rotationEffect={d.angle} offset={{x:d.x,y:d.y}} /> : null}
      {hand(d.ax,d.ay)}
      {hand(d.bx,d.by)}
    </ZStack>
  )
}
