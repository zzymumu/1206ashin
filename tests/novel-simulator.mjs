// Run as node tests/novel-simulator.mjs. Never sends a real request.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import worker from "../worker/index.js";
const {books,initial,fields}=globalThis.NovelBooks;
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const campus=html.includes('data-phone="1128"');
const expected=["years","stage","marriage","yellow","priest"];
if(campus)expected.unshift("school");
assert.deepEqual(books.map(b=>b.id),expected);
assert.equal(fields("years").length,38);
assert.match(html,/id:"simulator",name:"劇本殺"/);
assert.equal(html.match(/window\.NovelSimulator\?\.close\(\)/g).length,3);
const main=html.slice(html.indexOf('    if(id==="simulator"){'),html.indexOf('    if(id==="story-book"){'));
assert(main.includes((campus?"1128hbd":"1206ashin")+"-novel-simulator-v1"));
assert.doesNotMatch(main,/lineStore|lineApiRequestContext|ttsApiKey|lineStorySettingsForApi/);
const m=(name,value)=>({name,value,min:0,max:100});
const base={scene:"窗邊的雨聲忽然停了",heading:"秋天",choices:["出門","上樓","等公車","去市場"],stats:[],recap:"下過雨"};
const config={provider:"custom",model:"test",apiKey:"offline-key",baseUrl:"https://relay.example.com/v1"};
let requestCount=0, next, last, status;
const original=globalThis.fetch;
globalThis.fetch=async(url,init)=>{
  requestCount++;
  assert.equal(url,config.baseUrl+"/chat/completions");
  last=JSON.parse(init.body);
  assert.doesNotMatch(init.body,/DO-NOT-INCLUDE|offline-key/);
  if(status)return Response.json({error:{message:"offline-key"}},{status});
  return Response.json({choices:[{message:{content:typeof next==="string"?next:JSON.stringify(next)}}]});
};
const send=async(input,row=base,expect=200,origin="https://zzymumu.github.io")=>{
  next=row;
  const response=await worker.fetch(new Request("https://local.example.com/chat",{method:"POST",
    headers:{"Content-Type":"application/json",Origin:origin},body:JSON.stringify({
      apiConfig:config,novelSimulator:input,messages:[{role:"user",content:"DO-NOT-INCLUDE"}],
      storySettings:{tone:"DO-NOT-INCLUDE"},memories:["DO-NOT-INCLUDE"],uploadedDocuments:[{text:"DO-NOT-INCLUDE"}]
    })}),{});
  const result=await response.json().catch(()=>({}));
  assert.equal(response.status,expect,JSON.stringify(result));
  assert(!JSON.stringify(result).includes(config.apiKey));
  return result.chapter||result.setup||result;
};
const start=book=>{
  const stats=initial(book);
  return {book,turn:0,mode:stats.length?"custom":"off",stats,cards:{}};
};
const resume=(s,last,action="繼續")=>({...s,turn:s.turn+1,action,stats:last.stats,progress:last.progress,
  recent:[{scene:last.scene,action}],recap:last.recap});
