// Only narrative is shown. Numeric tracks and continuity notes remain inside the run.
const axes="熟悉度 信任 安全感 牧靈關心 動機懷疑 身體吸引 情感依賴 私人佔有欲 自我克制 界線壓力 負罪感 主動靠近意願 主動淨化意願 現實與公開風險 夢境強度 白天殘留 睡眠損耗 身體敏感度 淫魔興趣 淫魔干預頻率 對規則的理解 反抗意願".split(" ");
const paragraphs=[
  "從第一場夢內部開始，只寫那一刻。依魔的脾氣細寫無面孔夢影、光線、動線、距離、聲音、溫度、呼吸和夢境失重，神父尚未出現。禁止寫醒來、信件和教堂。夢至少兩回合。夢自然斷裂才將 next 設 true。",
  "只描寫醒來的過程、睡眠損耗、熱意、口渴、房間和重新辨認現實的過程。這一幕還沒發現信。",
  "只描寫玩家如何發現床邊不屬於自己的信，保留距離與動作順序，信不能憑空在手中。停在可以閱讀的地方。",
  "寫完整的新信件。只在 scene 內寫信，從稱呼、開場、承認春夢燥熱的手筆、惡作劇動機、解除的唯一條件和每條限制，寫到個人化嘲諷與署名。不能省略，落款後的固定結尾由程式附加，勿重複。讀信後的反應留下一幕。",
  "信讀完後，寫紙張、字跡與周遭的餘韻。只固定你氣得攥皺信、幾乎想燒掉、決定明天去教堂。不要重問是否接受。停在當晚，等玩家明確前進到次日。",
  "第一次到教堂。只描寫抵達、進門與最初觀察，讓玩家決定座位、停留和行動。神父可能在遠處，可能完全沒看到你，不要主動交談或直接結束這次到訪。",
  "依當下情境生活化推進。最初數次到訪逐次寫，各只推一個動作或一小段對話。"
];
const closing="你当然也可以不去。\n\n只是从今晚开始，每一场梦都会比上一场更清楚。\n\n我很好奇——最后先跪下来的，会是你，还是那位神父。\n\n祝你祷告愉快。";
const clip=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
function tracks(obj,base={}) {
  return Object.fromEntries(axes.map(k=>[k,typeof obj?.[k]==="number"?Math.max(0,Math.min(100,obj[k])):base[k]??0]));
}
export function cloisterContext(state,progress) {
  // A reference to tomorrow in dialogue is not permission to skip the rest of tonight.
  const command=state.action.trim().replace(/^[【［(（\[]|[！!。 】］)）\]]+$/g,"")
    .replace(/^(?:請|请|那就|直接|時間|时间|劇情|剧情|我[們们]?|現在|现在|先)+/,"");
  const hold=/(?:不要|別|别|不想|先不|暫不|暂不|不准|不可以|不用|不許|不许)(?:再|先)?(?:快[轉转進进]|跳|前進|推[進进])|留在(?:這裡|这里|原地|當下|当下)|慢一點|慢一点/.test(command);
  const permission=(state.pace==="once"||state.pace==="skip")&&!hold;
  const skip=permission||!/[?？]$/.test(command)&&[
    /^(?:快[進进]|跳(?:[轉转])?到|推[進进](?:到|幾天|几天|一天))/,
    /^(?:[來来轉转]?到)(?:明天|隔天|翌日|次日|第二天|下[一週周]|教堂)/,
    /^(?:明天|隔天|翌日|次日|第二天)(?:$|[一清]?早|上午|下午|去|前往|出發|出发|到)/,
    /^(?:前往|去|走[進进]|抵達|抵达)教堂|^下一?次[见見]面/
  ].some(pattern=>pattern.test(command));
  let beat=Math.max(0,Math.min(6,Math.trunc(+progress.beat)||0));
  if(beat===4&&progress.ready&&skip)beat=5;
  state.beat=beat;
  state.skip=skip;
  state.privateRecord=clip(progress.privateRecord,2500);
  state.axes=state.turn?tracks(progress.axes):tracks({自我克制:94,夢境強度:42,淫魔興趣:65});
  state.paused=beat===4&&progress.ready;
  return [
    "本冊專屬格式覆蓋通用選項與數值要求。無標題，不給任何選項、判定、數字、階段或任務，choices 與 stats 均為空陣列。正文使用第二人稱「你」，中文敘事。這一回合只寫下列場景。",
    beat===6&&(skip||state.pace==="fast")?
      (skip?"可壓縮非關鍵過場，補足到訪、夢境與現實改變。":"在這次到訪內推進到一個實質變化。")+"不可越過第一次接觸或任何需要玩家回應的地方。":
    state.paused?"決定已經做出。停留當晚，不重複決定或讀信，在必須回應處停下，不能跳日。":paragraphs[beat],
    "skip 只表示玩家是否下了前進時間的指令，不能跳過序章或重要停點。留白的角色卡欄位在第一輪自然補齊並寫入 privateRecord，已設定的性格、人生經歷、能力與界線不可自行修改。",
    "next 是是否已自然演完這一小幕的布林值。不能一次跨越兩個節點。原速下玩家說繼續只接上一秒，skip 為真才可依上述場景往前推進日期。每個關鍵動作留在玩家能回應的位置。",
    "JSON 另有 axes（鍵同輸入 22 項，0 至 100 的絕對值，可升可降），privateRecord（完整滾動紀錄，不可出現在正文）。記錄角色留白處生成的固定設定、日期、時間、天氣、地點、每次到訪及實際交流、雙方已知與未知、記住的習慣、不同接近方式、主動與被動、來信和夢境變化、拒絕和承諾、尚未解決的話。"
  ].join("\n");
}
export function cloisterResult(row,state,chapter,convert) {
  const beat=state.beat;
  if(beat<6&&chapter.ending)return false;
  if(beat===3) {
    const letter=chapter.scene.split(/你當然也可以不去|你当然也可以不去/)[0].trim();
    if(letter.length<100)return false;
    chapter.scene=letter+"\n\n"+closing;
  }
  const next=beat===3||beat===5||row.next===true;
  chapter.progress={
    beat:beat===4||(!state.turn&&beat===0)||!next?beat:Math.min(6,beat+1),
    ready:beat===4, axes:tracks(row.axes,state.axes),
    privateRecord:convert(clip(row.privateRecord,2500))||state.privateRecord
  };
  chapter.heading="";chapter.choices=[];chapter.stats=[];chapter.mail=[];
  return true;
}
