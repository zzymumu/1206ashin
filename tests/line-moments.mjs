import {test} from "node:test";
import assert from "node:assert/strict";
import "../assets/line-moments.js";
const {choose,shouldAttach,asksPhoto}=globalThis.LineMoments;
const now=Date.parse("2026-12-16T10:00:00Z");
const pick=(id,text,rows=[],roll=0,proactive=false,year=2026)=>choose(id,text,rows,year,proactive,now,()=>roll);
const sent=(momentKey,content,time=now-5000)=>({role:"assistant",time,content,momentKey});

test("photo requests require a topical match to that speaker in that year",()=>{
  for(const msg of ["想看你练琴的照片","給我看你那把藍色吉他","宝宝，想看你彈琴的樣子！"]){
    assert.equal(pick("monster",msg,[],.99),"blue");
    assert.equal(pick("monster",msg,[],0,false,2025),msg.includes("藍")?"":"red");
    assert.equal(pick("chen",msg),"");
  }
  for(const who of ["chen","ashin"]){
    assert.equal(pick(who,"想看你吃豬腳麵線的照片",[],.99),"noodles");
    assert.equal(pick(who,"发张吃猪脚面线的图"),"noodles");
    assert.equal(pick(who,"想看你的吉他"),"");
    assert.equal(pick(who,"发张你吃牛肉面的照片"),"");
  }
  for(const [msg,key] of [["今晚月亮好漂亮","moon"],["晚霞好美","bridge"],["亮起來的路燈","lamp"],["想看粉色的云","cloud"]]){
    assert.equal(pick("monster",msg),key);
    assert.equal(pick("monster",msg,[],0,false,2024),key==="bridge"?"gold":"");
  }
});
test("unrelated, unsafe, declined and unverified requests remain text only",()=>{
  for(const msg of ["想看照片","不要发吉他照","我想看你女兒的照片","看詠詠彈吉他","阿信有吉他照嗎","給我看演唱會吉他照片","我给你发个吉他照","吉他譜","想看你和朋友的自拍","今天的月亮代表我的心","帮我拍个满月的照片","想看黑色吉他","我想看你吃早餐","今天傍晚幾點吃飯","粉紅色的衣服"]){
    assert.equal(pick("monster",msg),"",msg);
  }
  for(const who of ["group","masa","player","unknown"])assert.equal(pick(who,"给我看月亮的照片"),"");
  assert.equal(asksPhoto("給我看一張早餐照"),true);
});
test("recent follow-ups use the same topic and never repeat an asset",()=>{
  const history=[sent("bridge","上次的晚霞")];
  assert.equal(pick("monster","再來一張",history,.99),"lamp");
  assert.equal(pick("monster","再來一張",[sent("bridge","上次的晚霞",now-3600000)]),"");
  assert.equal(pick("monster","再來一張",[...history,{role:"user",content:"去吃飯吧",time:now-2000}]),"");
  assert.equal(pick("monster","給我看藍色吉他的照片",[sent("blue","看吉他")]),"");
  assert.equal(pick("monster","給我看月亮的照片",history,.99),"moon");
});
test("casual and proactive matches respect probability and cooldowns",()=>{
  const rows=[sent("cloud","粉紅色的雲")];
  assert.equal(pick("monster","練琴累嗎",rows),"");
  assert.equal(pick("monster","練琴累嗎",[],.99),"");
  assert.equal(pick("monster","練琴累嗎"),"blue");
  assert.equal(pick("monster","那個夕陽照得整條路都紅的",[],0,true),"bridge");
  assert.equal(pick("monster","那個夕陽照得整條路都紅的",rows,0,true),"");
  assert.equal(pick("monster","想看月亮的照片",[],.99,true),"");
});
test("avoid false claims or promises when the response contradicts the image",()=>{
  for(const text of ["","我沒有照片","下次給妳看","刚刚拍的","我不想傳","這把黑色吉他","這是舞台照"])assert.equal(shouldAttach("blue",text),false);
  assert.equal(shouldAttach("blue","這把藍的好看吧"),true);
  assert.equal(shouldAttach("moon","今天是滿月"),false);
  assert.equal(shouldAttach("noodles","我吃的是牛肉麵"),false);
  assert.equal(shouldAttach("missing","好呀"),false);
});

