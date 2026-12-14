import { Script, Widget } from 'scripting'
import { portrait } from './art'
import { bedtime } from './replies'

async function prepare() {
  try {
    portrait('1128')
    portrait('1206')
    portrait('1128', true)
    portrait('1206', true)
    const nap = await Dialog.confirm({
      title: '兩位都準備好了 · 1.1.0',
      message: '想現在就試試叫醒他們嗎？選「讓他們先睡」，回主畫面輕點小人就會醒來。平常沒戳他約半小時，他會在下一次系統刷新時睡著。\n\n還沒加入？長按主畫面 → 編輯 → 加入小工具 → Scripting → 透明背景小組件，腳本選 PocketPals。小型預設 1128，參數填 1206 可以換人，中型兩位一起。',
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
    await Dialog.alert('PocketPals 1.1.0 載入失敗。\n' + String(error))
  } finally {
    Script.exit()
  }
}
prepare()
