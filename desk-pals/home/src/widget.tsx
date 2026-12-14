import { Button, EmptyView, ProgressView, HStack, Image, Path2D, PathShape, Rectangle, Text, VStack, Widget, ZStack } from 'scripting'
import { PocketTap } from './app_intents'
import { portrait, tailor, bathLayer, bathHead, waterLayer } from './art'
import { bubbleDuration, scene, outfitOf, outfitName, bathAction } from './replies'
import { peeking } from './poses'
import { propAtLeft, washLayout } from './layout'
import type { Person, Spot, Tap, Bath, BathTap } from './replies'

const now = Date.now()
let refreshAt = Infinity
const pair = Widget.family === 'systemMedium'
const selected: Person = String(Widget.parameter || '').trim() === '1206' ? '1206' : '1128'
const width = Widget.displaySize.width / (pair ? 2 : 1)
const height = Widget.displaySize.height

// WidgetKit can defer JS reloads. Sample the center of a native countdown
// as a non-repeating visibility mask. It begins at the tap, crosses center
// just before expiry, then stays empty. The inverse reveals the resting
// portrait at the same instant, even before the next snapshot.
function timedMask(width: number, height: number, line: string, expiresAt: number, inverse = false, beatMs = 0) {
  const span = beatMs || bubbleDuration(line)
  return (
    <ZStack frame={{width,height}} luminanceToAlpha={true} accessibilityHidden={true} allowsHitTesting={false}>
      <ZStack frame={{width,height}} contrast={inverse ? -10 : 10}>
        <ZStack frame={{width,height}} clipped={true} compositingGroup={true}>
          <Rectangle fill="#000000" frame={{width,height}} />
          <ProgressView timerFrom={new Date(expiresAt - span)} timerTo={new Date(expiresAt + span - (beatMs ? 0 : 320))}
            countsDown={true} progressViewStyle="linear" tint="#FFFFFF" labelsHidden
            label={<EmptyView />} currentValueLabel={<EmptyView />}
            frame={{width,height:4}} scaleEffect={{x:20,y:height,anchor:'center'}} />
        </ZStack>
      </ZStack>
    </ZStack>
  )
}

// Keep both the tail and the label inside a single accessible dismiss button.
function bubble(id: Person, line: string, width: number, height: number, expiresAt: number) {
  const bear = id === '1128'
  const w = Math.min(width - 14, Math.max(76, 25 + line.length * 12))
  const h = height - 9
  const r = Math.min(14, h / 2)
  const tail = w * (bear ? 0.57 : 0.43)
  const p = new Path2D()
  p.move({x:r,y:0})
  p.addLine({x:w-r,y:0})
  p.addQuadCurve({x:w,y:r},{x:w,y:0})
  p.addLine({x:w,y:h-r})
  p.addQuadCurve({x:w-r,y:h},{x:w,y:h})
  p.addLine({x:tail+7,y:h})
  p.addQuadCurve({x:tail,y:h+6},{x:tail+3,y:h+5})
  p.addQuadCurve({x:tail-7,y:h},{x:tail-4,y:h+4})
  p.addLine({x:r,y:h})
  p.addQuadCurve({x:0,y:h-r},{x:0,y:h})
  p.addLine({x:0,y:r})
  p.addQuadCurve({x:r,y:0},{x:0,y:0})
  p.closeSubpath()
  const box = {width:w, height:h+6}
  return (
    <Button key={id + '-' + expiresAt} intent={PocketTap({id, spot:'dismiss', expiresAt})} buttonStyle="plain"
      accessibilityLabel={line + '，點一下收起'} transition={Transition.opacity().combined(Transition.scale(0.84, 'bottom'))}>
      <ZStack frame={{width,height}} contentShape="rect" mask={timedMask(width, height, line, expiresAt)}>
        <PathShape path={p} frame={box} fill={bear ? '#FFF4F5' : '#EFF6FF'}
          shadow={{color:'rgba(41,24,30,0.18)',radius:1.5,y:1}} />
        <PathShape path={p} frame={box}
          stroke={{shapeStyle:bear ? '#E8ABB8' : '#ABC4EB',strokeStyle:{lineWidth:0.85,lineJoin:'round'}}} />
        <Text font={12} fontWeight="semibold" lineLimit={2} minScaleFactor={0.75} contentTransition="opacity"
          foregroundStyle={bear ? '#76233B' : '#203D72'} multilineTextAlignment="center"
          frame={{width:w-18,height:h-2}} offset={{x:0,y:-3}}>{line}</Text>
      </ZStack>
    </Button>
  )
}