import {linePreview} from "../worker/line-moment-preview.js";
import {readFileSync} from "node:fs";
test("both sets have verified matches in natural private chat",()=>{
  const monster={
    "想看你的自拍":"closeup","再来张你戴着耳机弹红吉他的照片":"red","給我看以前的練團室":"room",
    "有撥片的照片嗎":"pick","超市照片":"market","想看你練琴喝咖啡":"coffee",
    "給我看你下廚的照片":"cook","火锅照片":"hotpot","猫咪的照片":"cats","黑猫挡脸的照片呢":"hide",
    "想看你和猫咪一起弹琴的照片":"score","四隻貓的照片":"kibble","摸貓的照片":"score",
    "海边的照片":"sea","給我看生蠔":"oyster","有你趴在桌上写字的照片吗":"write","想看樱花":"blossom",
    "看一下機場的彩虹":"airport","給我看你的樣子":"closeup","鸡汤照片":"soup","香蕉电话照片":"banana"
  };
  const ashin={"吃面照片":"slurp","想看画画的照片":"sketch","窗边的照片":"window","雪景照":"snow","你的自拍":"glance","給我看一碗麵的照片":"bowl"};
  for(const [actor,items] of [["monster",monster],["chen",ashin],["ashin",ashin]]){
    for(const [msg,key] of Object.entries(items))assert.equal(pick(actor,msg,[],.99),key,msg);
  }
  assert.equal(pick("monster","照片裡有小朋友嗎？想看你下廚"),"");
  assert.equal(pick("monster","想看你太太的生活照"),"");
  assert.equal(pick("monster","想看你跟女儿的合照"),"");
  assert.equal(pick("monster","想看阿信的生活照"),"");
  assert.equal(pick("chen","吃面照片",[],0,false,2017),"");
  assert.equal(pick("chen","我在吃面",[sent("slurp","一碗麵",now-5*3600000)]),"");
  assert.equal(pick("chen","再发一张",[sent("slurp","先吃這一口")],.99),"chopsticks");
  assert.equal(pick("monster","再來一張",[sent("cats","牠們睡好熟")],.99),"lap");
});
test("client and worker use the same identifiers and only supply the actor's description",()=>{
  const rules=globalThis.LineMoments;
  const source=readFileSync(new URL("../worker/line-moment-preview.js",import.meta.url),"utf8");
  const keys=Array.from(source.matchAll(/^  \["(\w+)",\["(https:\/\/[^"]+)","([0-9a-f]{64})"\]\]/gm));
  assert.ok(keys.length>=30);
  assert.equal(new Set(keys.map(m=>m[3])).size,keys.length);
  for(const [,key] of keys){
    const a=rules.lookup(key,"monster"),b=rules.lookup(key,"chen");
    assert.ok(!!a!==!!b);
    const p=a||b;
    assert.ok(p.w>0&&p.h>0&&p.alt&&p.source);
    assert.ok(rules.prompt(p.actor,key).includes(p.alt));
    assert.equal(rules.prompt(a?"chen":"monster",key),"");
    assert.doesNotMatch(rules.prompt(p.actor,key),/https?:|imgur|cdninstagram/);
  }
  assert.equal(rules.enabled({interactionMode:"story"}),false);
  assert.equal(rules.enabled({storyWorld:"fantasy"}),false);
  assert.equal(rules.storyYear({worldline:"2010 年"}),2010);
  assert.equal(rules.prompt("monster","https://invalid.example"),"");
  assert.match(rules.prompt("monster","none"),/沒有附圖/);
});
test("preview rejects unapproved paths, origin, redirects and changed image bytes",async t=>{
  const origin="https://zzymumu.github.io";
  const run=(key,site=origin)=>{const url=new URL("https://worker.example/line-moments/"+key);return linePreview(new Request(url,{headers:{Origin:site}}),url,{})};
  const mock=t.mock.method(globalThis,"fetch",async()=>new Response(null,{status:302,headers:{Location:"https://example.org/image"}}));
  for(const key of ["", "unknown","blue?url=something","blue/all"])assert.equal((await run(key)).status,404);
  assert.equal((await run("blue","https://example.org")).status,404);
  for(const id of ["blue","moon","cloud","lamp","bridge"]){
    const card=await run(id);
    assert.equal(card.status,200);
    assert.equal(card.headers.get("Content-Type"),"image/jpeg");
    assert.ok((await card.arrayBuffer()).byteLength<24000);
  }
  assert.equal(mock.mock.callCount(),0);
  assert.equal((await run("red")).status,404);
  assert.equal(mock.mock.callCount(),1);
  mock.mock.mockImplementation(async()=>new Response("different photo",{headers:{"Content-Type":"image/jpeg"}}));
  assert.equal((await run("red")).status,404);
  mock.mock.mockImplementation(async()=>new Response("<html>wrong type</html>"));
  assert.equal((await run("red")).status,404);
});
