// The real reader runs offline. No player data, real service or provider is used.
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {runInNewContext} from "node:vm";
import test from "node:test";

const read=name=>readFileSync(new URL("../assets/"+name,import.meta.url),"utf8");
const files=["novel-books","novel-memory","novel-roles","chapter-jobs","novel-simulator"];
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
test("replying quotes the selected speaker, preserves the action and waits for explicit submission",{
  skip:!chromium||!existsSync(executablePath)
},async()=>{
  const browser=await chromium.launch({headless:true,executablePath});
  try{
    const page=await browser.newPage({viewport:{width:350,height:704}});
    page.setDefaultTimeout(20000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",r=>r.fulfill({contentType:"text/html",
      body:'<!doctype html><style>body{margin:0}#host{display:flex;flex-direction:column;height:100dvh}</style><div id="host"></div>'}));
    await page.goto("https://offline.invalid/");
    await page.addStyleTag({content:read("novel-simulator.css")});
    for(const file of files)await page.addScriptTag({content:source(file)});
    await page.evaluate(async()=>{
      const env={db:indexedDB,dbName:"private-book",configured:()=>true,visible:()=>true,preferences:localStorage,
        settings:()=>({}),home:()=>NovelSimulator.close(),
        post:async req=>{
          if(req.op!=="start")return {};
          window.calls.push(req.novelSimulator.action);
          return new Promise(resolve=>{window.finish=resolve});
        }};
      window.calls=[];
      const run=NovelSimulator.fresh("marriage");
      const msg={app:"LINE",sender:"阿言",original:"天亮前到得了嗎？",time:"23:31",self:false};
      run.history=[
        {scene:"她坐在候車室裡。",mail:[msg,{...msg,sender:"我",self:true,original:"我在等車。"}]},
        {scene:"廣播響了。",posts:["車站提早打烊"],mail:[{...msg,app:"Instagram",sender:"小安",original:"北門還開著。"}]},
        {scene:"窗外的雨聲越來越大。".repeat(80),progress:{step:"free",place:"車站",when:"晚上"},
          choices:["收好車票","去南門","打給車行","再看一眼"]}
      ];
      window.db=NovelSimulator.storage(env);
      window.runId=(await db.save(run)).id;
      NovelSimulator.boot(env);
      window.enter=()=>NovelSimulator.open(document.querySelector("#host"),env);
      enter();
    });
    const click=(action,value="")=>page.locator('[data-nv="'+action+'"]'+(value?'[data-value="'+value+'"]':"")).first().dispatchEvent("click");
    const draft=page.locator("[data-input]");
    const enterPhone=async()=>{
      await click("phone");
      await page.waitForSelector('[data-view="phone"]');
    };
    await click("resume");await click("choose","0");
    await click("choose","1");await click("choose","2");await click("choose","3");
    assert.equal(await page.locator(".nv-picked").count(),3);
    await click("choose","0");await click("choose","2");
    await click("story");await page.locator('[data-initiative="active"]').click();await page.locator("[data-apply]").click();
    await page.locator(".nv-direction").waitFor({state:"hidden"});
    assert.deepEqual(await page.evaluate(async()=>(await db.get(runId)).draftPicks),["去南門"]);
    await click("choose","1");await click("choose","0");
    await draft.fill("帶上外套");
    await page.locator(".nv-phone").scrollIntoViewIfNeeded();
    const pos=await page.locator(".nv-scroll").evaluate(el=>el.scrollTop);
    await enterPhone();
    assert.equal(await page.locator("[data-nv=phone-reply]").count(),2);
    assert.match(await page.locator(".nv-scroll").innerText(),/23:31/);
    await click("phone","動態");
    assert.match(await page.locator(".nv-scroll").innerText(),/車站提早打烊/);
    assert.doesNotMatch(await page.locator(".nv-scroll").innerText(),/KakaoTalk/);
    await click("phone","LINE");
    assert.equal(await page.locator(".nv-letter.is-line").count(),2);
    assert.equal(await page.locator(".nv-channel.is-line").first().innerText(),"LINE");
    assert.equal(await page.locator("[data-nv=phone-reply]").count(),1);
    await click("phone-reply");
    await page.locator("[data-phone-draft]").fill("先不回");
    await click("phone-cancel");
    assert.equal(await page.locator("[data-nv=phone-reply]").count(),1);
    await click("phone-reply");
    const input=page.locator("[data-phone-draft]");
    await input.fill("好".repeat(1200));
    await click("phone-add");
    assert.match(await page.locator(".nv-alert").innerText(),/1,200/);
    await input.fill("天亮前會到");
    await click("phone-add");
    const expected="帶上外套\n【劇中私訊｜第1章第1則｜LINE｜阿言】回覆「天亮前到得了嗎？」：天亮前會到";
    assert.equal(await draft.inputValue(),expected);
    assert.equal(await page.locator(".nv-picked").count(),1);
    assert.equal(await page.locator(".nv-scroll").evaluate(el=>el.scrollTop),pos);
    await enterPhone();
    assert.doesNotMatch(await page.locator(".nv-scroll").innerText(),/天亮前會到/);
    await click("reader");
    assert.equal(await draft.inputValue(),expected);
    assert.deepEqual(await page.evaluate(()=>calls),[]);
    await click("send");
    await page.waitForFunction(()=>window.finish);
    assert.deepEqual(await page.evaluate(()=>calls),["收好車票；"+expected]);
    await page.evaluate(()=>finish({state:"ready",body:{chapter:{
      scene:"雨中的車燈劃過候車廳的玻璃。值班員背著書包走出來，把原本蓋住站牌的告示撕了下來。阿言趕在最後一班車開走之前，終於找到了妳的月台。",
      choices:["看車票","走向他","揮揮手"]
    }}}));
    await page.waitForFunction(()=>document.querySelector("[data-view=reader]")&&!document.querySelector(".nv-wait"));
    await enterPhone();
    assert.match(await page.locator(".nv-letter.is-self").first().innerText(),/我 → 阿言/);
    assert.equal(await page.getByText("天亮前會到",{exact:true}).count(),1);
    for(const mode of ["dialog","farewell","ending"]){
      await page.evaluate(async mode=>{
        NovelSimulator.close();
        const run=await db.get(runId);
        run.book="yellow";
        const t=run.history.at(-1);
        if(mode==="ending")t.ending="完";
        t.progress={mode,place:"車站",when:"黎明"};
        await db.save(run);
        enter();
      },mode);
      await click("resume");await enterPhone();
      assert.equal(await page.locator("[data-nv=phone-reply]").count(),0);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});
