import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const multi=html.includes('data-phone="1206"');
function block(from,to){
  const start=html.indexOf('  '+from),end=html.indexOf('  '+to,start);
  assert.ok(start>=0&&end>start,from);
  return html.slice(start,end);
}
const source=[
  block('function normalizeLineVoomPost(', 'function lineVoomAcceptedMemberIds('),
  block('async function hydrateLineVoomPosts(', 'function revokeLineVoomObjectUrls('),
  block('function startLineVoomReply(', 'function lineVoomRecall('),
  block('async function lineVoomRecallPosts(', 'async function lineVoomContextForPrompt('),
  block('async function addLineVoomComment(', 'async function triggerLineVoomCommentReplies('),
  block('async function triggerLineVoomCommentReply(', 'function lineWalletPage('),
  '({normalizeLineVoomPost, hydrateLineVoomPosts,lineVoomRecallPosts,startLineVoomReply,addLineVoomComment,triggerLineVoomCommentReply})'
].join('\n');

function room(){
  const post={id:'post',author:'monster',roleOwner:'p',text:'轉角有咖啡店',createdAt:100,comments:[
    {id:'parent',author:'ashin',text:'靠窗坐嗎',time:105}
  ]};
  const toast=[],writes=[],jobs=[],calls=[];
  const ctx={
    owner:'p',reset:0,story:'main',activeApp:'line',lineView:'tabs',activeLineTab:'voom',navigator:{},
    lineVoomLoading:null,lineVoomContextLoaded:false,lineVoomLoaded:false,lineVoomReplyTarget:null,lineVoomPosts:[post],
    LINE_GROUP_MEMBERS:['monster','ashin','masa'].map(id=>({id,nickname:id})),
    lineVoomAcceptedMemberIds:()=>['monster','ashin','masa'],lineVoomProcessingCommentIds:new Set(),
    rolePlayerScope:()=>ctx.owner,lineOwnsExperience:(id,scope=ctx.owner)=>id===undefined||id===scope,
    lineStoryMemoryResetAt:()=>ctx.reset,roleCanonicalId:id=>id==='chen'?'ashin':id,
    lineOwnedRows:rows=>rows.filter(r=>ctx.lineOwnsExperience(r.roleOwner)&&r.createdAt>ctx.reset),
    voomAuthorScope:()=>[ctx.story,ctx.owner,ctx.reset].join('/'),
    lineGroupMemberDisplayName:id=>id,lineGroupMemberName:id=>id,lineCanonicalGroupMemberName:id=>id,
    triggerLineVoomReactions(){},triggerLineVoomCommentReplies:(p,m)=>jobs.push(m.id),renderLine(){},
    showToast:t=>toast.push(t),splitAssistantReply:x=>[x],
    readLineVoomPosts:async()=>[post],
    writeLineVoomPost:async p=>writes.push(JSON.parse(JSON.stringify(api.normalizeLineVoomPost(p)))),
    requestLineVoomAI:async(...args)=>{calls.push(args);return '那我帶書去'}
  };
  const api=runInNewContext(source,ctx);
  return {ctx,api,post,writes,toast,jobs,calls,
    begin:()=>api.startLineVoomReply('post','parent'),
    send:()=>api.addLineVoomComment('post',{querySelector:()=>({value:'幫你留位子'})})};
}

test('thread ownership survives comment submission, storage, reload and reply to the commenter',async()=>{
  const {api,ctx,begin,send,writes,calls}=room();
  begin();await send();
  const saved=writes[0].comments.at(-1);
  assert.equal(saved.roleOwner,'p');
  assert.equal(saved.parentId,'parent');
  assert.deepEqual(Object.keys(saved.replyStates),['ashin']);
  ctx.lineVoomPosts=[];ctx.readLineVoomPosts=async()=>writes;
  const [reloaded]=await api.lineVoomRecallPosts();
  await api.triggerLineVoomCommentReply(reloaded,saved,'monster');
  await api.triggerLineVoomCommentReply(reloaded,saved,'ashin');
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],'ashin');
  assert.match(calls[0][1],/玩家剛剛回覆的對象是ashin/);
  assert.equal(writes[1].comments.at(-1).parentId,saved.id);
});

