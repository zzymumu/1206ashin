import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

import '../assets/line-worldbook.js';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('  function linePersonaKey(');
const end=html.indexOf('  // Each room owns',start);
assert(start>0&&end>start);

function device(store=new Map(),scope='player1/story1',books=new Map()){
  let restaged=0;
  const prefs=runInNewContext(html.slice(start,end)+
    'lineVoiceStore=fakeStore;({full:lineReadPersona,parse:lineVoiceEntries,combine:lineVoiceCombine,read:linePersonaFor,save:lineSavePersona,payload:linePersonaPayload})',{
    StoryPhone:{},crypto:globalThis.crypto,LineWorldBook:globalThis.LineWorldBook,
    async fakeStore(phone,method,id,style){
      if(method==='put'&&books.blocked)throw Error('quota');
      if(method==='put')books.set(id,style);
      else return books[method](id);
    },
    roleKey:()=>scope,roleCheckScope:k=>assert.equal(k,scope),
    roleCanonicalId:id=>id==='chen'?'ashin':id,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    lineRestageWindows(){restaged++}
  });
  return {...prefs,store,books,get restaged(){return restaged}};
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

test('short settings reach the correct contact unchanged and are still editable across reloads',async()=>{
  const d=device(),style='講短句，'.repeat(1999)+'尾端保留';
  assert.equal(style.length,8000);
  await d.save('ashin',{style,personality:'親切'});
  await d.save('sun',{style:'朋友'});
  assert.equal(d.read('ashin').style,style);
  assert.equal(device(d.store).read('chen').style,style);
  const {linePersonas}=await d.payload(['chen','chen','sea']);
  assert.deepEqual(Object.keys(linePersonas),['chen']);
  assert.equal(linePersonas.chen.style,style);
  assert.equal(d.read('sun').style,'朋友');
  for(const scope of ['player1/story2','player2/story1'])assert.equal(device(d.store,scope).read('chen').style,'');
  assert.equal(d.read('chen').personality,'親切');
  assert.equal(d.restaged,2);
  await d.save('chen',{style:'改成愛撒嬌',personality:'親切'});
  assert.equal((await d.payload(['chen'])).linePersonas.chen.style,'改成愛撒嬌');
  await d.save('chen',{style:'',personality:''});
  assert.equal((await d.payload(['chen'])).linePersonas,undefined);
  assert.equal(d.restaged,4);
});

test('full world books persist, select only visible conversation cues and follow edits and clears',async()=>{
  const d=device(),pad='今天也要好好說話。'.repeat(7400);
  const style='開頭'+pad+'【日光碼頭】叫我海豹船長。'+pad+'最後一段';
  await d.save('chen',{style,personality:'親切'});
  await d.save('sun',{style:'慢慢講'+style});
  const other=device(d.store,'player1/story2',d.books);
  assert.equal((await other.full('chen')).style,'');
  assert.equal((await device(d.store,'player2/story1',d.books).full('chen')).style,'');
  const reopened=device(d.store,undefined,d.books);
  assert.equal((await reopened.full('ashin')).style,style);
  assert.ok([...d.store.values()].every(v=>v.length<300));
  const transcript=[{speaker:'user',visibleTo:['chen'],text:'去日光碼頭散步好嗎'}];
  const {linePersonas:group}=await reopened.payload(['chen','sun'],transcript);
  assert.equal(group.chen.personality,'親切');
  assert.ok(group.chen.style.length<=8000);
  assert.match(group.chen.style,/^開頭.*海豹船長.*最後一段$/s);
  assert.doesNotMatch(group.sun.style,/海豹船長/);
  const revised=style.replace('海豹船長','船長大人');
  await d.save('chen',{style:revised});
  assert.match((await reopened.payload(['chen'],'日光碼頭')).linePersonas.chen.style,/船長大人/);
  assert.equal(d.books.size,2);
  await d.save('ashin',{style:''});
  assert.equal((await reopened.payload(['chen'])).linePersonas,undefined);
  assert.equal(d.books.size,1);
  assert.equal((await reopened.full('sun')).style,'慢慢講'+style);
});

test('failed or stale long writes keep the earlier revision and never restage a partial book',async()=>{
  const d=device(),style='溫柔'.repeat(5000);
  await d.save('chen',{style});
  d.books.blocked=true;
  await assert.rejects(d.save('chen',{style:style+'新'}),/原設定已保留/);
  d.books.blocked=false;
  await assert.rejects(d.save('chen',{style:style+'改'},()=>{throw Error('stale')}),/stale/);
  assert.equal(d.books.size,1);
  assert.equal((await d.full('chen')).style,style);
  assert.equal(d.restaged,1);
  d.books.clear();
  await assert.rejects(d.full('chen'),/無法讀取完整世界書/);
});

test('LINE world book preserves short styles and keeps both ends without breaking emoji', () => {
  const pick = globalThis.LineWorldBook.selectStyle;
  const exact = '🪐'.repeat(4000);
  assert.equal(pick(exact, '晚安'), exact);
  const book = '開頭！' + '👩‍🎤'.repeat(3200) + '最新修改';
  const text = pick(book, '');
  assert.ok(text.length <= 8000);
  assert.match(text, /^開頭！(?:👩‍🎤)+\n\n(?:👩‍🎤)+最新修改$/u);
});

test('LINE world book finds specific Chinese and English cues in long prose in book order', () => {
  const filler = '今天好嗎，你今天在做什麼？'.repeat(4000);
  const book = ['基本規則', filler, '【暮色碼頭】提到暮色碼頭就喊船長', filler,
    '【NorthWind】說一句風起了', filler, '新設定優先'].join('');
  const text = globalThis.LineWorldBook.selectStyle(book, '今天好嗎？NORTHWIND，你還記得暮色碼頭嗎？');
  assert.ok(text.length <= 8000);
  assert.match(text, /^基本規則.*喊船長.*風起了.*新設定優先$/s);
});

test('lengthy messages can retrieve a setting far from both ends',()=>{
  const words=Array.from({length:320},(_,i)=>String.fromCharCode(0x4e00+i)).join('');
  const padding='冷冷的天，還是帶一件外套。'.repeat(1500);
  const style=padding+'【山頂星光】用小狐狸當暱稱。'+padding;
  const part=globalThis.LineWorldBook.selectStyle(style,words+'我又看到山頂星光了');
  assert.match(part,/用小狐狸當暱稱/);
  assert.ok(part.length<=8000);
});

function readWordBytes(bytes,name='語氣.doc'){
  return globalThis.LineWorldBook.readWord({name,size:bytes.length,
    arrayBuffer:async()=>Uint8Array.from(bytes).buffer});
}

// CFB v3 with a directory, FAT and two 4096-byte streams. Word 97's
// piece table points to one compressed and one UTF-16LE run.
function word97({encrypted=false,cycle=false,badPiece=false}={}){
  const b=Buffer.alloc(19*512),end=0xfffffffe,none=0xffffffff;
  const u16=(at,n)=>b.writeUInt16LE(n,at),u32=(at,n)=>b.writeUInt32LE(n,at);
  b.write('d0cf11e0a1b11ae1',0,'hex');
  u16(24,0x3e);u16(26,3);u16(28,0xfffe);u16(30,9);u16(32,6);
  u32(44,1);u32(48,1);u32(56,4096);u32(60,end);u32(68,end);
  b.fill(0xff,80,1024); // first DIFAT entry is sector 0
  u32(512,0xfffffffd);u32(516,end);
  for(let i=2;i<18;i++)u32(512+4*i,i===9||i===17?end:i+1);
  if(cycle)u32(520,2);
  function entry(id,name,sector,left=none){
    const at=1024+128*id;
    b.write(name,at,'utf16le');u16(at+64,2*(name.length+1));
    b[at+66]=id?2:5;b[at+67]=id===2?0:1;
    u32(at+68,left);u32(at+72,none);u32(at+76,id?none:1);
    u32(at+116,sector);u32(at+120,id?4096:0);
  }
  entry(0,'Root Entry',end);entry(1,'WordDocument',2,2);entry(2,'1Table',10);
  const w=3*512,t=11*512+64,latin='Hello\r',zh='妳到家了嗎？\r',count=latin.length+zh.length;
  u16(w,0xa5ec);u16(w+2,0xc1);u16(w+6,0x409);u16(w+10,encrypted?0x13f4:0x12f4);
  u16(w+12,0xbf);u32(w+24,2048);u32(w+28,2048+latin.length+2*zh.length);
  u16(w+32,14);u16(w+62,22);u32(w+64,4096);u32(w+76,count);u16(w+152,93);
  u32(w+418,64);u32(w+422,33); // fcClx, lcbClx
  b[t]=2;u32(t+1,28);u32(t+9,latin.length);u32(t+13,count);
  u32(t+19,0x40000000+2*2048);u32(t+27,badPiece?4094:2048+latin.length);
  b.write(latin,w+2048,'latin1');b.write(zh,w+2048+latin.length,'utf16le');
  return b;
}

test('Word 97 preserves mixed single-byte and UTF-16 text in paragraph order',async()=>{
  assert.equal(await readWordBytes(word97()),'Hello\n妳到家了嗎？');
});

test('Word import rejects encrypted files, corrupt streams and invalid archives',async()=>{
  await assert.rejects(readWordBytes(word97({encrypted:true})),/密碼/);
  for(const b of [Buffer.from('renamed text'),word97({cycle:true}),word97({badPiece:true})]){
    await assert.rejects(readWordBytes(b),/Word/);
  }
  await assert.rejects(readWordBytes(Buffer.from('PK\x03\x04truncated'),'語氣.docx'),/Word/);
});

test('Word 97 reads a short 0Table from the root mini stream',async()=>{
  const b=word97(),end=0xfffffffe;
  function put(at,value){b.writeUInt32LE(value,at)}
  put(60,11);put(64,1); // one mini-FAT sector
  put(512+4*10,end);put(512+4*11,end);
  put(1024+116,10);put(1024+120,128);
  b.write('0Table',1024+256,'utf16le');
  put(1024+256+116,0);put(1024+256+120,97);
  put(12*512,1);put(12*512+4,end);
  b.writeUInt16LE(0x10f4,3*512+10);
  assert.equal(await readWordBytes(b),'Hello\n妳到家了嗎？');
});

test('Word picker keeps text formats and rejects excessive XML before inflating a DOCX',async()=>{
  const types=html.match(/data-voice-file accept="([^"]+)"/)[1].split(',');
  for(const ext of ['.doc','.docx','.json','.txt','.md'])assert.ok(types.includes(ext));
  assert.match(html,/assets\/line-worldbook\.js/);
  const name='word/document.xml',dir=30+name.length,end=dir+46+name.length;
  const zip=Buffer.alloc(end+22);
  zip.writeUInt32LE(0x04034b50,0);zip.writeUInt16LE(8,8);
  zip.writeUInt16LE(name.length,26);zip.write(name,30);
  zip.writeUInt32LE(0x02014b50,dir);zip.writeUInt16LE(8,dir+10);
  zip.writeUInt32LE(0x7fffffff,dir+24);
  zip.writeUInt16LE(name.length,dir+28);zip.write(name,dir+46);
  zip.writeUInt32LE(0x06054b50,end);
  zip.writeUInt16LE(1,end+8);zip.writeUInt16LE(1,end+10);
  zip.writeUInt32LE(end-dir,end+12);zip.writeUInt32LE(dir,end+16);
  await assert.rejects(readWordBytes(zip,'語氣.docx'),/正文太大/);
});
