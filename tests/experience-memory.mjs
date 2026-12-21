// node --test tests/experience-memory.mjs. Exercise page code with local history
// and intercepted requests. No actual accounts, network calls or provider keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const multi=html.includes('data-phone="1206"'),app=multi?'1206ashin':'1128hbd';
const ash=multi?'chen':'ashin';
const part=(start,end)=>{
  const i=html.indexOf(start),j=html.indexOf(end,i);
  assert.ok(i>=0&&j>i,start);
  return html.slice(i,j);
};
const source=[
  readFileSync(new URL('../assets/date-story.js',import.meta.url),'utf8'),
  html.match(/  function lineMaydayCharacterId[^\n]+/)[0],
  part('  const roleCanonicalId=', '  const roleLegacyKey='),
  part(multi?'  function lineGroupRowsForMember(':'  function lineGroupPromptMessageText(',multi?'  function lineGroupChatRow(':'  async function sendLineGroupPayload('),
  part('  function dateBaseKey()', '  function renderDateApp()'),
  part('  async function sendDateTurn(', '  const DRAW_GAME_STORAGE_KEY'),
  part('  function normalizeLineMemories(', '  function lineTimelineToday('),
  part('  function normalizeLineVoomPost(', '  function lineVoomAcceptedMemberIds('),
  part('  function lineVoomThreadContext(', '  function lineVoomComposerHtml('),
  part('  function voomPostVoice(', '  async function triggerLineVoomMemberReaction('),
  part('  async function addLineVoomComment(', '  async function triggerLineVoomCommentReplies('),
  part('  async function triggerLineVoomCommentReply(', '  function lineWalletPage('),
  part('  async function lineReplyBandSnapshot(', '  async function lineReplyRoleSnapshot('),
  html.match(/  function lineBandPromptRows\([\s\S]+?\n  }/)[0],
  '({witness:lineWitnessContext,snapshot:lineReplyBandSnapshot,collect:lineExperience,groupInDM:buildLineGroupSharedContext,bandVoom:lineBandVoom,band:lineBandRecall,games:lineGameRecall,history:lineOwnedRows,key:dateStorageKey,private:buildLineCrossSurfaceMemoryContext,turn:sendDateTurn,update:saveDateRelationshipUpdates,payload:buildDateRelationshipMemoryPayload,social:requestLineVoomAI,voom:lineVoomContextForPrompt,normalize:normalizeLineVoomPost,comment:addLineVoomComment,reply:triggerLineVoomCommentReply,dm:appendLineVoomPrivateMessage,parse:parseLineVoomReaction,repeats:voomRepeatsPost})'
].join('\n');
function setup(guest=false){
  // 1128's StoryPhone wraps localStorage, 1206 additionally embeds the active story in date keys.
  const store=new Map(),deviceKey=k=>ctx.story+'/'+k;
  const localStorage={getItem:k=>store.get(deviceKey(k))??null,setItem:(k,v)=>store.set(deviceKey(k),v),removeItem:k=>store.delete(deviceKey(k))};
  const band=['monster','ashin','masa','stone','guanyou'].map(id=>({id,nickname:id,name:id}));
  const friends={extra:{id:'extra',name:'阿信'}};
  const groups={room:{id:'room',name:'練團小組',members:['monster','ashin','extra'],joinedAt:{ashin:30}}};
  const ctx={localStorage,window:{localStorage},roleGuestKey:app+'-guest',lineSocialSession:guest?null:{token:'test'},
    lineStorySaveBusy:false,lineActiveStoryId:'first',scope:guest?'guest:device':'player:p',rolePlayerScope:()=>ctx.scope,story:'first',reset:0,
    roleLegacyKey:()=>app+"-old-"+ctx.story,roleKey:()=>ctx.story+ctx.scope,roleCheckScope:k=>assert.equal(k,ctx.roleKey()),
    LINE_STORY_SAVE_APP:app,lineStorySaveCurrentStoryId:()=>ctx.story,lineStoryMemoryResetAt:()=>ctx.reset,
    lineStoryStorageKey:k=>k+'::story::'+ctx.story,
    LINE_GROUP_MEMBERS:band,LINE_CHARACTERS:band.map(p=>({...p,id:p.id==='ashin'?ash:p.id})),
    roleCatalog:()=>({friends,groups:ctx.scope==='player:p'&&ctx.story==='first'?groups:{}}),
    roleHistoryKey:id=>'room/'+ctx.scope+'/'+ctx.story+'/'+id,
    roleRead:(k,d)=>JSON.parse(localStorage.getItem(k)||JSON.stringify(d)),
    lineStore:{chats:{}},lineGroupMessages:[],dateScene:null,datePending:null,lineCallHistory:[],
    instagramMemory:id=>'IG-'+id,lineDisplayNameFor:id=>id,lineCanonicalCharacterNameFor:id=>id,
    activeApp:'date',dateNavState:{},renderDateApp(){},lineHistoryLoaded:true,
    lineApiRequestContext:async()=>({}),hydrateLineCallHistory:async()=>{},getLineDeviceDateTime:()=>({}),
    lineStorySettingsForApi:()=>({}),lineStoryForReply:()=>({}),lineChenMemoriesForPrompt:()=>[{text:'LONG-ASH'}],
    lineMonsterMemoriesForPrompt:()=>[{text:'LONG-MON'}],lineGroupMemoriesForPrompt:()=>[],
    requestDateCompletion:async body=>{ctx.dateBody=body;return {reply:'回覆'}},
    lineVoomAcceptedMemberIds:()=>['monster','ashin'],hydrateLineHistories:async()=>{},hydrateLineGroupHistory:async()=>{},
    buildLineApiHistory:rows=>rows,appendLineVoomPrompt:(rows,prompt)=>rows.push({role:'user',content:prompt}),
    LINE_MEMORY_CATEGORIES:[{id:'shared'}],lineAshinRelationshipStatus:'dating',lineActiveCharacterId:'',
    lineGroupMemberName:id=>id,lineCanonicalGroupMemberName:id=>id,
    lineVoomLoaded:true,lineVoomContextLoaded:true,lineVoomLoading:null,lineVoomPosts:[],
    voomAuthorScope:()=>ctx.roleKey(),lineVoomDateLabel:t=>String(t),lineVoomProcessingCommentIds:new Set(),
    writeLineVoomPost:async()=>{},writeLineHistory:async()=>{},saveLineMetadata(){},lineVoomReplyTarget:null,
    triggerLineVoomCommentReplies(){},renderLine(){},splitAssistantReply:x=>[x],
    LINE_API_URL:'offline',lineAiEndpoint:()=>'',lineAiHeaders:()=>({}),
    lineGroupMemberDisplayName:id=>id,cleanLineAssistantResponse:x=>x,showToast:msg=>assert.fail(msg)};
  ctx.lineAiFetch=ctx.fetch=async (url,opt)=>{ctx.socialBody=JSON.parse(opt.body);return Response.json({reply:'收到'})};
  const api=runInNewContext(source,ctx),roleOwner=ctx.scope,key=api.key();
  const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
  const say=(content,owner=roleOwner)=>({role:'user',time:96,content,roleOwner:owner});
  ctx.lineStore.chats[ash]={messages:[say('ASH-DM'),say('OTHER-ACCOUNT','player:q')]};
  ctx.lineStore.chats.monster={messages:[say('MON-DM')]};
  ctx.lineGroupMessages=[say('MAYDAY'),say('WRONG-GROUP','player:q')];
  const msg=(id,text,time,extra={})=>({speaker:'user',id,text,time,...extra});
  save(ctx.roleHistoryKey('room'),[msg('0','BEFORE-JOIN',10),msg('1','BOTH',40),msg('1','BOTH',40),
    msg('2','RESTRICTED',45,{visibleTo:['monster']}),msg('3','FAILED',55,{deliveryStatus:'failed'})]);
  const outing={key,roleOwner,ids:['monster',ash],place:'花蓮',archiveId:'H',endedAt:75,
    turns:[{role:'user',content:'花蓮看海'}],memoryNotes:['海邊撿石頭'],
    linePersonal:{[ash]:{feeling:'ASH-PRIVATE'},monster:{feeling:'MON-PRIVATE'}}};
  save(key+':history-v1',[outing,{...outing,archiveId:'S',ids:['stone'],place:'新竹',
    turns:[{role:'user',content:'STONE-DATE'}],linePersonal:{},memoryNotes:[]},
    {...outing,archiveId:'Q',roleOwner:'player:q',memoryNotes:['OTHER-ACCOUNT']}]);
  const note={id:'n',at:85,audience:'ashin|monster',by:'user',text:'買相機\n帶雨傘',checklist:true,checked:[0],
    comments:[{id:'c',by:'ashin',text:'下週去買底片',at:87},{id:'d',by:'extra',text:'FAKE',at:88}]};
  const folder={id:'f',owner:roleOwner,name:'器材清單',members:['ashin','monster'].map(id=>({id,name:id})),
    notes:[note,{...note,id:'stale',text:'OLD-ROSTER',audience:'ashin'}]};
  const journals=[folder,{...folder,id:'q',owner:'player:q',notes:[{...note,id:'n2',text:'OTHER-ACCOUNT'}]}];
  const flush=()=>save(app+'-shared-journal-v1::story::first',{v:1,folders:journals});flush();
  return {ctx,api,folder,flush,key,roleOwner,save,groups};
}
test('fixed and custom witnesses, aliases, event time, scoped DM and duplicates',()=>{
  const {ctx,api}=setup(),one=api.collect([ash],'花蓮',{direct:true});
  for(const word of ['ASH-DM','海邊撿石頭','ASH-PRIVATE','已完成 買相機','待辦 帶雨傘','下週去買底片','MAYDAY'])assert.ok(one.includes(word),word);
  assert.equal(one.match(/BOTH/g)?.length,1);
  assert.doesNotMatch(one,/MON-|OTHER-|WRONG-|RESTRICTED|BEFORE-JOIN|FAILED|FAKE|OLD-ROSTER|STONE-/);
  assert.match(api.private('monster',false,'花蓮'),/MON-PRIVATE/);
  assert.doesNotMatch(api.private('monster',false,'花蓮'),/ASH-PRIVATE|ASH-DM|STONE-DATE/);
  assert.match(api.collect(['extra'],'花蓮'),/BOTH/);
  assert.doesNotMatch(api.collect(['extra'],'花蓮'),/花蓮|相機|MAYDAY|RESTRICTED|ASH-/);
  assert.match(api.collect(['stone'],''),/STONE-DATE/);
  assert.doesNotMatch(api.collect(['stone'],''),/花蓮|相機|BOTH/);
  ctx.scope='player:q';
  assert.doesNotMatch(api.collect([ash],'花蓮',{direct:true}),/MAYDAY|ASH-DM|花蓮|買相機|BOTH/);
});
test('live folder edits, membership change, reset, story isolation and guest rollover',()=>{
  const {ctx,folder,api,flush}=setup();
  const notes=()=>api.collect(['ashin','monster'],'器材');
  assert.match(notes(),/底片/);
  assert.doesNotMatch(api.collect(['ashin'],'',{skipFolder:'f'}),/底片/);
  folder.members.push({id:'extra'});flush();assert.doesNotMatch(notes(),/底片/);
  folder.members.pop();folder.notes[0].comments=[];flush();assert.doesNotMatch(notes(),/底片/);
  folder.notes=[];flush();assert.doesNotMatch(notes(),/相機/);
  ctx.story='other';assert.doesNotMatch(notes(),/BOTH|花蓮/);
  ctx.story='first';ctx.reset=100;assert.equal(notes(),'');
  const guest=setup(true),key=guest.api.key();
  assert.equal(guest.api.history([{content:'legacy'}]).length,1);
  guest.ctx.scope='guest:next';assert.notEqual(guest.api.key(),key);
  assert.equal(guest.api.history([{content:'legacy'}]).length,0);
});
test('Mayday current audience and targeted place, room, notes and nonparticipant',()=>{
  const {api}=setup();
  const trip=api.band('還記得花蓮那次嗎',[]);
  assert.deepEqual([...trip.groupRecallSpeakers],['monster','ashin']);
  assert.match(trip.text,/海邊撿石頭/);assert.doesNotMatch(trip.text,/PRIVATE|DM|相機/);
  assert.doesNotMatch(api.band('花蓮',[{id:'masa'}]).text,/花蓮|海邊/);
  assert.match(api.band('練團小組說過什麼',[]).text,/BOTH/);
  assert.match(api.band('備忘錄的事',[{id:'ashin'}]).text,/帶雨傘/);
  assert.doesNotMatch(api.band('大家好',[{id:'ashin'}]).text,/雨傘|私人|海邊|BOTH/);
});
test('solo and shared game payloads keep the correct people and private turns apart',()=>{
  const {api}=setup();
  const shared=api.games([{id:'monster'},{id:'ashin'}],'','flight',900);
  assert.equal(shared.memberMemories,undefined);
  assert.deepEqual([...shared.sharedGameRecall.ids],['monster','ashin']);
  const {text}=shared.sharedGameRecall;
  assert.ok(text.length<=1400);
  for(const w of ['BOTH','MAYDAY','帶雨傘','花蓮'])assert.ok(text.includes(w),w);
  assert.doesNotMatch(text,/PRIVATE|DM|RESTRICTED|BEFORE-JOIN/);
  const solo=api.games([{id:'ashin'}],'','pixel-town',1500);
  assert.match(solo.memberMemories.ashin,/ASH-DM/);
});
test('real date request and relationship events use the exact earlier audience',async()=>{
  const {api,ctx,key,roleOwner}=setup();
  const scene=ids=>({ids,id:ids[0],key,roleOwner,place:'海邊',turns:[{role:'assistant',content:'到了'}]});
  for(const [ids,summary] of [[['monster',ash],'ONLY-PAIR'],[['monster',ash,'masa'],'THREE']]){
    api.update(scene(ids),{characters:[{characterId:ash,feeling:'SOLO-FEELING'}],
      dynamics:[{between:['monster',ash],event:summary,summary}],sceneSummary:summary});
  }
  const trio=JSON.stringify(api.payload(key,['monster',ash,'masa']));
  assert.match(trio,/THREE/);assert.doesNotMatch(trio,/ONLY-PAIR|SOLO-FEELING/);
  ctx.dateScene=scene(['monster',ash]);await api.turn(ctx.dateScene,'之前在花蓮');
  assert.equal(ctx.dateNavState.error,undefined);
  const pair=ctx.dateBody;
  assert.equal(pair.dateParticipantContext,'');
  assert.match(pair.sharedDateContext,/BOTH/);assert.match(pair.sharedDateContext,/買相機/);
  assert.doesNotMatch(JSON.stringify(pair),/PRIVATE|-DM|RESTRICTED|SOLO-FEELING|LONG-|OTHER-ACCOUNT/);
  ctx.dateScene=scene([ash]);await api.turn(ctx.dateScene,'之前在花蓮');
  assert.equal(ctx.dateNavState.error,undefined);
  const single=ctx.dateBody;
  assert.match(single.dateParticipantContext,/ASH-DM/);assert.match(single.dateParticipantContext,/BOTH/);
  assert.doesNotMatch(JSON.stringify(single),/MON-PRIVATE|MON-DM|OTHER-ACCOUNT/);
});
test('IG direct replies have personal history, public IG and unscoped public calls keep it out',async()=>{
  const {api,ctx}=setup();
  await api.social('ashin','花蓮',[],false,false,'dm');
  assert.match(ctx.socialBody.historyRecallContext,/花蓮/);
  assert.match(JSON.stringify(ctx.socialBody),/ASH-DM/);
  for(const mode of ['public','']){
    await api.social('ashin','公開',[],false,false,mode);
    assert.doesNotMatch(JSON.stringify(ctx.socialBody),/買相機|花蓮|BOTH|ASH-DM|OTHER-ACCOUNT|MAYDAY/);
  }
});
test('fixed LINE and Mayday histories are available immediately, with existing claims and resets respected',()=>{
  const {ctx,api,save}=setup();
  const text='去年我們一起去花蓮海邊玩';
  const old={role:'user',time:12,content:text};
  ctx.lineStore.chats[ash].messages.push(old,{...old,content:'另一個帳號的私訊',roleOwner:'player:q'});
  ctx.lineGroupMessages.push({...old,content:'五月天一起出門的日子'});
  const first=api.collect([ash],'',{direct:true});
  assert.match(first,/海邊玩/);assert.match(first,/一起出門的日子/);
  assert.doesNotMatch(first,/另一個帳號的私訊/);
  assert.equal(old.roleOwner,undefined);
  assert.doesNotMatch(api.collect(['monster'],'',{direct:true}),/海邊玩/);
  save('local-fixed-claims-v1/'+app+'/first/mayday',[{owner:'player:q',source:null,until:15}]);
  assert.doesNotMatch(api.collect([ash],'',{direct:true}),/一起出門的日子/);
  ctx.scope='player:q';
  assert.doesNotMatch(api.collect([ash],'',{direct:true}),/海邊玩/);
  assert.match(api.collect(['monster'],''),/一起出門的日子/);
  ctx.reset=100;
  assert.doesNotMatch(api.collect(['monster'],''),/一起出門的日子/);
});
test('untagged local journals are readable by the same phone owner while other accounts and nonmembers stay out',()=>{
  const {ctx,api,folder,save}=setup();
  delete folder.owner;
  save(app+'-shared-journal-v1::story::first',{v:1,legacyGuest:null,folders:[folder]});
  assert.match(api.collect([ash],''),/底片/);
  assert.doesNotMatch(api.collect(['stone'],''),/底片/);
  ctx.scope='player:q';assert.doesNotMatch(api.collect([ash],''),/底片/);
});

