// Exercise the actual LINE client functions offline with in-memory story and group data.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const chen=html.includes('data-phone="1206"');
const lead=chen?'chen':'monster';
const members=['monster','ashin','stone','masa','guanyou'].map(id=>({id,nickname:id}));
function source(name){
  const start=html.search(new RegExp('^  (?:async )?function '+name+'\\(','m'));
  assert.ok(start>=0,name);
  const line=html.indexOf('\n',start);
  const end=html[line-1]==='}'?line:html.indexOf('\n  }',line)+4;
  assert.ok(end>start,name);
  return html.slice(start,end);
}
const common=['lineApiRequestContext','lineSettingsForChat','linePlayerDisplayName','lineMaydayCharacterId'];
const specific=chen?['lineMaydayIsContact','addLineMaydayFriend']:['lineGroupMember','lineGroupMemberName',
  'lineGroupFriendState','sendLineGroupFriendRequest','lineGroupPromptMessageText','roleVisible',
  'lineGroupRowsForMember','buildLineGroupSharedContext','lineOwnedRows','lineOwnsExperience'];
const code=[...common,...specific].map(source).join('\n');
function client(settings={},storyId='default',docs=[]){
  const noop=()=>{};
  const ctx={
    StoryPhone:{assertCurrent:noop},loadPlayerApiSettings:()=>({apiKey:'offline',model:'test'}),
    hydrateLineStoryDocuments:noop,lineStoryDocuments:docs,getLineStoryDocuments:async()=>docs,
    storyBookDocuments:rows=>rows,lineActiveStoryId:storyId,lineStoryProfiles:[{id:storyId,storySettings:settings}],
    lineStore:{storySettings:settings,displayName:'海風'},lineSocialProfile:null,LINE_GROUP_MEMBERS:members,
    getLineDeviceDateTime:()=>({date:'2026-11-28',time:'16:27',timeZone:'Asia/Taipei'}),showToast:noop
  };
  runInNewContext(code,ctx);
  ctx.request=id=>chen?ctx.lineApiRequestContext(storyId,id):ctx.lineApiRequestContext(id);
  return ctx;
}

test('band contacts only use a non-placeholder LINE nickname if this story has no player name',async()=>{
  const settings=chen?{playerIdentity:{name:'小雨'}}:{playerName:'小雨'};
  const named=client(settings), guest=client();
  for(const id of ['group','stone','masa','guanyou',chen?'monster':'ashin']){
    assert.equal((await named.request(id)).lineNickname,undefined,id);
    assert.equal((await guest.request(id)).lineNickname,'海風',id);
  }
  guest.lineSocialProfile={displayName:'  阿藍  '};
  assert.equal((await guest.request('stone')).lineNickname,'阿藍');
  for(const id of [lead,'role','custom',undefined,...(chen?['ashin']:[])]){
    const body=await guest.request(id);
    assert.equal(body.lineNickname,undefined);
    assert.equal(body.lineOriginalStory,undefined);
  }
  guest.lineSocialProfile=null;
  guest.lineStore.displayName='玩家';
  assert.equal((await guest.request('stone')).lineNickname,undefined);
});

test('a custom LINE room receives the current device time on each request',async()=>{
  const c=client();
  assert.deepEqual((await c.request('role')).currentTime,c.getLineDeviceDateTime());
  c.getLineDeviceDateTime=()=>({date:'2026-11-29',time:'01:35',timeZone:'Asia/Taipei'});
  assert.deepEqual((await c.request('role')).currentTime,c.getLineDeviceDateTime());
});

if(chen){
  test('original relationship is scoped to the untouched original story without active documents',async()=>{
    for(const id of ['group','monster']){
      assert.equal((await client().request(id)).lineOriginalStory,true);
      assert.equal((await client({},'alternate').request(id)).lineOriginalStory,undefined);
      assert.equal((await client({relationship:{status:''}}).request(id)).lineOriginalStory,undefined);
      assert.equal((await client({},'default',[{text:'另一個故事'}]).request(id)).lineOriginalStory,undefined);
    }
  });
  test('adding a member opens their own DM and never duplicates an existing contact',()=>{
    const c=client(), opened=[];
    Object.assign(c,{lineMaydayContacts:[],saveLineMaydayContacts:()=>true,
      lineGroupMemberDisplayName:id=>id,openLineChat:id=>opened.push(id)});
    for(const id of ['monster','monster','ashin','unknown'])c.addLineMaydayFriend(id);
    assert.deepEqual(c.lineMaydayContacts,['monster']);
    assert.deepEqual(opened,['monster','monster','chen']);
  });
}else{
  test('invitations include only delivered group lines the invited member could see in this account',async()=>{
    const c=client(), requests=[];
    const noop=()=>{};
    const line=(content,extra={})=>({role:'user',roleOwner:'player:this',content,...extra});
    Object.assign(c,{
      lineGroupMessages:[line('大家好'),line('一起彈琴',{visibleTo:['stone']}),
        line('鼓棒',{visibleTo:['guanyou']}),line('草稿',{deliveryStatus:'pending'}),
        line('別人的話',{roleOwner:'player:other'})],
      roleCanonicalId:id=>id,rolePlayerScope:()=>'player:this',lineFirstPlayer:'player:this',lineOriginalGuest:'',
      lineStoryMemoryResetAt:()=>0,roleRead:()=>[],lineFixedClaimKey:noop,
      lineRecallMatcher:noop,lineRecallSnippet:s=>s,lineRecallDialogue:rows=>rows.join('\n'),
      lineGroupFriendStates:{},lineGroupFriendRequestSendingId:'',hasPlayerApiSettings:()=>true,
      saveLineMetadata:noop,renderLine:noop,activeApp:'line',linePersonaPayload:noop,
      lineExperience:noop,getLineDeviceDateTime:noop,lineStorySettingsForApi:()=>c.lineStore.storySettings,
      LINE_API_URL:'https://example.test/chat',fetch:async(_,init)=>{
        requests.push(JSON.parse(init.body));
        return {ok:true,json:async()=>({friendRequest:{accepted:true,text:'好呀'}})};
      }
    });
    for(const id of ['stone','guanyou','stone'])await c.sendLineGroupFriendRequest(id);
    assert.equal(requests.length,2);
    assert.deepEqual(requests.map(r=>r.friendRequest.memberId),['stone','guanyou']);
    assert.deepEqual(requests.map(r=>r.groupContext),['妳：大家好\n妳：一起彈琴','妳：大家好\n妳：鼓棒']);
    for(const r of requests){
      assert.equal(r.lineNickname,'海風');
      assert.deepEqual(r.memories,[]);
      assert.equal(c.lineGroupFriendStates[r.friendRequest.memberId].status,'accepted');
    }
  });
}