test('a stale reply cannot be silently retargeted to the author or another account',async()=>{
  for(const mutate of [
    c=>c.post.comments.pop(), c=>c.post.comments[0].author='masa',
    c=>c.post.comments[0].recalled=true, c=>c.post.comments[0].roleOwner='q',
    c=>c.ctx.story='branch', c=>c.ctx.owner='q', c=>c.ctx.reset=104,
    c=>c.post.comments.push({...c.post.comments[0],author:'monster'})
  ]){
    const c=room();c.begin();mutate(c);await c.send();
    assert.equal(c.writes.length,0);
    assert.equal(c.jobs.length,0);
  }
});

test('deleted and foreign comments never reappear, and old author aliases retain their identity',()=>{
  const {api,ctx,post}=room();
  const row=extra=>({text:'不可見',author:'you',time:90,...extra});
  ctx.reset=80;
  const records=api.normalizeLineVoomPost({...post,author:'chen',comments:[
    {id:'a',time:90,text:'在這裡',author:'monster'}, {id:'b',time:95,text:'看見了',author:'chen'},
    row({time:3}),row({author:'unknown'}),row({deleted:true}),row({withdrawn:true}),row({unsent:true}),
    row({lineQueued:true}),row({roleOwner:'another'}),row({deliveryStatus:'failed'})
  ]});
  assert.equal(records.author,'ashin');
  assert.deepEqual(Array.from(records.comments,c=>c.author),['monster','ashin']);
  assert.equal(api.normalizeLineVoomPost({...post,author:'unknown'}),null);
  assert.equal(api.normalizeLineVoomPost({...post,deleted:true}),null);
  const old=api.normalizeLineVoomPost({...post,author:undefined,monsterInteractionState:'done',
    comments:[{id:'lead',time:100,author:'monster',text:'很早以前'}]});
  assert.equal(old.author,'you');
  assert.equal(old.comments[0].author,multi?'ashin':'monster');
});

test('the parent and the reply must remain valid until the response finishes',async()=>{
  for(const mutate of [c=>c.post.comments[0].author='masa',c=>c.post.comments[1].deleted=true,
     c=>c.ctx.owner='q', c=>c.post.comments[0].roleOwner='q', c=>c.post.comments.pop()]){
    const c=room();c.begin();await c.send();
    c.ctx.requestLineVoomAI=async()=>{mutate(c);return '不要送出'};
    await c.api.triggerLineVoomCommentReply(c.post,c.post.comments.at(-1),'ashin');
    assert.equal(c.writes.length,1);
    assert.ok(!c.post.comments.some(m=>m.text==='不要送出'));
  }
});

test('a temporary feed read failure can be retried from a DM and a story change drops the in-flight result',async()=>{
  const {post,ctx,api}=room();
  let attempts=0;
  ctx.lineVoomPosts=[];
  ctx.readLineVoomPosts=async()=>{if(++attempts===1)throw Error('忙碌中');return [post]};
  await api.hydrateLineVoomPosts();
  assert.equal(ctx.lineVoomLoaded,false);
  assert.equal(ctx.lineVoomLoading,null);
  assert.equal((await api.lineVoomRecallPosts())[0].comments[0].author,'ashin');
  assert.equal(attempts,2);
  ctx.lineVoomContextLoaded=false;
  ctx.readLineVoomPosts=async()=>{ctx.story='second';return [post]};
  assert.equal((await api.lineVoomRecallPosts()).length,0);
});

test('a missing parent cannot create an unsolicited reply, and long ids keep their exact target',async()=>{
  const {api,ctx,post}=room();
  const parent='comment-id-'.repeat(14);
  const reply={id:'mine',author:'you',text:'我選那一杯',time:110,parentId:parent,
    replyStates:{ashin:{state:'pending'},monster:{state:'pending'}}};
  const restored=api.normalizeLineVoomPost({...post,comments:[{...post.comments[0],id:parent},reply]});
  assert.equal(restored.comments[1].parentId,parent);
  assert.deepEqual(Object.keys(restored.comments[1].replyStates),['ashin']);
  const orphan=api.normalizeLineVoomPost({...post,comments:[reply]});
  assert.equal(orphan.comments[0].parentId,parent);
  assert.deepEqual(Object.keys(orphan.comments[0].replyStates),[]);
  ctx.lineVoomLoaded=true;
  ctx.lineVoomPosts=[{...post,deleted:true},{...post,roleOwner:'q'}];
  assert.equal((await api.lineVoomRecallPosts()).length,0);
});