test('VOOM post, reaction, peer and reply use only this player and speaker, separate from the public transcript',async()=>{
  const {api,ctx,roleOwner}=setup();
  const post={id:'v1',roleOwner,author:'you',text:'花蓮',createdAt:10,comments:[]};
  ctx.lineStore.memories=[{roleOwner,category:'shared',text:'LEAD-ONLY',createdAt:24},
    {roleOwner:'player:q',category:'shared',text:'OTHER-ACCOUNT',createdAt:25}];
  ctx.lineStorySettingsForApi=ctx.lineStoryForReply=()=>({playerIdentity:'插畫家',currentPlot:'雨季'});
  for(const kind of ['post','reaction','peer','reply']){
    const peer=kind==='peer';
    await api.social('ashin','公開',[],kind==='post',peer,'',
      kind==='post'?null:{...post,author:peer?'monster':'you'},kind==='reply'?{text:'關於花蓮'}:null);
    const body=ctx.socialBody;
    assert.equal(body.voomTurn.kind,kind);
    assert.equal(body.voomTurn.characterId,ash);
    assert.equal(body.characterId,ash);
    assert.equal(body.storySettings.currentPlot,'雨季');
    if(!multi)assert.equal(body.ashinRelationshipStatus,'dating');
    for(const word of ['MAYDAY','ASH-DM','BOTH','買相機','花蓮'])assert.ok(body.voomTurn.recall.includes(word),word);
    assert.equal(body.voomTurn.recall.includes('LEAD-ONLY'),multi);
    assert.doesNotMatch(JSON.stringify(body),/MON-DM|MON-PRIVATE|BEFORE-JOIN|OTHER-ACCOUNT|WRONG-GROUP|RESTRICTED/);
    assert.doesNotMatch(JSON.stringify([body.messages,body.voomContext]),/ASH-DM|MAYDAY|買相機|BOTH/);
  }
  await api.social('monster','公開',[],false,false,'',post);
  assert.match(ctx.socialBody.voomTurn.recall,/MON-DM/);
  assert.equal(ctx.socialBody.voomTurn.recall.includes('LEAD-ONLY'),!multi);
  assert.doesNotMatch(JSON.stringify(ctx.socialBody),/ASH-DM|ASH-PRIVATE|OTHER-ACCOUNT/);
  assert.equal(ctx.socialBody.ashinRelationshipStatus,undefined);
  await assert.rejects(api.social('stone','公開',[],true),/好友/);
  await assert.rejects(api.social('ashin','公開',[],false,false,'',{...post,roleOwner:'player:q'}),/無法回覆/);
});

