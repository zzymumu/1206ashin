// One viewpoint only. Keep the review local to this draft. Never pass its
// rejected dialogue, names or clues back in the correction instruction.
const compact=s=>s.replace(/[\p{P}\p{S}\s\p{Cf}]/gu,"");
const deliberate=/回憶|倒敘|回放|重播|重演|重現|重述|複述|複誦|照念|重[複復]|重說|重問|再問|再.{0,5}一(?:遍|次)/u;
// Only affirmative requests can suspend continuity checks. Keep the original
// action for the model, required wording and fixed-quote comparisons. A separate
// affirmative clause can still request a flashback after "別再重複上章".
export function affirmativeDirections(text){
  return globalThis.NovelBooks.memory.fold(text).split(/[，,、。！？!?；;\n]/u).map(clause=>
    clause.replace(/(?:不要|別|避免|禁止|不准|不許|不得|不能|不可|不用|不必|不想|不再|不需(?:要)?|無需|勿|拒絕).*$/u,"")
  ).join("\n");
}
const callback=/想起|憶起|想像|以為|如果|要是|彷彿|腦海|夢裡|當年|曾經|又問|又說|又念|沒聽清|又重來/u;
const reset=/隔天|翌日|次日|第二天|小時[以之]?後|[年月]後|另一|另外一|又一|換了?一|第[二三四五六七八九十\d]|下(?:一)?[道扇個只把張封間]|不同的|放回|塞回|還給|交回|收回|合上|關上|關緊|[門箱櫃盒].{0,4}關了|關了.{0,4}[門箱櫃盒]|重新|鎖上|上了鎖|沒能|未能|沒(?:有)?(?:找|看到|看見|打開|發現)|打不開/u;

// Separate actions from props. A keyword, repeated mannerism or the same
// two objects in a different sequence of events are insufficient evidence.
const verbs=[
  /[打解掀推拉撬扳拆展翻]開|開啟|應聲(?:而)?開|[門箱櫃盒]開了/u,
  /扭動|轉動|旋轉|一[扭轉擰]|[轉擰扭]了/u,
  /發現|找到|找出|翻出|搜出|尋獲|看見|看到|現出|露出|映入眼簾/u,
  /[取拿抽掏摸拔]出/u,/[拾拿撿抓]起/u,/[遞交塞]給|交還|[遞交]到/u,/接[過下住]/u,
  /[放擱]在|[放擱]到|[放擱]下/u,/[穿套戴披]上/u,/[拿摘脫]下/u,
  /[讀看]完|[讀唸念]出/u,/[寫記抄]下/u,/撥通|撥打|打給/u,/接[聽起]/u,/走進|踏入|走入|推門而入/u
];
const props=/鑰匙|鎖孔|[門箱櫃盒袋]|抽屜|皮夾|包裹|信封|信件|信紙|紙條|照片|底片|車票|機票|證件|護照|日記|筆記|名單|地址|密碼|號碼|電話|地圖|報紙|錄音帶|錄影帶|戒指|項鍊|手鍊|手錶|吉他|樂譜|琴譜|麥克風|耳機|咖啡|牛奶|熱茶|可可|蛋糕|便當|玫瑰|花束|雨傘|外套|圍巾|口罩|眼鏡/gu;
const actor=s=>s.match(/^(我|妳|你|他|她|[\p{Script=Han}]{1,4}?(?=把|將|從|用|拿|打開|翻開|拉開|接過|問|說|答))/u)?.[1];
const detail=/[紅黃黑白藍綠金銀棕紫灰]色?的?(?:行李|皮|紙|鐵|木)?[門箱櫃盒袋]|[東西南北前後內外左右木鐵車房側]門|\d+號/u;
const place=/(?:[倉車庫]房|房間|廚房|客廳|辦公室|臥室|倉庫|車庫|地下室)的?.{0,3}[門箱櫃盒]/u;
function fingerprint(s){
  const names=s.replace(/鎖[芯眼頭]/gu,"鎖孔").replace(/相片/gu,"照片").replace(/手機/gu,"電話");
  const objects=new Set(names.match(props));
  if(objects.size<2)return;
  const actions=verbs.map(re=>s.search(re));
  if(actions.filter(i=>i>=0).length<2)return;
  return {actions,objects:[...objects].join("|"),who:actor(s),detail:s.match(detail)?.[0],place:s.match(place)?.[0]};
}
// Long, lightly reworded sentences may not involve any recognised prop.
// Keep the subject and outcome anchored. A negation, a different number or
// a changed direction can turn highly similar wording into new information.
function nearLine(a,b){
  if(a.slice(0,3)!==b.slice(0,3)||a.slice(-5)!==b.slice(-5)||
    Math.min(a.length,b.length)<Math.max(a.length,b.length)*.85)return false;
  const anchors=s=>s.replace(/[^0-9一二兩三四五六七八九十我妳你他她沒未不無否能左右東西南北紅藍綠黃黑白金銀]/gu,"");
  if(anchors(a)!==anchors(b))return false;
  const pairs=s=>new Set(Array.from({length:s.length-1},(_,i)=>s.slice(i,i+2)));
  const left=pairs(a),right=pairs(b);
  let common=0;
  for(const pair of left)if(right.has(pair))common++;
  return common*2>=(left.size+right.size)*.82;
}
function sameEvent(a,b){
  // A third-person pronoun can refer back to a named actor. Avoid assuming
  // that two different names (or two explicitly different props) coincide.
  if(a.who&&b.who&&a.who!==b.who&&(!/^[他她]$/u.test(b.who)||/^[我妳你他她]$/u.test(a.who)))return false;
  if(a.detail&&b.detail&&a.detail!==b.detail)return false;
  // Opening an envelope discovered behind a door is not opening the door
  // to discover an envelope. A new container or location may be progress.
  if(a.objects!==b.objects||b.place&&b.place!==a.place)return false;
  // Require two different actions performed in the same order.
  const x=a.actions,y=b.actions;
  for(let i=0;i<x.length;i++){
    if(x[i]<0||y[i]<0)continue;
    for(let j=i+1;j<x.length;j++)
      if(x[j]>=0&&y[j]>=0&&(x[i]-x[j])*(y[i]-y[j])>0)return true;
  }
  return false;
}

