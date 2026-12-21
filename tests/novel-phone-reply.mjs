// The real reader runs offline. No player data, real service or provider is used.
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {runInNewContext} from "node:vm";
import test from "node:test";

const read=name=>readFileSync(new URL("../assets/"+name,import.meta.url),"utf8");
const files=["novel-books","novel-memory","novel-roles","chapter-jobs","novel-contacts","novel-simulator"];
const source=name=>read(name+".js").replace("window.NovelSimulator={open,close,icon}",
  "window.NovelSimulator={open,close,icon,fresh,storage,inboxChapters,replyLabel}");
const ctx={crypto};ctx.window=ctx;
for(const name of files.filter(n=>n!=="chapter-jobs"))runInNewContext(source(name),ctx);
const {inboxChapters,replyLabel}=ctx.NovelSimulator;

test("the story phone belongs to the player, not an omniscient reader",()=>{
  const msg={app:"Instagram",sender:"阿言",time:"20:04",original:"車站見。",self:false};
  const views=[{key:"man"},{key:"woman"}];
  const parallel={views,mail:["man","woman","bonus","future","scene"].map(view=>({...msg,view}))};
  const scene={mail:[{...msg,view:"man"},{...msg,hidden:true},{...msg,status:"已撤回"},{...msg,view:"scene"}]};
  const [first,next]=inboxChapters([parallel,scene]);
  assert.deepEqual(Array.from(first.rows,m=>m.view),["woman"]);
  assert.deepEqual(Array.from(next.rows,m=>m.view),["scene"]);
  const line=replyLabel(first.rows[0])+"好啊";
  assert.equal(line,"【劇中私訊｜第1章第1則｜Instagram｜阿言】回覆「車站見。」：好啊");
  const sent={action:"叫車；"+line};
  assert.equal(inboxChapters([parallel,sent])[1].sent[0].to,"阿言");
  assert.equal(inboxChapters([{},sent])[1].sent.length,0);
  assert.equal(inboxChapters([parallel,{action:line.replace("阿言","小安")}])[1].sent.length,0);
  const echo=inboxChapters([parallel,{...sent,mail:[{...msg,self:true,original:"好啊",sender:"我"}]}])[1];
  assert.equal(echo.rows[0].to,"阿言");
  assert.equal(echo.sent.length,0);
});

test("legacy story messages and reply labels stay paired on LINE, including the original quote",()=>{
  const msg={app:"KakaoTalk",sender:"小鹿",original:"妳用過 KakaoTalk 嗎？"};
  const old={mail:[msg,{...msg,status:"已收回"},{...msg,app:"Instagram",sender:"阿言"}]};
  const action="等一等；【劇中私訊｜第1章第1則｜KakaoTalk｜小鹿】回覆「妳用過 KakaoTalk 嗎？」：用過";
  const [first,next]=inboxChapters([old,{action}]);
  assert.deepEqual(Array.from(first.rows,m=>m.app),["LINE","Instagram"]);
  assert.equal(replyLabel(first.rows[0]),"【劇中私訊｜第1章第1則｜LINE｜小鹿】回覆「妳用過 KakaoTalk 嗎？」：");
  assert.equal(next.sent[0].app,"LINE");
  assert.equal(next.sent[0].to,"小鹿");
  assert.equal(next.sent[0].original,"用過");
  assert.equal(msg.app,"KakaoTalk");
  assert.equal(inboxChapters([old,{action:action.replace("｜KakaoTalk｜","｜Instagram｜")}])[1].sent.length,0);
});

let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
const browserOnly={skip:!chromium||!existsSync(executablePath)};

async function readerFixture(t,book,history){
  const browser=await chromium.launch({headless:true,executablePath});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:350,height:704}});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>r.fulfill({contentType:"text/html",
    body:'<!doctype html><style>body{margin:0}#host{display:flex;flex-direction:column;height:100dvh}</style><div id="host"></div>'}));
  await page.goto("https://offline.invalid/");
  await page.addStyleTag({content:read("novel-simulator.css")});
  for(const file of files)await page.addScriptTag({content:source(file)});
  await page.evaluate(async({book,history})=>{
    window.chapters=[];
    window.requests=[];
    const env={db:indexedDB,dbName:"private-book",configured:()=>true,visible:()=>true,preferences:localStorage,
      settings:()=>({}),home:()=>NovelSimulator.close(),
      request:async(payload,signal)=>{
        requests.push(structuredClone(payload));
        return new Promise(resolve=>{
          window.respond=(body,status)=>{
            window.respond=null;
            resolve(Response.json(body,{status}));
          };
        });
      },
      post:async req=>{
        if(req.op!=="start")return {};
        const {action,phoneLog}=req.novelSimulator;
        chapters.push(structuredClone({action,phoneLog}));
        return new Promise(resolve=>{window.finish=resolve});
      }};
    const run=NovelSimulator.fresh(book);
    run.history=history;
    window.db=NovelSimulator.storage(env);
    window.runId=(await db.save(run)).id;
    NovelSimulator.boot(env);
    window.enter=()=>NovelSimulator.open(document.querySelector("#host"),env);
    enter();
  },{book,history});
  const click=(action,value)=>page.locator('[data-nv="'+action+'"]'+(value===undefined?"":'[data-value="'+value+'"]')).first().dispatchEvent("click");
  const enterPhone=async()=>{
    await click("phone");
    await page.waitForSelector('[data-view="phone"]');
  };
  const saved=()=>page.evaluate(()=>db.get(runId));
  const request=async()=>{
    await page.waitForFunction(()=>!!window.respond);
    return page.evaluate(()=>requests.at(-1));
  };
  const reply=async text=>{
    await page.evaluate(text=>respond({reply:text},200),text);
    await page.locator(".nv-line-bubble:not(.is-self)").filter({hasText:text}).waitFor();
  };
  await click("resume");
  return {page,click,enterPhone,saved,request,reply,errors};
}

