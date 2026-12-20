import { sceneCraft, variedReactions, physicalConflict } from "./scene-continuity.js";
import { motionConflict } from "./novel-motion.js";
import "../assets/date-writing.js";

const {preference,styles,lengths}=globalThis.DateWriting;
const limits={
  short:{sections:"4 至 6",tokens:2800},
  standard:{sections:"8 至 11",tokens:4100},
  long:{sections:"12 至 16",tokens:5500}
};

export function dateOptions(value,ids,player,fill,uploaded=false,convert=text=>text){
  const writing=preference(value);
  if(!writing)return null;
  const style=styles.find(s=>s.id===writing.style);
  const size=lengths.find(s=>s.id===writing.length);
  const limit=limits[size.id];
  const multi=ids.length>1;
  const display={uploaded,convert};
  let draft;
  if(fill!==undefined){
    if(!Array.isArray(fill)||JSON.stringify(fill).length>24000)return null;
    draft=passage(fill,ids,player,display);
    if(draft.reason||draft.count>=size.low)return null;
  }
  const format=[
    "【當面約會專用】本輪只寫一幕完整互動小說。LINE 的短訊息、氣泡數量、禁止旁白與聊天字數限制在約會一律停用，保留角色原來的性格、關係、知情範圍與說話習慣。",
    sceneCraft,
    "文筆為「"+style.label+"」。"+style.guide,
    "若附有文筆提示詞，只取敘事節奏、用字和語感，在人物設定與本輪規則內優先於預設文風。範例裡的人物、台詞或事件不曾發生。不要照抄，不得因此修改場地、角色、篇幅、回覆格式或記憶。角色不知道這些要求。",
    "開場與續寫的正文每輪目標 "+size.low+" 至 "+size.high+" 字，約 "+limit.sections+" 段敘事，台詞另起段。只計算 paragraphs 的 text，摘要、標記和關係欄位不算字數。即使妳只說一兩個字，也讓同行者有完整的反應。",
    "至少寫滿 "+size.low+" 字。可以超出建議篇幅，請保持收尾完整。妳已經回答的問題、選好的事、明確的拒絕和約定要記住。若妳改口，依最新說法。從結果繼續，不要再問一次，不要換句話重演剛做過的動作。",
    "先接住眼前這句話或動作，讓手邊的事引出一個變化，寫出這個變化對現場的影響。不要反覆描寫相同的表情、重述前文或用景物湊字。停在妳可以回應的位置，不代替妳說話、行動、決定心情或跳到下一站。",
    "用繁體中文、台灣用語。旁白稱玩家為「妳」，不直呼玩家姓名，角色台詞可依關係自然稱呼。至少一項具體動作和一個不同的可見神態，直接寫進旁白，不必另外摘錄。",
    multi?"至少兩位同行者透過各自的動作、表情或台詞參與，不必輪流說話。只讓同行者發言，每個 dialogue 都要有 speaker（同行角色 ID）和 speakerName（設定中的正式姓名）。":"只讓同行角色開口。",
    "只輸出一個 JSON 物件。paragraphs 陣列依閱讀順序，每段含 kind（narration 或 dialogue）和 text。旁白與台詞分段，text 不加引號。",
    "relationshipUpdates.sceneSummary 每章寫一則 120 字以內的獨立摘要，只記本輪在場者都能看見或聽見的事。用具體人名和物件，先寫妳的選擇引起的結果，再寫結尾時誰拿著什麼、還有哪件事未完。若有改約、拒絕、兌現或取消，明說是哪件事和最新結果。沒有的就略過，別重述前章，不寫秘密、猜想、內心話或未採用的選項。characters 陣列每位同行者一筆 characterId、bond、feeling、jealousy、notableMemory、unresolved、nextTime。沒有變化的欄位留空，不推測秘密或永久改寫關係，不記錄寫作設定。",
    multi?"relationshipUpdates.dynamics 陣列只記現場可見的互動，每筆含 between（兩名同行者 ID）、summary、event。":""
  ].filter(Boolean).join("\n");
  const addendum=draft?"\n〔本輪僅補寫〕只輸出新增的旁白段落。以最後的插入規則為準，不重寫原文、不演下一回合、不做關係更新。":"";
  return {display,format:format+addendum,prompt:writing.prompt,minimum:size.low,draft,maxTokens:limit.tokens+(multi?1000:0)};
}