// WidgetKit advances native progress bars without a full script reload.
// Reveal three water poses from the same tap clock. The illustration, controls
// and hit target stay still. With a delayed update, render only the remaining beats.
function waterMotion(slot: number, size: number, stamp: number, moving: boolean) {
  if (slot < 0 || slot > 5) return null
  const dims = {width:size,height:size}
  const elapsed = now - stamp
  function layer(beat: number) {
    const tile = waterLayer(slot,beat)
    return tile ? <Image image={tile} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={dims} /> : null
  }
  function gate(ms: number, inverse: boolean) {
    return timedMask(size,size,'',stamp+ms,inverse,ms)
  }
  try {
    if (!moving || elapsed >= 2900) return layer(2)
    return (
      <ZStack key={'water-' + slot + '-' + stamp} frame={dims} allowsHitTesting={false} accessibilityHidden={true}>
        {elapsed < 1450 ? <ZStack frame={dims} mask={gate(1450,false)}>{layer(0)}</ZStack> : null}
        <ZStack frame={dims} mask={elapsed < 1450 ? gate(1450,true) : undefined}>
          <ZStack frame={dims} mask={gate(2900,false)}>{layer(1)}</ZStack>
          <ZStack frame={dims} mask={gate(2900,true)}>{layer(2)}</ZStack>
        </ZStack>
      </ZStack>
    )
  } catch {
    // The underlying scene is complete even if the effects atlas is unavailable.
    return null
  }
}