const thread=rows=>rows.map(({self,text,n})=>[self,text,n]);
const log=chapter=>chapter.phoneLog.map(({app,peer,self,text,n})=>[app,peer,self,text,n]);

test("a live LINE reply stays in its thread and preserves the unsent story turn",browserOnly,async t=>{
  const msg={app:"LINE",sender:"阿言",original:"天亮前到得了嗎？",time:"23:31",self:false};
  const history=[
    {scene:"她坐在候車室裡。",mail:[{...msg,app:"KakaoTalk"}]},
    {scene:"廣播響了。",posts:["車站提早打烊"],
      action:"叫車；【劇中私訊｜第1章第1則｜KakaoTalk｜阿言】回覆「天亮前到得了嗎？」：我在等車。",
      mail:[{...msg,sender:"小安",original:"北門還開著。"},{...msg,app:"Instagram",original:"照片收到了。"}]},
    {scene:"窗外的雨聲越來越大。".repeat(80),progress:{step:"free",place:"車站",when:"晚上"},
      choices:["收好車票","去南門","打給車行","再看一眼"]}
  ];
  const {page,click,enterPhone,saved,request,reply,errors}=await readerFixture(t,"marriage",history);
  const draft=page.locator("[data-input]");
  await click("choose","0");
  await click("choose","1");await click("choose","2");await click("choose","3");
  assert.equal(await page.locator(".nv-picked").count(),3);
  await click("choose","0");await click("choose","2");
  await click("story");await page.locator('[data-initiative="active"]').click();await page.locator("[data-apply]").click();
  await page.locator(".nv-direction").waitFor({state:"hidden"});
  assert.deepEqual((await saved()).draftPicks,["去南門"]);
  await click("choose","1");await click("choose","0");
  await draft.fill("帶上外套");
  const scroll=page.locator(".nv-scroll");
  const pinned=page.locator("[data-nv=open-phone]");
  await scroll.evaluate(el=>{el.scrollTop=0});
  const top=await pinned.boundingBox();
  assert.ok(top&&top.y>=0&&top.y+top.height<=page.viewportSize().height);
  await page.locator("[data-nv=phone]").scrollIntoViewIfNeeded();
  const pos=await scroll.evaluate(el=>el.scrollTop);
  assert.ok(pos>0);
  assert.equal((await pinned.boundingBox()).y,top.y);
  await pinned.click();
  await page.waitForSelector('[data-view="phone"]');
  assert.equal(await page.locator("[data-nv=phone-reply]").count(),3);
  assert.match(await scroll.innerText(),/23:31/);
  assert.doesNotMatch(await scroll.innerText(),/KakaoTalk/);
  await click("phone","動態");
  assert.match(await scroll.innerText(),/車站提早打烊/);
  await click("phone","Instagram");
  assert.match(await scroll.innerText(),/照片收到了。/);
  assert.doesNotMatch(await scroll.innerText(),/北門還開著/);
  await click("phone","LINE");
  assert.match(await scroll.innerText(),/阿言/);
  assert.match(await scroll.innerText(),/小安/);
  await click("phone","");
  await click("phone-reply","1.1");
  const mine=page.locator(".nv-line-bubble.is-self");
  assert.match(await mine.innerText(),/我在等車。/);
  assert.match(await scroll.innerText(),/天亮前到得了嗎/);
  assert.doesNotMatch(await scroll.innerText(),/北門還開著|照片收到了/);
  await page.locator("[data-phone-draft]").fill("天亮前會到");
  assert.deepEqual(await page.evaluate(()=>requests),[]);
  await click("phone-send");
  const payload=await request();
  assert.equal(payload.task,"line");
  assert.equal(payload.peer,"阿言");
  assert.deepEqual(thread(payload.thread),[[false,msg.original,1],[true,"我在等車。",2],[true,"天亮前會到",3]]);
  assert.doesNotMatch(JSON.stringify(payload),/北門還開著|照片收到了|帶上外套/);

  // The message is durable even while the mock is still holding the response.
  const outgoing=["LINE","阿言",true,"天亮前會到",3];
  const pending=await saved();
  assert.equal(pending.history.length,3);
  assert.deepEqual(log(pending.history.at(-1)),[outgoing]);
  assert.equal(await mine.filter({hasText:"天亮前會到"}).count(),1);
  await reply("我會在月台等妳。");
  const answered=await saved();
  assert.equal(answered.history.length,3);
  const exchange=[outgoing,["LINE","阿言",false,"我會在月台等妳。",3]];
  assert.deepEqual(log(answered.history.at(-1)),exchange);
  assert.deepEqual(answered.history.slice(0,2),history.slice(0,2));
  assert.equal(answered.draft,"帶上外套");
  assert.deepEqual(answered.draftPicks,["收好車票"]);
  assert.deepEqual(await page.evaluate(()=>chapters),[]);
  await click("reader");
  assert.equal(await draft.inputValue(),"帶上外套");
  assert.equal(await page.locator(".nv-picked").getAttribute("data-value"),"0");
  assert.equal(await scroll.evaluate(el=>el.scrollTop),pos);

  // The next chapter receives the live exchange separately from the player's action.
  await click("send");
  await page.waitForFunction(()=>window.finish);
  const submitted=await page.evaluate(()=>chapters);
  assert.equal(submitted.length,1);
  assert.equal(submitted[0].action,"收好車票；帶上外套");
  assert.deepEqual(log(submitted[0]),exchange);
  assert.doesNotMatch(JSON.stringify(submitted[0].phoneLog),/北門還開著|照片收到了|帶上外套/);
  await page.evaluate(()=>finish({state:"ready",body:{chapter:{
    scene:"雨中的車燈劃過候車廳的玻璃。值班員背著書包走出來，把原本蓋住站牌的告示撕了下來。阿言趕在最後一班車開走之前，終於找到了妳的月台。",
    choices:["看車票","走向他","揮揮手"]
  }}}));
  await page.waitForFunction(()=>document.querySelector("[data-view=reader]")&&!document.querySelector(".nv-wait"));
  assert.equal((await saved()).history.length,4);
  await enterPhone();
  await click("phone-reply","1.1");
  assert.equal(await mine.filter({hasText:"天亮前會到"}).count(),1);
  assert.match(await scroll.innerText(),/我會在月台等妳/);
  assert.equal(await page.evaluate(()=>requests.length),1);
  assert.deepEqual(errors,[]);
});

