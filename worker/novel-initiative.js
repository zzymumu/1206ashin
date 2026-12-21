import {liveAction} from "./novel-scene.js";
// The accepted chapter, including a rewrite, owns a bounded snapshot. A
// candidate is always calculated from its predecessor, never a rejected take.
const clip=(value,size)=>typeof value==="string"?value.trim().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/gu," ").slice(0,size).replace(/[\uD800-\uDBFF]$/,""):"";
const fold=value=>globalThis.NovelBooks.memory.fold(value).replace(/[\p{P}\s]/gu,"");
const topic=value=>fold(value).replace(/^([\p{Script=Han}]{2,4})的(?=[\p{Script=Han}]{2,})/u,"$1");
const views=book=>book==="years"?["woman","man"]:["scene"];
const identity=row=>row.view+"|"+fold(row.who);
const clauses=text=>text.split(/[，,。！？!?；;：:\n「」“”]/u).map(fold).filter(Boolean);
const absent=/^(?:早就|已經|已|早|根本|還|仍|並|卻|也|剛剛?)?(?:不在|沒(?:有)?(?:來|到|出現)|未(?:到|出現)|離開|離場|走了|走遠|走出|缺席|失蹤)/u;
const modifier=/^(?:這時|此刻|這回|這次|隨後|接著|於是|直到此時|而|但|只有|只見|一旁的|門口的)?$/u;
function witnessed(who,basis){
  const name=fold(who),first=clauses(basis)[0]||"";
  if(!first.startsWith(name))return false;
  const verb=first.slice(name.length);
  return verb.length>=2&&!absent.test(verb)&&!verb.startsWith("的");
}
function inScene(scene,row){
  // Do not turn an object into an actor by cutting a quote mid-sentence.
  // "小安問阿言怎麼辦" is not evidence that 阿言 asked the question.
  for(let i=scene.indexOf(row.basis);i>=0;i=scene.indexOf(row.basis,i+1)){
    const before=scene.slice(Math.max(0,i-12),i).split(/[，,。！？!?；;：:\n「」“”]/u).at(-1);
    if(modifier.test(fold(before)))return true;
  }
  return false;
}
function knows(thread,who){
  const name=fold(who);
  // A mention in a source or an explicit exclusion is not a witness.
  return clauses((thread.knownBy||"").replace(/、/gu,"與")).some(line=>{
    const list=line.replace(/^(?:僅有|只有|唯有|僅限|僅)/u,"").split(/[與和及跟]/u);
    return list.some(part=>part.startsWith(name)&&
      !/^(?:也|都|仍|還|並|完全|可能|卻|全然)*(?:沒|不|未|尚未|無|只猜|猜測|懷疑|以為|的|除外|之外)/u.test(part.slice(name.length)));
  });
}
function person(row,n,book,convert=s=>s){
  if(!row||typeof row!=="object")return;
  const get=(key,width)=>convert(clip(row[key],width));
  const who=get("who",32),basis=get("basis",56);
  const view=book==="years"?row.view:"scene";
  if(!views(book).includes(view)||!fold(who)||/^(我|妳|你|本人|玩家|女主角?|主控)$/u.test(who)||
    fold(basis).length<5||!witnessed(who,basis)||book!=="years"&&row.view&&row.view!=="scene")return;
  const relation=get("relation",60),want=get("want",60),thread=get("thread",36);
  return {who,view,n,basis,...(relation&&{relation}),...(want&&{want}),...(want&&thread&&{thread})};
}
function newest(rows){
  const found=new Map();
  for(const row of rows||[]){
    const key=topic(row.key);
    if((found.get(key)?.n||0)<=row.n)found.set(key,row);
  }
  return found;
}
function snapshot(rows,through,threads){
  const people=[];
  for(const item of rows){
    if(!item||through-item.n>=12)continue;
    const row={...item};
    const link=row.thread&&threads.get(topic(row.thread));
    // A hunch cannot keep a settled case open. A change carrying the same
    // key supersedes plans made before that change, even on an old save.
    if(through-row.n>=4||row.thread&&(!link||link.status!=="open"||link.n>row.n||!knows(link,row.who))){
      delete row.want;
      delete row.thread;
    }
    if(row.relation||row.want)people.push(row);
  }
  people.sort((a,b)=>b.n-a.n);
  if(people.length)return {through,people:people.slice(0,6)};
}
function previous(raw,state,book){
  const found=new Map();
  if(!state.turn||raw?.through!==state.turn||!Array.isArray(raw.people))return;
  for(const row of raw.people.slice(0,6)){
    const n=row?.n;
    if(!Number.isSafeInteger(n)||n<1||n>state.turn)continue;
    const clean=person(row,n,book);
    if(!clean||row.closed===true)continue;
    const key=identity(clean);
    if((found.get(key)?.n||0)<=n)found.set(key,clean);
  }
  return snapshot(found.values(),state.turn,newest(state.threads));
}
export function nextCast(chapter,updates,state,book,convert){
  const found=new Map((state.castState?.people||[]).map(p=>[identity(p),p]));
  if(Array.isArray(updates))for(const update of updates.slice(0,3)){
    const row=person(update,state.number,book,convert);
    if(!row)continue;
    const scene=chapter.views?.find(v=>v.key===row.view)?.text??(row.view==="scene"?chapter.scene:"");
    // Require an actual attestation in that person's authorized viewpoint.
    // The future scene, bonus, choices, private setup and draft never qualify.
    if(!inScene(scene,row))continue;
    if(update.closed===true)found.delete(identity(row));
    else if(row.relation||row.want)found.set(identity(row),row);
  }
  const changes=(chapter.changes||[]).map(c=>({...c,n:state.number}));
  return snapshot(found.values(),state.number,newest([...(state.threads||[]),...changes]));
}

