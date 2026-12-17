import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function part(start,end){
  const a=html.indexOf('  function '+start+'('), b=html.indexOf('  function '+end+'(',a+1);
  assert(a>0&&b>a,start);
  return html.slice(a,b);
}
const code=[
  part('lineRoleDisplay','lineRoomAvatar'), part('roleLabel','roleAvatar'),
  part('lineAppUnreadCount','lineUpdateAppUnreadBadge'),
  part('lineReplyCountsKey','lineSocialHandleServiceWorkerMessage'),
  part('lineSocialApplyInboxSnapshot','lineSocialStartInboxPolling'),
  html.slice(html.indexOf('  async function lineFlushDirectText('),html.indexOf('  function linePersonaEditorScope(')),
  html.slice(html.indexOf('  async function linePushHandleIncoming('),html.indexOf('  function linePushHasDevice('))
].join('\n');

function phone(scope='one/A',store=new Map()){
  let banner=null,timer=null,now=0;
  const hidden=[],direct=new Map();
  const env={
    window:{addEventListener(){}},document:{hidden:false,addEventListener(){},createElement(){
      const attrs=new Map();
      return {dataset:{},querySelectorAll:()=>[],style:{setProperty(){},removeProperty(){}},
        setAttribute:(k,v)=>attrs.set(k,v),hasAttribute:k=>attrs.has(k),removeAttribute:k=>attrs.delete(k),
        addEventListener(type,fn){this[type]=fn},remove(){if(this===banner)banner=null}};
    }},
    iconSvg:{line:'<svg id="lineBgNew"></svg>'},lineCharacterAvatarSrc:()=>'',
    lineActiveStoryId:scope,StoryPhone:{leaving:false,device:scope},phoneScreen:{querySelector:()=>banner,appendChild(el){
      assert.equal(banner,null,'the previous banner must be gone before the next one arrives');
      banner=el;
    }},
    lineSocialFriends:[],lineSocialIncoming:[],lineSocialOutgoing:[],lineSocialConversations:[],
    lineSocialInboxSnapshotReady:true,lineSocialLastUnreadMessageIds:new Map(),lineSocialProfile:{id:'me'},
    lineSocialAvatarHtml:()=>'',lineSocialNotify:assert.fail,
    lineSocialOpenConversation(id){env.lineSocialActiveConversationId=id;env.lineView='social-chat';env.renderLine()},
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    Date:{now:()=>now},setTimeout(fn,delay){timer={fn,at:now+delay};return 1},clearTimeout(){timer=null},queueMicrotask,
    activeApp:'notes',activeLineTab:'chat',lineView:'tabs',roleRoomId:'',lineActiveCharacterId:'',
    lineHistoryLoaded:true,lineMessageNotificationTimer:null,lineGroupProfile:{title:'團練中'},
    LINE_CHARACTERS:[{id:'lead'}],lineDisplayNameFor:()=> '阿柴',
    lineRoomAppearance:key=>({title:key==='mayday-group'?'團練中':'夜貓子'}),
    roleKey:()=>scope,roleCheckScope:key=>assert.equal(key,scope),roleHistoryKey:id=>scope+'/'+id,
    roleCatalog:()=>({friends:{sea:{id:'sea',name:'海',remark:' 小海 '}},
      groups:{team:{id:'team',name:'原群名',members:['sea']}}}),
    linePushStoryId:()=>scope,lineStoryMemoryResetAt:()=>0,lineSocialTotalUnreadCount:()=>0,
    lineTotalCharacterUnreadCount:()=>direct.get('lead')||0,lineCharacterUnreadCount:id=>direct.get(id)||0,
    lineMarkCharacterChatRead:id=>direct.delete(id),lineAddCharacterUnread:(id,n)=>direct.set(id,(direct.get(id)||0)+n),
    lineNotifyReplyHidden:(...args)=>hidden.push(args),lineUpdateAppUnreadBadge(){},
    lineGroupAvatarStackHtml:()=>'',lineGroupAvatarHtml:()=>'',lineCharacterAvatarHtml:()=>'',roleAvatar:()=>'',
    lineEscape:s=>s.replaceAll('<','&lt;'),showToast:assert.fail,
    launchApp(id){env.activeApp=id},
    openLineGroupChat(){env.lineView='group-chat';env.renderLine()},
    openLineChat(id){env.lineView='chat';env.lineActiveCharacterId=id;env.renderLine()},
    renderLine(){env.lineReadCurrentReplyRoom()}
  };
  runInNewContext(code,env);
  return {env,store,hidden,post:env.lineNotifyReply,badge:env.lineAppUnreadCount,
    get banner(){return banner},advance(ms){
      const stop=now+ms;
      while(timer&&timer.at<=stop){
        const task=timer;timer=null;now=task.at;task.fn();
      }
      now=stop;
    },tap:async()=>{banner.click();await new Promise(r=>setImmediate(r))}};
}

