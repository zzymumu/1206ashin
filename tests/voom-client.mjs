import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ash=page.includes('return memberId==="ashin"?"chen":memberId')?'chen':'ashin';
const source=page.slice(page.indexOf('  function voomPostVoice('),page.indexOf('async function appendLineVoomPrivateMessage('));
function setup(){
  const sent=[],picked=[];
  const fetch=async(url,options)=>{
    sent.push(JSON.parse(options.body));
    return Response.json({reply:'發出去了'});
  };
  const ctx={
    lineMaydayCharacterId:id=>id==='ashin'?ash:id,roleKey:()=>1,roleCheckScope(){},
    lineVoomAcceptedMemberIds:()=>['ashin','monster'],lineVoomPosts:[],lineAshinRelationshipStatus:'friends',
    lineStore:{chats:{},memories:[]},hydrateLineHistories(){},hydrateLineGroupHistory(){},
    appendLineVoomPrompt:(messages,prompt)=>messages.push({role:'user',content:prompt}),
    lineOwnsExperience:owner=>owner==='mine',lineOwnedRows:rows=>(rows||[]).filter(row=>row.roleOwner==='mine'),
    roleUniqueMessages:rows=>rows,lineExperience:()=> '這是私聊裡的秘密',normalizeLineMemories:()=>[],
    lineVoomContextForPrompt:()=>'',lineActiveStoryId:'story',
    lineApiRequestContext:async(...args)=>({profile:args.at(-1)}),
    linePersonaPayload:async(ids,query)=>{picked.push(query);return {linePersonas:{[ids[0]]:{style:'乾脆有力'}}}},
    lineStoryForReply:id=>({actor:id}),lineStorySettingsForApi:id=>({actor:id}),getLineDeviceDateTime:()=>({}),
    LINE_API_URL:'local',lineAiEndpoint:()=>'',lineAiHeaders:()=>({}),fetch,lineAiFetch:fetch,
    lineGroupMemberDisplayName:id=>id,cleanLineAssistantResponse:data=>data
  };
  const api=runInNewContext(source+'\n({send:requestLineVoomAI,repeats:voomRepeatsPost})',ctx);
  return {sent,picked,ctx,...api};
}

test('the public turn uses the current character id and persisted posts even with a cold feed',async()=>{
  const {send,sent,picked,repeats}=setup();
  const records=[
    {author:'ashin',text:'耳機找到了啦',roleOwner:'mine'},
    {author:'monster',text:'把弦裝錯了',roleOwner:'mine'},
    {author:'ashin',text:'別的玩家',roleOwner:'foreign'}
  ];
  await send('ashin','發一則動態',[],true,false,'',null,null,records);
  const [post]=sent;
  assert.equal(post.characterId,ash);
  assert.equal(post.storySettings.actor,ash);
  assert.equal(post.profile,ash);
  assert.deepEqual(post.linePersonas,{[ash]:{style:'乾脆有力'}});
  assert.deepEqual(post.voomTurn.recent,['耳機找到了啦']);
  assert.doesNotMatch(picked[0],/秘密/);
  assert.ok(repeats('今天耳機找到了耶！','ashin',records));
  assert.ok(!repeats('耳機又掉進洗衣機了','ashin',records));
  assert.ok(!repeats('別的玩家','ashin',records));
  await send('monster','回一則留言',[],false,false,'',{text:'今天吃麵',roleOwner:'mine'});
  assert.deepEqual(sent[1].linePersonas,{monster:{style:'乾脆有力'}});
  assert.match(picked[1],/今天吃麵/);
  await send('ashin','IG',[],true,true,'public');
  assert.equal(sent[2].linePersonas,undefined);
  assert.equal(sent[2].voomTurn,undefined);
});

test('a deleted or changed profile cannot silently fall back to an old voice',async()=>{
  const {ctx,send,sent}=setup();
  ctx.linePersonaPayload=async()=>{throw Error('角色設定已更新')};
  await assert.rejects(send('ashin','發一則動態',[],true),/設定已更新/);
  assert.equal(sent.length,0);
});
