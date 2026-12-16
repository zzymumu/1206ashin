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
    assert.equal(pick("chen",msg),msg.includes("藍")?"":"yellow");
  }
  for(const who of ["chen","ashin"]){
    assert.equal(pick(who,"想看你吃豬腳麵線的照片",[],.99),"noodles");
    assert.equal(pick(who,"发张吃猪脚面线的图"),"noodles");
    assert.equal(pick(who,"想看你的吉他"),"yellow");
    assert.equal(pick(who,"发张你吃牛肉面的照片"),"");
  }
  for(const [msg,key] of [["今晚月亮好漂亮","moon"],["晚霞好美","bridge"],["亮起來的路燈","lamp"],["想看粉色的云","cloud"]]){
    assert.equal(pick("monster",msg),key);
    assert.equal(pick("monster",msg,[],0,false,2024),key==="bridge"?"gold":"");
  }
});
test("unrelated, unsafe, declined and unverified requests remain text only",()=>{
  for(const msg of ["想看小狗照片","不要发吉他照","我想看你女兒的照片","看詠詠彈吉他","阿信有吉他照嗎","給我看演唱會吉他照片","我给你发个吉他照","吉他譜","想看你和朋友的自拍","今天的月亮代表我的心","帮我拍个满月的照片","想看黑色吉他","我想看你吃早餐","今天傍晚幾點吃飯","粉紅色的衣服"]){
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
  assert.equal(rules.enabled({interactionMode:"story"}),true);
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

import worker from "../worker/index.js";
const user=content=>({role:"user",content,time:now-2500});
test("private LINE screenshot: requests survive conversational negatives and split replies",()=>{
  const first="那想看看你练琴的样子";
  const answer="今天沒練啦\n但妳是要看照片還是我現在彈給妳看";
  const second="那妳等我一下，我找找\n這張是七月拍的，剛好錄音空檔在試一段東西";
  const history=[user("你家的猫呢"),sent("cats","之前拍的"),user(first)];
  assert.equal(pick("monster","你家的猫呢",[],.99),"cats");
  assert.equal(pick("monster",first,history,.99),"blue");
  for(const reply of [answer,second,"妳看這張，藍色的吉他有沒有很帥？","蛤 沒看到嗎\n不然我傳另一張\n這張總有了吧"]){
    assert.equal(shouldAttach("blue",reply),true,reply);
  }
  const replies=text=>text.split("\n").map(part=>sent("",part));
  history.push(...replies(answer),user("照片！"));
  assert.equal(pick("monster","照片！",history,.99),"blue");
  history.push(...replies(second),user("哪有哦？"));
  assert.equal(pick("monster","哪有哦？",history,.99),"blue");
  const tools=globalThis.LineMoments;
  assert.doesNotMatch(tools.replyText("monster","cats","我哪有養貓"),/哪有/);
  assert.doesNotMatch(tools.replyText("monster","none",second),/這張/);
  assert.equal(tools.replyText("monster","","今天沒練啦"),"今天沒練啦");
  assert.equal(shouldAttach("blue","我找不到照片，這次沒辦法傳給妳"),false);
});
test("a missing photo can be resent, but another means a different picture",()=>{
  const prev=sent("blue","練琴的舊照");
  for(const msg of ["哪有哦？","没看到","照片没显示","我沒收到照片","没看到，重发一下","再重發一下","看不見耶"]){
    assert.equal(pick("monster",msg,[prev,user(msg)],.999),"blue",msg);
    assert.equal(pick("monster",msg,[prev,user("今天天气如何")],.999),"",msg);
    assert.equal(pick("monster",msg,[sent("blue","很久以前",now-20*60000)],.999),"",msg);
    assert.equal(pick("chen",msg,[prev],.999),"",msg);
  }
  assert.equal(pick("monster","再来一张",[prev],.999),"red");
  assert.equal(pick("monster","再来一张",[prev,user("不要再发了")],.999),"");
  assert.equal(pick("monster","哪有哦？",[user("今天练琴好累")],.999),"");
  assert.equal(pick("monster","照片！",[user("想看你家小狗的照片")],.999),"");
});
test("a direct generic request gets a personal photo; unrelated topics stay text",()=>{
  for(const msg of ["想看照片","宝宝，我想看照片！","給我發張照片","照片！","發一張照片給我看看","要不要发张你的照片呀"]){
    assert.equal(pick("monster",msg,[],.999),"closeup",msg);
    for(const who of ["chen","ashin"])assert.equal(pick(who,msg,[],.999),"glance",msg);
  }
  for(const msg of ["不要发照片","发詠詠的照片","刚拍的自拍","我给你发张照片","想看看你弹蓝色吉他","我想看你家小狗的照片","想看我俩的合照","发几张演唱会的照片","我想看看你太太的照片"]){
    assert.equal(pick("chen",msg,[],.999),"",msg);
  }
});
test("Ashin daily photos work for both ids and stay within the chosen year",()=>{
  const requests={
    "想看你吃早餐的照片":"toast","你夜游的照片":"nightwalk","木桌照片":"table","想看甜点":"dessert",
    "月牙照片":"crescent","雾里的台北101照片":"fog101","北京的雪景照":"snowcity","清晨照片":"dawn","夕阳照片":"sunset",
    "棕榈树照片":"palm","台北街景照片":"street101","雪山照片":"summit","水岸照片":"waterside","玻璃罐照片":"jar",
    "机翼照片":"wing","玫瑰照片":"rose","飞机照片":"plane","拱形窗照片":"arch","桌上玩偶的照片":"plush",
    "咖啡照片":"pastry","想看你在看的书":"book","机场照片":"runway","想看你弹琴的照片":"yellow",
    "手机架照片":"robot","白T照片":"mirror","小象照片":"dumpling","比赞照片":"thumb","云海照片":"suncloud",
    "地图照片":"map","耳机照片":"headphones","伦敦照片":"london","黑白自拍":"mono","迷彩外套照片":"autumn",
    "打字机照片":"typewriter","乐高照片":"globe","铁塔照片":"tower","积木小车照片":"car"
  };
  for(const who of ["ashin","chen"]){
    for(const [msg,key] of Object.entries(requests))assert.equal(pick(who,msg,[],.999),key,msg);
    assert.equal(pick(who,"早餐照片",[],.999,false,2018),"");
    assert.equal(pick(who,"街景照片",[sent("street101","先看這張")],.999),"avenue");
    assert.equal(pick(who,"雪景照片",[sent("snow","舊照"),sent("snowcity","再一張")],.999),"snowfield");
    assert.equal(pick(who,"台北照片",[sent("street101","看看")],.999),"sun101");
  }
});
test("the provider sees the verified caption even with a cached private chat prefix",async t=>{
  const systems=[];
  t.mock.method(globalThis,"fetch",async(_url,init)=>{
    const req=JSON.parse(init.body);
    systems.push(req.messages.filter(m=>m.role==="system").map(m=>m.content).join(""));
    return Response.json({choices:[{message:{content:"好啊，看看這張。"},finish_reason:"stop"}]});
  });
  const lead=readFileSync(new URL("../index.html",import.meta.url),"utf8").includes("lineStoryForReply(turnCharacterId)")?"chen":"monster";
  const call=async lineMoment=>{
    const body={apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},characterId:lead,lineMoment,
      storySettings:{storyPeriod:"2026",currentStoryYear:2026,storyWorld:"modern"},messages:[user("想看照片")]};
    const res=await worker.fetch(new Request("https://example.test/chat",{method:"POST",
      headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},body:JSON.stringify(body)}),{});
    assert.equal(res.status,200,await res.text());
    return systems.at(-1);
  };
  const key=lead==="chen"?"toast":"blue";
  assert.ok((await call(key)).includes(globalThis.LineMoments.lookup(key,lead).alt));
  assert.match(await call("none"),/這次沒有附圖/);
});

import {runInNewContext} from "node:vm";
import {smallCards} from "../worker/line-moment-cards.js";
function localUI(overrides={}){
  const context={LineMoments:globalThis.LineMoments,document:{addEventListener(){}},navigator:{},
    location:{origin:"https://zzymumu.github.io"},URL,Response,AbortController,crypto,setTimeout,clearTimeout,...overrides};
  runInNewContext(readFileSync(new URL("../assets/line-moment-ui.js",import.meta.url),"utf8"),context);
  return context.LineMomentUI;
}
const modern={storyWorld:"modern",currentStoryYear:2026};
const plain=content=>({type:"text",content});
test("explicit requests and bare keywords route locally in both chat modes, including supporting roles",async()=>{
  const ui=localUI();
  for(const settings of [modern,{...modern,interactionMode:"story"},{...modern,outputMode:"story"}]){
    for(const id of ["chen","ashin"]){
      for(const text of ["发张自拍给我啦阿宏","阿宏发张照片","阿信的照片","自拍","早餐","咖啡","打字机","吃面","想看你弹琴"]){
        assert.equal(typeof ui.direct(id,plain(text),[],settings),"function",text);
      }
      const past=[user("发张自拍给我啦阿宏"),sent("glance","以前的照片",Date.now()-1000)];
      for(const text of ["快发！","meiyoua","没收到"]){
        assert.equal(typeof ui.direct(id,plain(text),past,settings),"function",text);
        assert.equal(ui.direct(id,plain(text),[],settings),undefined,text);
      }
      assert.equal(typeof ui.direct(id,plain("想看你吃早餐的照片"),[sent("toast","早餐")],settings),"function");
    }
    for(const text of ["你家的猫呢","那想看看你练琴的样子","吉他","猫咪","练琴","蓝色吉他"]){
      assert.equal(typeof ui.direct("monster",plain(text),[],settings),"function",text);
    }
  }
  for(const text of ["你的照片很好看","我在看你的照片呀","我也要学自拍","你要不要看我自拍"]){
    assert.equal(ui.direct("chen",plain(text),[],modern),undefined,text);
    assert.equal(await ui.prepare("chen",plain(text),[],modern,{}),"",text);
  }
  for(const text of ["宝宝晚安","你家的猫呢","想看你女儿的照片","给我发詠詠的照片","别发自拍","想看阿信的太太的照片","我给你发张照片","你刚拍的自拍"]){
    assert.equal(ui.direct("chen",plain(text),[],modern),undefined,text);
  }
  assert.equal(ui.direct("monster",plain("想看你练琴"),[],{storyWorld:"ancient"}),undefined);
  assert.equal(ui.direct("monster",plain("蓝色吉他"),[],{...modern,currentStoryYear:2025}),undefined);
  assert.equal(ui.direct("chen",{...plain("自拍"),share:true},[],modern),undefined);
  assert.equal(ui.direct("unknown",plain("自拍"),[],modern),undefined);
});
test("a verified cached picture works without a network, including missing-photo follow-ups",async()=>{
  const topic=globalThis.LineMoments.lookup("blue","monster");
  let reads=0,remote=0;
  const ui=localUI({
    caches:{async open(){return {async match(url){
      assert.ok(url.endsWith(topic.digest));
      reads++;
      return new Response(Buffer.from(smallCards.get("blue"),"base64"),{headers:{"Content-Type":"image/jpeg"}});
    }}}},
    Image:class{async decode(){this.naturalWidth=topic.w;this.naturalHeight=topic.h}},
    fetch:async()=>{remote++;throw Error("offline")}
  });
  const history=[];
  for(const content of ["那想看看你练琴的样子","快发！","哪有哦？"]){
    const result=await ui.direct("monster",plain(content),history,{...modern,outputMode:"story"})();
    assert.equal(result.momentKey,"blue");
    assert.equal(result.storyMode,true);
    assert.match(result.content,/「.+」/);
    history.push({role:"user",content,time:Date.now()},{role:"assistant",...result,time:Date.now()});
  }
  assert.equal(new Set(history.filter(m=>m.momentKey).map(m=>m.content)).size,3);
  assert.equal(reads,1);
  assert.equal(remote,0);
});


test("LINE photos render without a source strip and retain their accessible labels",()=>{
  const ui=localUI({queueMicrotask(){}});
  for(const [actor,key] of [["monster","blue"],["chen","glance"],["ashin","glance"]]){
    const photo=globalThis.LineMoments.lookup(key,actor);
    const html=ui.bubble(sent(key,"好啊"),actor);
    assert.ok(html.includes('alt="'+photo.alt+'"'));
    assert.ok(!html.includes(photo.source)&&!html.includes(photo.date));
    assert.match(html,/<img [^>]+><\/button>/);
  }
  const js=readFileSync(new URL("../assets/line-moment-ui.js",import.meta.url),"utf8");
  assert.doesNotMatch(js.slice(js.indexOf("function view(photo"),js.indexOf('  document.addEventListener("click"')),/photo\.(?:source|date)/);
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  assert.ok(html.includes('putPhotoRecord({id,blob,name:photo.alt,album:"library"})'));
});
test("only the legacy default caption disappears, without overwriting album data",()=>{
  const ui=localUI();
  for(const [actor,key] of [["monster","blue"],["ashin","glance"]]){
    const photo=globalThis.LineMoments.lookup(key,actor);
    const old=Object.freeze({id:"line-preview-"+key,caption:photo.source+" · "+photo.date,album:"library",data:new Uint8Array([19])});
    const displayed=ui.displayRecord(old);
    assert.equal(displayed.caption,"");
    assert.ok(old.caption.includes(photo.source));
    assert.equal(displayed.data,old.data);
    for(const row of [{...old,id:"camera-1"},{...old,id:"line-preview-unknown"},{...old,caption:"我的備註"},{...old,caption:""}]){
      assert.equal(ui.displayRecord(row),row);
    }
  }
  assert.equal(ui.displayRecord(null),null);
});


test("new photo subjects use the same reviewed asset on direct, ordinary and immersive turns",()=>{
  const ui=localUI();
  const subjects=[
    ["monster","四只小猫","kittens"],
    ["monster","海边剪影","shore"],
    ["monster","安全帽","helmet"],
    ["monster","天堂鸟","vase"],
    ["monster","摇滚手势","rock"],
    ["monster","高雄的月亮","mooncity"],
    ["monster","车站月台","train"],
    ["monster","清晨河景","river"],
    ["monster","戴眼镜的自拍","smile"],
    ["monster","吉他琴盒","cases"],
    ["monster","青蛙玩偶","frog"],
    ["monster","红沙发","sofa"],
    ["monster","买菜","bags"],
    ["monster","木吉他","acoustic"],
    ["monster","广场","plaza"],
    ["ashin","除夕自拍","eve"],
    ["ashin","树梢","tree"],
    ["ashin","兔子玩偶","bunny"],
    ["ashin","三只公仔","trio"],
    ["ashin","混音台","mixer"],
    ["ashin","小黑板","board"],
    ["ashin","麦克风","mics"],
    ["ashin","小木椅","chairs"],
    ["ashin","格子衬衫","plaid"],
    ["ashin","草地上的苹果","grassapple"],
    ["ashin","皮卡丘","yellowtee"],
    ["ashin","黑靴","stoolseat"],
    ["ashin","积木吊桥","brickbridge"],
    ["ashin","积木城市","brickcity"],
    ["ashin","躲在面后","noodlepeek"]
  ];
  for(const [actor,phrase,key] of subjects){
    for(const id of actor==="ashin"?["chen","ashin"]:["monster"]){
      const request="想看"+phrase;
      const year=Number(globalThis.LineMoments.lookup(key,id).date.slice(0,4));
      assert.equal(pick(id,request,[],.99),key,phrase);
      assert.equal(pick(id,request,[],.99,false,year-1),"",phrase);
      assert.equal(pick(id,"不要发"+phrase+"的照片"),"",phrase);
      for(const settings of [modern,{...modern,outputMode:"story"},{...modern,interactionMode:"story"}]){
        assert.equal(typeof ui.direct(id,plain(request),[],settings),"function",phrase);
        assert.equal(typeof ui.direct(id,plain(phrase),[],settings),"function",phrase);
      }
    }
    assert.equal(globalThis.LineMoments.lookup(key,actor==="monster"?"chen":"monster"),undefined);
  }
  for(const [actor,last,key] of [["monster","closeup","smile"],["chen","glance","plaid"],["ashin","globe","brickcity"]]){
    assert.equal(pick(actor,"再来一张",[sent(last,"以前的照片")],.99),key);
  }
  for(const k of ["doze","gear"])for(const id of ["monster","chen","ashin"])
    assert.equal(globalThis.LineMoments.lookup(k,id),undefined);
  assert.equal(ui.direct("chen",plain("那你给我报销好啦！"),[sent("plaid","自拍")],modern),undefined);
  assert.equal(ui.direct("chen",plain("没收到"),[sent("plaid","自拍",Date.now()),user("帮我报销"),{role:"assistant",time:Date.now(),content:"轉過去了"}],modern),undefined);
});
