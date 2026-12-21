import {readFileSync,existsSync} from "node:fs";
import {test} from "node:test";
import {createRequire} from "node:module";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
const read=file=>readFileSync(new URL("../assets/"+file,import.meta.url),"utf8");
const sources=["novel-books","novel-memory","novel-roles","chapter-jobs","novel-simulator"].map(name=>read(name+".js").replace(
 "window.NovelSimulator={open,close,icon}","window.NovelSimulator={open,close,icon,storage,acceptChapter,branchAfter,fresh,submission,controlAfterRewrite}"));
const env={crypto};env.window=env;
for(const code of sources)runInNewContext(code,env);
const {fresh,submission,branchAfter,acceptChapter}=env.NovelSimulator;
const packet=(r,lead=false)=>JSON.parse(JSON.stringify(submission(r,"turn",()=>({}),"",lead)));
const prior={scene:"小夏走進了錄音室，藍色的雨傘還在牆角。她問妳，真的要現在聽嗎？",choices:["走出去","留下","打開錄音機"]};
const next={scene:"緊靠河堤的工廠正要熄燈。電池盒裡的字跡已經糊成一片，最後兩個字卻深深刻進底下那層金屬裡。樓上有人拉開鐵門，循著樓梯一步步走下來。",choices:["打電話","把電池裝回去","上樓"]};
const control={anchors:"只有小夏看過那把雨傘",initiative:"active",ongoing:"讓她先試著說服自己",once:"留意藍色雨傘"};
const castState={through:1,people:[{who:"小夏",basis:"小夏走進了錄音室",view:"scene",n:1,relation:"心有芥蒂",want:"另外找人",extra:"foreign"}]};
test("the accepted turn, not a draft, owns the one-time direction and cast",()=>{
 const r={...fresh("","雨季","大雨"),history:[{...prior,castState}],storyControl:control,draft:"繼續"};
 const p=packet(r,true);
 assert.equal(p.storyControl.lead,true);
 assert.equal(p.action,"繼續");
 assert.equal(p.castState.people[0].relation,"心有芥蒂");
 assert.equal(p.castState.people[0].extra,undefined);
 assert.match(p.storyControl.direction,/留意藍色雨傘/);
 assert.match(p.storyControl.direction,/先試著說服自己/);
 assert.equal(packet({...r,draft:"我不走"},true).storyControl.lead,false);
 assert.ok(!submission(r,"plan",()=>({})).storyControl);
 for(const progress of [{step:"free"},{mode:"dialog"},{mode:"farewell"}])
   assert.equal(packet({...r,history:[{...prior,progress}]},true).storyControl.lead,false);
 r.chapterAction={action:"繼續",ledByCast:true,storyAtTurn:control};
 const accepted=acceptChapter(r,{words:60},{chapter:next});
 assert.equal(accepted.history.at(-1).ledByCast,true);
 assert.equal(accepted.storyControl.once,"");
 assert.equal(accepted.storyControl.ongoing,control.ongoing);
 assert.equal(r.storyControl.once,control.once);
 assert.equal(accepted.history.at(-1).storyAtTurn.once,control.once);
 const draft=acceptChapter(r,{words:60,redraft:true},{chapter:next});
 assert.equal(draft.history.length,1);
 assert.equal(draft.storyControl.once,control.once);
 assert.equal(draft.chapterCandidate.scene,next.scene);
});
test("new paths keep their own facts and private mail but not a later world's changes",()=>{
 const one={...prior,castState,storyAtTurn:control};
 const two={...next,action:"站在窗邊",castState:{through:2,people:[{who:"未來的人"}]},storyAtTurn:{anchors:"未來的事"}};
 const run={...fresh("","雨季","大雨"),worldbooks:[{text:"舊設定",enabled:false},{text:"未來的書",enabled:true,fromChapter:2}],
  storyControl:{once:"未來的指示"},history:[one,two],receivedChapter:"ticket",chapterCandidate:two,chapterAction:{},draftPicks:["沒選這個"]};
 const fork=branchAfter(run,1);
 assert.notEqual(fork.id,run.id);
 assert.equal(fork.history.length,1);assert.equal(run.history.length,2);
 assert.equal(fork.worldbooks.length,1);
 assert.equal(fork.draft,"");assert.equal(fork.storyControl.anchors,control.anchors);
 assert.equal(fork.storyControl.once,"");
 assert.doesNotMatch(JSON.stringify(fork),/未來的|沒選這個|ticket/);
 assert.equal(branchAfter(run,1,true).draft,"站在窗邊");
 assert.equal(packet(fork).castState.through,1);
 assert.equal(packet({...fork,history:[]}).castState,undefined);
});
test("only the undone turn can supply a selected option to a reconsideration",()=>{
 const action="走出去；我問她";
 const run={...fresh("","雨季","大雨"),history:[prior],draft:action,draftChoice:"走出去",chapterAction:{action}};
 const accepted=acceptChapter(run,{words:60},{chapter:{...next,choiceAtTurn:"假的選項"}});
 assert.equal(accepted.draftChoice,undefined);
 accepted.draftChoice="上樓";
 assert.equal(branchAfter(accepted,1).draftChoice,undefined);
 assert.equal(branchAfter(accepted,1,true).draftChoice,"走出去");
 assert.equal(branchAfter(accepted,1,true).draft,action);
 assert.doesNotMatch(JSON.stringify(packet(accepted)),/choiceAtTurn|draftChoice/);
});
test("adoption removes only superseded chapter quotes, including legacy and search excerpts",()=>{
 const old={scene:"小鹿告訴我丹丹已經歸還盒子。另有小字。",action:"去書房"};
 const line=(t,query="")=>"第 2 章 · "+env.NovelBooks.memory.excerpts([t],query)[0].text;
 const saved="第 1 章 · "+prior.scene;
 const notes="書房裡的人不知道密碼\n第 2 章 · 手寫：小鹿仍在外面。";
 const replacement={scene:"小夏正在看書。",action:old.action};
 const check=(t,anchors,choice=replacement,extras={})=>{
   const run={...fresh("","大雨","雨季"),history:[prior,t],storyControl:{...control,anchors,...extras}};
   const updated=env.NovelSimulator.controlAfterRewrite(run,choice);
   assert.equal(run.storyControl.anchors,anchors);
   assert.equal(updated.once,control.once);
   const request=packet({...run,history:[prior,choice],storyControl:updated});
   assert.equal(request.storyControl.anchors,updated.anchors);
   assert.equal(request.storyControl.pinRows,undefined);
   return updated.anchors;
 };
 assert.equal(check(old,[saved,line(old),notes].join("\n")),saved+"\n"+notes);
 assert.equal(check(old,line(old),{...old,scene:"清晨。"+old.scene}),line(old));
 assert.equal(check(old,line(old),replacement,{pinRows:[]}),line(old));
 assert.equal(check(old,line(old)+"（玩家的修正）"),line(old)+"（玩家的修正）");
 const action=line(old,"書房");
 assert.equal(check(old,action),action);
 const long={views:[{text:"巷口的路燈。".repeat(23)},{text:"爸爸打開盒子。"+"雨停了。".repeat(35)}]};
 assert.match(line(long,"爸爸"),/^第 2 章 · ….*爸爸.*…$/);
 assert.equal(check(long,line(long,"爸爸")),"");
 assert.equal(check(long,line(long,"巷口")),"");
});
test("an old custom-story message can be recalled after twelve newer chapters while hidden messages stay out",()=>{
 const msg={app:"Instagram",sender:"林老師",original:"藍海豚物證在月台",view:"scene"};
 const first={...prior,mail:[msg,{...msg,original:"藍海豚已撤回",status:"已撤回"},{...msg,original:"藍海豚隱藏",hidden:true}]};
 const run={...fresh("","海邊的事","月台"),history:[first,...Array.from({length:14},(_,n)=>({...next,scene:n+next.scene}))],
   draft:"林老師在私訊說過藍海豚物證在哪裡？"};
 const body=JSON.stringify(packet(run));
 assert.match(body,/藍海豚物證在月台/);
 assert.doesNotMatch(body,/藍海豚已撤回|藍海豚隱藏/);
});

