import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const html=read('index.html'),profile=html.includes('data-phone="1206"');
const active=profile?'default':'main';
const source=read('assets/story-book.js');
const slice=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const settle=()=>new Promise(resolve=>setImmediate(resolve));

// Run the real UI handlers with a minimal host. Storage and navigation are isolated per test.
function fixture(view='tabs'){
  const events={},calls=[],docs={},input={focus(){}};
  const root={
    isConnected:true,children:[],contains:()=>true,setAttribute(){},removeAttribute(){},
    addEventListener(type,fn){events[type]=fn},
    insertAdjacentHTML(_,value){this.innerHTML+=value},
    querySelector(selector){return ({'.sb-docs':docs,'.sb-sheet input':input})[selector]||null}
  };
  const host={querySelector:()=>root};
  const current={id:active,name:'原本的故事',storySettings:{storyPeriod:'1997',currentStoryYear:1999}};
  const other={id:'other',name:'另一條線',branch:true,storySettings:{}};
  const ctx={
    AbortController,crypto,window:{},document:new EventTarget(),LINE_STORY_SAVE_IS_1206:profile,
    activeApp:'line',lineView:view,appWindow:{querySelector:selector=>selector==='.line-root'?host:root},lineActiveStoryId:active,
    lineStore:{storySettings:current.storySettings},lineStoryProfiles:[current,other],lineCurrentStory:()=>ctx.lineStoryProfiles[0],
    StoryPhone:{id:active,assertCurrent(){},enter(id,name,options){calls.push(['switch',name,options.backedUp])},alias(){}},
    lineLeadName:()=>profile?'陳信宏':'溫尚翊',showToast:message=>calls.push(['toast',message]),
    goHome(){},renderLine(){calls.push(['back',ctx.lineView]);ctx.window.StoryBook.close()},
    bookDocs:async id=>{calls.push(['docs',id]);return [{id:'a',name:'設定.txt',text:'old'}]},
    extractLineStoryDocumentText(){},bookOperation:fn=>fn(),bookRequireIdle(){},phoneJournals:null,
    readLineStorySaveSlots:async()=>[other],saveLineMetadata:()=>true,saveLineStoryProfiles:()=>true,
    scheduleLineProactiveMessages(){},scheduleLineIncomingCall(){},confirm:()=>false,moveLineUsage(){},
    lineStorySaveCollectSnapshot:async name=>({name,id:'sample'}),LINE_STORY_SAVE_APP:'test',
    bookWriteSlots:async rows=>calls.push(['write',...rows.map(row=>row.id)])
  };
  const defaults=profile?'':slice('  const LINE_STORY_RELATIONSHIPS=','  const PLAYER_API_STORAGE_KEY=')+
    slice('  function storyStartYear(','  function advanceLineStoryYear(');
  runInNewContext(source,ctx);
  runInNewContext(defaults+slice('  function bookConfig()','  function bookRequireIdle()')+
    slice('  function bookRecord(','  async function bookDocs(')+
    slice('  async function bookApply(','  async function bookWriteSlots(')+
    slice(profile?'  async function bookSnapshot(':'  function bookBranchProgress(','  async function bookRestore(')+
    slice('  function openLineStorySettings()','  function storyBookDocuments('),ctx);
  function emit(type,target){events[type]({target,stopPropagation(){},preventDefault(){}});return settle()}
  return {root,calls,docs,ctx,emit,click:(book,key='')=>emit('click',{closest:()=>({dataset:{book,key}})})};
}

test('the relationship selector shows names without scores or hints about future events',async()=>{
  const {ctx,root}=fixture();
  ctx.window.LineAffection={stage:()=>({start:20})};
  ctx.openLineStorySettings();await settle();
  const key=profile?'relationship.status':'relationship';
  const field=root.innerHTML.split('data-field="'+key+'"')[1]?.split('</label>')[0];
  assert.ok(field);
  assert.match(field,profile?/>初次認識<.*>交往中</:/>普通朋友<.*>戀愛中</);
  assert.doesNotMatch(root.innerHTML,/data-affection-hint|好感度|起始\s*\d+\s*分|主動告白|滿\s*100/);
});

test('LINE edits the active story, preserves its year and returns to the originating menu',async()=>{
  const {ctx,root,docs,calls,emit,click}=fixture('direct-menu');
  ctx.openLineStorySettings();await settle();
  assert.equal(ctx.lineView,'story-settings');
  assert.match(root.innerHTML,/人設與故事設定/);
  assert.match(root.innerHTML,/1997 年/);
  assert.match(docs.innerHTML,/設定.txt/);
  assert.doesNotMatch(root.innerHTML,/data-book="(tab|load|switch|new|save)"/);
  const persona=profile?'characterVersionNotes':'monsterPersona';
  assert.ok(root.innerHTML.includes('name="'+persona+'"'));
  await emit('input',{closest:()=>true});
  await click('cancel');
  assert.equal(ctx.lineView,'story-settings');
  const values={[persona]:'會記得帶傘',storyName:'原本的故事',storyPeriod:'1997'};
  await emit('submit',{elements:{namedItem:key=>({value:values[key]||''})}});
  const saved=profile?ctx.lineCurrentStory().storySettings:ctx.lineStore.storySettings;
  assert.equal(saved[persona],values[persona]);
  assert.equal(saved.currentStoryYear,1999);
  assert.ok(saved.bookEdits[persona]);
  assert.equal(ctx.window.StoryBook.forRequest(saved,profile)[persona],values[persona]);
  assert.equal(ctx.lineView,'direct-menu');
  assert.deepEqual(calls.slice(0,2),[['docs',active],['back','direct-menu']]);
  assert.deepEqual(ctx.lineStoryProfiles[1].storySettings,{});
});