test("opening a chat during dialogue or farewell leaves the story reply untouched",browserOnly,async t=>{
  const history=[{scene:"車站外的雨還沒停。",choices:["點頭"],progress:{mode:"dialog"},
    mail:[{app:"LINE",sender:"小安",original:"到了嗎？",self:false}]}];
  const {page,click,enterPhone,saved,errors}=await readerFixture(t,"yellow",history);
  for(const mode of ["dialog","farewell"]){
    if(mode==="farewell"){
      await page.evaluate(async()=>{
        NovelSimulator.close();
        const run=await db.get(runId);
        run.history[0].progress.mode="farewell";
        await db.save(run);
        enter();
      });
      await click("resume");
    }
    await page.locator("[data-input]").fill("我在這裡");
    await enterPhone();
    await click("phone-reply");
    await page.locator("[data-phone-draft]").fill("先不回");
    await click("reader");
    assert.equal(await page.locator("[data-input]").inputValue(),"我在這裡");
    assert.equal((await saved()).history[0].phoneLog?.length||0,0);
  }
  assert.deepEqual(await page.evaluate(()=>[requests,chapters]),[[],[]]);
  assert.deepEqual(errors,[]);
});

test("a new LINE chat after the ending retries a failed reply without duplicating the message",browserOnly,async t=>{
  const history=[{scene:"雨停了。",ending:"完",choices:[]}];
  const {page,click,enterPhone,saved,request,reply,errors}=await readerFixture(t,"stage",history);
  await enterPhone();
  await click("phone","LINE");
  await page.locator("[data-line-peer]").fill("小鹿");
  await click("line-new");
  await page.locator("[data-phone-draft]").fill("一起吃飯嗎？");
  await click("phone-send");
  const payload=await request();
  assert.equal(payload.task,"line");
  assert.equal(payload.peer,"小鹿");
  assert.deepEqual(thread(payload.thread),[[true,"一起吃飯嗎？",1]]);
  await page.evaluate(()=>respond({error:"連線中斷"},503));
  await page.locator("[data-nv=line-retry]").waitFor();
  const outgoing=["LINE","小鹿",true,"一起吃飯嗎？",1];
  assert.deepEqual(log((await saved()).history[0]),[outgoing]);
  await click("line-retry");
  const retried=await request();
  assert.equal(retried.peer,"小鹿");
  assert.deepEqual(thread(retried.thread),thread(payload.thread));
  await reply("好啊，在哪裡見？");
  assert.equal(await page.locator(".nv-line-bubble.is-self").count(),1);
  assert.equal(await page.locator("[data-nv=line-retry]").count(),0);
  const run=await saved();
  assert.equal(run.history.length,1);
  assert.equal(run.history[0].ending,"完");
  assert.deepEqual(log(run.history[0]),[outgoing,["LINE","小鹿",false,"好啊，在哪裡見？",1]]);
  await page.evaluate(()=>{NovelSimulator.close();enter()});
  await click("resume");await enterPhone();
  assert.match(await page.locator(".nv-scroll").innerText(),/好啊，在哪裡見/);
  await click("phone","LINE");
  assert.match(await page.locator(".nv-scroll").innerText(),/小鹿/);
  assert.equal(await page.evaluate(()=>requests.length),2);
  assert.deepEqual(await page.evaluate(()=>chapters),[]);
  assert.deepEqual(errors,[]);
});

