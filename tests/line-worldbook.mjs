import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('  function linePersonaKey(');
const end=html.indexOf('  // Each room owns',start);
assert(start>0&&end>start);

function device(store=new Map(),scope='player1/story1'){
  let restaged=0;
  const prefs=runInNewContext(html.slice(start,end)+
    '({parse:lineVoiceEntries,combine:lineVoiceCombine,read:linePersonaFor,save:lineSavePersona,payload:linePersonaPayload})',{
    roleKey:()=>scope,roleCheckScope:k=>assert.equal(k,scope),
    roleCanonicalId:id=>id==='chen'?'ashin':id,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    lineRestageWindows(){restaged++}
  });
  return {...prefs,store,get restaged(){return restaged}};
}

test('world book accepts standard entries, exported character books and plain text, ignoring metadata and disabled rows',()=>{
  const d=device();
  const entries=[
    {name:'僅限本機顯示',key:['擁抱'],content:'  偶爾逗我  '},
    {content:'不啟用',disable:true},{content:'已停用',enabled:false},
    {text:'短句',enabled:true},{disabled:true,content:'略過'},
    {content:42},{content:'   '}
  ];
  for(const wrap of [{entries},{entries:{...entries}},entries,{character_book:{entries}},
    {data:{description:'其他人物資料',character_book:{entries}}},{worldbook:{entries}},{world_info:{entries}}]){
    const rows=d.parse(JSON.stringify(wrap),'語氣.JSON');
    assert.deepEqual(Array.from(rows,r=>r.text),['偶爾逗我','短句']);
    assert.equal(d.combine(' 笑點低 ',rows.map(r=>r.text).join('\n')),'笑點低\n\n偶爾逗我\n短句');
  }
  assert.equal(d.parse('\uFEFF [生氣時]\r\n要講短句','短句.txt')[0].text,'[生氣時]\n要講短句');
  assert.equal(d.parse('# 語氣\n以短句接話','風格.md')[0].text,'# 語氣\n以短句接話');
  assert.equal(d.store.size,0);
});

test('invalid or empty books do not change the current saved setting',()=>{
  const d=device();
  d.save('sea',{style:'原本語氣',personality:'溫柔'});
  for(const raw of ['','{','{}','[]','{"data":{"description":"角色背景"}}',
    '{"entries":[{"content":"秘密","disabled":true}]}','{"entries":"語氣"}']){
    assert.throws(()=>d.parse(raw,'匯入.json'));
  }
  assert.throws(()=>d.parse('純文\0字','讀不到.txt'));
  assert.equal(d.read('sea').style,'原本語氣');
  assert.equal(d.restaged,1);
});

test('all 8000 characters reach the correct contact and reload. Overflow cannot truncate or overwrite an earlier save',()=>{
  const d=device(),style='講短句，'.repeat(1999)+'尾端保留';
  assert.equal(style.length,8000);
  d.save('chen',{style,personality:'親切'});
  d.save('sun',{style:'朋友'});
  assert.equal(d.read('ashin').style,style);
  assert.equal(device(d.store).read('chen').style,style);
  assert.deepEqual(Object.keys(d.payload(['chen','chen','sea']).linePersonas),['chen']);
  assert.equal(d.payload(['chen']).linePersonas.chen.style,style);
  assert.equal(d.read('sun').style,'朋友');
  for(const scope of ['player1/story2','player2/story1'])assert.equal(device(d.store,scope).read('chen').style,'');
  assert.throws(()=>d.save('chen',{style:style+'！'}));
  assert.equal(d.read('chen').style,style);
  assert.equal(d.read('chen').personality,'親切');
  assert.equal(d.restaged,2);
  d.save('chen',{style:'改成愛撒嬌',personality:'親切'});
  assert.equal(d.payload(['chen']).linePersonas.chen.style,'改成愛撒嬌');
  d.save('chen',{style:'',personality:''});
  assert.equal(d.payload(['chen']).linePersonas,undefined);
  assert.equal(d.restaged,4);
});
