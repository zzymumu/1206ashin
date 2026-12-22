// Offline routing checks against the actual phone functions and request bodies.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const legacy={provider:"deepseek",model:"first",apiKey:"offline-chapters",temperature:0.8,
  ttsApiKey:"offline-voice",ttsVoiceId:"voice",ttsGroupId:"test-group"};
const apps={...legacy,provider:"custom",apiKey:"offline-apps",model:"second",
  baseUrl:"https://second.invalid/v1",visionModel:"images",temperature:0.4};
const slice=(start,end)=>{
  const i=html.indexOf(start),j=html.indexOf(end,i);
  assert.ok(i>=0&&j>i,start);
  return html.slice(i,j);
};
const fn=name=>html.match(new RegExp("^  (?:async )?function "+name+"\\([^]*?^  }","m"))[0];
const source=[
  ...["normalizePlayerApiSettings","playerModelFields","playerVoiceFields","readPlayerApiRecord",
    "loadPlayerApiSettings","hasPlayerApiSettings","savePlayerApiSettingsRecord","lineApiRequestContext",
    "requestLineVoomAI","xEnvironment"].map(fn),
  slice("  window.NovelSimulator?.boot?.({","  function lineSocialHandleNotificationQuery("),
  '(function(id){'+slice('    if(id==="simulator"){','    if(id==="story-book"){')+'})("simulator");',
  slice("  async function gameShopLoad(","  function gameShopControls("),
  "var notes={"+slice("      async prepare(single,lead){","      async write(body,signal){")+"};"
].join("\n");

function phone(initial=legacy){
  let text=JSON.stringify(initial);
  const noop=()=>{},identity=x=>x,requests=[];
  const fetch=async(_,options)=>{
    requests.push(JSON.parse(options.body));
    return {ok:true,json:async()=>({reply:"ok"})};
  };
  const ctx={PLAYER_API_STORAGE_KEY:"phone_api",requests,read:()=>JSON.parse(text),staged:0,
    localStorage:{getItem:()=>text,setItem:(key,value)=>{assert.equal(key,"phone_api");text=value}},
    StoryPhone:{assertCurrent:noop},showToast:noop,goHome:noop,appWindow:{},lineRestageWindows:()=>ctx.staged++,
    scheduleLineIncomingCall:noop,scheduleLineProactiveMessages:noop,clearLineUsage:noop,
    window:{NovelSimulator:{boot:b=>ctx.background=b,open:(_,b)=>ctx.novel=b}},
    lineActiveStoryId:"default",lineStoryProfiles:[],lineStoryDocuments:[],lineSettingsForChat:noop,
    hydrateLineStoryDocuments:noop,getLineStoryDocuments:()=>[],storyBookDocuments:identity,
    LINE_GROUP_MEMBERS:[],lineStore:{chats:{}},roleKey:noop,roleCheckScope:noop,getLineDeviceDateTime:noop,
    lineMaydayCharacterId:identity,hydrateLineHistories:noop,hydrateLineGroupHistory:noop,
    lineVoomAcceptedMemberIds:()=>[],appendLineVoomPrompt:noop,lineVoomContextForPrompt:noop,
    lineStoryForReply:noop,lineStorySettingsForApi:noop,lineGroupMemberDisplayName:identity,cleanLineAssistantResponse:identity,
    fetch,LINE_API_URL:"/chat",lineAiEndpoint:identity,lineAiHeaders:identity,lineAiFetch:fetch,
    activeApp:"",BRAND_COMMERCE_CONFIG:{shop:{mode:"shop"},food:{mode:"food"}},bshopAllProducts:()=>[],
    bshopState:()=>({}),bshopRender:noop,gameShopKey:noop,gameShopRead:noop,commerceCurrent:()=>false};
  runInNewContext(source,ctx);
  return ctx;
}

test("a single existing profile stays shared until an independent API is saved",async()=>{
  const p=phone();
  assert.equal(p.loadPlayerApiSettings().apiKey,legacy.apiKey);
  assert.equal(p.background.settings().apiKey,legacy.apiKey);
  assert.deepEqual(p.read(),legacy);
  assert.equal(p.savePlayerApiSettingsRecord("other",apps),true);
  assert.equal(p.staged,1);
  const stored=p.read().other;
  assert.equal(stored.apiKey,apps.apiKey);
  assert.equal(stored.ttsApiKey,undefined);
  assert.equal(p.savePlayerApiSettingsRecord("novel",{...legacy,apiKey:"new-chapters"}),true);
  assert.equal(p.staged,1);
  assert.deepEqual(p.read().other,stored);
  assert.equal(p.savePlayerApiSettingsRecord("other",null),true);
  assert.equal(p.staged,2);
  assert.equal(p.read().other,undefined);
  assert.equal(p.loadPlayerApiSettings().apiKey,"new-chapters");
  assert.equal(p.loadPlayerApiSettings().ttsApiKey,legacy.ttsApiKey);
});