// A bath always has its own single tap surface. Only the buttons in the
// separate bottom row advance the wash or leave a wet scene.
function bathroom(id: Person, bath: Bath, stamp: number, label: string, caption: number, expires: number, frame: number) {
  const bear = id === '1128'
  const who = bear ? '怪獸' : '阿信'
  const phase = bath.phase
  const wet = phase >= 0 && phase < 3
  const buttons = 31
  const h = height - caption - buttons
  const size = Math.min(width,h)
  const unit = size / 384
  const wear = tailor(id, phase < 0 ? outfitOf(id) : 0)
  const tile = phase >= 0 ? bathLayer(washLayout(id,phase,bath.mode==='spray',false).slot) : null

  function action(spot: BathTap, title: string, w: number, primary = true) {
    const tall = buttons - 4, r = tall / 2
    const p = new Path2D()
    p.move({x:r,y:0})
    p.addLine({x:w-r,y:0})
    p.addQuadCurve({x:w,y:r},{x:w,y:0})
    p.addQuadCurve({x:w-r,y:tall},{x:w,y:tall})
    p.addLine({x:r,y:tall})
    p.addQuadCurve({x:0,y:r},{x:0,y:tall})
    p.addQuadCurve({x:r,y:0},{x:0,y:0})
    p.closeSubpath()
    const dims = {width:w,height:tall}
    return (
      <Button buttonStyle="plain" intent={PocketTap({id,spot,expiresAt:stamp})}
        accessibilityLabel={who + '，' + (title === '×' ? '下次再洗' : title)}>
        <ZStack frame={{width:w,height:buttons}} contentShape="rect">
          <PathShape path={p} frame={dims} fill={primary ? (bear ? '#933B54' : '#335A89') : '#F5F9FF'} />
          <Text font={title === '×' ? 17 : 12} fontWeight="semibold" lineLimit={1} minScaleFactor={0.68}
            frame={{width:w-6,height:tall}} foregroundStyle={primary ? '#FFFFFF' : '#344563'}>{title}</Text>
        </ZStack>
      </Button>
    )
  }
  function picture(talking: boolean) {
    const dims = {width:size,height:size}
    if (phase < 0) {
      const f = talking ? frame : -1
      const outfit = wear(false,f)
      return (
        <ZStack frame={dims}>
          <Image image={portrait(id,false,f)} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={dims} />
          {outfit ? <Image image={outfit} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={dims} /> : null}
        </ZStack>
      )
    }
    if (bath.shy && talking) return <Image image={bathLayer(8)} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={dims} />
    const d = washLayout(id,phase,bath.mode==='spray',talking)
    return (
      <ZStack frame={dims} clipped={true}>
        <Image image={bathHead(id,d.face)} resizable scaleToFit widgetAccentedRenderingMode="fullColor"
          frame={{width:d.width*unit,height:d.height*unit}}
          offset={{x:(d.x+d.width/2-192)*unit,y:(d.y+d.height/2-192)*unit}} />
        {tile ? <Image image={tile} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={dims} /> : null}
        {wet ? waterMotion(d.slot,size,stamp,talking) : null}
      </ZStack>
    )
  }
  const pick = phase === -3
  const quit = Math.min(34, width * 0.22)
  const half = (width - quit - 6) / 2
  const left = Math.round(width * 0.36)
  const step: BathTap = phase < 0 ? 'coax' : 'suds'
  const target: Tap = pick ? 'dismiss' : wet ? 'curtain' : step
  return (
    <VStack spacing={0}>
      {label ? bubble(id,label,width,caption,expires) : null}
      <ZStack frame={{width,height:h}}>
        <ZStack frame={{width,height:h}} allowsHitTesting={false} accessibilityHidden={true}
          mask={label ? timedMask(width,h,label,expires,true) : undefined}>
          {picture(false)}
        </ZStack>
        {label ? (
          <ZStack frame={{width,height:h}} allowsHitTesting={false} accessibilityHidden={true}
            mask={timedMask(width,h,label,expires)}>
            {picture(true)}
          </ZStack>
        ) : null}
        <Button buttonStyle="plain" intent={PocketTap({id,spot:target,expiresAt:pick ? expires : stamp})}
          accessibilityLabel={who + '，' + (pick ? '收起對話' : wet ? '拉上浴簾' : bathAction(id,bath))}>
          <Rectangle fill="rgba(0,0,0,0.001)" frame={{width,height:h}} contentShape="rect" />
        </Button>
      </ZStack>
      {pick ? (
        <HStack spacing={3}>
          {action('leave','×',quit,false)}
          {action('tub','泡泡浴',half)}
          {action('spray','淋浴',half)}
        </HStack>
      ) : phase === 3 ? action('suds','穿好衣服',width-10) : (
        <HStack spacing={4}>
          {action('leave',phase < 0 ? '下次' : '結束',left,false)}
          {action(step,bathAction(id,bath),width-left-4)}
        </HStack>
      )}
    </VStack>
  )
}

