// Shared date preferences and cast checks. Each phone stores the preference with its own date data.
(() => {
  "use strict";
  const styles=[
    {id:"immersive",label:"細膩沉浸",example:"紙袋底下滲出一小塊油漬。他原本要遞給妳，瞧見了，手腕一轉，把那一面留給自己。",
      guide:"貼近妳所在的位置，寫清手勢、聲音、呼吸或物件如何改變兩人的距離與當下的決定。把心緒藏在前後有差別的動作裡，對白留有各自的口吻。"},
    {id:"quiet",label:"克制留白",example:"他把紙袋換到另一隻手。靠妳的那一側，空了出來。",
      guide:"用準確的動詞、言行間的落差和沒有說完的話表現關係。省下情緒解說，在沉默裡仍讓眼前的事情往前走。"},
    {id:"banter",label:"輕快日常",example:"「這袋我提就好。」他探頭數了數，「等一下少一顆的話，是它自己跑掉的喔。」",
      guide:"從手邊的小事生出日常趣味。讓對白帶著各自的停頓、接梗與改口，穿插忙著做事的動作和真實後果，不強迫每個人都講笑話。"},
    {id:"film",label:"電影感",example:"車燈掃過騎樓，紙袋上兩道影子短短疊在一起。紅燈跳了，他的腳步卻停在原地。",
      guide:"用人物站位、環境聲的遠近、光影和視線帶出場景變化。以可見的動作轉移注意力，保留小說的段落，不寫鏡號、分鏡指令或旁白解說。"}
  ];
  const lengths=[
    {id:"short",label:"輕讀",low:350,high:500},
    {id:"standard",label:"標準",low:800,high:1100},
    {id:"long",label:"長篇",low:1200,high:1600}
  ];
  const limit=2000;
  function preference(value){
    if(value!=null&&(typeof value!=="object"||Array.isArray(value)))return null;
    const {style="immersive",length="standard",prompt=""}=value||{};
    if(!styles.some(item=>item.id===style)||!lengths.some(item=>item.id===length)||
       typeof prompt!=="string"||prompt.length>limit)return null;
    return {style,length,prompt:prompt.trim()};
  }
  const names={monster:"溫尚翊",ashin:"陳信宏",chen:"陳信宏",masa:"瑪莎",stone:"石錦航",guanyou:"劉冠佑"};
  const aliases=new Map();
  for(const [id,labels] of Object.entries({
    monster:["温尚翊","怪獸","怪兽","尚翊","阿翊"],
    ashin:["陈信宏","阿信","信宏","阿宏","chen"],
    masa:["玛莎","蔡昇晏","蔡升晏"],
    stone:["石锦航","石頭","石头","錦航","锦航"],
    guanyou:["刘冠佑","劉冠祐","刘冠祐","冠佑","冠祐"]
  })){
    for(const label of [id,names[id],...labels])aliases.set(label,id);
  }
  // A name in a message, memory or quote isn't a guest. Require an
  // observable action with the name as subject, not merely a mention.
  const actor=Array.from(aliases.keys()).filter(name=>!/^[a-z]+$/.test(name)).sort((a,b)=>b.length-a.length).join("|");
  const subject=/(?:^|[，,、：:]|[這这此][時时]|接[著着]|突然|身旁的|旁[邊边]的|[門门]口的|[對对]面的)/u;
  const manner=/[，、]?(?:[也卻却才便就又正先還还]|忽然|突然|跟[著着]|[從从](?:旁[邊边]|[門门]口|[後后]面)){0,3}/u;
  const movement=/走[向近到進进來来過过出上]|站[在到起]|坐[在到下進进]|靠[近過过到在]|拍[了拍著着]|拉[起著着住開开]|伸[手出]|拿[起著着出過过]|跑[向來来過过到進进]|端[著着起來来]|[遞递]|推[開开]|[趕赶]到|[擠挤][進进]|下[車车]|扛|蹲下|俯身|把|[說说問问喊笑答](?:[了著着道：:]|$)/u;
  const entrance=new RegExp(subject.source+"("+actor+")"+manner.source+"(?:"+movement.source+")","gu");
  const elsewhere=/回[憶忆]|想起|[記记]得|提起|提到|上[回次週周]|那[天晚年時时]|[當当][時时年]|曾[經经]|之前|昨天|昨晚|以前|如果|假[如設设]|要是|彷彿|仿佛|好像|想像|想象|[夢梦][裡中里]|[電电][話话視视]|[聽听]筒|訊息|消息|[語语]音|[螢屏]幕|照片|影片|片中|影像|視訊|视频|[傳传][來来]|LINE|[說说][過过]|[聽听][說说]/iu;
  function absentActor(text,ids){
    const here=new Set(ids.map(id=>id==="chen"?"ashin":id));
    const prose=text.replace(/「[^「」]*」|『[^『』]*』|“[^“”]*”|"[^"]*"/gu,"").replace(/[ \t　]+/gu,"");
    for(const sentence of prose.split(/[。！？!?；;\n]+/u)){
      for(const match of sentence.matchAll(entrance)){
        if(here.has(aliases.get(match[1])))continue;
        // A phone mentioned after an arrival can be a prop in this very scene.
        if(!elsewhere.test(sentence.slice(0,match.index)))return true;
      }
    }
    return false;
  }
  globalThis.DateWriting={styles,lengths,limit,preference,names,aliases,absentActor};
})();