test('a fresh player reply on an old post keeps its author, target, parent and answer in LINE and the group after reload',async()=>{
  const {ctx,api,roleOwner}=setup();
  const parent={id:'target',author:'ashin',time:13,text:'要不要去看那班末班車'};
  const old={id:'old',author:'monster',roleOwner,text:'月台的風',createdAt:10,memberInteractions:{},comments:[parent]};
  ctx.lineVoomPosts=[old,...Array.from({length:28},(_,i)=>({id:'new'+i,roleOwner,author:'you',
    text:'今日無關的其他動態'.repeat(24)+i,createdAt:20+i,comments:[]}))];
  ctx.lineVoomReplyTarget={postId:'old',commentId:parent.id};
  const before=JSON.stringify(ctx.lineStore.chats);
  await api.comment('old',{querySelector:()=>({value:'我幫你留靠窗的位置'})});
  const mine=old.comments.at(-1);
  assert.equal(mine.parentId,'target');
  assert.equal(mine.author,'you');
  assert.deepEqual(Object.keys(mine.replyStates),['ashin']);
  assert.match(await api.voom('',ash),/我幫你留靠窗的位置/);
  await api.reply(old,mine,'ashin');
  assert.match(ctx.socialBody.messages.at(-1).content,/玩家剛剛回覆的對象是ashin/);
  assert.equal(old.comments.at(-1).parentId,mine.id);
  assert.equal(JSON.stringify(ctx.lineStore.chats),before);
  const saved=JSON.parse(JSON.stringify(ctx.lineVoomPosts));
  ctx.lineVoomPosts=[];ctx.lineVoomContextLoaded=false;ctx.lineVoomLoaded=false;
  ctx.readLineVoomPosts=async()=>saved;
  for(const viewer of [ash,'group']){
    const text=await api.voom('我剛回了什麼',viewer);
    assert.match(text,/monster發文.*月台的風/);
    assert.match(text,/ashin.*要不要去看那班末班車/);
    assert.match(text,/玩家（.*回覆 ashin）「我幫你留靠窗的位置」/);
    assert.match(text,/ashin（.*回覆 玩家）「收到」/);
    assert.equal(text.split('我幫你留靠窗的位置').length,2);
    assert.ok(text.length<=3200);
    assert.doesNotMatch(text,/ASH-DM|買相機|BOTH/);
  }
  assert.equal(await api.voom('月台','stone'),'');
  ctx.lineVoomPosts=ctx.lineVoomPosts.filter(p=>p.id!=='old');
  assert.doesNotMatch(await api.voom('靠窗',ash),/靠窗/);
});

test('older targeted replies are searchable beyond 80 comments, while reset, deleted and other-account events stay out',async()=>{
  const {ctx,api,roleOwner}=setup();
  const comments=[{id:'a',time:11,author:'monster',text:'這一顆呢'},
    {id:'b',time:12,author:'you',text:'就挑白色棒球',parentId:'a'},
    ...Array.from({length:110},(_,i)=>({id:'z'+i,author:'ashin',text:'其他留言'+i,time:20+i}))];
  const old=api.normalize({id:'p',roleOwner,createdAt:10,author:'ashin',text:'舊日球場',comments,memberInteractions:{}});
  assert.equal(old.roleOwner,roleOwner);
  assert.equal(old.comments.length,112);
  ctx.lineVoomPosts=[old,{id:'hidden',roleOwner:'player:q',createdAt:250,author:'you',text:'他人的紀錄',comments:[]},
    {id:'new',roleOwner,createdAt:240,author:'you',text:'新的相機',comments:[]},
    {id:'unseen',roleOwner,createdAt:235,author:'monster',text:'沒參與也沒回覆',comments:[],likedByYou:true}];
  const story=await api.voom('還記得白色棒球嗎',ash);
  assert.match(story,/monster.*這一顆呢[\s\S]*玩家（.*回覆 monster）「就挑白色棒球」/);
  assert.doesNotMatch(story,/他人的紀錄|沒參與也沒回覆/);
  assert.match(story,/新的相機/);
  assert.match(await api.voom('那篇VOOM','monster'),/沒參與也沒回覆/);
  ctx.reset=210;
  assert.doesNotMatch(await api.voom('白色棒球',ash),/棒球|他人的紀錄/);
  ctx.reset=0;ctx.scope='player:q';
  assert.doesNotMatch(await api.voom('相機',ash),/棒球|新的相機/);
});

test('the VOOM private message is saved once under the right owner and invalid mixed output stays private',async()=>{
  const {ctx,api,roleOwner}=setup();
  const raw='{"comment":"出門囉","privateMessage":"我再傳妳地址","replyToCommentId":"abc"}';
  const result=api.parse(raw);
  assert.equal(result.comment,'出門囉');
  assert.throws(()=>api.parse(raw.slice(0,-2)),/無法分辨/);
  for(let i=0;i<2;i++)await api.dm('ashin',result.privateMessage,'post-id');
  const rows=ctx.lineStore.chats[ash].messages.filter(m=>m.voomMessage);
  assert.equal(rows.length,1);
  assert.equal(rows[0].roleOwner,roleOwner);
  assert.equal(rows[0].content,'我再傳妳地址');
  assert.doesNotMatch(JSON.stringify(ctx.lineStore.chats.monster),/我再傳妳地址/);
});

test('post style learns only recurring sentence endings and previous public posts for this author',async()=>{
  const {ctx,api,roleOwner}=setup();
  const say=(content,time,fields={})=>({role:'assistant',content,time,roleOwner,...fields});
  ctx.lineStore.chats[ash].messages.push(say('出發啦',80),say('又來啦',81),
    say('晚安喔',82,{roleOwner:'player:q'}),say('早安喔',83,{roleOwner:'player:q'}),
    say('想睡耶',84,{deliveryStatus:'failed'}),say('好冷耶',85,{voomMessage:true}));
  const prior='找到上次找了半天的那張車票了';
  ctx.lineVoomPosts=[{id:'mine',author:'ashin',roleOwner,createdAt:73,text:prior},
    {id:'other',author:'monster',roleOwner,createdAt:109,text:'另一個人發的'},
    {id:'foreign',author:'ashin',roleOwner:'player:q',createdAt:91,text:'別的帳號'}];
  await api.social('ashin','發文',[],true);
  const turn=ctx.socialBody.voomTurn;
  assert.deepEqual(turn.tails,['啦']);
  assert.deepEqual(turn.recent,[prior]);
  assert.equal(api.repeats(prior+'！😆','ashin',ctx.lineVoomPosts),true);
  assert.equal(api.repeats(prior+'耶','ashin',ctx.lineVoomPosts),true);
  assert.equal(api.repeats('車票上原來是昨天的日期','ashin',ctx.lineVoomPosts),false);
  assert.equal(api.repeats(prior,'monster',ctx.lineVoomPosts),false);
});

