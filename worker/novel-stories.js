import "../assets/novel-books.js";
import "../assets/novel-memory.js";
import {cloisterContext,cloisterResult} from "./novel-cloister.js";
import {rules} from "./novel-rules.js";
const {books, fields, bands, phases}=globalThis.NovelBooks;
const cut=(x,n=400)=>typeof x==="string"?x.trim().slice(0,n):"";
const lines=(xs,n)=>Array.isArray(xs)?xs.slice(-n):[];
const date=x=>typeof x==="string" && /^\d{4}-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().slice(0,10)===x ? x : "";
const time=x=>typeof x==="string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x)?x:"";
const clock=v=>({date:date(v?.date),time:time(v?.time),place:cut(v?.place,64)});
const validClock=c=>c.date&&c.time&&c.place;
const ageOK=(name,value)=>!name.startsWith("年齡")||!/\d+/.test(value)||Number(value.match(/\d+/)[0])>=18;
const validCard=(v)=>!!v && !/^交[給给]\s*DM$/i.test(v);
const stageOf=value=>bands.findIndex(([max])=>value<=max);
const weekStart=iso=>{
  const d=new Date(iso);
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
};
function cardData(book,raw) {
  const list=fields(book);
  const cards={};
  const key={};
  for (const item of list) {
    const value=cut(raw?.[item.key],800);
    if(!ageOK(item.name,value))return null;
    if(book==="priest" && item.name.startsWith("年齡") && !/^(?:1[89]|[2-9]\d|1\d\d)(?:歲|岁)?$/.test(value))return null;
    if((item.name==="選擇男主"||item.name==="選擇 A") && !item.options.includes(value))return null;
    cards[item.key]=value;
    key[item.key]=item.group+"／"+item.name;
  }
  return {cards,key};
}

export function builtIn(raw) {
  const book=books.find(item=>item.id===raw.book);
  const entry=book&&cardData(book.id,raw.cards);
  if (!entry) return null;
  return {book:book.id,title:book.title,script:rules[book.id],...entry};
}

export function planPrompt(book) {
  const fill=Object.keys(book.cards).filter(key=>!validCard(book.cards[key]));
  const instructions=book.book==="years"
    ? "整理當下與未來兩條時間線、角色關係、婚齡、婚姻公開方式及各自知情來源，不提及尚未出現的彩蛋。起始年份、相識、成年、結婚與回到過去的時間須合理。不可替玩家許可親密或捏造禁忌。"
    : "以平行世界人設撰寫男主公開人設與私下性格各 80 至 120 字、三個戀愛雷區、檔案詳情與細節觀察各約 200 字。姓名用中文本名（英文藝名）。不得把內容說成現實。";
  return [
    {role:"system",content:"這是虛構成年人的角色建檔。只整理資料，還沒開始小說，不產生回合。保留玩家明確填寫的內容。依欄位代號補齊所有空白或交給 DM 的欄位，其他設定若無補充可寫無。使用繁體中文。"+instructions+
      '只輸出一個 JSON 物件 {"fill":{"g0f0":"補全內容"},"plan":"分行整理結果"}。欄位只填值，不重複標題。'},
    {role:"user",content:JSON.stringify({...book,fill})}
  ];
}
export function finishPlan(book,obj,convert) {
  const result={...book.cards};
  for (const key of Object.keys(result)) {
    if(!validCard(result[key])) result[key]=convert(cut(obj?.fill?.[key],800));
    if(!validCard(result[key])||!ageOK(book.key[key].split("／")[1],result[key])) return;
  }
  const plan=convert(cut(obj?.plan,3500));
  return plan ? {cards:result,plan} : null;
}

