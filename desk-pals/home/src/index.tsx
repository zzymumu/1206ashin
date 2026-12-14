import { Script, Widget } from 'scripting'
import { portrait } from './art'

async function prepare() {
  try {
    portrait('1128')
    portrait('1206')
    Widget.reloadAll()
    await Dialog.alert({
      title: '兩位都準備好了',
      message: '回到主畫面，長按空白處 → 編輯 → 加入小工具。選 Scripting 的「透明背景小組件」，再長按它，編輯並選 PocketPals。\n\n小型預設 1128，參數填 1206 可換人。中型兩位一起。輕點頭髮、臉頰、小熊或麥克風，點台詞就能收起來。他偶爾會探頭，半小時沒被戳就能在下次刷新時睡著。輕點就能叫醒他。',
      buttonLabel: '知道了'
    })
  } catch (error) {
    await Dialog.alert('請更新 Scripting 並重新匯入 PocketPals。\n' + String(error))
  } finally {
    Script.exit()
  }
}
prepare()