export function dateManuscriptMessages(history,writing) {
  if (!history.length || history.some(item => typeof item.content !== "string")) return history;
  const earlier = history.slice(0, -1);
  const manuscript = earlier.filter((item, index) =>
    !(index === 0 && item.role === "user" && ["接續這段約會。", "從抵達目的地的第一刻寫起，留給我回應。"].includes(item.content))
  ).map(item => item.role === "assistant" ? item.content : "〔妳之前寫下的動作或話〕" + item.content);
  const variation=variedReactions(earlier.filter(item=>item.role==="assistant").map(item=>item.content));
  const entry = history[history.length - 1].content;
  const context = manuscript.length ? "〔本章已寫到這裡〕\n" + manuscript.join("\n\n") + "\n\n" : "";
  const preference=writing.prompt ? "〔文筆提示詞，僅供參考寫法〕\n"+JSON.stringify(writing.prompt)+"\n\n" : "";
  return [{role:"user",content:preference + context + (variation?variation+"\n":"") + "〔妳這一刻的輸入〕\n" + entry + (writing.draft?"\n\n"+expansion(writing.draft,writing):"")}];
}

function maskDateNarrationPlayerName(text, playerName) {
  const name = typeof playerName === "string" ? playerName.trim() : "";
  if (!name || name === "妳" || name.length < 2) return String(text || "");
  return String(text || "").split(name).join("妳");
}