test('VOOM → band → DM → solo and shared date → VOOM keeps the actual exchange and excludes strangers',async()=>{
  const {api,ctx,roleOwner,key}=setup();
  const post={id:'post',author:'monster',roleOwner,createdAt:120,text:'花蓮的火車',
    comments:[{id:'p',author:'ashin',time:121,text:'要哪個位置'},
      {id:'mine',author:'you',parentId:'p',time:122,text:'藍色車票留給你'},
      {id:'answer',author:'ashin',parentId:'mine',time:123,text:'我坐靠窗'}]};
  ctx.lineVoomPosts=[post,{...post,id:'intruder',roleOwner:'player:q',text:'OTHER-ACCOUNT'}];
  const band=api.band('剛剛VOOM的藍色車票',[]);
  const thread=await api.bandVoom('剛剛VOOM的藍色車票',[],band);
  assert.deepEqual([...band.groupRecallSpeakers],['monster','ashin']);
  assert.match(thread,/回覆 ashin.*藍色車票[\s\S]+回覆 玩家.*我坐靠窗/);
  assert.equal(await api.bandVoom('VOOM',[{id:'stone'}],{}),'');
  assert.equal(await api.bandVoom('大家好',[],{}),'');
  assert.match(await api.voom('蓝色车票',ash),/藍色車票/);
  const scene=ids=>({id:ids[0],ids,key,roleOwner,place:'花蓮',turns:[{role:'assistant',content:'月台上有點冷'}],createdAt:130});
  for(const ids of [[ash],['monster',ash],['monster','stone']]){
    ctx.dateScene=scene(ids);
    await api.turn(ctx.dateScene,'我们说过的蓝色车票呢');
    assert.equal(ctx.dateNavState.error,undefined);
    const {dateVoom,sharedDateContext,dateParticipantContext}=ctx.dateBody;
    if(ids.includes('stone'))assert.equal(dateVoom,undefined);
    else {
      assert.deepEqual([...dateVoom.ids],ids);
      assert.match(dateVoom.text,/花蓮的火車[\s\S]*哪個位置[\s\S]*藍色車票[\s\S]*我坐靠窗/);
      assert.doesNotMatch(dateVoom.text,/OTHER-ACCOUNT|PRIVATE|MAYDAY|-DM/);
    }
    if(ids.length>1){
      assert.equal(dateParticipantContext,'');
      assert.doesNotMatch(sharedDateContext,/PRIVATE|-DM/);
    }else assert.match(dateParticipantContext,/ASH-DM/);
  }
  ctx.lineVoomPosts=[];ctx.dateScene=scene([ash]);
  await api.turn(ctx.dateScene,'我收好剛才選的票');
  assert.equal(ctx.dateBody.dateVoom,undefined);
  await api.social('ashin','回覆',[],false,false,'',post);
  assert.match(ctx.socialBody.voomTurn.recall,/我收好剛才選的票/);
  assert.doesNotMatch(JSON.stringify(ctx.socialBody.messages),/我收好剛才選的票/);
  await api.social('monster','回覆',[],false,false,'',post);
  assert.doesNotMatch(ctx.socialBody.voomTurn.recall,/我收好剛才選的票/);
});

test('a cold start can read just the active story’s saved date, never a draft, private feeling or old account',async()=>{
  const {api,ctx,roleOwner,key,save}=setup();
  save(key,{id:ash,key,roleOwner,ids:[ash],place:'海生館',draft:'DRAFT',createdAt:190,
    unfinished:{paragraphs:[{text:'UNFINISHED'}]},turns:[{role:'assistant',content:'在水母旁邊替妳拍照'}]});
  const line=api.private(ash,false,'水母');
  assert.match(line,/進行中的約會[\s\S]*水母旁邊/);
  assert.doesNotMatch(line,/DRAFT|UNFINISHED/);
  assert.equal(ctx.dateScene,null);
  assert.doesNotMatch(api.private('monster',false,'水母'),/水母旁邊/);
  assert.doesNotMatch(api.private(ash,false,'水母',false),/水母旁邊/);
  await api.social('ashin','回覆',[],true);
  assert.match(ctx.socialBody.voomTurn.recall,/水母旁邊/);
  ctx.story='second';assert.doesNotMatch(api.private(ash,false,'水母'),/水母旁邊/);
  ctx.story='first';ctx.scope='player:q';assert.doesNotMatch(api.private(ash,false,'水母'),/水母旁邊/);
  ctx.scope=roleOwner;ctx.reset=195;assert.doesNotMatch(api.private(ash,false,'水母'),/水母旁邊/);
});

test('a matched band line outside the recent excerpt still reaches the DM with its answer, once',()=>{
  const {api,ctx,roleOwner}=setup();
  const row=(content,time,extras={})=>({role:'assistant',speakerId:'monster',roleOwner,time,content,...extras});
  ctx.lineGroupMessages=[row('藍色車票還在嗎',2,{role:'user'}),row('收在吉他的背袋裡',3),
    row('不該看到的車票',4,{visibleTo:['monster']}),row('別人的車票',5,{roleOwner:'player:q'}),
    row('失敗的車票',6,{deliveryStatus:'failed'}),
    ...Array.from({length:250},(_,i)=>row('練團結束'.repeat(18)+i,10+i))];
  const text=api.groupInDM('蓝色车票',ash);
  assert.match(text,/妳：藍色車票還在嗎\nmonster：收在吉他的背袋裡/);
  assert.equal(text.split('收在吉他的背袋裡').length,2);
  assert.match(text,/249$/);
  assert.ok(text.length<=(multi?4500:6000));
  assert.doesNotMatch(text,/不該看到|別人的|失敗的/);
});

test('old private answer is found on the right solo date and only by its witness in the band',async()=>{
  const {api,ctx,roleOwner,key}=setup();
  const msg=(content,time,role='user')=>({content,time,roleOwner,role});
  ctx.lineStore.chats[ash].messages=[msg('藍色車票放哪裡',101),msg('在白色外套口袋',102,'assistant'),
    ...Array.from({length:65},(_,i)=>msg('無關的近況'.repeat(40)+i,103+i))];
  const prompt='还记得蓝色车票吗';
  const scene=ids=>({key,roleOwner,id:ids[0],ids,place:'花蓮',createdAt:201,turns:[{role:'assistant',content:'風很大'}]});
  ctx.dateScene=scene([ash]);
  await api.turn(ctx.dateScene,prompt);
  assert.match(ctx.dateBody.dateParticipantContext,/妳：藍色車票放哪裡[\s\S]*白色外套口袋/);
  assert.ok(ctx.dateBody.dateParticipantContext.length<=9000);
  ctx.dateScene=scene([ash,'monster']);
  await api.turn(ctx.dateScene,prompt);
  assert.doesNotMatch(JSON.stringify(ctx.dateBody),/白色外套口袋/);
  const mention=[{id:'ashin'}];
  const targeted=api.band('@ashin 我們私聊講過的藍色車票',mention);
  assert.deepEqual([...targeted.groupRecallSpeakers],['ashin']);
  assert.match(targeted.privateRecall.text,/白色外套口袋/);
  assert.doesNotMatch(targeted.text,/白色外套口袋/);
  const implicit=api.band('我們私聊講過的藍色車票',[]);
  assert.deepEqual([...implicit.groupRecallSpeakers],['ashin']);
  assert.match(implicit.privateRecall.text,/白色外套口袋/);
  assert.doesNotMatch(implicit.text,/白色外套口袋/);
  for(const named of [[{id:'monster'}],[...mention,{id:'monster'}]]){
    assert.doesNotMatch(JSON.stringify(api.band('我們私聊講過的藍色車票',named)),/白色外套口袋/);
  }
  assert.doesNotMatch(JSON.stringify(api.band('嗨',mention)),/白色外套口袋/);
});

test('a reply to an older custom group topic follows its speaker into LINE and VOOM without leaking the next private row',async()=>{
  const {api,ctx,save,roleOwner}=setup();
  const row=(id,speaker,text,extra={})=>({id,speaker,text,time:100+id,...extra});
  save(ctx.roleHistoryKey('room'),[row(1,'user','紅色吉他放哪裡'),row(2,'monster','地下室第六排'),
    row(3,'monster','另外的密碼',{visibleTo:['monster']}),
    ...Array.from({length:85},(_,i)=>row(4+i,'extra','後來的對話'+i))]);
  assert.match(api.private(ash,false,'红色吉他'),/monster：地下室第六排/);
  await api.social('ashin','回覆',[],false,false,'',{id:'p',text:'红色吉他',roleOwner,comments:[]});
  assert.match(ctx.socialBody.voomTurn.recall,/地下室第六排/);
  assert.doesNotMatch(ctx.socialBody.voomTurn.recall,/另外的密碼/);
});