test("a suggested school contact opens a new conversation before any mail arrives",{
  skip:browserOnly.skip||!ctx.NovelBooks.books.some(book=>book.id==="school")
},async t=>{
  const history=[{scene:"下課鐘響了。",choices:["去社辦"]}];
  const {page,click,request,reply,saved,errors}=await readerFixture(t,"school",history);
  await page.locator("[data-nv=open-phone]").click();
  await click("phone","LINE");
  await page.locator('[data-nv=line-open][data-value="溫尚翊"]').click();
  await page.locator("[data-phone-draft]").fill("今天練團嗎？");
  await click("phone-send");
  const payload=await request();
  assert.equal(payload.app,"LINE");
  assert.equal(payload.peer,"溫尚翊");
  assert.deepEqual(thread(payload.thread),[[true,"今天練團嗎？",1]]);
  await reply("四點在社辦見！");
  const run=await saved();
  assert.equal(run.history.length,1);
  assert.deepEqual(log(run.history[0]),[
    ["LINE","溫尚翊",true,"今天練團嗎？",1],
    ["LINE","溫尚翊",false,"四點在社辦見！",1]
  ]);
  assert.deepEqual(await page.evaluate(()=>chapters),[]);
  assert.deepEqual(errors,[]);
});
test("navigating while a reply is pending keeps the action, draft and speaker separate",browserOnly,async t=>{
  const history=[{scene:"店裡開始收桌。",choices:["回家"]}];
  const {page,click,request,saved,errors}=await readerFixture(t,"stage",history);
  const input=page.locator("[data-phone-draft]");
  const action=page.locator("[data-input]");
  await action.fill("慢慢走回家");
  await click("open-phone");await click("phone","LINE");
  await click("line-open","溫尚翊");
  await input.fill("吉他放哪裡了？");
  await click("phone-send");await click("phone-send");
  assert.equal((await request()).peer,"溫尚翊");
  await input.fill("這句還沒發");
  await click("reader");
  assert.equal(await action.inputValue(),"慢慢走回家");
  await action.fill("左轉去等車");
  await page.evaluate(()=>respond({reply:"我放在車上了。"},200));
  await page.locator("[data-line-wait]").waitFor({state:"hidden"});
  assert.equal(await action.inputValue(),"左轉去等車");
  assert.equal((await saved()).draft,"左轉去等車");
  await click("open-phone");await click("phone","LINE");await click("line-open","溫尚翊");
  assert.equal(await input.inputValue(),"這句還沒發");
  await click("phone-cancel");await click("line-open","陳信宏");
  assert.equal(await input.inputValue(),"");
  assert.doesNotMatch(await page.locator(".nv-scroll").innerText(),/吉他|車上/);
  await input.fill("你還在嗎？");await click("phone-send");
  const req=await request();
  assert.equal(req.peer,"陳信宏");
  assert.deepEqual(thread(req.thread),[[true,"你還在嗎？",1]]);
  await click("line-cancel");
  await page.evaluate(()=>respond({reply:"遲來的回覆"},200));
  await page.locator("[data-nv=line-retry]").waitFor();
  assert.deepEqual(log((await saved()).history[0]),[
    ["LINE","溫尚翊",true,"吉他放哪裡了？",1],
    ["LINE","溫尚翊",false,"我放在車上了。",1],
    ["LINE","陳信宏",true,"你還在嗎？",1]
  ]);
  assert.equal(await page.evaluate(()=>requests.length),2);
  assert.deepEqual(await page.evaluate(()=>chapters),[]);
  assert.deepEqual(errors,[]);
});
