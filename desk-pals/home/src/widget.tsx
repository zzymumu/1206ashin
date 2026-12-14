import { Button, HStack, Image, Rectangle, Text, VStack, Widget, ZStack } from 'scripting'
import { PocketTap } from './app_intents'
import { portrait } from './art'
import { scene } from './replies'
import { sleeping, peeking } from './poses'
import type { Person, Spot } from './replies'

const now = Date.now()
let refreshAt = Infinity
const pair = Widget.family === 'systemMedium'
const selected: Person = String(Widget.parameter || '').trim() === '1206' ? '1206' : '1128'
const width = Widget.displaySize.width / (pair ? 2 : 1)
const height = Widget.displaySize.height

function companion(id: Person) {
  const bear = id === '1128'
  const name = bear ? '怪獸' : '阿信'
  const {pose, text: reply, deadline} = scene(id, now)
  if (deadline !== null) refreshAt = Math.min(refreshAt, deadline)
  const caption = reply ? Math.min(39, Math.round(height * 0.21)) : 0
  const h = height - caption
  const top = Math.round(h * 0.46)
  const cheek = Math.round(h * 0.66) - top
  const lower = h - top - cheek
  const side = Math.round(width * 0.5 - Math.min(width, h * 0.84) * 0.08)
  const shirt = Math.round(lower * 0.53)
  let image: UIImage
  try {
    image = portrait(id)
  } catch {
    return <Text font={12} multilineTextAlignment="center" frame={{width, height}}>請在 Scripting 執行一次 PocketPals</Text>
  }

  function area(spot: Spot, label: string, w: number, tall: number) {
    return (
      <Button intent={PocketTap({ id, spot })} buttonStyle="plain" accessibilityLabel={name + '，' + label}>
        <Rectangle fill="rgba(0,0,0,0.001)" frame={{width: w, height: tall}} contentShape="rect" />
      </Button>
    )
  }

  if (pose !== 'front') {
    const nap = pose === 'sleep'
    return (
      <ZStack frame={{width,height}} clipped={true}>
        {nap ? (
          <ZStack frame={{width,height}} allowsHitTesting={false}>
            <Image image={image} resizable scaleToFit widgetAccentedRenderingMode="fullColor" frame={{width,height}} />
            {sleeping(id, width, height)}
          </ZStack>
        ) : peeking(image, pose, width, height)}
        {nap ? area('wake', '輕輕叫醒他', width, height) : area('found', '找到你了', width, height)}
      </ZStack>
    )
  }

  const item = area('prop', bear ? '摸小熊' : '碰麥克風', side, lower)
  const clothes = (
    <VStack spacing={0}>
      {area('body', bear ? '戳紅襯衫' : '戳小星星', width - side, shirt)}
      {area('foot', '碰小腳', width - side, lower - shirt)}
    </VStack>
  )
  return (
    <VStack spacing={0}>
      <ZStack frame={{width, height: h}}>
        <Image image={image} resizable scaleToFit widgetAccentedRenderingMode="fullColor"
          frame={{width, height: h}} allowsHitTesting={false} accessibilityHidden={true} />
        <VStack spacing={0}>
          {area('hair', '摸摸頭', width, top)}
          <HStack spacing={0}>
            {area('left', '戳左臉', width / 2, cheek)}
            {area('right', '戳右臉', width / 2, cheek)}
          </HStack>
          <HStack spacing={0}>
            {bear ? item : clothes}
            {bear ? clothes : item}
          </HStack>
        </VStack>
      </ZStack>
      {reply ? (
        <Button intent={PocketTap({id, spot: 'dismiss'})} buttonStyle="plain"
          accessibilityLabel={reply + '，點一下收起'}>
          <Text font={12} fontWeight="semibold" lineLimit={2} minScaleFactor={0.75}
            foregroundStyle={bear ? '#7F2335' : '#233D77'}
            shadow={{color: '#FFFFFF', radius: 1.7}}
            multilineTextAlignment="center" frame={{width: width - 16, height: caption}}
            padding={{horizontal: 8}} contentShape="rect">{reply}</Text>
        </Button>
      ) : null}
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