test('VOOM author can recognize a matching post before the player comments, and an account switch cancels a pending date turn',async()=>{
  const {api,ctx,roleOwner,key}=setup();
  ctx.lineVoomPosts=[{id:'own',author:'ashin',roleOwner,createdAt:130,text:'藍色紙飛機',comments:[]}];
  assert.match(await api.voom('蓝色紙飛機',ash),/藍色紙飛機/);
  assert.equal(await api.voom('蓝色紙飛機','monster'),'');
  ctx.lineVoomLoaded=false;ctx.lineVoomContextLoaded=false;
  ctx.readLineVoomPosts=async()=>{ctx.scope='player:q';return []};
  ctx.dateScene={key,roleOwner,ids:[ash],id:ash,place:'街角',turns:[]};
  await api.turn(ctx.dateScene,'那個紙飛機');
  assert.equal(ctx.dateBody,undefined);
});

test('the exact active outing and a long public post are searchable without overriding general band conversations',async()=>{
  const {api,ctx,key,roleOwner,save}=setup();
  save(key,{id:ash,ids:[ash],key,roleOwner,place:'唱片行',createdAt:201,
    turns:[{role:'assistant',content:'挑了一張爵士唱片'}],linePersonal:{[ash]:{feeling:'NEVER-PUBLIC'}}});
  const band=api.band('@ashin 這次唱片行約會',[{id:'ashin'}]);
  assert.deepEqual([...band.groupRecallSpeakers],['ashin']);
  assert.match(band.text,/挑了一張爵士唱片/);
  assert.doesNotMatch(band.text,/NEVER-PUBLIC|海邊撿石頭/);
  assert.doesNotMatch(api.band('這次唱片行約會',[{id:'monster'}]).text,/爵士唱片/);
  ctx.lineVoomPosts=[{id:'long',roleOwner,author:'you',text:'今天大家'+'逛了好久'.repeat(128)+'石階邊的橘貓',createdAt:119,comments:[]}];
  assert.match(await api.voom('橘猫',ash),/橘貓/);
  const general={};
  assert.equal(await api.bandVoom('今天大家好嗎',[],general),'');
  assert.equal(general.groupRecallSpeakers,undefined);
});

test('a recent generic acknowledgement cannot displace the named object or expose an unrelated exchange',()=>{
  const {api,ctx,roleOwner}=setup();
  ctx.lineStore.chats[ash].messages=['明天怕冷嗎','我幫妳留了紅色毛衣','那次約會在哪裡','我記得啊'].map((content,i)=>({
    role:i%2?'assistant':'user',roleOwner,content,time:201+i
  }));
  for(const query of ['@阿信 我們私聊說好的毛衣還記得嗎','@阿信 我们私聊说好的毛衣还记得吗']){
    const recall=api.band(query,[{id:'ashin'}]);
    assert.match(recall.privateRecall.text,/明天怕冷嗎[\s\S]*紅色毛衣/);
    assert.doesNotMatch(recall.privateRecall.text,/那次約會|我記得啊/);
  }
});

test('pinyin does not restrict the band to contacts whose VOOM contains an unrelated word',async()=>{
  const {api,ctx,roleOwner}=setup();
  ctx.lineVoomPosts=[{id:'post',author:'you',roleOwner,createdAt:120,text:'Ashin今天在吃sushi，shining star',comments:[]}];
  const all={};
  assert.equal(await api.bandVoom('wo mei shi a',[],all),'');
  assert.equal(all.groupRecallSpeakers,undefined);
  const matched={};
  assert.match(await api.bandVoom('上次的SUSHI',[],matched),/sushi/);
  assert.deepEqual([...matched.groupRecallSpeakers],['monster','ashin']);
});

test('a new room and a reconciliation keep the actual events, exclusively for this speaker',async()=>{
  const {ctx,api,roleOwner}=setup();
  const now=Date.now(),say=(content,role='user',extra={})=>({role,time:now-86400000,content,roleOwner,...extra});
  const rows=ctx.lineStore.chats[ash].messages=[say('我真的很生气！黑胶唱片是秘密')];
  ctx.lineGroupMessages=[{...say('我说的那件事呢'),time:now,lineQueued:true,id:'last'}];
  Object.assign(ctx,{lineApiRequestContext:async()=>({apiConfig:{provider:'deepseek'}}),linePersonaPayload:async()=>({}),
    lineActiveStoryId:'first',lineQuotedGroupContext:()=>'',lineVoomContextForPrompt:async()=>'',
    buildLineGroupApiHistory:(_d,rows)=>rows,lineStorySettingsForApi:()=>({}),lineStoryForReply:()=>({}),buildLineHistoryRecallContext:()=>''});
  const send=async()=>{
    const {groupPrivateRecall,...body}=await api.snapshot('last');
    assert.doesNotMatch(JSON.stringify(body),/黑胶|生气|唱片|MON-DM|ASH-DM|groupPrivateMoods/);
    if(groupPrivateRecall)assert.deepEqual([...body.groupRecallSpeakers],['ashin']);
    return groupPrivateRecall?.text;
  };
  assert.match(await send(),/黑胶唱片/);
  rows.push(say('對不起，是我錯了','assistant'),say('还没和好，先别理我'),say('我們和好了嗎？','assistant'));
  assert.match(await send(),/生气[\s\S]*對不起[\s\S]*还没和好[\s\S]*和好了嗎/);
  rows.push(say('我不生气了，和好啦'));
  assert.match(await send(),/黑胶唱片[\s\S]*和好啦/);
  ctx.reset=now-1;
  assert.equal(await send(),undefined);
  assert.doesNotMatch(html,/groupPrivateMoods:lineBandPrivateMoods/);
});
test('no age or 100-row cutoff, but an invalid message never becomes a memory',()=>{
  const {api,ctx,roleOwner}=setup(),now=Date.now()-864000000;
  const detect=(content,extra={})=>{
    ctx.lineStore.chats[ash].messages=[{time:now,role:'user',roleOwner,content,...extra}];
    return api.witness('ashin','那天的事',{room:'mayday'}).text;
  };
  for(const extra of [{roleOwner:'player:q'},{visibleTo:['monster']},{deliveryStatus:'failed'},{lineQueued:true},
    {deliveryStatus:'pending'},{deleted:true},{recalled:true},{withdrawn:true},{unsent:true},{purchaseNotice:true},{type:'call'}])
    assert.doesNotMatch(detect('我很生氣',extra),/我很生氣/);
  for(const text of ['跟老板吵架了','電影裡他說「別理我」','你最近还好吗？','上次我们吵架之后'])
    assert.ok(detect(text).includes(text));
  ctx.lineVoomAcceptedMemberIds=()=>['monster'];
  assert.doesNotMatch(detect('我很生气'),/我很生气/);
});
test('an old plan, its reply and later correction survive 700 turns and unrelated group chatter',()=>{
  const {api,ctx,roleOwner}=setup(),now=Date.now()-5*86400000;
  const rows=ctx.lineStore.chats[ash].messages=[];
  const add=(content,role='user')=>rows.push({roleOwner,role,time:now+rows.length*500,content});
  add('週三去看星空展');add('我在北門等妳','assistant');
  for(let i=0;i<702;i++)add('題外話'+i);
  add('改成週六下午');add('南門見','assistant');
  const prior=Array.from({length:20},(_,i)=>({roleOwner,role:'user',time:now+500000+i,content:'別的群話題'+i}));
  const packet=api.band('那个星空展呢',[],null,prior);
  assert.deepEqual([...packet.groupRecallSpeakers],['ashin']);
  assert.match(packet.privateRecall.text,/星空展[\s\S]*北門[\s\S]*週六下午[\s\S]*南門/);
  assert.doesNotMatch(packet.text,/星空展|北門|週六下午|南門/);
  assert.ok(packet.privateRecall.text.length<=1600);
});
test('direct names or a reply can carry one explicitly recalled exchange, not to another witness',()=>{
  const {api,ctx,roleOwner}=setup();
  ctx.LINE_GROUP_MEMBERS[1].nickname='阿信';
  const time=Date.now();
  ctx.lineStore.chats[ash].messages=[{roleOwner,role:'user',content:'約在河堤',time},{roleOwner,role:'assistant',content:'等橋邊的燈亮',time}];
  const q={role:'assistant',speakerId:'ashin'};
  for(const call of [api.band('阿信，我們私聊約在哪？',[]),api.band('剛才跟你說的還算數嗎？',[],q)]){
    assert.deepEqual([...call.groupRecallSpeakers],['ashin']);
    assert.match(call.privateRecall.text,/橋邊/);
    assert.doesNotMatch(call.text,/橋邊/);
  }
  for(const call of [api.band('你刚刚跟我说的呢',[{id:'masa'}]),api.band('阿信，我們私聊的',[],{...q,speakerId:'monster'}),api.band('吃饭了吗',[],{...q,speakerId:'masa'})])
    assert.doesNotMatch(JSON.stringify(call),/橋邊/);
});