// Mirrors the phone's one-reference-per-line format. A chosen action
// may precede the first reference. Never move a reply into a shared scene.
function privateReplies(state,book){
  if(book&&!["marriage","years","stage","yellow"].includes(book))return [];
  const sent=[];
  for(const line of state.action.split("\n")){
    const match=line.match(/(?:^|；)【劇中私訊｜第([1-9]\d*)章第([1-9]\d*)則｜(LINE|Instagram)｜([^｜】\r\n]{1,40})】回覆「[^」\r\n]{1,72}」：(.+)$/u);
    if(match&&+match[1]<=state.turn&&Number.isSafeInteger(+match[2])&&match[4].trim()&&match[5].trim())
      sent.push({chapter:+match[1],index:+match[2],app:match[3],to:match[4].trim(),text:match[5].trim()});
  }
  return sent;
}
export function suppressEcho(chapter,state,book){
  if(!state.privateReplies||!chapter.mail)return;
  const sent=privateReplies(state,book);
  chapter.mail=chapter.mail.filter(m=>{
    if(!m.self||book==="years"&&m.view&&m.view!=="woman")return true;
    return !sent.some(r=>r.app===m.app&&[m.original,m.translation].some(value=>value?.trim()===r.text));
  });
}

export function prepareInitiative(raw,state,book){
  const settings=raw.storyControl;
  const initiative=["active","responsive"].includes(settings?.initiative)?settings.initiative:"balanced";
  const direction=clip(settings?.direction,400),anchors=clip(settings?.anchors,800);
  const lead=settings?.lead===true&&state.turn>0&&state.action==="繼續"&&!state.jumpTo&&
    !(book==="yellow"&&["dialog","farewell"].includes(raw.progress?.mode))&&
    !(book==="marriage"&&raw.progress?.step==="free");
  state.storyControl={initiative,...(direction&&{direction}),...(anchors&&{anchors}),...(lead&&{lead})};
  const saved=previous(raw.castState,state,book);
  if(saved)state.castState=saved;
  const sent=privateReplies(state,book);
  if(sent.length)state.privateReplies=sent.map(({text,...ref})=>ref);
}