let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
test("the compact reader can direct a chapter, pin visible prose, retry, rewrite and branch",{
 skip:!chromium||!existsSync(executablePath)
},async()=>{
 const browser=await chromium.launch({headless:true,executablePath});
 try{
   const page=await browser.newPage({viewport:{width:340,height:700}});
   const errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.route("**/*",r=>r.fulfill({contentType:"text/html",body:'<style>body{margin:0}#host{display:flex;flex-direction:column;height:690px}</style><div id="host"></div>'}));
   await page.goto("https://offline.invalid/");
   await page.addStyleTag({content:read("novel-simulator.css")});
   for(const content of sources)await page.addScriptTag({content});
   await page.evaluate(async prior=>{
     window.calls=[];
     const env={db:indexedDB,dbName:"directions",configured:()=>true,visible:()=>true,preferences:localStorage,settings:()=>({}),
       post:async req=>{
         if(req.op!=="start")return {};
         calls.push(req.novelSimulator);
         return new Promise(resolve=>{window.finish=resolve});
       }};
     window.db=NovelSimulator.storage(env);
     const run=NovelSimulator.fresh("","錄音室","留聲");
     run.history=[{...prior,secret:"hidden-card",changes:[{key:"藏匿地",fact:"hidden-box"}]}];
     window.saved=(await db.save(run)).id;
     NovelSimulator.boot(env);
     NovelSimulator.open(document.getElementById("host"),env);
   },prior);
   const btn=a=>page.locator('[data-nv="'+a+'"]').first();
   const tap=a=>btn(a).click();
   const field=page.locator("[data-input]");
   const complete=async result=>{
     await page.waitForFunction(()=>!!window.finish);
     await page.evaluate(body=>{finish({state:"ready",body});window.finish=null},result);
     await page.locator(".nv-wait").waitFor({state:"hidden"});
   };
   const pick=i=>page.locator('[data-nv="choose"]').nth(i).dispatchEvent("click");
   await tap("resume");
   await pick(0);await complete({error:"沒有訊號"});
   assert.equal(await field.inputValue(),"走出去");
   await pick(0);await pick(0);
   assert.equal(await field.inputValue(),"走出去");
   await pick(1);
   assert.equal(await field.inputValue(),"留下");
   await field.fill("我問她");
   await pick(0);await pick(1);await pick(1);
   assert.equal(await field.inputValue(),"留下；我問她");
   await tap("send");await complete({error:"沒有訊號"});
   assert.equal(await page.evaluate(()=>calls.at(-1).action),"留下；我問她");
   await pick(2);
   assert.equal(await field.inputValue(),"打開錄音機；我問她");
   await field.fill("走出去；這是手寫的");
   await pick(0);await pick(1);
   assert.equal(await field.inputValue(),"留下；走出去；這是手寫的");
   const letter="【劇中私訊｜第1章第1則｜LINE｜小夏】回覆「聽嗎」：晚點";
   await field.fill(letter);await pick(2);
   assert.equal(await field.inputValue(),letter);
   const long="字".repeat(1197);
   await field.fill(long);await pick(1);await pick(1);await pick(2);
   assert.equal(await field.inputValue(),"留下；"+long);
   assert.equal(await page.evaluate(()=>calls.length),2);
   await field.fill("我問她");
   await tap("story");
   await page.locator('[data-initiative="active"]').click();
   await page.locator("[data-once]").fill("讓她說出原因");
   await page.locator('[data-scope="ongoing"]').click();
   await page.locator("[data-ongoing]").fill("留一點空白");
   await page.locator(".nv-pins summary").click();
   await page.locator(".nv-pins input").fill("小夏");
   await page.locator("[data-pin]").first().click();
   assert.match(await page.locator("#nv-anchor").inputValue(),/小夏/);
   assert.doesNotMatch(await page.locator(".nv-direction").innerText(),/hidden-/);
   await page.locator("[data-apply]").click();
   await page.locator(".nv-direction").waitFor({state:"hidden"});
   assert.equal(await field.inputValue(),"我問她");
   await tap("lead");
   assert.equal(await page.evaluate(()=>calls.length),2);
   await field.fill("");await tap("lead");await complete({error:"沒有訊號"});
   assert.equal(await field.inputValue(),"");
   assert.equal(await page.evaluate(async()=>(await db.get(saved)).storyControl.once),"讓她說出原因");
   await tap("lead");await complete({chapter:next});
   assert.equal(await page.evaluate(()=>calls.at(-1).storyControl.lead),true);
   assert.equal(await page.evaluate(async()=>(await db.get(saved)).storyControl.once),"");
   await tap("story");await page.locator('[data-scope="once"]').click();
   await page.locator("[data-once]").fill("下一章才打開門");
   await page.locator(".nv-pins summary").click();
   await page.locator(".nv-pins input").fill("電池盒");
   await page.locator("[data-pin]").filter({hasText:"電池盒"}).first().click();
   const anchor=page.locator("#nv-anchor");
   await anchor.fill((await anchor.inputValue())+"\n手寫：舊書店週日休息");
   await page.locator("[data-apply]").click();
   await field.fill("【劇中私訊｜第2章第1則｜LINE｜舊人物】回覆「電池盒」：明天見");
   await tap("rewrite");
   await complete({chapter:{...next,scene:"光從門縫裡漏進來，地上的影子往旁邊一閃，錄音機就停了。抽屜裡藏著三個信封，上面分別用三種筆跡寫了同一個收件人的名字。"}});
   const rewrite=await page.evaluate(()=>calls.at(-1));
   assert.equal(rewrite.storyControl.lead,true);
   assert.match(rewrite.storyControl.direction,/說出原因/);
   assert.doesNotMatch(JSON.stringify(rewrite),/下一章才打開門|電池盒|舊人物/);
   assert.match(await page.evaluate(async()=>(await db.get(saved)).storyControl.anchors),/電池盒/);
   await tap("adopt");
   await btn("journal").waitFor();
   const adopted=await page.evaluate(async()=>await db.get(saved));
   assert.equal(adopted.storyControl.once,"下一章才打開門");
   assert.match(adopted.storyControl.anchors,/小夏[\s\S]*手寫：舊書店/);
   assert.doesNotMatch(JSON.stringify(packet(adopted)),/電池盒|舊人物|明天見/);
   assert.equal(await field.inputValue(),"");
   await tap("journal");
   page.once("dialog",d=>d.accept());
   await tap("reconsider");await field.waitFor();
   assert.equal(await field.inputValue(),"");
   assert.equal(await page.evaluate(async()=>(await db.get()).length),2);
   assert.equal(await page.evaluate(async()=>(await db.get(saved)).history.length),2);
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});