test('a sudden change of room retains the reason, not just the mood, with no @ or shared words',async()=>{
  const {ctx,api,roleOwner}=setup();
  const now=Date.now();
  const say=(content,role='user',time=now,extra={})=>({role,time,content,roleOwner,...extra});
  const rows=ctx.lineStore.chats[ash].messages=[
    say('演出门票藏在柜子底下','user',now-3600000),
    say('本来和朋友说好在桥边碰头，她临时放我鸽子了','user',now-5000),
    say('是我忘了看手機','assistant',now-4000,{roleOwner:'player:q'}),
    say('讓妳白等了','assistant',now-3500),
    say('我等得脚都酸了','user',now-3000),
    say('先找地方坐一下','assistant',now-2500),
    say('嗯','user',now-2000),say('我陪妳','assistant',now-1000),
    say('已經撤回','assistant',now-500,{withdrawn:true})];
  ctx.lineStore.chats.monster.messages=[say('别人的秘密','user',now-35000),say('保密','assistant',now-34000)];
  ctx.lineGroupMessages=[{...say('以后谁约我都不去了！'),lineQueued:true,id:'last'}];
  Object.assign(ctx,{lineApiRequestContext:async()=>({apiConfig:{provider:'deepseek'}}),linePersonaPayload:async()=>({}),
    lineActiveStoryId:'first',lineQuotedGroupContext:()=>'',lineVoomContextForPrompt:async()=>'',
    buildLineGroupApiHistory:(_d,rows)=>rows,lineStorySettingsForApi:()=>({}),lineStoryForReply:()=>({}),buildLineHistoryRecallContext:()=>''});
  const {groupPrivateRecall,groupRecallSpeakers,...rest}=await api.snapshot('last');
  assert.deepEqual([...groupRecallSpeakers],['ashin']);
  assert.equal(groupPrivateRecall.kind,'continuity');
  assert.match(groupPrivateRecall.text,/放我鸽子[\s\S]*讓妳白等[\s\S]*脚都酸了[\s\S]*我陪妳/);
  assert.ok(groupPrivateRecall.text.length<=1600);
  assert.doesNotMatch(groupPrivateRecall.text,/柜子|别人的秘密|撤回|看手機/);
  assert.doesNotMatch(JSON.stringify(rest),/放我鸽子|别人的秘密|撤回|看手機/);
  const other=api.band('@monster 你说呢',[{id:'monster'}]);
  assert.doesNotMatch(JSON.stringify(other),/放我鸽子/);
  assert.equal(api.band('大家说说', [{id:'monster'},{id:'ashin'}]).privateRecall,undefined);
  assert.equal(api.band('换个话题',[],null,[say('好'),say('嗯'),say('拜')]).privateRecall,undefined);
  ctx.scope='player:s';
  assert.equal(api.band('怎么回事',[]).privateRecall,undefined);
  ctx.scope=roleOwner;
  ctx.reset=now;
  assert.equal(api.band('怎么回事',[]).privateRecall,undefined);
});

test('divorce stays a private discussion, including its cause and later correction, not a global status change',()=>{
  const {api,ctx,roleOwner}=setup(),now=Date.now();
  const rows=ctx.lineStore.chats[ash].messages=[];
  const say=(content,role='user')=>rows.push({role,time:now-60000+rows.length,roleOwner,content});
  say('我想了很多。'.repeat(40)+'我认真在考虑离婚，但还没决定。'+'我想冷静一下。'.repeat(40));
  say('我在聽，不會替妳決定。','assistant');
  for(let i=0;i<5;i++){say('让我想想'+i);say('好，我等妳'+i,'assistant')}
  say('还没决定，先缓两天');say('那就先緩兩天','assistant');
  const prior=[{roleOwner,role:'user',content:'真的烦',time:now-2000}];
  const call=api.band('我刚才是认真的',[],null,prior);
  assert.deepEqual([...call.groupRecallSpeakers],['ashin']);
  assert.match(call.privateRecall.text,/考虑离婚，但还没决定[\s\S]*先缓两天/);
  assert.doesNotMatch(call.text,/离婚|先缓两天/);
  assert.ok(call.privateRecall.text.length<=1600);
  const unrelated=api.band('@怪獸 你怎么看',[{id:'monster'}]);
  assert.doesNotMatch(JSON.stringify(unrelated),/离婚|先缓两天|不會替妳決定/);
  assert.deepEqual([...unrelated.groupRecallSpeakers],['monster']);
  rows.forEach(m=>m.time-=3600000);
  assert.equal(api.band('早安',[]).privateRecall,undefined);
  assert.match(api.band('还是刚才离婚的事',[]).privateRecall.text,/考虑离婚/);
  rows[0].recalled=true;
  assert.doesNotMatch(JSON.stringify(api.band('离婚的事',[])),/考虑离婚/);
});

test('a date, a private plan, a change in another group and its confirmation feed the next date in order',async()=>{
  const {ctx,api,roleOwner,key,save}=setup();
  const scene={id:ash,ids:[ash,'monster'],key,roleOwner,place:'市集',endedAt:101,archiveId:'weekend',
    turns:[{role:'user',content:'下周一起去陶藝課吧'},{role:'assistant',content:'約好在南門見面'}],
    linePersonal:{[ash]:{feeling:'期待捏茶壺'},monster:{feeling:'打算捏獅子'}}};
  save(key+':history-v1',[scene]);
  const say=(content,time,role='user')=>({role,content,time,roleOwner});
  ctx.lineStore.chats[ash].messages=[say('陶藝課訂週五下午',102),say('票我留著',103,'assistant')];
  save(ctx.roleHistoryKey('room'),[{text:'改成週六早上，東門集合',speaker:'user',time:104,roleOwner}]);
  const band=api.band('@ashin 市集那次約會，陶藝課還去嗎',[{id:'ashin'}]);
  assert.deepEqual([...band.groupRecallSpeakers],['ashin']);
  assert.match(band.privateRecall.text,/陶藝課[\s\S]*週五[\s\S]*週六/);
  assert.doesNotMatch(band.text,/週五|週六|捏茶壺|捏獅子/);
  assert.doesNotMatch(band.privateRecall.text,/捏獅子/);
  ctx.lineGroupMessages=[say('東門那邊這次封路，最後改到西門',105),{...say('西門收到',106,'assistant'),speakerId:'ashin'}];
  const direct=api.private(ash,false,'陶藝課');
  assert.match(direct,/市集[\s\S]*週六[\s\S]*西門/);
  assert.doesNotMatch(direct,/捏獅子/);
  const next={id:ash,ids:[ash],key,roleOwner,place:'工坊',createdAt:107,turns:[{role:'assistant',content:'到了'}]};
  ctx.dateScene=next;
  await api.turn(next,'陶藝課的集合地點呢');
  const memory=ctx.dateBody.dateParticipantContext;
  assert.match(memory,/市集[\s\S]*週五[\s\S]*週六[\s\S]*西門/);
  assert.doesNotMatch(memory,/捏獅子/);
  ctx.reset=109;
  assert.doesNotMatch(api.witness(ash,'陶藝課').text,/陶藝課|週六|西門|捏茶壺/);
});
test('an unreadable optional room cannot erase the remaining private and date history',()=>{
  const {api,ctx,roleOwner}=setup();
  ctx.localStorage.setItem(ctx.roleHistoryKey('room'),'{bad');
  ctx.lineStore.chats[ash].messages=[{time:100,roleOwner,role:'user',content:'剛買黑膠'}];
  assert.match(api.witness(ash,'黑膠').text,/花蓮[\s\S]*剛買黑膠/);
});

