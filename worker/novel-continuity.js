import { liveAction, lastVoice, detachedInsert } from "./novel-scene.js";
import { affirmativeDirections, replayReason } from "./novel-replay.js";
// Only this branch's accepted text can supply a stopping point. The last
// printed paragraph is not necessarily the player's viewpoint.
const tail=(s,n)=>typeof s==="string"?s.trim().slice(-n).replace(/^[\uDC00-\uDFFF]/u,""):"";
export function stopsFor(state,book,views){
  const last=state.recent.at(-1)?.scene;
  if(!last)return {};
  if(book!=="years")return {scene:tail(last,1400)};
  const stops={};
  // Older readers have no viewStops. Use their printed section boundaries
  // or a clipped viewpoint recovered by the current chapter's recall.
  const sections=last.split(/(?=^(?:男主視角|女主視角|隊友彩蛋)(?: · (?:醒來|婚後))? \d{4}-\d\d-\d\d \d\d:\d\d )/mu);
  for(const [key,label] of [["man","男主視角"],["woman","女主視角"]]){
    const section=sections.find(s=>s.startsWith(label+" ")&&!s.startsWith(label+" · 婚後"));
    const clipped=state.recall?.find(r=>r.n===state.turn&&r.text.startsWith(label)&&!r.text.includes(" · 婚後")&&r.text.includes("章末　"));
    const saved=tail(views?.[key],420);
    const source=section?.slice(section.indexOf("\n")+1);
    const stop=tail(source,1400)||saved||tail(clipped?.text.split("章末　").at(-1),180);
    if(stop)stops[key]=stop;
  }
  return stops;
}