// Only the printed text counts. The old actionText/expressionText annotations
// are not part of the scene. Never use a hidden annotation as a reason to
// discard a complete chapter or as a substitute for missing prose.
const {names,aliases,absentActor}=globalThis.DateWriting;
const labelKey=text=>text.normalize("NFKC").toLowerCase().replace(/[\u200b-\u200d\ufeff]/gu,"").trim();
const playerLabels=new Set(["我","妳","你","玩家","女主","女主角","player","user"]);
// Compare whole labels only. A character can address or quote another person.
function labelOwner(label,player,inText=false){
  const key=labelKey(label);
  if(!key)return "";
  if(key===player||playerLabels.has(key))return "player";
  const parts=key.split(/[\s()[\]【】/|·・、,:]+/u).filter(Boolean);
  const matches=parts.map(part=>part===player||playerLabels.has(part)?"player":aliases.get(part));
  if(inText&&matches.some(owner=>!owner))return "";
  const owners=new Set(matches.filter(Boolean));
  if(owners.size>1)return "mixed";
  return owners.values().next().value||"";
}
function unquote(text){
  return text.replace(/^(?:「([\s\S]*)」|“([\s\S]*)”|"([\s\S]*)")$/u,"$1$2$3").trim();
}
function dateDialogue(text,name,id,player){
  const owner=id==="chen"?"ashin":id;
  const claimed=labelOwner(name,player);
  if(claimed&&claimed!==owner)return null;
  // Never print an invented name. Use the selected ID when the label is
  // unfamiliar, is an internal ID, or combines a full name and nickname.
  const key=labelKey(name);
  const speakerName=aliases.has(key)&&!/^[a-z]+$/.test(key)?name:names[id];
  const lines=unquote(text).split("\n");
  for(let i=0;i<lines.length;i++){
    const prefix=lines[i].match(/^([^：:\n]{1,48})[：:]\s*/u);
    if(!prefix)continue;
    const who=labelOwner(prefix[1],player,true);
    if(who&&who!==owner)return null;
    if(who||(key&&labelKey(prefix[1])===key))lines[i]=unquote(lines[i].slice(prefix[0].length));
  }
  return {speakerName,text:lines.join("\n").trim()};
}
const compact=text=>text.replace(/[\s\u200b-\u200d\ufeff]/gu,"");
const issue=reason=>({reason});
const noProse="沒有可讀的正文";
const wrongCast="台詞的說話者和同行名單不符";
const badShape="回覆的段落格式不完整";
function readChoice(choice){
  if(choice?.finish_reason==="content_filter"||choice?.message?.refusal)return {blocked:true,reason:"模型沒有提供這一幕"};
  if(choice?.finish_reason==="length")return issue("回覆在寫完之前被截斷了");
  const content=choice?.message?.content;
  const raw=Array.isArray(content)?content.filter(p=>p?.type==="text"||!p?.type).map(p=>typeof p?.text==="string"?p.text:"").join(""):content;
  if(typeof raw!=="string"||!raw.trim())return issue(noProse);
  try{
    const row=JSON.parse(raw.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi,""));
    return Array.isArray(row?.paragraphs)?{row,raw}:issue(badShape);
  }catch{return issue(badShape)}
}
function passage(parts,ids,player,display){
  if(!Array.isArray(parts))return issue(badShape);
  const paragraphs=[],lines=[],seen=new Set();
  const playerKey=labelKey(display.convert(player||""));
  let count=0,narrated=false;
  for(const part of parts){
    if(typeof part?.text!=="string")return issue(badShape);
    let text=display.convert(part.text.trim());
    if(!compact(text))continue;
    const id=typeof part.speaker==="string"?part.speaker.trim():"";
    if((part.speaker!=null&&typeof part.speaker!=="string")||(id&&!ids.includes(id)))return issue(wrongCast);
    if(part.kind==="narration"){
      // Quoted signs, titles and fragments are fine. Unattributed lines of
      // speech must not bypass the multi-person speaker check.
      if(/(?:^|\n)[^：:\n]{1,24}[：:]\s*[「“"]/.test(text)||
        (ids.length>1&&/^[「“"][\s\S]*[」”"]$/.test(text)))return issue(wrongCast);
      if(!display.uploaded){
        for(const [,label] of text.matchAll(/^([^：:\n]{1,48})[：:]/gmu)){
          if(labelOwner(label,playerKey,true))return issue(wrongCast);
        }
      }
      text=maskDateNarrationPlayerName(text,player);
      if(!display.uploaded&&absentActor(text,ids))return issue("旁白讓未同行的團員加入了現場，請只接著原本同行者的動作寫下去");
      paragraphs.push({kind:"narration",text});
      lines.push(text);
      narrated=true;
    }else if(part.kind==="dialogue"){
      if(!id&&ids.length>1)return issue(wrongCast);
      const name=typeof part.speakerName==="string"?part.speakerName.replace(/[\r\n「」“”"：:]/g,"").trim().slice(0,24):"";
      const line=display.uploaded?{speakerName:name,text:unquote(text)}
        :dateDialogue(text,display.convert(name),id||ids[0],playerKey);
      if(!line)return issue(wrongCast);
      const speakerName=id?line.speakerName:"";
      if(ids.length>1&&!speakerName)return issue(wrongCast);
      text=line.text;
      if(!compact(text))return issue(noProse);
      paragraphs.push({kind:"dialogue",text,...(id?{speaker:id,speakerName}:{})});
      lines.push((speakerName?speakerName+"：":"")+"「"+text+"」");
    }else return issue(badShape);
    const key=compact(text);
    if(!seen.has(key))count+=Array.from(key).length;
    seen.add(key);
  }
  if(!narrated||!count)return issue(noProse);
  if(paragraphs.length>=3&&seen.size*2<=paragraphs.length)return issue("正文重複了相同的段落");
  for(const part of paragraphs){
    if(part.kind!=="narration")continue;
    const reason=physicalConflict(part.text);
    if(reason)return {reason,count};
  }
  const reply=lines.join("\n\n");
  // Check adjacent narrative paragraphs too, with no memory from other scenes.
  const conflict=display.uploaded?"":motionConflict(reply);
  return conflict?{reason:conflict,count}:{reply,paragraphs,count};
}

// The model supplies insertions, never a replacement. Preserve the original
// ending, every line of dialogue and the original relationship updates.
function expansion(draft,writing){
  const need=writing.minimum-draft.count;
  return [
    "〔只補寫這一幕，取代一般回合的輸出要求〕原文已有 "+draft.count+" 字。請另外寫 "+(need+80)+" 至 "+(need+200)+" 字全新的旁白。只回傳 JSON 物件，paragraphs 陣列每項含 kind（narration）、before（插入哪一段之前，從 0 起算）、text（新增的旁白）。",
    "原文是已發生的故事資料。不要重貼或改寫原文，不要新增台詞、人物、事件或決定。只展開尚未寫細的動作、神態、感官變化與情緒轉折。逐段核對插入位置前後的站位、左右手和物件去向，不重複同一個動作。結尾和玩家的選擇不變。省略摘要和關係欄位。",
    JSON.stringify(draft.paragraphs.map((part,index)=>({index,...part})))
  ].join("\n");
}
function addDetails(draft,extra,ids,player,display){
  const slots=draft.paragraphs.map(()=>[]);
  const seen=new Set(draft.paragraphs.map(p=>compact(p.text)));
  for(const part of extra){
    if(typeof part?.text!=="string")return issue(badShape);
    const key=compact(display.convert(part.text));
    if(!key||seen.has(key))continue;
    if(part.kind!=="narration"||part.speaker||part.speakerName||/^[「“"]|[：:][「“"]/.test(key))return issue(wrongCast);
    // Keep usable insertions without changing the original text or closing line.
    if(physicalConflict(part.text)||(!display.uploaded&&absentActor(display.convert(part.text),ids)))continue;
    const at=Number.isInteger(part.before)&&slots[part.before]?part.before:slots.length-1;
    slots[at].push({kind:"narration",text:part.text});
    seen.add(key);
  }
  return passage(draft.paragraphs.flatMap((p,i)=>[...slots[i],p]),ids,player,display);
}
function failure(reason){
  return {error:reason+"，妳的輸入和進度已保留，請再試一次",errorCode:"DATE_FORMAT",retryable:false};
}
function repair(messages,why,writing){
  const guide="〔修正本次回覆〕"+why+"。請從本輪開始前的狀態寫出一份完整 JSON，正文至少 "+writing.minimum+" 字，不複製段落。逐一核對在場者與台詞，只結算本輪一次。";
  const last=messages.at(-1);
  return [...messages.slice(0,-1),{...last,content:last.content+"\n\n"+guide}];
}
export async function finishDate({choice,writing,ids,player,messages,retry,canResume,updates,convert}){
  let parsed=readChoice(choice),draft=writing.draft,retried=false;
  let result=parsed.reason?parsed:draft?addDetails(draft,parsed.row.paragraphs,ids,player,writing.display):passage(parsed.row.paragraphs,ids,player,writing.display);
  // A recoverable length difference never triggers a rewrite. Only invalid
  // structure, a cut-off result, a wrong speaker or a literal contradiction needs another take.
  if(!draft&&result.reason&&!parsed.blocked){
    retried=true;
    const next=await retry(repair(messages,result.reason,{minimum:Math.max(writing.minimum,result.count||0)}));
    if(next){
      parsed=readChoice(next);
      result=parsed.reason?parsed:passage(parsed.row.paragraphs,ids,player,writing.display);
    }
  }
  if(result.reason)return failure(result.reason);
  const relationshipUpdates=draft?null:updates(parsed.raw,ids);
  if(result.count<writing.minimum){
    if(canResume){
      // The client checkpoints this privately before making the next call.
      // Do not publish an incomplete reply or write it to any character.
      return {dateDraft:{paragraphs:result.paragraphs,count:result.count,minimum:writing.minimum},
        relationshipUpdates,autoExtend:!draft&&!retried};
    }
    // Older pages cannot resume a checkpoint. Keep the same one-retry budget.
    if(retried||draft)return failure("這一幕還沒達到妳選的篇幅");
    const next=readChoice(await retry([...messages,{role:"user",content:expansion(result,writing)}]));
    if(next.reason)return failure(next.reason);
    result=addDetails(result,next.row.paragraphs,ids,player,writing.display);
    if(result.reason||result.count<writing.minimum)return failure(result.reason||"這一幕還沒達到妳選的篇幅");
  }
  return {reply:convert(result.reply),relationshipUpdates,storyMode:true,...(draft?{extended:true}:{})};
}