function publicThread(){
  const fixture=setup(),{ctx,roleOwner}=fixture;
  Object.assign(ctx.LINE_GROUP_MEMBERS[0],{name:'溫尚翊',nickname:'怪獸'});
  Object.assign(ctx.LINE_GROUP_MEMBERS[1],{name:'陳信宏',nickname:'阿信'});
  const first={id:'first',author:'monster',createdAt:117,roleOwner,text:'臺北散步',comments:[
    {id:'a',time:118,author:'ashin',text:'窗邊那桌呢'},
    {id:'p',time:119,author:'you',parentId:'a',text:'幫你留好了'},
    {id:'c',time:120,author:'monster',parentId:'p',text:'那我也去'}]};
  ctx.lineVoomPosts=[first];
  return {...fixture,first};
}
test('who I replied to is distinct from the post author and a later commenter, without a VOOM keyword',async()=>{
  const {api,ctx,roleOwner}=publicThread();
  ctx.lineStore.chats.monster.messages=[{role:'user',content:'我在想吃火鍋',time:121,roleOwner}];
  for(const q of ['我刚回复过谁呀','我剛回了誰','我回复谁了','我上次评论的是谁的动态呀']){
    const band=api.band(q,[]);
    const content=await api.bandVoom(q,[],band);
    assert.match(content,/玩家回覆阿信的留言[^。\n]*怪獸/);
    assert.match(content,/幫你留好了/);
    assert.doesNotMatch(content,/火鍋/);
    assert.equal(band.privateRecall,undefined);
    assert.deepEqual([...band.groupRecallSpeakers],['monster','ashin']);
  }
  const content=await api.voom('我在你那条动态下面回复了谁？','monster');
  assert.match(content,/玩家回覆阿信的留言[^。\n]*怪獸/);
  assert.match(content,/怪獸（.*回覆 玩家）「那我也去」/);
});
test('an earlier reply to a named person outranks newer comments and a mention in the wrong thread',async()=>{
  const {api,ctx,roleOwner}=publicThread();
  for(let i=0;i<28;i++)ctx.lineVoomPosts.unshift({id:'post'+i,roleOwner,author:'ashin',createdAt:200+i,text:'一個下午'+i,
    comments:[{id:'x',time:300+i,author:'monster',text:'要喝什麼'},
      {id:'y',parentId:'x',time:400+i,author:'you',text:'我跟阿信都喝茶'+i}]});
  for(const q of ['我给阿信回过什么','我在VOOM回覆陳信宏的那句','我回你什么来着']){
    const text=await api.voom(q,ash);
    assert.match(text.split('\n\n')[0],/玩家回覆阿信的留言[^。\n]*怪獸[\s\S]*幫你留好了/);
  }
  const now=await api.voom('我最后回了谁',ash);
  assert.match(now.split('\n\n')[0],/玩家回覆怪獸的留言[^。\n]*阿信[\s\S]*喝茶27/);
  const all=await api.voom('我在VOOM回过哪些人',ash);
  assert.match(all,/幫你留好了/);
  assert.match(all,/喝茶27/);
  assert.ok(all.length<=2850);
});
test('the actual parent, reply and acknowledgement survive a tight date budget and long posts',async()=>{
  const {api,ctx,first,roleOwner,key}=publicThread();
  first.text='今天'.repeat(399);
  first.comments[0].text='窗邊那桌呢'+'甲'.repeat(220);
  first.comments[1].text='幫你留好了'+'乙'.repeat(220);
  first.comments[2].text='那我也去'+'丙'.repeat(220);
  const small=await api.voom('刚才我回复了谁',ash,false,'',400,true);
  assert.ok(small.length<=400);
  assert.match(small,/玩家回覆阿信的留言[^。\n]*怪獸[\s\S]*幫你留好了/);
  const scene={id:ash,ids:[ash,'monster'],place:'咖啡店',key,roleOwner,createdAt:125,turns:[{role:'assistant',content:'有人進來'}]};
  ctx.dateScene=scene;
  await api.turn(scene,'我刚刚回了谁呀？');
  const text=ctx.dateBody.dateVoom.text;
  assert.match(text,/玩家回覆阿信的留言[^。\n]*怪獸[\s\S]*窗邊那桌呢[\s\S]*幫你留好了[\s\S]*那我也去/);
  assert.ok(text.length<=1550);
});
test('direct comments are on the post, self-comments and missing parents do not invent a recipient',async()=>{
  const {api,ctx,first}=publicThread();
  first.comments=[{id:'top',time:130,author:'you',text:'留位置給我'}];
  assert.match(await api.voom('我刚刚回复谁',ash),/玩家回覆怪獸的貼文/);
  first.comments[0].parentId='gone';
  const unknown=await api.voom('我回誰',ash);
  assert.match(unknown,/原留言已不存在/);
  assert.doesNotMatch(unknown,/玩家回覆怪獸/);
  first.comments.unshift({id:'gone',time:129,author:'ashin',roleOwner:'player:q',text:'秘密'});
  assert.doesNotMatch(await api.voom('我回誰',ash),/玩家回覆阿信|秘密/);
  first.author='you';delete first.comments[1].parentId;
  assert.doesNotMatch(await api.voom('我回了谁',ash),/玩家回覆(?:阿信|怪獸|玩家)/);
  ctx.lineVoomPosts=[];
  assert.equal(await api.voom('我回了谁',ash),'');
});

test('a private outing stays with the attendee, even after the player publicly answers that friend',async()=>{
  const {api,ctx,roleOwner,first,key,save}=publicThread();
  save(key+':history-v1',[{
    key,roleOwner,ids:[ash],archiveId:'quiet',place:'藍莓農場',endedAt:201,
    turns:[{role:'user',content:'買了兩盒果醬'},{role:'assistant',content:'在木橋邊合照'}],
    linePersonal:{[ash]:{feeling:'悄悄準備戒指'}}
  }]);
  const hidden=/藍莓農場|果醬|木橋|戒指/;
  assert.match(api.private(ash,false,'我上次跟谁约会了'),/藍莓農場/);
  assert.doesNotMatch(api.private('monster',false,'我上次跟谁约会了'),hidden);
  const addressed=api.band('@怪獸 我上次跟谁约会了',[{id:'monster'}]);
  assert.doesNotMatch(JSON.stringify(addressed),hidden);
  const routed=api.band('我上次跟谁约会了',[]);
  assert.deepEqual([...routed.groupRecallSpeakers],['ashin']);
  assert.doesNotMatch(routed.text,/悄悄準備戒指/);
  await api.social('monster','一般留言',[],false,false,'',first);
  assert.doesNotMatch(JSON.stringify(ctx.socialBody),hidden);
  assert.match(ctx.socialBody.voomTurn.recall,/MAYDAY/);
  assert.match(await api.voom('我回了谁','monster'),/玩家回覆阿信的留言/);
  // A disclosure supplies only the player's own words; it does not grant access to the replay.
  ctx.lineGroupMessages.push({role:'user',roleOwner,time:220,content:'我跟阿信一起出去約會了'});
  const informed=api.private('monster',false,'我和谁约会了');
  assert.match(informed,/我跟阿信一起出去約會了/);
  assert.doesNotMatch(informed,hidden);
  await api.social('monster','一般留言',[],false,false,'',first);
  assert.match(ctx.socialBody.voomTurn.recall,/我跟阿信一起出去約會了/);
  assert.doesNotMatch(JSON.stringify(ctx.socialBody),hidden);
  const date={id:'monster',ids:['monster'],key,roleOwner,place:'河邊',createdAt:230,turns:[]};
  ctx.dateScene=date;
  await api.turn(date,'我剛在動態回誰，還記得嗎');
  assert.match(ctx.dateBody.dateVoom.text,/玩家回覆阿信的留言/);
  assert.match(ctx.dateBody.dateParticipantContext,/我跟阿信一起出去約會了/);
  assert.doesNotMatch(JSON.stringify(ctx.dateBody),hidden);
});
test('everyone with feed access can recall who received a public reply, including a different comment on the same post',async()=>{
  const {api,ctx,first}=publicThread();
  const everyone=ctx.LINE_GROUP_MEMBERS.map(p=>p.id);
  ctx.lineVoomAcceptedMemberIds=()=>everyone;
  for(const id of everyone)assert.match(await api.voom('我回过谁',id),/玩家回覆阿信的留言/);
  const later={id:'follow',parentId:'c',author:'you',time:122,text:'那我剛才回過誰呀？'};
  first.comments.push(later);
  await api.social('monster','回覆我',[],false,false,'',first,later);
  assert.match(ctx.socialBody.voomContext,/玩家回覆阿信的留言[\s\S]*幫你留好了/);
  assert.doesNotMatch(ctx.socialBody.voomContext,/那我剛才回過誰/);
  ctx.lineVoomAcceptedMemberIds=()=>['monster'];
  assert.equal(await api.voom('我回过谁','stone'),'');
});
test('a list of recipients survives a short context and excludes mentions, likes and follow-up speakers',async()=>{
  const {api,ctx,roleOwner}=publicThread();
  const friends=ctx.LINE_GROUP_MEMBERS.map(p=>p.id);
  ctx.lineVoomAcceptedMemberIds=()=>friends;
  for(const [i,id] of ['stone','masa','monster'].entries())ctx.lineVoomPosts.push({
    id:'t'+i,author:id,roleOwner,createdAt:150+i,text:'新專輯'.repeat(200),
    comments:[{id:'z'+i,time:160+i,author:'you',text:'跟冠佑去買票'.repeat(40)}]
  });
  const short=await api.voom('我在VOOM回過哪些人',ash,false,'',405,true);
  assert.ok(short.length<=405);
  const roster=short.match(/玩家回覆過的對象：([^。]+)/)?.[1]||'';
  for(const name of ['怪獸','阿信','stone','masa'])assert.ok(roster.includes(name),name);
  assert.doesNotMatch(roster,/guanyou|冠佑/);
});
test('talking about returning home cannot consume the private group handoff',()=>{
  const {api,ctx,roleOwner}=publicThread();
  ctx.lineStore.chats[ash].messages=[{roleOwner,time:250,role:'user',content:'我还在生气'}];
  assert.match(api.band('我刚回了家，越想越气',[]).privateRecall.text,/还在生气/);
});