test('Time Machine only has stories and saves, with name-only creation after backup',async()=>{
  const {ctx,root,calls,emit,click}=fixture();
  ctx.activeApp='story-book';
  ctx.openStoryBook();await settle();
  assert.match(root.innerHTML,/另一條線/);
  assert.match(root.innerHTML,/data-book="switch"/);
  assert.match(root.innerHTML,/data-book="save"/);
  assert.deepEqual([...root.innerHTML.matchAll(/data-book="tab" data-key="(\w+)"/g)].map(m=>m[1]).filter((v,i,a)=>a.indexOf(v)===i).sort(),['saves','stories']);
  assert.doesNotMatch(root.innerHTML,/編輯人設|人設與|data-book="edit"/);
  await click('new');
  assert.match(root.innerHTML,/data-create="branch"/);
  assert.doesNotMatch(root.innerHTML,/sb-editor/);
  await emit('submit',{dataset:{create:'branch'},elements:{name:{value:'第二段夏天'}}});
  assert.equal(calls[0][1],'before-new-'+active);
  assert.deepEqual(calls[1],['switch','第二段夏天',true]);
  if(profile)assert.equal(ctx.lineStoryProfiles.at(-1).storySettings.relationship.status,'初次認識');
});

test('the LINE home entry opens the same editor and can return without writing',async()=>{
  const markup=html.slice(html.lastIndexOf('  function lineHomePage(){'));
  assert.match(markup.slice(0,markup.indexOf('  function lineChatListPage()')),/data-line-action="open-story-settings"/);
  assert.match(slice('  function lineRoomPage()','  function lineRoomNavigate('),/data-line-action="open-story-settings"/);
  assert.match(html,/if\(name==="open-story-settings"\)\{openLineStorySettings\(\);return\}/);
  const {ctx,click,calls}=fixture();
  ctx.openLineStorySettings();await settle();
  await click('cancel');
  assert.equal(ctx.lineView,'tabs');
  assert.deepEqual(calls,[['docs',active],['back','tabs']]);
});

test('an unsuccessful backup cannot switch phones or insert a new profile',async()=>{
  const {ctx,calls,emit,click}=fixture();
  ctx.activeApp='story-book';
  ctx.bookWriteSlots=async()=>{throw Error('full')};
  ctx.openStoryBook();await settle();
  await click('new');
  await emit('submit',{dataset:{create:'branch'},elements:{name:{value:'新故事'}}});
  assert.equal(ctx.lineStoryProfiles.length,2);
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],'toast');
  assert.match(calls[0][1],/自動存檔失敗/);
});

test('manual saves and the automatic backup list stay in Time Machine',async()=>{
  const {ctx,root,calls,emit,click}=fixture();
  ctx.activeApp='story-book';
  ctx.openStoryBook();await settle();
  await click('save');
  assert.match(root.innerHTML,/data-create="save"/);
  await emit('submit',{dataset:{create:'save'},elements:{name:{value:'舊時光'}}});
  assert.deepEqual(calls[0],['write','sample']);
  assert.match(root.innerHTML,/手動存檔/);
  await click('filter','auto');
  assert.match(root.innerHTML,/還沒有自動備份/);
  assert.ok(!calls.some(([type])=>type==='switch'||type==='docs'));
});

test('a new story takes the current year and an older profile can still open without a year',async()=>{
  const {ctx,root,emit,click}=fixture();
  const old=ctx.lineCurrentStory().storySettings;
  delete old.storyPeriod;delete old.currentStoryYear;
  ctx.openLineStorySettings();await settle();
  assert.match(root.innerHTML,/id="sb-editor"/);
  assert.match(root.innerHTML,/value="2026" selected/);
  await click('cancel');
  let blank;
  ctx.window.StoryBook.yearLimit=()=>2027;
  ctx.bookWriteSlots=async rows=>{blank=rows.at(-1).storySettings};
  ctx.activeApp='story-book';
  ctx.openStoryBook();await settle();
  await click('new');
  await emit('submit',{dataset:{create:'branch'},elements:{name:{value:'新年'}}});
  const settings=profile?ctx.lineStoryProfiles.at(-1).storySettings:blank;
  assert.equal(settings.storyPeriod,'2027');
  assert.equal(settings.currentStoryYear,2027);
  assert.equal(old.currentStoryYear,undefined);
});