test('delayed private, band and custom replies use the current contact or group title and tap opens that room',async()=>{
  for(const [room,name] of [['dm:lead','阿柴'],['band','團練中'],['role:sea','小海'],['role:team','夜貓子']]){
    const p=phone();
    p.post(room,['回家了嗎<test>','第二則']);
    assert.equal(p.env.activeApp,'notes');
    assert.equal(p.badge(),2);
    assert.equal(p.banner.dataset.replyRoom,room);
    assert.ok(p.banner.innerHTML.includes('<strong>'+name+'</strong>'));
    assert.ok(p.banner.innerHTML.includes('回家了嗎&lt;test>'));
    assert.equal(p.hidden.length,0);
    await p.tap();
    assert.equal(p.env.lineCurrentReplyRoom(),room);
    assert.equal(p.banner,null);
    assert.equal(p.badge(),0);
    p.post(room,['正在看這裡','不跳提醒']);
    assert.equal(p.badge(),0);
    assert.equal(p.banner,null);
  }
});

test('hidden replies only notify once and opening another story is ignored',async()=>{
  const p=phone();
  p.env.document.hidden=true;
  p.post('role:sea',['到家了','要不要宵夜']);
  assert.deepEqual(JSON.parse(JSON.stringify(p.hidden)),[['role:sea','小海',['到家了','要不要宵夜']]]);
  p.env.document.hidden=false;
  p.env.lineFlushPendingMessageNotifications();
  assert.equal(p.banner,null);
  await p.env.lineOpenReplyRoom('role:sea','stale');
  assert.equal(p.env.activeApp,'notes');
  assert.equal(p.badge(),2);
  await p.env.lineOpenReplyRoom('role:sea','one/A');
  assert.equal(p.badge(),0);
});

test('simultaneous replies queue, group counts survive reload only in the original player and story',async()=>{
  const p=phone();
  p.post('band',['未讀訊息']);
  p.advance(500);
  p.post('role:team',['未讀訊息','未讀訊息二']);
  assert.equal(p.banner.dataset.replyRoom,'band');
  p.advance(1100);
  assert.equal(p.banner.dataset.replyRoom,'role:team');
  assert.equal(p.badge(),3);
  assert.ok(!JSON.stringify([...p.store]).includes('未讀訊息'));
  assert.equal(phone('two/A',p.store).badge(),0);
  assert.equal(phone('one/B',p.store).badge(),0);
  const reload=phone('one/A',p.store);
  assert.equal(reload.badge(),3);
  await reload.env.lineOpenReplyRoom('role:team','one/A');
  assert.equal(reload.badge(),1);
  await reload.env.lineOpenReplyRoom('band','one/A');
  assert.equal(reload.badge(),0);
});

test('first to last in chat order with 1.6s spacing and a 5s final banner, preserving repeated text',()=>{
  const p=phone();
  p.post('band',['阿柴：走啦','小海：來了','小海：來了','阿柴：等妳喔']);
  assert.equal(p.badge(),4);
  p.advance(1599);assert.match(p.banner.innerHTML,/阿柴：走啦/);
  p.advance(1);assert.match(p.banner.innerHTML,/小海：來了/);
  const second=p.banner;
  p.advance(1600);assert.notEqual(p.banner,second);assert.match(p.banner.innerHTML,/小海：來了/);
  p.advance(1600);assert.match(p.banner.innerHTML,/阿柴：等妳喔/);
  p.advance(4999);assert.ok(p.banner);
  p.advance(1);assert.equal(p.banner,null);
  assert.equal(p.badge(),4);
});

test('tapping or entering a room cancels its remaining previews without clearing other rooms',async()=>{
  for(const manual of [false,true]){
    const p=phone();
    p.post('role:team',['第一句','第二句','第三句']);
    p.post('dm:lead',['別人的訊息']);
    if(manual){
      p.env.activeApp='line';p.env.lineView='role-chat';p.env.roleRoomId='team';p.env.renderLine();
      await new Promise(r=>setImmediate(r));
    }else await p.tap();
    assert.equal(p.badge(),1);
    assert.equal(p.banner.dataset.replyRoom,'dm:lead');
    p.advance(5000);
    assert.equal(p.banner,null);
    assert.equal(p.env.lineCurrentReplyRoom(),'role:team');
  }
});

test('one LINE banner per bubble across scheduled and ordinary messages, with no premature replacement',()=>{
  const p=phone();
  p.post('band',['群聊']);
  p.advance(300);
  p.env.lineShowCharacterMessageNotification('lead','私訊一',false,1);
  p.env.lineShowCharacterMessageNotification('lead','私訊二',false,1);
  p.advance(1299);
  assert.match(p.banner.innerHTML,/群聊/);
  assert.match(p.banner.innerHTML,/lineAlertBg/);
  assert.match(p.banner.innerHTML,/<small>現在<\/small>/);
  assert.doesNotMatch(p.banner.innerHTML,/chevron|私訊/);
  p.advance(1);assert.match(p.banner.innerHTML,/私訊一/);
  p.advance(1600);assert.match(p.banner.innerHTML,/私訊二/);
  p.advance(5000);assert.equal(p.banner,null);
  assert.equal(p.badge(),3);
});

