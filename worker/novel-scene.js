// Track a few explicit, checkable facts inside one viewpoint. There is
// no shared state across calls, retries, locations or parallel narrators.
const fold=s=>globalThis.NovelBooks.memory.fold(s);
const speech=/「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"/gu;
const narration=text=>fold(text).replace(speech," ");
const recalled=/回憶|想起|記得|曾經|以前|當年|往事|當時|夢裡|假如|要是|如果|彷彿|腦海|想像|想象|錄音|錄影|回放|念出|複述|轉述|重複|學著|跟著念|又念|複誦|模仿|原話|信裡|紙上|日記|訊息裡/u;
const arrival=/回到|回來|折回|返回|走回|推門而入|開門進來|走進|跑進|追上|趕到|重新見面|追了出去|跟著.{0,6}出去|跟了出去|追出去|追了上去|追過去|跟上|跟過去|叫.{0,6}回來|走出房間去找/u;
const transition=/^(?:隔天|翌日|第二天|次日|天亮後|當晚|隔日|[一二三四五六七八九十幾數兩半\d]+(?:分[鐘鍾]?|小時|天|年|週|個月)(?:之|以)?後|另一邊|與此同時|同一時間|鏡頭|回到現在|回到現場|回過神來)/u;
const nameOK=name=>name&&!/^(?:妳|你|他|她|我|它|那|這|大家|有人|就在|然後|如果|門口|當時|此刻|手機|聲音|昨天|今天|還是|自己)|[沒不未想曾會正卻才又要在讓把跟和對向被還的也著只先當]$/u.test(name);
const dialogue=/^(?:[「“"]([^」”"\n]{3,120})[」”"]\s*([\p{Script=Han}]{2,4}?)(?:低聲|小聲|輕聲|突然|接著|開口|皺眉|笑著)?(?:問|說|答|喊|叫道|回道|回應)|([\p{Script=Han}]{2,4}?)(?:低聲|小聲|輕聲|突然|接著|開口|皺眉|笑著)?(?:問|說|回答|喊|回應)(?:道|了句|了一句)?[,:]?\s*[「“"]([^」”"\n]{3,120})[」”"])/u;
function attributed(line){
  const m=dialogue.exec(line);
  if(!m||recalled.test(line))return;
  const name=m[2]||m[3],words=m[1]||m[4];
  if(nameOK(name))return {name,words};
}
// Derive the cue from the final spoken exchange, never guess an unnamed
// speaker or let an earlier question override a subsequent answer.
export function lastVoice(text){
  const lines=String(text||"").trim().split(/\r?\n/);
  const end=lines.at(-1).trim();
  if(!/[？?]/u.test(end)||!/[「“"]/u.test(end))return;
  const q=attributed(end.normalize("NFKC"));
  if(q&&q.words.endsWith("?")&&(end.match(/[「“]/gu)||[]).length<=1&&
      !/[」”"][^「“"]*[。！？!?][^。！？!?\s]/u.test(end))return q.name;
}

// Speech (including a quote from an old phone message) isn't a physical
// stage direction. The request sent to the writer still has the full text.
export function liveAction(state){
  return (state.action||"").replace(/(?:^|；)【劇中私訊｜第\d+章第\d+則｜(?:LINE|Instagram)｜[^】\n]+】回覆「[^」\n]*」：[^\n]*/gmu,"").trim();
}

const departure=/^([\p{Script=Han}]{2,4}?)(?:已經|早已|轉身|推門|獨自|先|隨即|說完就|說完便)*(?:離開了?(?:房間|現場|會議室|病房|教室|這裡|公寓|餐廳|辦公室|船艙|廣播室|倉庫|車站|店裡|攝影棚|錄音室|客廳|廚房)?|走出(?:了)?(?:大門|房門|門外|房間|教室|病房|店門|會議室|辦公室|廣播室|倉庫|船艙)|出門了|搭車走了|已經走了|回家了)$/u;
const contact=/^(?:仍然|依然|卻|竟然|又|隨即|就|伸手|俯身|彎腰|抬手|輕輕)*(?:拉住|握住|握緊|抱住|牽起|牽住|拍了拍|摟住|摸了摸|按住|替|挽著|伸手接過|坐在|站在|就在|靠在|俯在|將.{1,12}遞給|把.{1,12}遞給)(?:了)?(?:妳|你|我)/u;
const labelClock=/^(?:【|\[)?(?:當天|同日|今天)?\s*([01]?\d|2[0-3]):([0-5]\d)(?=[\s·|｜,，。】\]]|$)/u;
const unannounced=/^(?:鏡頭一轉|畫面一轉|場景切換|視角切換|另一(?:邊|頭|端)[,、 ])/u;
const resetCue=/^(?:再?回到(?:過去|現在|當年|現場|原來)|轉回|切回|回過神|同一時間|與此同時|另一邊|另一頭)/u;
const nextDay=/^(?:午夜|凌晨|翌日|次日|第二天|隔日|隔天|次晨|幾天後|一週後|隔週|數日後)/u;
export function sceneConflict(prior,body,action,allowCuts=false){
  const gone=new Set(),voices=new Map();
  let time=-1,cuts=0;
  const read=(text,checking)=>{
    for(const raw of fold(text).split(/[\r\n]+/u)){
      const p=raw.trim();
      if(!p)continue;
      const q=attributed(p);
      if(q){
        const key=q.words.replace(/[\p{P}\p{Z}]/gu,"");
        if(key.length>=9){
          if(checking&&!allowCuts&&voices.has(key)&&voices.get(key)!==q.name)
            return "同一句具體台詞被換了說話人。對回原本提問的人，讓另一人接話。若在轉述，交代誰在引用。";
          voices.set(key,q.name);
        }
      }
      const prose=p.replace(speech," ").trim();
      if(!prose)continue;
      if(recalled.test(prose)){
        if(/^(?:回憶|回到|那年|多年以前)/u.test(prose))time=-1;
        continue;
      }
      if(nextDay.test(prose)||resetCue.test(prose))time=-1;
      const stamp=prose.match(labelClock);
      if(stamp){
        const now=Number(stamp[1])*60+Number(stamp[2]);
        if(checking&&!allowCuts&&time>now&&!(time>=1200&&now<360))
          return "同一現場標出的時間倒退了。按事件先後接寫，跨日或回憶要先交代，別把兩個時刻當成同一刻。";
        time=now;
      }
      if(checking&&!allowCuts&&unannounced.test(prose)&&++cuts>=2)
        return "短時間內反覆切去別處，前一段的行動還沒落地。沿同一視角把反應和後果寫完，其他人的事等有聯繫再帶入。";
      for(let part of prose.split(/[。！？!?.,;、]/u)){
        part=part.trim().replace(/^(?:緊接著|下一秒|然後|隨即|這時|此刻|接著|忽然|可是|但是|突然)/u,"");
        if(!part)continue;
        if(arrival.test(part)||transition.test(part)){gone.clear();continue}
        const exit=part.match(departure);
        if(exit&&nameOK(exit[1])){gone.add(exit[1]);continue}
        if(checking)for(const name of gone){
          if(part.startsWith(name)&&contact.test(part.slice(name.length)))
            return "同一人物已離場，未交代追上或返回就直接接觸玩家。核對此刻在場的人，先補足見面過程或讓現場的人回應。";
        }
      }
    }
    return "";
  };
  read(prior,false);
  if(arrival.test(narration(action))||/追出去|跑出去|出門找|去找|離開這裡/u.test(narration(action)))gone.clear();
  return read(body,true);
}

// Optional prose is inserted between existing paragraphs. It may fill
// one moment but must not open a different location, clock or viewpoint.
export function detachedInsert(text){
  const lines=narration(text).split(/[。!?\n]+/u);
  return lines.some(line=>{
    const s=line.trim();
    return labelClock.test(s)||resetCue.test(s)||unannounced.test(s)||
      /^(?:同一刻|此時此刻|與此同時|同時[, ]|視角|遠在|遠處的另一|回到(?:另一|當年|幾年前)|數年[前後]|幾年前|另一間|場景[：:]|(?:男主|女主|第三人稱)視角)/u.test(s);
  });
}

