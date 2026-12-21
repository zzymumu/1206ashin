// Check adjacent beats of one viewpoint. Only an explicit constraint can
// carry over, and a change of actor, a transition or a release breaks it.
// Keep the repair messages independent of any text in an unaccepted draft.
const imagined = /[「」『』“”"]|彷彿|仿佛|宛如|好像|像是|假[如設设]|如果|要是|即使|就算|除非|想像|想象|回[憶忆]|腦海|脑海|記憶|记忆|記得|记得|心裡|心里|盲文|點字|点字|夢想|梦想|幻[想覺觉]|夢[境裡中]|梦[境里中]|倒影|反射|[鏡镜][子裡中面里]|螢幕|屏幕|視訊|视频|怎[麼么]可能|不可能|以為|以为|恨不得|機器人|机器人|多臂|穿[牆墙]/u;
const change = /放[開开下回]|鬆[開手]|松[开手]|[騰腾]出|交[給给還还]|轉[身頭向交]|转[身头向交]|回[頭头身]|解[開开除]|掙脫|挣脱|[睜睁][開开]|推[開开]|[換换]手|改用|[離离][開开]|片刻後|之[後后]|後來|后来|終於|终于/u;
const lead = /^(?:但|而|卻|却|又|還|还|竟然|竟|也|就在此時|同時|同时|此時|此时|此刻|這時|这时|下一秒|隨即|随即|接著|接着|仍然|仍|依然|馬上|马上|直接|就|立刻|瞬間|瞬间)+/u;
const strip = s => s.replace(lead,"");

// Short, literal subjects only. Do not try to resolve names to pronouns.
const hands = /^(.{0,4}?)(?:的)?(雙手|双手|兩隻?手|两只?手|左手|右手|一手|另一手|另一[隻只]手)(?:都|分別|分别|各|一直|還|还|依然|仍|正|緊緊|紧紧|穩穩|稳稳|地)*(?:抱|捧|握|提|端|抓|拎|拿|攥|捏|扛|扶)[著着住緊紧].{1,22}$/u;
const bound = /^(.{1,4}?)(?:的)?(?:雙手|双手|兩隻?手|两只?手)(?:都|仍|還|还|正|依然|被|緊緊|紧紧|地)*(?:反[綁绑縛缚]|[綁绑銬铐縛缚]在背[後后])/u;
const blind = /^(.{1,4}?)(?:正|始終|始终|一直|仍|還|还|依然|緊緊|紧紧|地)*(?:緊閉|紧闭|閉|闭)[著着]?(?:雙眼|双眼|兩眼|两眼|眼睛)$/u;
const turned = /^(.{1,4}?)(?:正|仍|一直|還|还|依然)*背[對对][著着]?([妳你他她我])$/u;
const barrier = /^([妳你他她我])(?:和|跟|與|与)([妳你他她我])(?:之間|之间)?隔[著着](?:一[道扇面堵層层])?(?:緊閉|紧闭|關上|关上|上鎖|上锁|密封|厚實|厚实)的(?:玻璃|鐵|铁|車|车|木)?(?:[門门牆墙窗]|玻璃|窗戶|窗户)$/u;
const distance=/^([妳你他她我])(?:和|跟|與|与)([妳你他她我])(?:之間|之间)?(?:還|还|仍|依然)?(?:相隔|隔著|隔着|相距|隔了)(?:[三四五六七八九十百]|[3-9]|[1-9][0-9])[十幾几多來来]?(?:公尺|米)(?:遠|远)?$/u;
const posture=/^(.{1,4}?)(?:仍然|依然|還是|还是|仍|還|还|一直)?(?:平躺|躺|趴|坐|跪坐|盤腿坐|盘腿坐)(?:在|著|着)(?:[^。]{0,12})$/u;
function constraint(s,prev){
  let m=hands.exec(s);
  if(m){
    let [,who,which]=m;
    if(!who&&prev?.side)who=prev.who;
    if(!who||/[沒没未不將将想]/u.test(who))return;
    const side=which[0];
    if("雙双兩两".includes(side))return {who,busy:true};
    if(prev?.who===who&&({左:"右",右:"左",一:"另"})[prev.side]===side)return {who,busy:true};
    return {who,side};
  }
  if((m=bound.exec(s)))return {who:m[1],bound:true};
  if((m=blind.exec(s)))return {who:m[1],blind:true};
  if((m=turned.exec(s)))return {who:m[1],away:m[2]};
  if((m=barrier.exec(s))||(m=distance.exec(s)))return {who:m[1],other:m[2]};
  if((m=posture.exec(s))&&!/[沒没未不想]/u.test(m[1]))return {who:m[1],low:true};
}

function contradiction(f,s){
  const actor=f.other&&s.startsWith(f.other)?f.other:f.who;
  const body=s.startsWith(actor)?strip(s.slice(actor.length)):s;
  if(f.busy&&/^(?:(?:用|伸出|抬起|舉起|举起)了?另(?:外)?一[隻只]?手|的?另一[隻只]手(?:伸|去|卻|却|還|还|正|握|拿|拉|推))/u.test(body))
    return "同一人兩手都在用，先交代如何放下或轉交物品，才能再伸手";
  if(f.busy&&/^(?:伸手|伸出手|騰出第三隻手)(?:去|來|来)?(?:掏出|拉住|撫摸|抚摸|握住|牽住|牵住|拿起|接住|拾起|接過|接过|替.{1,4}擦)/u.test(body))
    return "人物兩手都已經拿著東西，請先讓他騰出手再拿取或接觸";
  if(f.low&&s.startsWith(actor)&&/^(?:站在|站著|站着|直立在|走到了?|跑到了?|邁步走|迈步走|大步走)/u.test(body))
    return "人物上一刻還坐著或躺著，請先讓他起身再站立或走動，或保留原來的姿勢";
  if(f.bound&&/^(?:(?:用|伸出|抬起)?(?:右手|左手|雙手|双手|手指|手掌|手背)|伸手|抬手)(?:去|來|来|替自己)?(?:揉|擦|摸|捂|遮|摀|摁|按|撥了撥|拨了拨|撥|拨|按住|捂住|遮住|擦去|擦掉)(?:了|著|着)?(?:自己)?的?(?:[雙双]?眼|嘴|口鼻|眉|前額|前额|額頭|额头|鼻|臉|脸|[瀏刘]海)/u.test(body))
    return "雙手還被反綁在身後，碰不到臉，請先解除束縛或改用別的反應";
  if(f.blind&&/^(?:清楚地?|清晰地?|清清楚楚地?|仔細地?|仔细地?)?(?:看清|讀出|读出|辨認出|辨认出|看[見见]).{0,20}(?:眼前|字|印刷|窗外|顏色|颜色|畫面|画面|螢光|圖案|图案|手勢|手势|門牌|门牌|號碼|号码|衣角|表情)/u.test(body))
    return "人物仍閉著眼，請先讓他睜眼或改從聽覺、觸覺接續";
  if(f.away&&/^[和與与跟]/u.test(body)&&body[1]===f.away&&/^(?:四目相[對对交]|[對对]上了?[視视][線线])/u.test(body.slice(2)))
    return "人物仍背對著對方，請先交代轉頭、轉身或反射，才能對視";
  if(f.other){
    const target=actor===f.who?f.other:f.who;
    const contact=body.match(/^(?:伸手)?(?:握住|抓住|牽起|牵起|撫上|抚上|摸到|碰到|握緊|握紧)了?([妳你他她我])的(?:手|[臉脸]|肩|[頭头])/u);
    if(contact?.[1]===target)return "兩人之間還有阻隔，請先讓雙方到能接觸的位置再碰到對方";
  }
  return "";
}

// Keep speech out of narration. Only a short, standalone interjection may
// bridge two explicit actions by the same subject in this chapter.
function maskQuote(quote,offset,source){
  const words=quote.slice(1,-1).trim();
  const before=source.slice(Math.max(0,offset-12),offset);
  if(/\S[。！？!?\n]\s*$/u.test(before)&&/^\p{Script=Han}{1,8}[。！？!?]?$/u.test(words)&&
    (/[。！？!?]$/u.test(words)||/\n\s*$/u.test(before))&&
    !imagined.test(words)&&!change.test(words)&&
    !/[手眼拿搬放交給给接遞递幫帮鬆松掉開开解走去後后時时秒分日夜年了完]/u.test(words))
    return "，『』，";
  return "，「」，";
}

export function motionConflict(prose,previousEnd="",world=""){
  if(!prose||/(?:多臂|三[頭头]六臂|多手族|第三[隻只]手臂|透[視视]能力|穿[牆墙][術术]|機械義肢|机械义肢|瞬[間间]移[動动])/u.test(world))return "";
  let prev;
  // Never reject a saved chapter for a pre-existing mistake. Its last
  // constraint can only invalidate the very next action in the new prose.
  for(const [source,newText] of [[previousEnd,false],[prose,true]]){
    if(!source)continue;
    const narration=source.replace(/「[^「」]*」|『[^『』]*』|“[^“”]*”|"[^"]*"/gu,newText?maskQuote:"，「」，");
    for(const part of narration.split(/[，,。！？!?；;、：:\n\r]+/u)){
      const raw=part.replace(/\s+/gu,"");
      if(!raw)continue;
      if(raw==="『』"&&!prev?.pause&&(prev?.busy||prev?.blind||prev?.bound)){
        prev.pause=true;
        continue;
      }
      if(raw.length>72||imagined.test(raw)||change.test(raw)){prev=undefined;continue}
      const s=strip(raw);
      if(!s)continue;
      if(newText&&prev&&!prev.side&&(!prev.pause||s.startsWith(prev.who))){
        const problem=contradiction(prev,s);
        if(problem)return problem;
      }
      prev=constraint(s,prev);
    }
  }
  return "";
}