test('swiping up dismisses only the current preview and cannot navigate or mark it read',async()=>{
  const p=phone();
  p.post('role:team',['第一句','第二句']);
  const first=p.banner;
  for(const [type,clientY] of [['pointerdown',90],['pointermove',75],['pointerup',55]]){
    first[type]({type,pointerId:7,button:0,clientY});
  }
  first.click();
  await new Promise(r=>setImmediate(r));
  assert.equal(p.env.activeApp,'notes');
  assert.match(p.banner.innerHTML,/第二句/);
  assert.equal(p.badge(),2);
  p.advance(5000);assert.equal(p.banner,null);
  assert.equal(p.badge(),2);
});

test('foreground social inbox snapshots share the slot without firing native notifications or reading the room',async()=>{
  const p=phone();
  p.post('band',['還在這裡']);
  const row={type:'group',id:'friends',title:'朋友<群>',lastSenderId:'b',members:[{id:'b',displayName:'貓'}],
    lastMessage:'宵夜',unreadCount:1,latestUnreadMessageId:'m1'};
  const update=()=>p.env.lineSocialApplyInboxSnapshot({},{conversations:[row]},{notifyIncoming:true});
  update();update();
  await new Promise(r=>setImmediate(r));
  assert.equal(p.banner.dataset.replyRoom,'band');
  p.advance(1600);
  assert.equal(p.banner.dataset.replyRoom,'social:friends');
  assert.match(p.banner.innerHTML,/朋友&lt;群>/);
  assert.match(p.banner.innerHTML,/貓：宵夜/);
  p.advance(1600);assert.equal(p.banner.dataset.shownAt,'1600');
  await p.tap();
  assert.equal(p.env.lineCurrentReplyRoom(),'social:friends');
  assert.equal(p.banner,null);
  assert.equal(p.badge(),1);
});

test('receive both bubbles from one service worker greeting while sending, without double counting or replay',async()=>{
  const p=phone(),chat={messages:[{content:'待傳送'}]};
  const data={pushId:'daily-1',characterId:'lead',storyId:'one/A'};
  const messages=['晚安','好夢'].map((content,i)=>({content,pushMessage:true,id:'push-daily-1-'+i}));
  Object.assign(p.env,{
    lineStore:{chats:{lead:chat}},lineFixedOwner:'one',rolePlayerScope:()=>'one',lineSending:true,
    linePushHistoryStorageId:()=>'lead',readLineHistory:async()=>({lastPushId:data.pushId,messages}),
    linePushApplyStoredRecord:(id,stored)=>chat.lastPushId=stored.lastPushId,
    lineOwnedRows:rows=>rows,lineMessagePreview:m=>m.content
  });
  p.env.lineAddCharacterUnread('lead',2);
  await p.env.linePushHandleIncoming(data);
  await p.env.linePushHandleIncoming(data);
  assert.equal(chat.messages.length,3);
  assert.match(p.banner.innerHTML,/晚安/);
  p.advance(1600);assert.match(p.banner.innerHTML,/好夢/);
  p.advance(1600);assert.equal(p.banner.dataset.shownAt,'1600');
  p.advance(3400);assert.equal(p.banner,null);
  assert.equal(p.badge(),2);
});

test('a scheduled push that interrupts an API call keeps one unread per message and no duplicate banner',async()=>{
  for(const systemShown of [true,false]){
    const p=phone(),chat={messages:[{role:'user',lineQueued:true,type:'text',id:'mine',content:'哈囉'}]};
    const data={pushId:'daily-2',characterId:'lead',storyId:'one/A',systemShown};
    const greeting={role:'assistant',pushMessage:true,proactiveMessage:true,id:'push-daily-2-0',content:'早安'};
    Object.assign(p.env,{
      lineStore:{chats:{lead:chat}},lineFixedOwner:'one',rolePlayerScope:()=>'one',lineSending:true,
      linePushHistoryStorageId:()=>'lead',readLineHistory:async()=>({lastPushId:data.pushId,messages:[greeting]}),
      linePushApplyStoredRecord:()=>p.env.lineAddCharacterUnread('lead',1),
      lineOwnedRows:rows=>rows,lineMessagePreview:m=>m.content,lineApiContent:m=>m.content,
      async sendLinePayload(){
        await p.env.linePushHandleIncoming(data);
        chat.messages.push({role:'assistant',content:'哈囉呀'});
      }
    });
    await p.env.lineFlushDirectText('lead','mine');
    assert.equal(p.badge(),2);
    if(!systemShown){
      assert.match(p.banner.innerHTML,/早安/);
      p.advance(1600);
    }
    assert.match(p.banner.innerHTML,/哈囉呀/);
    p.advance(5000);assert.equal(p.banner,null);
  }
});

test('a reply resumed after one system preview starts with bubble two, counts the whole reply once',()=>{
  const p=phone();
  p.env.lineAlreadyNotified=new Map([['dm:lead',1]]);
  p.post('dm:lead',['手機已顯示','遊戲第二句','遊戲第三句']);
  assert.match(p.banner.innerHTML,/遊戲第二句/);
  p.advance(1600);assert.match(p.banner.innerHTML,/遊戲第三句/);
  p.advance(5000);assert.equal(p.banner,null);
  assert.equal(p.badge(),3);
});