export const {storyMailApp,normalizeReplyRefs}=globalThis.NovelBooks.memory;
const privateMail='章節內出現的私訊預設用 LINE，只有 Instagram 私訊使用 Instagram，沿用原收件人與平台。兩者僅限本局，不讀寫劇本外的聊天。發生私訊時回傳 mail 陣列，每個獨立氣泡為 {"app":"LINE","sender":"發送者","self":false,"time":"時間","original":"原文","translation":"翻譯","status":"已讀或未讀等","view":"man 或 woman 或 scene"}。韓語須有中文翻譯，依實際閱讀過程呈現，未傳送的話不記入。沒有時傳空陣列。';
const yearsFormat=[
  "本冊專屬格式優先。女主用「你」，男主限知只稱她「妻子」。用 views 取代 scene，各視角的 text 以換行分段，共同構成一章，合計達到整章篇幅。每個視角帶來另外一人無法提供的新發展，讓動作或物件串起兩條線，避免重述同一段經過。每個視角都是含 date、time、place、text 的物件，日期 YYYY-MM-DD，時間 HH:MM。",
  'JSON 附加欄位 "views":{"future":{},"man":{},"woman":{},"bonus":{}},"phase":1,"signed":false,"recognized":false,"facts":[{"who":"男主","what":"資訊","via":"具體來源","when":"取得時間","certainty":"確認或懷疑或推測或待確認"}],"events":[{"kind":"week 或 month","date":"YYYY-MM-DD","place":"地點","people":"參與者","cause":"獨特起因和衝突","result":"玩家決定、各人的知情範圍與後續影響"}],"summary":"階段摘要"',
  "第 1 回合先 future 婚後片段、man 穿越醒來、woman 和朋友吃飯。女主的固定台詞由程式加在 woman 開頭，從朋友的回答寫起。後續通常只有 man、woman。兩人各自標明時間地點，woman 的時鐘是本局當下。未經 player 明確要求絕不增加其他視角。",
  "viewClocks 分別記下上章 man、woman 的時地。男主從 man 與 handoff.manEnd 接下去，女主從 woman 與 handoff.end 接下去。兩人可以不同時、不同地，各自不得倒退。行動緊接時可以是同一分鐘。換地點要留出交通時間。婚後片段與彩蛋不當作兩人當下的時間、位置或共同經歷。私訊和他人視角不能代替親身得知的過程。",
  "phase 只能按 1、2、3、4 循序推進。signed 僅在現場已拍隊友且男主親見的當回合為 true，此回合才輸出 bonus 隊友彩蛋。絕不提前透露隊友也穿越。下一回合才進入階段二。兩人經驗證已相認才設定 recognized。允許玩家主動要求收束。",
  "facts 只列本輪新增或修正的重要知情紀錄，每一人分開。每輪檢查 knowledge、先前摘要與目前時空。answers、私訊和旁觀視角不可跨人物洩漏。選項只用女主能知道的內容，必須剛好三項。",
  "events 只列本輪實際發生的週事件與月意外，不提前劇透。每週一至週日和每自然月分開，依 periodLog 檢查。週日、月末或跨期時補齊未完成者，不得與固定行程合併。時間跳得太遠分段推進。每期各一件，衝突和解法不能重複。random 為本輪隨機數，幫助選擇合理時機。",
  "當 checkpoint 為 true，務必在 summary 依第十七條寫完整階段摘要，寫給玩家看的摘要不提前揭開彩蛋。其他回合不寫 summary。"
].join("\n");

// Older clients supplied only the player's progress. Recover a missing
// viewpoint only from an unambiguous header in the last accepted chapter.
// Never guess from another chapter, a flash-forward, or the bonus section.
function previousViewClocks(raw,state){
  const saved={};
  const scene=state.recent?.at(-1)?.scene||"";
  const headers=[...scene.matchAll(/^(男主視角(?: · 醒來)?|女主視角) (\d{4}-\d\d-\d\d) (\d\d:\d\d) ([^\r\n]{1,65})\r?\n/gmu)];
  for(const key of ["man","woman"]){
    const view=raw.viewClocks?.[key];
    let c=clock(view?.key&&view.key!==key?null:view);
    if(key==="woman"&&validClock(state.clock))c=state.clock;
    if(!validClock(c)){
      const rows=headers.filter(m=>m[1].startsWith(key==="man"?"男主":"女主"));
      if(rows.length!==1)continue;
      const [,,date,time,place]=rows[0];
      c=clock({date,time,place});
    }
    if(validClock(c))saved[key]=c;
  }
  return saved;
}