const parts=/「[^「」\n]*」|『[^『』\n]*』|“[^“”\n]*”|"[^"\n]*"|[^「」『』“”"。！？!?\n]+/gu;
// An exact copy across a chapter seam may be too short for passage
// matching and have no gap between the two lines of dialogue. Compare
// complete beats only. Keep quoted speech separate from narration.
function repeatedSeam(before,after,fixed){
  if(!before)return "";
  const beats=text=>Array.from(text.matchAll(parts),
    ([raw])=>({speech:/^[「『“"]/u.test(raw),line:compact(raw)})).filter(b=>b.line);
  const closing=beats(before),opening=beats(after.slice(0,200));
  for(const size of [2,1]){
    if(opening.length<size||closing.length<size)continue;
    const first=opening.slice(0,size);
    if(!first.every(({line,speech},i)=>{
      const last=closing[closing.length-size+i];
      return last.speech===speech&&last.line===line&&line.length>=3&&!fixed.includes(line)&&
        !deliberate.test(line)&&!callback.test(line)&&!reset.test(line);
    }))continue;
    // An explicit echo may be attributed just after the quote.
    const next=opening[size];
    if(first.at(-1).speech&&next&&!next.speech&&deliberate.test(next.line.slice(0,18)))continue;
    const block=first.map(b=>b.line).join("");
    if(first.every(b=>b.speech)&&block.length>=(size===2?8:9)&&new Set(block).size>=7)
      return "章首照抄了上一章結尾的對白。接著寫聽見這句話之後的反應，不再重說。";
    if(size===2&&block.length>=15&&new Set(block).size>=11)
      return "開頭又寫了上一章末尾的兩個動作或對話。保留這些結果，直接接續下一步。";
  }
  return "";
}

export function replayReason(text,requested="",previous=""){
  const fold=globalThis.NovelBooks.memory.fold;
  const instruction=fold(requested);
  const affirmative=affirmativeDirections(requested);
  if(deliberate.test(affirmative))return "";
  const fixed=compact(instruction);
  const seen=[],lines=new Map(),long=[];
  let prior,priorLine;
  const tail=previous&&!reset.test(affirmative)?fold(previous.slice(-360))+"\n":"";
  const scene=fold(text);
  const seam=repeatedSeam(tail,scene,fixed);
  if(seam)return seam;
  for(const row of (tail+scene).matchAll(parts)){
    const raw=row[0],s=compact(raw);
    if(!s)continue;
    const start=row.index-tail.length,end=start+raw.length;
    // No beat straddles two chapters. An existing mistake can never
    // invalidate the next chapter unless the new prose repeats it.
    if(start>=0&&prior?.start<0)prior=undefined;
    if(deliberate.test(s)||callback.test(s)||reset.test(s)){
      seen.length=long.length=0;
      lines.clear();
      prior=priorLine=undefined;
      continue;
    }
    if(/^[「『“"]/u.test(raw)){
      const speaker=prior&&/[問說答道喊]$/u.test(prior.s)?actor(prior.s):"";
      const echo=key=>{
        const old=lines.get(key);
        lines.set(key,{speaker,end});
        return start>=0&&old&&(old.end>=0||start<500)&&start-old.end>=10&&
          (!speaker||!old.speaker||speaker===old.speaker);
      };
      if(!fixed.includes(s)&&(
        (s.length>=9&&new Set(s).size>=6&&echo(s))||
        (priorLine&&s!==priorLine&&Math.min(s.length,priorLine.length)>=3&&s.length+priorLine.length>=8&&
          !fixed.includes(priorLine)&&echo(priorLine+"|"+s))))
        return "已經說過的對白又從頭演了一遍。讓聽者回答、避答或採取行動，接著寫這個反應帶來的新局面。";
      priorLine=s;
      prior=undefined;
      continue;
    }
    if(fixed.includes(s)){prior=undefined;continue}
    if(s.length>=22&&s.length<=160&&new Set(s).size>=14){
      if(start>=0&&long.some(line=>(line.end>=0||start<500)&&nearLine(line.s,s)))
        return "同一段長敘述只有幾個字不同。保留已發生的事，跳過重述，寫下一個具體後果。";
      long.push({s,end});
      if(long.length>64)long.shift();
    }
    // Check single sentences and adjacent fragments. Never compare two
    // overlapping windows or search unbounded pairs of lines.
    let mark=s.length<=160&&fingerprint(s),begin=start;
    if(!mark&&prior&&prior.s.length+s.length<=90){
      mark=fingerprint(prior.s+s);
      begin=prior.start;
    }
    prior={s,start};
    if(!mark||end-begin<12)continue;
    if(begin>=0&&seen.some(old=>old.end<=begin&&(old.end>=0||begin<500)&&sameEvent(old,mark)))
      return "已完成的場面換句話又寫了一遍。保留第一次發生的進展，從那之後寫起，讓人物帶著已取得的物品和已知道的資訊做下一件事。";
    seen.push({...mark,end});
    if(seen.length>40)seen.shift();
  }
  return "";
}
