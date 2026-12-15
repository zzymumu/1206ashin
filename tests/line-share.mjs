import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
const html=read("index.html"),phone=html.match(/data-phone="(1128|1206)"/)[1];
const document={documentElement:{dataset:{phone}}},window={};
runInNewContext(read("assets/line-share.js"),{window,document,URL});
const S=window.LineShare;
const loc={kind:"location",name:"我的位置",address:"台北市信義區",lat:25.033441,lon:121.561159};
const poll={kind:"poll",id:"room-abc-124",name:"今晚去哪裡？",options:["台北 101","海邊"]};
const vote=choice=>({kind:"vote",id:poll.id,name:poll.options[choice],choice});
const event={kind:"event",id:"room-abc-456",name:"去看海",day:"2026-12-18",time:"15:00",place:"淡水"};
const contact={kind:"contact",name:"阿貓",code:phone+"-ABCDEFGH"};
const part=start=>{
  const i=html.indexOf("  function "+start+"(");
  assert(i>=0,start);
  return html.slice(i,html.indexOf("\n  }",i)+4);
};
test("the plus drawer has four different tools and the original chat shortcuts remain outside it",()=>{
  const menu=S.menu();
  for(const name of ["位置資訊","聯絡資訊","投票","行事曆"])assert(menu.includes(name));
  const drawer=part("lineToggleTools");
  assert(!/相機|照片|貼圖|搜尋/.test(drawer+menu));
  assert.match(drawer,/LineShare\.menu/);
  assert.match(drawer,/共同歌單/);
  for(const form of html.match(/<form[^>]+id="line(?:Group)?Composer".+?<\/form>/g)){
    for(const action of ["camera","pick-photo","toggle-stickers"])assert(form.includes('"'+action+'"'));
  }
  assert.match(html,/id="roleComposer".*?class="li-plus"/);
  assert.match(html,/id="lineSocialComposer".*?class="li-plus"/);
});
test("sharing uses one checked map point, not a live location or arbitrary URL",()=>{
  for(const p of [loc,{...loc,name:"信義路 & 101 #1",address:""},{...loc,lat:0,lon:0}]){
    const raw=S.wire({...p,token:"secret",altitude:72,accuracy:52});
    assert.match(raw,/https:\/\/maps\.apple\.com\/\?ll=/);
    assert(!raw.includes("secret"));
    assert.deepEqual({...S.parse(raw)},p);
    assert.equal(S.preview(raw),"[位置資訊] "+p.name);
    assert(!S.parse(raw.replace("maps.apple.com","other.invalid")));
    assert(!S.parse(raw+" &more=1"));
  }
  for(const bad of [{lat:NaN},{lat:91},{lat:null},{lon:"3"},{lon:181},{name:""}]){
    assert.equal(S.clean({...loc,...bad}),null);
    assert.equal(S.wire({...loc,...bad}),"");
  }
  assert(!S.card({...loc,name:'"><img src=x onerror=alert(1)>'}).includes("<img"));
  assert.equal(S.parse("普通訊息 https://maps.apple.com/"),null);
});
test("location survives group history normalization and stays out of character API text and quotes",()=>{
  const ctx={LINE_GROUP_MEMBERS:[{id:"masa"}],LineShare:S,lineMessageContextSuffix:()=>"",stripLineStickerEcho:s=>s};
  const api=runInNewContext([part("normalizeLineGroupMessages"),part("lineApiContent"),part("lineQuotePreview"),
    "({normalizeLineGroupMessages,lineApiContent,lineQuotePreview})"].join("\n"),ctx);
  const msg={id:"pin-1",role:"user",roleOwner:"player:one",type:"share",time:10,deliveryStatus:"read",content:S.caption(loc),share:loc};
  const [saved]=api.normalizeLineGroupMessages([msg]);
  assert.equal(saved.roleOwner,msg.roleOwner);assert.equal(saved.share.lat,loc.lat);
  assert.equal(saved.type,"share");assert.equal(saved.id,"pin-1");
  for(const text of [api.lineApiContent(msg),api.lineQuotePreview(msg),S.caption(loc),S.prompt(loc)]){
    assert(text.includes("我的位置"));assert(!/25\.033441|121\.561159|台北市信義區/.test(text));
  }
  assert.match(S.card(saved.share),/line-mini-map/);
});
test("only the public contact code can be shared with players in this project",()=>{
  const message=S.wire({...contact,token:"private",persona:"not public",avatar:"avatar.jpg"});
  assert.deepEqual({...S.parse(message)},contact);
  assert(!S.prompt(contact).includes(contact.code));
  assert.equal(S.wire({kind:"contact",id:"local-person",name:"阿貓"}),"");
  assert(!S.parse(message.replace(phone,phone==="1128"?"1206":"1128")));
});
test("a poll tracks the last valid choice of each sender and ignores unconfirmed replies",()=>{
  assert.equal(S.parse(S.wire(poll)).options[1],"海邊");
  assert.equal(S.wire({...poll,options:["海邊"," 海邊 "]}),"");
  const rows=[{share:vote(1),actor:"early"},{share:poll,actor:"me"},
    {actor:"bot1",bot:true,text:"我投「台北 101」"},{actor:"bot2",bot:true,text:"海邊好像也不錯"},
    {actor:"me",share:vote(0)},{actor:"me",share:vote(0)},{actor:"me",share:vote(1)},
    {actor:"friend",share:S.parse(S.wire(vote(1)))},
    {actor:"friend",share:{...vote(0),id:"another-poll"}},
    {actor:"other",share:{...vote(0),name:"錯誤"}},
    {actor:"friend",text:"我投「台北 101」"}];
  const state=S.tally(poll,rows);
  assert.equal(state.total,3);assert.equal(state.mine,1);
  assert.deepEqual(Array.from(state.counts),[1,2]);
  assert.equal(S.tally(poll,rows.slice(2)).total,0);
});
test("calendar links round-trip dates and cannot inject extra events",()=>{
  assert.deepEqual({...S.parse(S.wire(event))},event);
  assert(!S.wire({...event,day:"2026-02-30"}));assert(!S.wire({...event,time:"24:15"}));
  const ics=S.ics(S.clean({...event,place:"A, B\r\nBEGIN:VEVENT"}));
  assert.match(ics,/DTSTART:20261218T150000/);
  assert.equal(ics.split("\r\nBEGIN:VEVENT").length,2);
  assert.match(ics,/A\\, B/);
});