export function storyContext(raw,state,book) {
  const id=book.book;
  const old=state.turn&&raw.progress||{};
  const now=state.turn+1;
  if(id==="years"||id==="stage")state.plan=cut(raw.plan,3500);
  if(state.turn&&["years","stage","marriage","yellow"].includes(id)){
    const mail=lines(raw.mail,12).map(m=>({
      app:storyMailApp(m?.app)||cut(m?.app,20),sender:cut(m?.sender,40),text:cut(m?.original),
      view:cut(m?.view,10),self:m?.self===true,time:cut(m?.time,40),status:cut(m?.status,24)
    }));
    if(mail.length)state.mail=mail;
  }
  if(id==="priest")return cloisterContext(state,old);
  if(id==="years"){
    state.phase=old.signed&&old.phase===1?2:Math.max(1,Math.min(4,Number(old.phase)||1));
    state.signed=old.signed===true;
    state.recognized=old.recognized===true;
    state.clock=clock(old);
    if(state.turn){
      const clocks=previousViewClocks(raw,state);
      if(clocks.man||clocks.woman)state.viewClocks=clocks;
      if(clocks.woman)state.clock=clocks.woman;
    }
    state.checkpoint=now%10===0;
    if(raw.memoryInterval!==10)state.checkpoints=lines(state.turn&&raw.checkpoints,4).map(v=>cut(v,3000));
    state.knowledge=lines(state.turn&&raw.knowledge,80).map(f=>({who:cut(f?.who,50),what:cut(f?.what),when:cut(f?.when,60),via:cut(f?.via,150),certainty:cut(f?.certainty,15)}));
    state.periodLog=lines(state.turn&&raw.periodLog,80).map(e=>({kind:e?.kind==="month"?"month":"week",period:cut(e?.period,10),cause:cut(e?.cause,100),result:cut(e?.result,180)}));
    return yearsFormat+"\n"+privateMail;
  }
  if(id==="yellow"){
    state.mode=["dialog","farewell"].includes(old.mode)?old.mode:"daily";
    state.when=cut(old.when,80);
    state.place=cut(old.place,80);
    state.schedule=cut(old.schedule,1000);
    state.finances=cut(old.finances,240);
    state.finished=/^[【\[]?結束對話[】\]]?$/.test(state.action);
    return '只可使用這五項好感，任何人每輪最多上升 1，沒有直接互動不能加分。附加 mode（獨處 daily、一對一 dialog、結束對話 farewell）、when、place、schedule（必須履行的日程與支線記錄）、finances（收支與結餘）。沿用上章的時間、地點、收支與未完日程，依正文更新到章末。已完成、取消或改期的安排不得再次觸發，日程全部結清時 schedule 回傳空字串。finished 為 true 時完整寫出對話收束的過程與餘波並切成 farewell，不替玩家決定去留。dialog 及 farewell 時 choices 一律留空，dialog 只寫對方這一次回應，在玩家需要接話之前，透過他的行動、處境的轉變和前事的後果把本章寫完整，不能替玩家接話。獨處時才有三個參考選項。'+privateMail;
  }
  if(id==="stage"){
    // Two or three independent, playable events per week.
    const week=Math.max(1,Math.min(9999,Math.trunc(+old.week||1)));
    const move=old.event>=old.total && old.total>0;
    if(state.turn)state.lastPlace=cut(old.place,80);
    else state.openingExample="初遇可用凌晨四點二十七分台北電視台側門，男主替妳按住差點滑進水窪的資料，依身分調整。";
    state.week=move?week+1:week;
    state.event=move?1:Math.min(3,Math.max(1,Math.trunc(+old.event||0)+1));
    state.total=state.event===1?2+Math.floor(Math.random()*2):old.total===3?3:2;
    const v=state.stats.map(s=>s.value);
    state.stage=bands[stageOf(v[0])]?.[1];
    state.pressures=[v[2]<20&&"心情低落",v[4]<30&&"媒體曝光危機",v[1]>60&&"被認出",v[3]<500&&"經濟困難",v[5]>80&&"公司干預",v[6]>90&&"事業壓力過重"].filter(Boolean);
    return "每章一個事件，依 week 與 event 安排。只有第一章可參考 openingExample。續章從上章結尾與 lastPlace 接起，讓玩家的選擇改變這次事件，跨週或換地點也要交代緣由，不再重演初遇。核對 pressures，章末地點寫入 place。標題用 heading。選擇後至少兩項屬性合理變化，好感每回合最多上升 5，不跳階。所有成員姓名統一中文本名（英文藝名），男主以角色卡選擇為準。不得提早透露別人的內心或暗線。曝光時提供五個應對選項。"+privateMail;
  }
  state.lastTime=cut(old.when,60);
  state.lastPlace=cut(old.place,80);
  const resolving=old.step==="event"||old.step==="free";
  const step=!resolving?"free":"event";
  state.round=Math.max(1,Math.min(100000,Math.trunc(Number(old.round)||1)));
  state.step=step;
  state.secret=cut(raw.secret,400)||cut(book.cards.g0f5,400)||["在乎卻迴避爭執","因利益起步、事業至上","真心但不善承諾","另有約定，對感情猶豫"][Math.floor(4*Math.random())];
  return 'number 為章號，round 為生活週期，同一週期可跨數章。依 step 寫出有轉折與結果的完整章節。free 尚在自由行動階段，提供可一起選的三項行動，各用一點。event 接續玩家安排，進入同一生活週期的隨機事件。事件結束時才輸出 resolved:true，先交代後果再進入下一個生活週期的自由行動，給三個行動。從 lastTime、lastPlace 所在的現場接起，時間與地點改變時交代經過。每輪附上章末的 when（日期時間）、place、resolved、posts（可見動態與推播字串陣列）、mail。訊息與動態只供閱讀，勿提示開啟手機或另行傳訊。角色卡指定感情基礎優先於 secret，secret 永遠不直接顯示，20 個生活週期後才在情節裡暗示。在第 50 個生活週期前不可結局。涉及家庭計畫的機率只作虛構遊戲設定，不能當作醫療建議。重要決定交由玩家。'+privateMail;
}