// Recent motives cannot choose the person the player approached. When a
// target is missing or ambiguous, leave it open instead of using the last NPC.
const addressed=/(?:找|問|叫|喊|跟|對|向|給|告訴|請|聯絡|聯繫|通知|拜託|走近|靠近)$/u;
const negative=/(?:沒有?|未|不(?:想|要|再|曾|會|打算)?|別|拒絕|放棄|避開|略過|無視|沒能)(?:先|再|去|向|跟|對|給|找|問|叫|聯絡|聯繫|通知|告訴|看見|理會|見到|靠近|打電話給){0,3}$/u;
const hasTarget=/(?:問|叫|喊|告訴|交給|遞給|聯絡|聯繫|通知|拜託|改找|去找)./u;
function pickActor(people,actions,stop,reply){
  if(reply)return people.find(p=>fold(p.who)===fold(reply.to));
  const continuing=!actions.length||actions.join("")==="繼續";
  const lines=continuing?stop:actions;
  for(let i=lines.length-1;i>=0;i--){
    const line=lines[i],matches=[];
    for(const p of people){
      const name=fold(p.who),at=line.lastIndexOf(name);
      if(at<0)continue;
      const before=line.slice(0,at),after=line.slice(at+name.length);
      if(negative.test(before)||absent.test(after))continue;
      if(continuing){
        if(modifier.test(before)&&after&&!after.startsWith("的"))matches.push(p);
      }else if(addressed.test(before)||!before&&!after.startsWith("的"))matches.push(p);
    }
    if(matches.length===1)return matches[0];
    if(people.some(p=>line.includes(fold(p.who)))||!continuing&&hasTarget.test(line))return;
  }
}
function mentions(text,key){
  // Prefer an actual subject over a shared pair of characters in two keys.
  if(key.length<2)return false;
  const width=Math.min(3,key.length);
  for(let i=0;i<=key.length-width;i++){
    const at=text.indexOf(key.slice(i,i+width));
    if(at>=0&&!negative.test(text.slice(0,at)))return true;
  }
  return false;
}
function focusThread(open,actor,actions,stop,restricted){
  const continuing=!actions.length||actions.join("")==="繼續";
  if(!actor&&!continuing&&actions.some(line=>hasTarget.test(line)))return;
  const candidates=[];
  for(const t of open){
    const key=topic(t.key),linked=actor?.thread&&topic(actor.thread)===key;
    if(restricted&&!linked||actor&&!knows(t,actor.who))continue;
    // A name alone is not a clue. For an old save with no cast record, only
    // allow a named key and an actual witness in the final exchange.
    const parts=t.key.split(/[·・｜|：:／/的]/u);
    const name=parts.length>1?fold(parts.shift()):"";
    const item=fold(parts.join(""));
    const text=continuing?stop:actions;
    const mentioned=text.some(line=>mentions(line,item));
    const latest=continuing&&!actor&&name&&stop.findLast(line=>line.includes(name));
    const witness=latest&&latest.startsWith(name)&&!absent.test(latest.slice(name.length))&&knows(t,name);
    if(mentioned||linked||witness)candidates.push({key:t.key,score:(mentioned?4:0)+(linked?2:0)+(witness?1:0)});
  }
  candidates.sort((a,b)=>b.score-a.score);
  if(candidates.length&&candidates[0].score!==candidates[1]?.score)return candidates[0].key;
}
export function beatFocus(state,handoff,book){
  if(!handoff)return;
  const publicPart=liveAction(state);
  const open=[...newest(state.threads).values()].filter(t=>t.status==="open");
  const result={};
  for(const view of views(book)){
    if(view!=="man"&&!publicPart&&state.privateReplies?.length>1)continue;
    const reply=view!=="man"&&!publicPart&&state.privateReplies?.[0];
    const stop=clauses(view==="man"?handoff.manEnd||"":handoff.end);
    const actions=clauses(view==="man"?"":reply?reply.to:publicPart);
    const here=(state.castState?.people||[]).filter(p=>p.view===view);
    const actor=pickActor(here,actions,stop,reply);
    const key=focusThread(open,actor,actions,stop,book==="years"||reply);
    if(actor||key)result[view]={...(actor&&{who:actor.who}),...(key&&{thread:key})};
  }
  if(Object.keys(result).length)return result;
}

export const initiativeGuide=[
  "storyControl 是幕後設定。direction 是後續走向偏好，anchors 是玩家釐清的既有事實，優先校正有誤的前情摘要。兩者都不是新行動、台詞或角色得知的消息，不改寫已演過的經過，不得照念。遵守劇本固定場次、時代與停點。",
  "initiative 為 balanced 時，讓有理由的人依自己的處境先做點事。active 時，回應玩家後讓某人主動採取一個有代價或改變局勢的行動，允許拒絕或改變主意。responsive 時，集中寫玩家這一步引發的具體反應，不另開支線。lead 為 true 時由角色先行動，從上一刻的動機出發，若角色無法出面就接現場變化，停在需要玩家決定之前。不代答、不強行和好、不引入無關意外。",
  "beatFocus 按視角提示眼前較相關的人或未決事項，先核對 threads 的 knownBy 和現場條件才採用。castState 是逐人的私有紀錄，relation 是當事人的立場，want 只是一個未實現的念頭，不能當事實或讓別人無故得知。用行動及後果呈現關係變化，不能公開幕後內容，摘要和選項亦同。",
  '若有角色變化，可附 castUpdates，最多三人，每人一筆完整更新，例如 [{"who":"角色姓名","view":"scene","basis":"本章正文原句","relation":"此人與玩家目前的關係","want":"此人還想做的事","thread":"對應的未了事項 key"}]。basis 摘錄該視角正文 6 至 50 字，從本人姓名開始，須是該人親自做的事或說的話，不能用旁人提到他來推定意圖。雙視角分用 man 或 woman，婚後片段與彩蛋不記。僅在有直接關聯的 open 事項且 knownBy 明列本人時才附 thread。已完成或取消的意圖清空 want，整筆移除才附 closed:true。無變動省略這欄。',
  "privateReplies 依 action 順序列出劇中私訊的對象、平台和引用章次。每行以「【劇中私訊」開始的部分只傳給該行收件人，前方的其他行動不一併傳送。引號內是舊訊息，冒號後才是玩家傳出的話。勿重送、複述或再產生同一則 self 訊息。各自依收到的話與當時處境回應或延遲回應，收件人彼此不互通，未被告知的旁人也不知情。"
].join("\n");