function companion(id: Person) {
  const bear = id === '1128'
  const name = bear ? '怪獸' : '阿信'
  const {pose, text: reply, deadline, frame, expiresAt, bath, stepAt} = scene(id, now)
  if (deadline !== null) refreshAt = Math.min(refreshAt, deadline)
  const short = reply.length <= Math.floor((width - 38) / 12)
  const caption = !reply ? 0 : short ? 34 : Math.min(48, Math.max(41, Math.round(height * 0.29)))
  if (bath) {
    try { return bathroom(id,bath,stepAt,reply,caption,expiresAt,frame) }
    catch { return <Text font={12} multilineTextAlignment="center" frame={{width,height}}>請重新匯入 PocketPals 1.5.0</Text> }
  }
  const h = height - caption
  const top = Math.round(h * (frame >= 0 ? 0.455 : 0.46))
  const cheek = Math.round(h * (frame >= 0 ? 0.65 : 0.66)) - top
  const lower = h - top - cheek
  const side = Math.round(width * 0.5 - Math.min(width, h * 0.84) * 0.08)
  const shirt = Math.round(lower * 0.53)
  const look = outfitOf(id)
  const shirtLabel = '戳' + outfitName(id) + '，在對話泡泡收起前再點一下可以換衣服'
  const wear = tailor(id, look)
  let image: UIImage
  let idle: UIImage | null = null
  try {
    if (reply) idle = portrait(id)
    image = portrait(id, pose === 'sleep', frame)
  } catch {
    return <Text font={12} multilineTextAlignment="center" frame={{width, height}}>請在 Scripting 執行一次 PocketPals</Text>
  }

  const garment = wear(pose === 'sleep', frame)
  const restingGarment = idle ? wear(false, -1) : null

  function area(spot: Spot, label: string, w: number, tall: number, after = spot) {
    return (
      <Button intent={PocketTap(after === spot ? { id, spot } : { id, spot, after, expiresAt })} buttonStyle="plain" accessibilityLabel={name + '，' + label}>
        <Rectangle fill="rgba(0,0,0,0.001)" frame={{width: w, height: tall}} contentShape="rect" />
      </Button>
    )
  }

  if (pose !== 'front') {
    const nap = pose === 'sleep'
    return (
      <ZStack frame={{width,height}} clipped={true}>
        {nap ? (
          <ZStack frame={{width,height}} offset={{x:0,y:height*0.09}} allowsHitTesting={false} accessibilityHidden={true}>
            <Image image={image} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={{width,height}} />
            {garment ? <Image image={garment} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={{width,height}} /> : null}
          </ZStack>
        ) : peeking(image, garment, pose, width, height)}
        {nap ? area('wake', '輕輕叫醒他', width, height) : area('found', '找到你了', width, height)}
      </ZStack>
    )
  }

  const onLeft = propAtLeft(id, frame)
  // One wink puts the microphone in the opposite hand. Hit areas must still
  // follow it when the timer reveals the idle portrait before a JS reload.
  const swaps = !!reply && onLeft !== propAtLeft(id, -1)
  const item = area('prop', bear ? '摸小熊' : '碰麥克風', side, lower)
  const bodyWidth = width - side * (swaps ? 2 : 1)
  const clothes = (
    <VStack spacing={0}>
      {area('body', shirtLabel, bodyWidth, shirt)}
      {area('foot', '碰小腳，對話時再點一次選擇洗澡方式', bodyWidth, lower - shirt)}
    </VStack>
  )
  return (
    <VStack spacing={0}>
      {reply ? bubble(id, reply, width, caption, expiresAt) : null}
      <ZStack frame={{width, height: h}}>
        {idle ? (
          <ZStack key={id + '-idle-' + look + '-' + expiresAt}
            mask={timedMask(width, h, reply, expiresAt, true)} frame={{width,height:h}}
            allowsHitTesting={false} accessibilityHidden={true}>
            <Image image={idle} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={{width,height:h}} />
            {restingGarment ? <Image image={restingGarment} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={{width,height:h}} /> : null}
          </ZStack>
        ) : null}
        <ZStack key={id + '-' + look + '-' + frame + '-' + expiresAt}
          mask={reply ? timedMask(width, h, reply, expiresAt) : undefined}
          frame={{width,height:h}} allowsHitTesting={false} accessibilityHidden={true}>
          <Image image={image} resizable scaleToFit widgetAccentedRenderingMode="fullColor" contentTransition="opacity" frame={{width,height:h}} />
          {garment ? <Image image={garment} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={{width,height:h}} /> : null}
        </ZStack>
        <VStack spacing={0}>
          {area('hair', '摸摸頭', width, top)}
          <HStack spacing={0}>
            {area('left', '戳左臉', width / 2, cheek)}
            {area('right', '戳右臉', width / 2, cheek)}
          </HStack>
          {swaps ? (
            <HStack spacing={0}>
              <VStack spacing={0}>
                {area('prop', '碰麥克風', side, shirt, 'body')}
                {area('prop', '碰麥克風', side, lower - shirt, 'foot')}
              </VStack>
              {clothes}
              <VStack spacing={0}>
                {area('body', shirtLabel, side, shirt, 'prop')}
                {area('foot', '碰小腳，對話時再點一次選擇洗澡方式', side, lower - shirt, 'prop')}
              </VStack>
            </HStack>
          ) : (
            <HStack spacing={0}>
              {onLeft ? item : clothes}
              {onLeft ? clothes : item}
            </HStack>
          )}
        </VStack>
      </ZStack>
    </VStack>
  )
}

// The two portraits keep independent reactions. No widgetURL or links to open an app.
const view = pair
  ? <HStack spacing={0}>{companion('1128')}{companion('1206')}</HStack>
  : companion(selected)
// Sleeping portraits need no polling. A tap still requests an immediate reload.
Widget.present(view, Number.isFinite(refreshAt)
  ? {policy: 'after', date: new Date(refreshAt)}
  : {policy: 'never'})