// A few literal, ordered cues cover a conversation long enough to push
// the last change of position outside the final paragraph. They are
// observations at that time, not new claims about the current situation.
const physical=/雙手|兩手|左手|右手|另一隻手|懷裡|背對|面對面|隔著|轉身|回過頭|坐在|坐下|起身|站起|蹲下|靠在|躺在|攙扶|手裡|手中|接過|遞給|交給|握著|捧著|抱著|放下|鬆開|放開|閉上|睜開|鎖上|推開|走進|走出|離開|退到/u;
function staging(text,end){
  const before=text.slice(0,-end.length).replace(/[^。！？!?\n]+$/u,"");
  const cues=before.replace(/「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"/gu,"\n")
    .split(/[。！？!?\n]/u).map(s=>s.trim()).filter(s=>s.length>=5&&s.length<=90&&physical.test(s)&&
      !/(?:如果|要是|打算|想像|彷彿|回憶|昨天|那一年|夢裡|曾經|好像|「|」)/u.test(s));
  return cues.slice(-2);
}
// Keep complete closing sentences, especially the reply just before a
// decision. Never prepend a clipped sentence if its beginning still fits.
function lastExchange(text){
  const sample=tail(text,420);
  if(sample.length<=240)return sample;
  const breaks=[...sample.matchAll(/[。！？!?][」』”"]*\s*|\n+/gu)];
  const at=breaks.map(m=>m.index+m[0].length).filter(i=>i<=sample.length-240).at(-1);
  return sample.slice(at||0).trim();
}

const advance=/^(?:我(?:們)?|請|直接|就|先|那就|讓時間|時間|劇情|故事|接著|然後|到|等到)*(?:快(?:轉|進)|跳(?:過|到|轉)|切(?:換|到)|轉場|隔天|翌日|明天|下(?:一?週|個月|一(?:年|天|次見面))|[第過等]?[一二兩三四五六七八九十幾\d]+(?:天|日|週|年|個月|小時)(?:以?後|再|見|到)|第二天|次日|睡到|回到過去)/u;
function requestedAdvance(value){
  const text=globalThis.NovelBooks.memory.fold(value).trim().replace(/^[\s（(【]+/u,"");
  if(!advance.test(text))return false;
  // An explicit skip can be phrased as a question. Merely asking about
  // tomorrow or making an appointment is dialogue, not a time jump.
  if(/^(?:我|請|直接|先|那就|就|時間|故事|劇情)*(?:快[轉進]|跳[過到轉]|切[換到]|轉場|睡到|等到)/u.test(text))return true;
  return !/[?？]|(?:好嗎|可以嗎|嗎|呢|對吧|行不行|可不可以|是不是|要不要|會不會|有沒有|還沒|見吧|再約|見面吧)/u.test(text);
}
export function jumpRequested(state){
  if(state.jumpTo||state.pace==="skip"||state.skip||state.transition)return true;
  return requestedAdvance(liveAction(state))||!!state.requiredContent?.some(requestedAdvance);
}

export function bridge(state,stops){
  if(!state.turn)return {};
  const player=stops.woman||stops.scene||"";
  const action=liveAction(state);
  const end=lastExchange(player);
  const handoff={after:state.turn,end,closed:(state.threads||[]).filter(t=>t.status==="closed").slice(-6).map(t=>t.key)};
  if(stops.man)handoff.manEnd=lastExchange(stops.man);
  const earlier=staging(player,end);
  const last=(state.threads||[]).filter(t=>t.n===state.turn).map(t=>t.key).slice(-6);
  const continuation={
    ...(earlier.length?{earlier}:{}),...(last.length?{latestKeys:last}:{}),
    start:jumpRequested(state)?"交代先前選擇如何改變現況，再銜接指定的時間或事件。":
      /^(?:繼續|继续|下一章|接下去|接著寫|接着写)[。！!\s]*$/u.test(action)?
        "延續現場另一人的下一步或外界變化，不替玩家回答未決的問題。":
        /[?？]\s*[」”"]?$/u.test(action)?"讓被問的人先回答，或因具體理由避答，接著寫這個反應帶來的變化。":
        /[?？]\s*[」』”"]?$/u.test(end)?"玩家這一步接在章尾的提問後。先寫對方聽見或看見後怎麼做，別重問。若玩家避答，順著這次避答往下寫。":
        "落實玩家這一步。第一段寫對方或環境的具體反應。接下來每一幕都承接前一幕留下的改變，轉場前先寫出原因。"
  };
  // Number the window without changing the cached prefix or interpolating
  // untrusted chapter labels. Only a literal last question gets a speaker.
  continuation.firstRecent=state.turn-state.recent.length+1;
  const voice=lastVoice(end),other=lastVoice(handoff.manEnd);
  if(voice)continuation.askedBy=voice;
  if(other)continuation.manAskedBy=other;
  if(state.privateReplies?.length&&!action&&!jumpRequested(state))
    continuation.start="玩家只回了劇中私訊。先接收件人的回應或等待的後果，現場的人聽不見訊息，也不代表玩家回答了現場的問題。";
  if(state.privateReplies?.length&&action)
    continuation.private="把現場行動與私訊分開寫。先接現場反應，訊息只給指定收件人；兩者不同人時，不要讓收件人突然出現在現場。";
  return {handoff,continuation};
}

// Restrict extra history to the last two scenes just outside the model's
// context on an overview rollover. Never serialize these tails to the model.
export function comparisonWindow(raw,state){
  const count=Math.max(0,Math.min(3,state.turn)-state.recent.length);
  const previous=count&&Array.isArray(raw.replayBefore)?
    raw.replayBefore.slice(-count).map(s=>({scene:tail(s,3200)})):[];
  const first=state.turn-state.recent.length+1;
  const recent=state.recent.map((row,i)=>{
    const start=state.openings?.find(o=>o.n===first+i);
    return start?{scene:start.text+"\n"+row.scene}:row;
  });
  return previous.concat(recent);
}

const key=s=>globalThis.NovelBooks.memory.fold(s).replace(/[\p{P}\p{S}\s\p{Cf}]/gu,"");
const quoted=/「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"/gu;
const distinct=s=>new Set(s).size;
function narrative(text){
  return text.replace(quoted,"\n").split(/[\n。！？!?]/u).map(key)
    .filter(s=>s.length>=16&&s.length<=180&&distinct(s)>=10);
}
function questions(text){
  return [...text.matchAll(/[^。！？!?\n「」]{7,100}[？?]/gu)].map(m=>key(m[0]));
}
// Compare overlapping pairs so a few changed words do not hide an entire
// repeated beat. Require a substantial match, not a name or a shared prop.
function similar(a,b,ratio){
  if(a===b)return true;
  if(Math.min(a.length,b.length)<Math.max(a.length,b.length)*.65)return false;
  const pairs=s=>new Set(Array.from({length:s.length-1},(_,i)=>s.slice(i,i+2)));
  const left=pairs(a),right=pairs(b);
  let same=0;
  for(const pair of left)if(right.has(pair))same++;
  return same>=5&&same*2>=(left.size+right.size)*ratio;
}

// Only interrupt for a clear, unrequested scene change. A vocabulary
// change alone is common in a natural answer, especially a short one.
const abrupt=/^(?:到了?|已是|時光飛逝[，,]?|轉眼(?:間)?(?:就|已經)?(?:來到|到了?)?|時間來到)?(?:隔(?:天|日|週|年)|翌(?:日|晨)|次日|第二天|次年|數日後|幾天後|[一二三四五六七八九十兩幾數半\d]+(?:天|日|個?月|年|週|個?小時)(?:之|以)?後|[一二三四五六七八九十兩幾數半\d]+年[以之]?前|另一(?:頭|邊|端)[，,、\s]|(?:鏡頭|畫面|場景|視角)(?:一轉|切到|轉到|切換))/u;
const follows=/昨(?:天|晚|夜)|前一(?:天|晚)|那(?:件事|句話|個問題)|從那(?:天|晚|裡)|在那之後|答覆|回信|回覆|答應過|如約|赴約|依約|按照約定|自從|有了結果|後來才知道/u;
export function opensNewScene(text){
  return abrupt.test(globalThis.NovelBooks.memory.fold(text.trimStart().slice(0,60)));
}
// A supplement belongs between two existing paragraphs. A time jump
// in its second sentence is just as disruptive as one at its start.
// Characters may still talk about tomorrow or quote a dated note.
export function insertionCutsScene(text){
  return detachedInsert(text)||text.replace(quoted," ").split(/[。！？!?\n\r]+/u).some(opensNewScene);
}
export function openingReason(chapter,state,stops){
  if(!state.turn||jumpRequested(state)||state.finished||state.mode==="farewell"||
    state.event===1&&state.week>1||state.beat===1||state.beat===5)return "";
  const last=stops.woman||stops.scene;
  const opening=chapter.views?chapter.views.find(v=>v.key==="woman")?.text:chapter.scene;
  if(!last||!opening||!opensNewScene(opening))return "";
  const input=affirmativeDirections([liveAction(state),...(state.requiredContent||[])].join("\n"));
  if(/回憶|倒敘|重現|回放|睡一覺|去睡|下次見面|約好|等到|換個視角|轉到|轉換視角|時間跳躍/u.test(input))return "";
  const here=globalThis.NovelBooks.memory.fold(opening.slice(0,320));
  if(follows.test(here))return "";
  const prior=globalThis.NovelBooks.memory.fold(last.slice(-240)+"\n"+liveAction(state));
  // One shared concrete phrase (or an explicit reference back) is
  // enough. Ignore common particles and pronouns, not names or props.
  const speaker=lastVoice(lastExchange(last));
  const pairs=prior.matchAll(/(?=([\p{L}\d]{2}))/gu);
  for(const [,pair] of pairs){
    if(!speaker?.includes(pair)&&!/^[妳你我他她它們是了的著在有就也都那這很和又才還一個把將]+$/u.test(pair)&&here.includes(pair))return "";
  }
  return "開場轉場跳過了上一幕。先留在 handoff.end 的時間與地點，讓 action 引出一個看得見的結果，再由這件事帶到下一幕。若要跳時，交代兩幕之間發生了什麼。";
}

export function loopReason(chapter,state,stops){
  const required=(state.requiredContent||[]).join("\n");
  const deliberate=/再(?:問|說|做|唸|讀|試|來|重[複復])一(?:次|遍)|重(?:述|演|播|複|復|現)|複誦|照念|回放|回憶|倒敘/u;
  const directions=[liveAction(state),required].join("\n");
  const requested=key(directions);
  const replayRequested=deliberate.test(affirmativeDirections(directions));
  const cut=jumpRequested(state)||replayRequested;
  // Keep deliberate callbacks, fixed quotes and the two parallel narrators
  // independent. A long repeated sentence in one draft can otherwise pass
  // the whole-chapter length test simply by adding unrelated prose.
  for(const view of chapter.views||[{key:"scene",text:chapter.scene}]){
    const seen=new Set();
    for(const sentence of narrative(view.text)){
      if(seen.has(sentence)&&sentence.length>=22&&!requested.includes(sentence)&&!replayRequested)
        return "同一章重複了整句敘事。保留第一次發生的事，從結果往下寫，省去重演的動作。";
      seen.add(sentence);
    }
    const previous=cut?"":(stops[view.key]||"");
    const replay=replayReason(view.text,directions,previous);
    if(replay)return replay;
  }
  if(!state.turn||cut)return "";
  const before=stops.woman||stops.scene;
  if(!before)return "";
  const next=chapter.views?.find(v=>v.key==="woman")?.text||chapter.scene;
  const opening=narrative(next.slice(0,550)).slice(0,4);
  const recent=narrative(before).slice(-6);
  let matched=0;
  for(const sentence of opening){
    if(requested.includes(sentence))continue;
    const index=recent.findIndex(old=>similar(old,sentence,.78));
    if(index<0)continue;
    recent.splice(0,index+1);
    if(++matched>=2||(sentence.length>=22&&key(before).endsWith(sentence)))
      return "開頭重演了章尾已完成的動作。從上一幕之後的第一個新變化接起。";
  }
  const action=key(state.action).replace(/^我/u,"");
  const repeatedChoice=action.length>=7&&chapter.choices.some(option=>similar(key(option).replace(/^我/u,""),action,.82));
  const oldQuestion=questions(before.slice(-220)).at(-1);
  if(oldQuestion&&!requested.includes(oldQuestion)){
    const askedAgain=questions(next.slice(0,450)+"\n"+next.slice(-220))
      .some(q=>similar(q,oldQuestion,repeatedChoice ? .46 : .88));
    if(askedAgain&&(repeatedChoice||matched||oldQuestion.length>=15&&key(before).endsWith(oldQuestion)&&key(next).startsWith(oldQuestion)))
      return "上一章已經問過同一個問題。讓角色回應玩家剛才的選擇，不要換句話重問，或把剛選的行動再交還給玩家。";
  }
  // A concrete decision has just been made. Don't offer it verbatim
  // again unless the scene made another attempt meaningful.
  if(oldQuestion&&action.length>=10&&chapter.choices.some(c=>key(c).replace(/^我/u,"")===action)&&
    !/沒能|沒有|沒接|未能|不肯|拒絕|阻止|失敗|無法|未果|不成|打不開|卡住|退回|還給|交還|又一次|再試|再來|另[一外]/u.test(key(next)))
    return "選項仍在等玩家作出剛才已做的決定。承接這次回答，寫出新的局面，再提供下一步。若行動失敗，先交代為什麼需要重試。";
  if(repeatedChoice&&matched)return "選項把玩家送回了同一個決定。先落實這次行動，下一個選擇要有新的理由和後果。";
  return "";
}