export function readMail(row,convert) {
  return lines(row?.mail,24).map(m=>({
    app:m?.app?storyMailApp(m.app):"LINE",sender:convert(cut(m?.sender,40)),
    self:m?.self===true,time:cut(m?.time,40),original:cut(m?.original,800),
    translation:convert(cut(m?.translation,800)),status:convert(cut(m?.status,24)),view:cut(m?.view,10)
  })).filter(m=>m.app&&m.original&&m.sender);
}

function periods(state,today,entries,convert) {
  const start=state.clock.date||today;
  const known=new Map(state.periodLog.map(e=>[e.kind+e.period,e]));
  const signatures=new Set(state.periodLog.map(e=>e.cause));
  const events=[];
  for(const e of lines(entries,24)) {
    const d=date(e?.date), cause=convert(cut(e?.cause,160));
    if(!d||d<start||d>today||!cause||signatures.has(cause)||!["week","month"].includes(e.kind))continue;
    const period=e.kind==="week"?weekStart(d):d.slice(0,7);
    const key=e.kind+period;
    if(known.has(key))continue;
    const record={kind:e.kind,period,date:d,cause,people:convert(cut(e.people,160)),place:convert(cut(e.place,80)),result:convert(cut(e.result,450))};
    events.push(record);known.set(key,record);signatures.add(cause);
  }
  // Do not silently advance over an unfinished week or month.
  if((Date.parse(today)-Date.parse(start))>120*86400000)return;
  for(let d=new Date(start); d<=new Date(today); d.setUTCDate(d.getUTCDate()+1)){
    const iso=d.toISOString().slice(0,10);
    if(d.getUTCDay()===0&&!known.has("week"+weekStart(iso)))return;
    if(new Date(d.getTime()+86400000).getUTCDate()===1&&!known.has("month"+iso.slice(0,7)))return;
  }
  return {events,week:weekStart(today),month:today.slice(0,7),
    weekDone:known.has("week"+weekStart(today)),monthDone:known.has("month"+today.slice(0,7))};
}

