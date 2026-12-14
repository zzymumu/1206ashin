import { Script, Widget } from 'scripting'
import { portrait, prepareFaces, bathLayer } from './art'
import { bedtime } from './replies'

async function prepare() {
  try {
    bathLayer(8)
    portrait('1128')
    portrait('1206')
    portrait('1128', true)
    portrait('1206', true)
    prepareFaces('1128')
    prepareFaces('1206')
    const nap = await Dialog.confirm({
      title: '兩位都準備好了 · 1.5.0',
      message: '洗澡 · 坐好時點小腳，等泡泡出現再點小腳，選「泡泡浴」或「淋浴」。不想洗就先哄哄他。泡泡浴可以拍水、堆小鴨泡泡帽。淋浴會先淋濕，關水洗頭後再開水沖洗。桌面水花分段顯示，速度由 iOS 決定。洗澡時輕點畫面，他會自己拉上簾子。\n\n換衣服 · 點胸口，等他說話再點胸口換裝。兩人分開保存，洗完穿回原來那套。\n\n選「讓他們先睡」可以試試叫醒他們。加入 Scripting 透明背景小組件，腳本選 PocketPals。小型預設 1128，參數填 1206 可以換人，中型兩位一起。',
      confirmLabel: '讓他們先睡',
      cancelLabel: '維持原樣'
    })
    if (nap) {
      bedtime('1128')
      bedtime('1206')
      await new Promise<void>(resolve => setTimeout(() => resolve(), 200))
    }
    Widget.reloadAll()
  } catch (error) {
    await Dialog.alert('PocketPals 1.5.0 載入失敗。\n' + String(error))
  } finally {
    Script.exit()
  }
}
prepare()
