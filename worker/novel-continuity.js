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
export function bridge(state,stops){
  if(!state.turn)return {};
  const player=stops.woman||stops.scene||"";
  const end=tail(player,240);
  const handoff={after:state.turn,end,closed:(state.threads||[]).filter(t=>t.status==="closed").slice(-6).map(t=>t.key)};
  if(stops.man)handoff.manEnd=tail(stops.man,200);
  const earlier=staging(player,end);
  const last=(state.threads||[]).filter(t=>t.n===state.turn).map(t=>t.key).slice(-6);
  const continuation={
    ...(earlier.length?{earlier}:{}),...(last.length?{latestKeys:last}:{}),
    start:state.jumpTo||state.pace==="skip"?"交代先前選擇如何改變現況，再銜接指定的時間或事件。":
      /^(?:繼續|继续|下一章|接下去|接著寫|接着写)[。！!\s]*$/u.test(state.action)?
        "延續現場另一人的下一步或外界變化，不替玩家回答未決的問題。":
        /[?？]\s*[」”"]?$/u.test(state.action)?"讓被問的人先回答，或因具體理由避答，接著寫這個反應帶來的變化。":
        "玩家已作出選擇。從它引起的反應寫起，讓下一個決定建立在已改變的局面上。"
  };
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

export function loopReason(chapter,state,stops){
  const required=(state.requiredContent||[]).join("\n");
  const deliberate=/再(?:問|說|做|唸|讀|試|來|重複)一(?:次|遍)|重(?:述|演|播|複|現)|複誦|照念|回放|回憶|倒敘/u;
  const requested=key(state.action+" "+required);
  // Keep deliberate callbacks, fixed quotes and the two parallel narrators
  // independent. A long repeated sentence in one draft can otherwise pass
  // the whole-chapter length test simply by adding unrelated prose.
  for(const view of chapter.views||[{key:"scene",text:chapter.scene}]){
    const seen=new Set();
    for(const sentence of narrative(view.text)){
      if(seen.has(sentence)&&sentence.length>=22&&!requested.includes(sentence)&&!deliberate.test(requested))
        return "同一章重複了整句敘事。保留第一次發生的事，從結果往下寫，省去重演的動作。";
      seen.add(sentence);
    }
  }
  if(!state.turn||state.jumpTo||state.pace==="skip"||deliberate.test(requested))return "";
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
  if(repeatedChoice&&matched)return "選項把玩家送回了同一個決定。先落實這次行動，下一個選擇要有新的理由和後果。";
  return "";
}