function bandChat(){
  const fixture=setup(),{ctx,roleOwner,save,key}=fixture;
  const lead=multi?'ashin':'monster',dm=multi?'chen':'monster',now=Date.now();
  for(const [i,name] of ['怪獸','阿信','瑪莎','石頭','冠佑'].entries())ctx.LINE_GROUP_MEMBERS[i].nickname=name;
  ctx.LINE_GROUP_MEMBERS[2].name='蔡昇晏';
  const row=(content,time,role='user',extra={})=>({content,time,role,roleOwner,...extra});
  save(key+':history-v1',[]);
  ctx.lineStore.chats={[dm]:{messages:[row('我想吃火鍋，那件藍色毛衣放哪裡',now-3000),row('在紫色行李箱裡',now-2000,'assistant')]}};
  ctx.lineVoomAcceptedMemberIds=()=>[lead];
  ctx.lineVoomPosts=[{id:'p',roleOwner,createdAt:now-1000,author:lead,text:'我想吃火鍋，老店有包廂',comments:[]}];
  const prior=[row('晚餐呢',now),row('還沒吃',now+1,'assistant',{speakerId:lead})];
  return {...fixture,lead,row,prior,now};
}

test('ordinary band chat stays open after a DM and after the lead speaks, even with overlapping DM and VOOM words',async()=>{
  const {ctx,api,prior,lead}=bandChat();
  for(const q of ['大家誰要吃宵夜','我想吃火鍋','我想喝奶茶','谁还醒着','你们在干嘛','有人嗎','我也是','真的嗎','剛剛下雨了','晚餐吃什麼','哈哈哈','我好餓\n誰要一起吃']){
    for(const history of [[],prior]){
      const recall=api.band(q,[],null,history);
      const voom=await api.bandVoom(q,[],recall);
      assert.equal(recall.groupRecallSpeakers,undefined,q);
      assert.equal(recall.privateRecall,undefined,q);
      assert.doesNotMatch(JSON.stringify({recall,voom}),/行李箱|包廂/);
    }
  }
  const dm=api.band('我們私聊說過的藍色毛衣呢',[],null,prior);
  assert.deepEqual([...dm.groupRecallSpeakers],[lead]);
  assert.match(dm.privateRecall.text,/行李箱/);
  assert.doesNotMatch(dm.text,/行李箱/);
  const post=api.band('剛剛的火鍋貼文',[],null,prior);
  assert.match(await api.bandVoom('剛剛的火鍋貼文',[],post),/包廂/);
  assert.deepEqual([...post.groupRecallSpeakers],[lead]);
  assert.equal(ctx.lineStore.chats[multi?'chen':'monster'].messages.length,2);
});

test('asking for company is an open invitation, asking who went on a past date keeps its witnesses',()=>{
  const {api,key,save,now,roleOwner,prior}=bandChat();
  save(key+':history-v1',[{key,roleOwner,ids:['stone'],place:'夜市',archiveId:'night',endedAt:now-300,
    turns:[{role:'assistant',content:'我們買了炸芋頭'}],memoryNotes:['買了炸芋頭']}]);
  for(const q of ['誰要跟我去吃飯','谁陪我去夜市','大家要不要一起去','有沒有人要陪我出去','誰要一起去']){
    const call=api.band(q,[],null,prior);
    assert.equal(call.groupRecallSpeakers,undefined,q);
    assert.doesNotMatch(JSON.stringify(call),/炸芋頭|行李箱/);
  }
  const trip=api.band('我上次跟誰去夜市約會',[],null,prior);
  assert.deepEqual([...trip.groupRecallSpeakers],['stone']);
  assert.match(trip.text,/炸芋頭/);
});

test('foreground delivery and delayed snapshots agree on participation, mentions and private follow-ups',async()=>{
  const {api,ctx,prior,row,lead,now}=bandChat();
  const leadName=multi?'阿信':'怪獸';
  const sent=[],alerts=[];
  const fetch=async(url,options)=>{
    sent.push(JSON.parse(options.body));
    return Response.json({groupMessages:[
      {speaker:'masa',text:'我也要吃'}, {speaker:'stone',text:'哪一家？'}, {speaker:lead,text:'我來訂位'}
    ]});
  };
  Object.assign(ctx,{
    lineGroupSending:false,lineGroupLoadedStoryId:ctx.lineActiveStoryId,linePushReady:false,
    lineApiRequestContext:async()=>({apiConfig:{provider:'deepseek'}}),linePersonaPayload:async()=>({}),
    lineChatFetch:fetch,lineAiFetch:fetch,lineQuotedGroupContext:()=>'',lineReplayResponse:()=>null,
    saveLineGroupHistory:async()=>true,hasPlayerApiSettings:()=>true,lineRefreshBand(){},lineGroupSetComposerBusy(){},
    lineGroupMember:id=>ctx.LINE_GROUP_MEMBERS.find(p=>p.id===id),lineMessagePreview:m=>m.content,
    buildLineHistoryRecallContext:()=>'',advanceLineStoryYear(){},lineAutoStickerForReply:()=>null,
    stripLineStickerEcho:s=>s,lineParseCommercePaymentMarker:text=>({text}),lineParseCommerceSearchMarkers:text=>({text,searches:[]}),
    lineCreateCommercePaymentMessage:()=>null,lineNotifyReply:(room,list)=>alerts.push([room,...list])
  });
  const send=runInNewContext((multi?part('  function lineGroupApiContent(','  function lineGroupSetComposerBusy('):'')+
    part('  async function sendLineGroupPayload(','  async function sendLineGroupMessage(')+'\nsendLineGroupPayload',ctx);
  const run=async(content,history=prior,replyTo=null)=>{
    const last=row(content,now+2,'user',{id:'tail',lineQueued:true,replyTo});
    ctx.lineGroupMessages=[...history,last];
    const background=await api.snapshot('tail');
    delete last.lineQueued;
    await send(last,{prior:history,text:content,prompt:content});
    assert.equal(sent.length,1);
    const foreground=sent.pop();
    assert.deepEqual(foreground,JSON.parse(JSON.stringify(background)));
    const visible=ctx.lineGroupMessages.slice(history.length+1);
    const [room,...notified]=alerts.pop();
    assert.equal(room,'band');
    assert.equal(notified.length,visible.length);
    assert.doesNotMatch(JSON.stringify([visible,notified]),/群聊接話|本輪艾特|行李箱|包廂/);
    return {body:foreground,speakers:visible.map(m=>m.speakerId),prompt:foreground.messages.at(-1).content};
  };
  const ordinary=await run('大家誰要吃宵夜');
  assert.deepEqual(ordinary.speakers,['masa','stone',lead]);
  assert.doesNotMatch(JSON.stringify(ordinary.body),/groupRecallSpeakers|groupPrivateRecall|行李箱|包廂/);
  assert.match(ordinary.prompt,/群聊接話[^\n]*瑪莎、石頭、冠佑/);
  assert.ok(!ordinary.prompt.split('【群聊接話】')[1].split('\n')[0].includes(leadName));
  const changed=await run('我想吃火鍋',[...prior,row('好',now+1,'assistant',{speakerId:'masa'})]);
  assert.ok(!changed.prompt.split('【群聊接話】')[1].split('\n')[0].includes('瑪莎'));
  for(const s of ['@瑪莎','＠玛莎','@蔡昇晏']){
    const mention=await run(s+' 要不要一起吃');
    assert.match(mention.prompt,/玩家本輪艾特.*瑪莎/);
    assert.doesNotMatch(mention.prompt,/群聊接話/);
    assert.doesNotMatch(JSON.stringify(mention.body),/行李箱/);
  }
  const quoted=await run('那大家誰要一起吃',prior,{role:'assistant',speakerId:lead});
  assert.deepEqual(quoted.speakers,['masa','stone',lead]);
  assert.doesNotMatch(JSON.stringify(quoted.body),/groupRecallSpeakers|groupPrivateRecall|行李箱/);
  assert.match(quoted.prompt,/群聊接話.*其他團員/);
  for(const quote of [null,{role:'assistant',speakerId:lead}]){
    const personal=await run('我們私聊講過的藍色毛衣',prior,quote);
    assert.deepEqual(personal.speakers,[lead]);
    assert.deepEqual(personal.body.groupRecallSpeakers,[lead]);
    assert.match(personal.body.groupPrivateRecall.text,/行李箱/);
    assert.doesNotMatch(personal.prompt,/群聊接話|行李箱/);
  }
});