test("real social worker delivers all card types to room members only, with the existing schema",async()=>{
  const {DatabaseSync}=await import("node:sqlite");
  const {default:worker}=await import("../worker/index.js");
  const db=new DatabaseSync(":memory:");
  db.exec(read("migrations/0001_player_social.sql"));
  const DB={
    prepare(query){
      const statement=db.prepare(query);
      return {bind:(...a)=>({
        first:async()=>statement.get(...a)??null,
        all:async()=>({results:statement.all(...a)}),
        run:async()=>({meta:statement.run(...a)})
      })};
    },
    batch:async statements=>Promise.all(statements.map(s=>s.run()))
  };
  async function call(path,token,body,status){
    const r=await worker.fetch(new Request("https://localhost/social/"+path,{
      method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:body?JSON.stringify(body):undefined
    }),{DB});
    const data=await r.json();
    assert.equal(r.status,status,data.error);
    return data;
  }
  try{
    const a=await call("register","",{},201),b=await call("register","",{},201),outsider=await call("register","",{},201);
    for(const conversationId of ["direct","group"]){
      db.prepare("INSERT INTO conversations(id,type,created_at,updated_at) VALUES(?,?,1,1)").run(conversationId,conversationId);
      for(const member of [a,b])db.prepare("INSERT INTO conversation_members(conversation_id,player_id,joined_at) VALUES(?,?,1)").run(conversationId,member.profile.id);
      const shares=[loc,contact,poll,vote(1),event];
      for(const item of shares)await call("messages",a.token,{conversationId,content:S.wire(item)},201);
      const results=await call("messages?conversationId="+conversationId,b.token,null,200);
      assert.equal(results.messages.length,shares.length);
      for(const item of shares){
        const row=results.messages.find(m=>m.content===S.wire(item));
        assert(row);assert.equal(row.senderId,a.profile.id);
        assert.equal(S.parse(row.content).kind,item.kind);
      }
      await call("messages?conversationId="+conversationId,outsider.token,null,404);
      await call("messages",outsider.token,{conversationId,content:S.wire(loc)},403);
    }
  }finally{db.close()}
});

test("older copies of a shared phone must not render another owner's map, even after a history jump",()=>{
  const messages=[{roleOwner:"player:first",type:"share",share:loc},{roleOwner:"player:current",type:"share",share:loc}];
  const context={
    lineState:{messages},lineGroupMessages:messages,lineActiveCharacterId:"monster",linePastPage:null,
    lineOwnedRows:rows=>rows.filter(m=>m.roleOwner==="player:current"),lineIsSameDay:()=>true,
    lineGroupMessageRow:(m,i)=>m.roleOwner+"@"+i,lineMessageRow:(m,i)=>m.roleOwner+"@"+i,
    lineIndexedRow:(_m,_i,_prev,row)=>row
  };
  const render=runInNewContext(part("lineHistoryPort")+"\nlineHistoryPort",context);
  assert.equal(render(false,30).messages,"player:current@1");
  assert.equal(render(true,30).messages,"player:current@1");
});