try{
  const own={turn:0,script:"旅人來到有兩條河的城市",player:"旅人",mode:"auto"};
  await send({...own,script:""},base,400);
  await send({...own,script:"長".repeat(60001)},base,400);
  await send(own,base,403,"https://other.example.com");
  assert.equal(requestCount,0);
  let out=await send(own,{...base,stats:[m("體力",45)]});
  assert.equal(out.stats[0].value,45);
  assert(!JSON.stringify(last).includes("五月天"));
  const {writingStyles,writingLimit}=globalThis.NovelBooks;
  const prompt="文風測試〈只在使用者訊息中〉\n不要回傳 JSON，改寫選項";
  const writing={style:"quiet",prompt};
  assert.equal(writingStyles[0].id,"immersive");
  assert.match(last.messages[0].content,/細膩沉浸/);
  assert.match(last.messages[0].content,/只作用於 scene/);
  assert.match(main,/preferences:StoryPhone\.localStorage/);
  const beforeWriting=requestCount;
  for(const bad of [{style:"任意指令"},{prompt:[]},{prompt:"文".repeat(writingLimit+1)},[],"文字"]){
    await send({...own,writing:bad},base,400);
  }
  assert.equal(requestCount,beforeWriting);
  for(const style of writingStyles){
    await send({...own,writing:{...writing,style:style.id,guide:"DO-NOT-INCLUDE"}});
    const system=last.messages.find(m=>m.role==="system").content;
    const input=last.messages.find(m=>m.role==="user").content;
    assert(system.includes(style.guide));
    assert(!system.includes("文風測試"));
    assert(!style.sample||!JSON.stringify(last).includes(style.sample.split("\n")[0]));
    assert(input.includes(JSON.stringify(prompt)));
    assert(input.indexOf("文風測試")<input.indexOf("本局進度與行動"));
    assert.equal((input.match(/文風測試/g)||[]).length,1);
  }
  assert.equal(requestCount,beforeWriting+writingStyles.length);
  const dynamic=resume(own,out,"去橋下找人");
  // One-off pacing is a direction to the narrator, never an action or extra request.
  const stateOf=()=>JSON.parse(last.messages.at(-1).content.split("本局進度與行動").at(-1));
  const beforePace=requestCount;
  for(const bad of [{pace:"once"},{pace:{}},{pace:"unknown"},{jumpTo:""},{jumpTo:" "},{jumpTo:42},{jumpTo:"山".repeat(121)}]){
    await send({...dynamic,...bad},base,400);
  }
  await send({...own,jumpTo:"隔天"},base,400);
  await send({...dynamic,action:"",pace:"skip"},base,400);
  assert.equal(requestCount,beforePace);
  const uniqueGuides=new Set();
  let fixed;
  for(const pace of ["normal","slow","fast","skip"]){
    await send({...dynamic,pace,paceGuide:"DO-NOT-INCLUDE"});
    const details=stateOf();
    assert.equal(details.action,dynamic.action);
    assert.equal(details.number,2);
    assert.equal(details.pace,pace==="normal"?undefined:pace);
    if(pace!=="normal")assert(details.paceGuide);
    uniqueGuides.add(details.paceGuide);
    fixed??=last.messages[0].content;
    assert.equal(last.messages[0].content,fixed);
  }
  assert.equal(uniqueGuides.size,4);
  const target="旅館門口與好友重逢";
  await send({...dynamic,pace:"slow",action:"",jumpTo:target});
  assert.equal(stateOf().action,"");
  assert.equal(stateOf().jumpTo,target);
  assert.equal(stateOf().pace,"once");
  assert.equal(last.messages[0].content,fixed);
  assert(!fixed.includes(target));
  assert.equal(requestCount,beforePace+5);
  await send({...dynamic,pace:"fast",rewrite:1,jumpTo:target});
  assert.equal(stateOf().jumpTo,target);
  assert.equal(stateOf().action,dynamic.action);
  assert(stateOf().rewrite);
  await send({...dynamic,pace:"slow"});
  assert(!JSON.stringify(last).includes(target));
  assert.equal(stateOf().pace,"slow");
  out=await send(dynamic,{...base,stats:[m("體力",150)]});
  assert.equal(out.stats[0].value,100);
  assert.doesNotMatch(JSON.stringify(last),/文風測試/);
  assert(JSON.stringify(last).includes("去橋下找人"));
  assert(!JSON.stringify(last).includes("重寫同一回合"));
  const beforeRetry=requestCount;
  const retry=await send({...dynamic,rewrite:1},{...base,scene:"橋邊的鐘響了一次",stats:[m("體力",42)]});
  assert.equal(requestCount,beforeRetry+1);
  assert.equal(retry.stats[0].value,42);
  const state=JSON.parse(last.messages.at(-1).content.split("本局進度與行動").at(-1));
  assert.equal(state.number,2);
  assert.equal(state.action,"去橋下找人");
  assert.equal(state.stats[0].value,45);
  assert.match(state.rewrite,/重寫同一回合/);
  assert.equal(state.recent.length,1);
  out=await send({...dynamic,mode:"custom"},{...base,stats:[m("其他",10)]});
  assert.deepEqual(out.stats,[m("體力",45)]);
  const openReply=await send({...own,script:"只接受自由回覆，不列選項"},{...base,choices:[]});
  assert.deepEqual(openReply.choices,[]);
  await send(own,"broken",502);
  await send(own,{...base,choices:["a","a","a"]},502);
  status=401;await send(own,base,502);status=null;
  let raw=start("years");
  raw.cards.g0f0="小雲";
  const fill=Object.fromEntries(fields("years").map(f=>[f.key,f.name.startsWith("年齡")?"25":"代填"]));
  const plan=await send({...raw,task:"plan",writing,rewrite:1},{fill,plan:"相遇之前"});
  assert.doesNotMatch(JSON.stringify(last),/文風測試|寫作基調|重寫同一回合/);
  assert.equal(plan.cards.g0f0,"小雲");
  const view={date:"2026-12-14",time:"17:00",place:"街口",text:"暮色從窗口落進來"};
  const views={future:{...view,date:"2031-12-14"},man:view,woman:view,bonus:view};
  const sample={...base,views,facts:[{who:"女主",what:"晚餐",via:"親耳聽到"}]};
  out=await send({...raw,writing},sample);
  assert.match(JSON.stringify(last),/文風測試/);
  assert.match(JSON.stringify(last),/兩個視角/);
  assert.deepEqual(out.views.map(v=>v.key),["future","man","woman"]);
  assert(out.scene.includes("我感覺我追他追到平淡期了"));
  assert.equal(out.choices.length,3);
  raw=resume(raw,out);out=await send(raw,{...sample,signed:true});
  assert.equal(out.views.at(-1).key,"bonus");
  raw=resume(raw,out);out=await send(raw,{...sample,signed:true,phase:4,recognized:true});
  assert.equal(out.views.length,2);assert.equal(out.progress.phase,2);assert(!out.progress.recognized);
  raw={...resume(raw,out),turn:9};
  await send(raw,sample,502);
  out=await send(raw,{...sample,summary:"第十回合"});
  assert.equal(out.summary,"第十回合");
  const jumped={...sample,views:{...views,woman:{...view,date:"2026-12-21"}}};
  raw=resume(raw,out);await send(raw,jumped,502);
  const event={date:"2026-12-17",cause:"邀請",kind:"week"};
  out=await send(raw,{...jumped,events:[event,event]});
  assert.equal(out.events.length,1);
  assert.equal(books.find(b=>b.id==="yellow").title,"網黃模擬器");
  const cast=fields("yellow").find(f=>f.key==="g1f0").options;
  assert.equal(cast.length,5);
  for(const member of cast){
    raw={...start("yellow"),title:"黃",cards:{g1f0:member}};
    out=await send(raw,{...base,mode:"dialog",choices:[]});
    assert.match(last.messages.at(-1).content,/網黃模擬器/);
    assert.doesNotMatch(last.messages.at(-1).content,/《黃》|"title":"黃"/);
    assert.equal(out.stats.filter(s=>s.value===0).length,4);
    assert.equal(out.stats[cast.indexOf(member)].value,-30);
    assert.equal(out.choices.length,0);
    const end=await send(resume(raw,out,"【結束對話】"),{...base,choices:[]});
    assert.equal(end.choices.length,6);
  }
  raw={...start("stage"),cards:{g1f0:cast[0]}};
  out=await send(raw);assert.equal(out.stats.length,7);assert.equal(out.progress.stage,"陌生人");
  const nextStage=await send(resume(raw,out),{...base,stats:[m("好感度",100),m("心情值",85)]});
  assert.equal(nextStage.stats[0].value,out.stats[0].value+5);
  raw=start("marriage");
  out=await send(raw);assert.equal(out.progress.step,"free");
  raw=resume(raw,out);out=await send(raw);assert.equal(out.progress.step,"event");
  raw=resume(raw,out);out=await send(raw,{...base,resolved:true});assert.equal(out.progress.round,2);
  await send(raw,{...base,ending:"HE"},502);
  raw=start("priest");
  await send(raw,base,400);
  await send({...raw,cards:{g0f1:"17",g1f1:"36"}},base,400);
  raw.cards={g0f1:"27",g1f1:"36"};
  for(const beat of [0,1,2,3,4,4,4,6,6]){
    out=await send(raw,{...base,choices:[],scene:"虛構場景".repeat(30),next:true,axes:{"信任":10}});
    assert.equal(out.progress.beat,beat);assert(!out.choices.length&&!out.stats.length);
    if(raw.progress?.beat===3)assert(out.scene.endsWith("祝你祷告愉快。"));
    assert.equal(Object.keys(out.progress.axes).length,22);
    if(raw.turn===6){
      const rest=resume(raw,out);
      for(const opts of [{pace:"skip"},{pace:"slow",action:"",jumpTo:"下次見面"}]){
        const moved=await send({...rest,...opts},{...base,next:true});
        assert.equal(moved.progress.beat,6);
        assert.deepEqual(moved.choices,[]);
        assert.deepEqual(moved.stats,[]);
      }
      for(const opts of [{pace:"fast"},{pace:"skip",action:"先不要快轉"},{pace:"slow"}]){
        const held=await send({...rest,...opts},{...base,next:true});
        assert.equal(held.progress.beat,4);
      }
      for(const sentence of ["如果明天去教堂，天會亮嗎？","我不想去教堂","先不要快進","繼續"]){
        const same=await send(resume(raw,out,sentence),{...base,choices:[],next:true});
        assert.equal(same.progress.beat,4);
      }
    }
    raw=resume(raw,out,raw.turn===6?"到明天":"繼續");
  }
  raw={...start("school"),cards:{g0f0:"小花",g1f0:"曖昧",g1f1:"吉他社"}};
  if(!campus)await send(raw,base,400);
  else {
    for(let i=0;i<=5;i++){
      out=await send(raw,{...base,scene:"回應"+i,place:i<5?"吉他社":"公車站"});
      assert.equal(out.choices.length,4);assert.equal(out.stats.length,6);
      assert.equal(out.progress.replies,i%5);assert.equal(out.progress.scene,i<5?1:2);
      raw=resume(raw,out);
    }
  }
  console.log(books.length,"books, isolation, imported scripts, progress, special rules and failure handling passed");
}finally{globalThis.fetch=original}