export function yearsChapter(obj,state,convert,clean=s=>s,issue={}) {
  const first=!state.turn;
  const signed=!first&&!state.signed&&obj.signed===true;
  let phase=state.phase;
  if(phase===2&&Number(obj.phase)===3)phase=3;
  if(phase===3&&state.recognized&&Number(obj.phase)===4)phase=4;
  const recognized=state.recognized||phase===3&&obj.recognized===true;
  const views=[];
  for (const [key,label] of [["future","男主視角 · 婚後"],["man",first?"男主視角 · 醒來":"男主視角"],["woman","女主視角"],["bonus","隊友彩蛋"]]) {
    if((key==="future"&&!first)||(key==="bonus"&&!signed))continue;
    const v=obj?.views?.[key];
    const c=clock(v);
    let text=convert(typeof v?.text==="string"?v.text.trim():"").replace(/\n\s*\n/g,"\n");
    text=clean(text);
    if(!validClock(c)||!text)return;
    if(key==="woman"&&first&&!text.includes("我感覺我追他追到平淡期了"))text="你「我感覺我追他追到平淡期了。」\n"+text;
    views.push({...c,place:convert(c.place),key,label,text});
  }
  const woman=views.find(v=>v.key==="woman");
  if(first&&views.slice(1).some(v=>views[0].date.slice(0,4)<=v.date.slice(0,4))){
    issue.disconnected=true;
    issue.reason="婚後片段的年份須晚於男主醒來與女主用餐的年份，兩人的當下均在穿越之後。";
    return;
  }
  for(const v of views){
    if(v.key!=="man"&&v.key!=="woman")continue;
    const before=v.key==="woman"?state.clock:state.viewClocks?.man;
    if(before?.date&&v.date+v.time<before.date+before.time){
      issue.disconnected=true;
      issue.reason=v.label+"的時間早於上章停點。只按這一人的上一幕往後寫，不套用另一人的時地。回憶放在正文，視角日期與時間保留在當下。";
      return;
    }
  }
  const calendar=periods(state,woman.date,obj.events,convert);
  if(!calendar)return;
  const facts=lines(obj.facts,24).map(f=>({
    who:convert(cut(f?.who,50)),what:convert(cut(f?.what)),via:convert(cut(f?.via,150)),
    when:cut(f?.when,60)||woman.date,certainty:convert(cut(f?.certainty,15))||"待確認"
  })).filter(f=>f.who&&f.what&&f.via);
  const summary=state.checkpoint?convert(cut(obj.summary,3000)):"";
  if(state.checkpoint&&!summary&&!state.overviewMode)return;
  const {events,...counters}=calendar;
  const progress={phase,stage:phases[phase],signed:state.signed||signed,recognized,...clock(woman),...counters};
  const scene=views.map(v=>[v.label,v.date,v.time,v.place,"\n"+v.text].join(" ")).join("\n");
  return {views,scene,facts,summary,events,progress};
}

// Only the immediately preceding accepted chapter supplies defaults. A model
// omitting fields is not a reset. An explicitly cleared schedule stays cleared.
function carry(value,limit,previous,convert) {
  const current=cut(value,limit);
  return current?convert(current):previous||"";
}

export function storyResult(id,row,state,chapter,convert) {
  if(id==="priest")return cloisterResult(row,state,chapter,convert);
  chapter.mail=readMail(row,convert);
  if(id==="years")chapter.mail=globalThis.NovelBooks.memory.visibleMail(chapter);
  if(id==="yellow"){
    if(chapter.stats.length!==5)return false;
    for(const s of chapter.stats) {
      const before=state.stats.find(p=>p.name===s.name);
      if(!before)return false;
      s.value=Math.min(before.value+1,s.value);
    }
    const mode=state.finished?"farewell":row.mode==="dialog"?"dialog":"daily";
    if(mode==="dialog")chapter.choices=[];
    if(mode==="farewell")chapter.choices=["繼續相處","提前離開","留聯絡方式","約好下次見面","試探拉扯","沉默告別"];
    chapter.progress={mode,
      when:carry(row.when,80,state.when,convert),
      place:carry(row.place,80,state.place,convert),
      schedule:row.schedule===""?"":carry(row.schedule,1000,state.schedule,convert),
      finances:carry(row.finances,240,state.finances,convert)
    };
  }else if(id==="stage"){
    const affection=chapter.stats.find(s=>s.name==="好感度");
    if(!affection||chapter.stats.length!==7)return false;
    const prior=state.stats.find(s=>s.name==="好感度").value;
    affection.value=Math.max(0,Math.min(Math.round(affection.value),prior+5));
    chapter.progress={week:state.week,event:state.event,total:state.total,place:carry(row.place,80,state.lastPlace,convert),stage:bands[stageOf(affection.value)][1]};
    if(chapter.ending&&state.week<12&&affection.value<91&&!/結局|收[束尾]|结束|結束/.test(state.action))return false;
  }else if(id==="marriage"){
    const next=state.step==="event"&&row.resolved===true;
    chapter.progress={round:state.round+Number(next),step:next?"free":state.step,
      when:carry(row.when,60,state.lastTime,convert),place:carry(row.place,80,state.lastPlace,convert)};
    chapter.secret=state.secret;
    chapter.posts=lines(row.posts,8).map(p=>convert(cut(p,500))).filter(Boolean);
    if(chapter.ending&&chapter.progress.round<50)return false;
  }
  return true;
}