test("chapter jobs and the interactive reader never see the app or voice credentials",async()=>{
  const p=phone({...legacy,other:apps});
  const packet=p.background.settings();
  await p.novel.request({task:"turn"});
  assert.deepEqual(p.requests[0].apiConfig,{...packet});
  assert.equal(packet.apiKey,legacy.apiKey);
  assert.doesNotMatch(JSON.stringify(packet),/offline-apps|offline-voice|second.invalid/);
  p.savePlayerApiSettingsRecord("novel",null);
  assert.equal(p.novel.configured(),false);
  assert.equal(p.background.settings().apiKey,"");
  assert.equal(p.xEnvironment().configured(),true);
  assert.equal(p.loadPlayerApiSettings().apiKey,apps.apiKey);
  assert.equal(p.loadPlayerApiSettings().ttsApiKey,legacy.ttsApiKey);
});

test("LINE, Instagram, X, catalog search, delivery and shared notes use only the apps model",async()=>{
  const p=phone({...legacy,other:apps});
  await p.requestLineVoomAI("stone","hi",[],false,false,"dm");
  await p.xEnvironment().request({mode:"feed"});
  await p.gameShopLoad("shop","shoes");
  await p.gameShopLoad("food","pasta");
  assert.deepEqual(p.requests.map(x=>x.channelMode||x.xFandom?.mode||x.market),["instagram","feed","shop","food"]);
  const line=await p.lineApiRequestContext();
  assert.equal(line.apiConfig.ttsApiKey,legacy.ttsApiKey);
  assert.equal(line.apiConfig.visionModel,apps.visionModel);
  assert.equal(line.apiConfig.temperature,0.4);
  for(const {apiConfig} of [...p.requests,line,await p.notes.prepare(true,true),await p.notes.prepare(false,false)]){
    assert.equal(apiConfig.apiKey,apps.apiKey);
    assert.equal(apiConfig.model,apps.model);
    assert.equal(apiConfig.baseUrl,apps.baseUrl);
    assert.doesNotMatch(JSON.stringify(apiConfig),/offline-chapters|"other"/);
  }
});

test("no implicit cross-provider fallback, including incomplete or failed saves",async()=>{
  const p=phone({...legacy,other:{provider:"custom",model:"broken"}});
  assert.equal(p.hasPlayerApiSettings(),false);
  assert.equal(p.novel.configured(),true);
  await assert.rejects(p.lineApiRequestContext(),/API Key/);
  const before=p.read();
  p.localStorage.setItem=()=>{throw Error("quota")};
  assert.equal(p.savePlayerApiSettingsRecord("other",apps),false);
  assert.deepEqual(p.read(),before);
  assert.equal(p.staged,0);
  const onlyOther=phone({other:apps});
  assert.equal(onlyOther.novel.configured(),false);
  assert.equal(onlyOther.hasPlayerApiSettings(),true);
});

test("chapter drafts cannot overwrite image or voice edits, even with a shared key",()=>{
  const p=phone({...legacy,visionModel:"old-image"});
  const draft=p.loadPlayerApiSettings();
  const edits={...draft,apiKey:"",visionModel:"new-image",ttsVoiceId:"new-voice",ttsSpeed:1.1};
  assert.equal(p.savePlayerApiSettingsRecord("other",edits,true),true);
  assert.equal(p.read().other,undefined);
  assert.equal(p.read().apiKey,legacy.apiKey);
  assert.equal(p.savePlayerApiSettingsRecord("novel",{...draft,model:"new-chapters"}),true);
  assert.equal(p.read().model,"new-chapters");
  assert.equal(p.read().visionModel,"new-image");
  assert.equal(p.read().ttsVoiceId,"new-voice");
  assert.equal(p.read().ttsSpeed,1.1);
  assert.equal(p.read().ttsApiKey,legacy.ttsApiKey);
  assert.equal(p.savePlayerApiSettingsRecord("other",apps),true);
  const before=p.read();
  assert.equal(p.savePlayerApiSettingsRecord("other",edits,true),false);
  assert.deepEqual(p.read(),before);
});

test("an image choice is scoped to its provider and cannot cross a relay change",()=>{
  const p=phone(apps);
  assert.equal(p.savePlayerApiSettingsRecord("novel",{...apps,baseUrl:"https://another.invalid/v1"}),true);
  assert.equal(p.read().visionModel,"");
  assert.equal(p.savePlayerApiSettingsRecord("other",apps,true),false);
  assert.equal(p.read().baseUrl,"https://another.invalid/v1");
  assert.equal(p.read().other,undefined);
});
