import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function section(from,to){
  const start=html.indexOf(from),end=html.indexOf(to,start+1);
  assert.ok(start>=0&&end>start,from);
  return html.slice(start,end);
}
const prepare=section('async function prepareLinePhoto(','function blobToDataUrl(');
const maxBytes=1_300_000;

// Mock the browser's encoder, including Safari's PNG fallback for unsupported WebP.
function camera(width,height,{webp=true,encode=()=>100000,bad=false}={}){
  const img={naturalWidth:width,naturalHeight:height,async decode(){
    assert.equal(this.src,'blob:source');
    if(bad)throw Error('decode failed');
  }};
  const attempts=[],revoked=[],draws=[];
  const ctx={
    drawImage(source,x,y,w,h){
      assert.equal(source,img);
      assert.deepEqual([x,y,w,h],[0,0,canvas.width,canvas.height]);
      draws.push([w,h]);
    },
    fillRect(){this.padded=this.fillStyle==='white'&&this.globalCompositeOperation==='destination-over'}
  };
  const canvas={
    getContext:()=>ctx,
    toDataURL:()=>webp?'data:image/webp;base64,AAAA':'data:image/png;base64,AAAA',
    toBlob(done,type,quality){
      const size=encode(type,quality,this.width,this.height);
      attempts.push({width:this.width,height:this.height,type,quality,size});
      done(size===null?null:{type,size});
    }
  };
  let original;
  const fn=runInNewContext('('+prepare+')',{
    URL:{createObjectURL(file){original=file;return 'blob:source'},revokeObjectURL(url){revoked.push(url)}},
    document:{createElement(tag){assert.equal(tag,'canvas');return canvas}}
  });
  return {img,ctx,canvas,attempts,revoked,draws,async send(file){
    const result=await fn(file,img);
    assert.equal(original,file);
    return result;
  }};
}

test('a high-density phone screenshot retains native dimensions and lossless text',async()=>{
  const c=camera(1290,2796,{encode:()=>maxBytes});
  const result=await c.send({type:'image/png',size:3500000});
  assert.equal(result.type,'image/png');
  assert.deepEqual(c.draws,[[1290,2796]]);
  assert.equal(c.attempts.length,1);
  assert.equal(c.img.src,'blob:source');
  assert.deepEqual(c.revoked,['blob:source']);
  assert.deepEqual([c.canvas.width,c.canvas.height],[0,0]);
});

test('large photos adapt quality and dimensions while staying under the chat upload limit',async()=>{
  const c=camera(8064,6048,{encode:(_type,q,w,h)=>Math.ceil(w*h*q/2)});
  const result=await c.send({type:'image/jpeg',size:11000000});
  assert.ok(c.attempts[0].size>maxBytes);
  assert.ok(c.draws.length>1);
  for(const [w,h] of c.draws){
    assert.ok(w<=2880&&w*h<4205000);
    assert.ok(Math.abs(w/h-4/3)<0.002);
  }
  assert.ok(result.size>0&&result.size<=maxBytes);
  assert.ok(4*Math.ceil(result.size/3)+('data:'+result.type+';base64,').length<1_800_000);
  assert.deepEqual(c.revoked,['blob:source']);
});

test('no upscaling, and oversized transparent PNGs can fall back to white-backed JPEG',async()=>{
  const small=camera(320,184);
  await small.send({type:'image/jpeg',size:32000});
  assert.deepEqual(small.draws,[[320,184]]);
  const c=camera(1600,1200,{webp:false,encode:type=>type==='image/png'?maxBytes+1:550000});
  const result=await c.send({type:'image/png',size:1400000});
  assert.equal(result.type,'image/jpeg');
  assert.ok(c.ctx.padded);
});

test('GIFs retain animation or fail clearly without flattening a frame',async()=>{
  const gif={type:'image/gif',size:maxBytes};
  const c=camera(480,320);
  assert.equal(await c.send(gif),gif);
  await assert.rejects(c.send({...gif,size:maxBytes+1}),/GIF/);
  assert.deepEqual(c.draws,[]);
  assert.equal(c.revoked.length,2);
});

test('decode and encode errors release resources and never return oversized files',async()=>{
  const broken=camera(0,0,{bad:true});
  await assert.rejects(broken.send({type:'image/png',size:5000}),/無法讀取/);
  assert.deepEqual(broken.revoked,['blob:source']);
  const c=camera(4500,3000,{encode:()=>maxBytes+1});
  await assert.rejects(c.send({type:'image/jpeg',size:4000000}),/太大/);
  assert.deepEqual(c.revoked,['blob:source']);
  assert.deepEqual([c.canvas.width,c.canvas.height],[0,0]);
  await assert.rejects(c.send({type:'image/png',size:12*1024*1024+1}),/12 MB/);
  await assert.rejects(c.send({type:'text/plain',size:1200}),/照片/);
  assert.equal(c.revoked.length,1);
});

test('a late encode cannot send twice, after cancellation or into a different chat',async()=>{
  const send=section('async function confirmLinePhotoSend(','async function handleLinePhotoFile(');
  for(const action of ['direct','group','cancel','switch']){
    const group=action==='group',sent=[];
    let finish,room='original';
    const ready=new Promise(resolve=>{finish=resolve});
    const preview={isConnected:true,querySelector:()=>({}),
      linePhoto:{target:group?'group':'direct',origin:room,ready}};
    const confirm=runInNewContext('('+send+')',{
      $:selector=>selector==='#linePhotoPreview'?preview:{value:' 附言 '},
      activeApp:'line',lineView:group?'group-chat':'chat',lineReplyKey:()=>room,
      closeLinePhotoPreview:()=>{preview.isConnected=false},
      sendLinePayload:m=>sent.push(['direct',m.content,m.imageData]),
      sendLineGroupPayload:m=>sent.push(['group',m.content,m.imageData])
    });
    const pending=[confirm(),confirm()];
    if(action==='cancel')preview.isConnected=false;
    if(action==='switch')room='other';
    const url='data:image/jpeg;base64,AAAA';
    finish(url);
    await Promise.all(pending);
    assert.deepEqual(sent,action==='direct'||group?[[action,'附言',url]]:[]);
  }
});

const {buildLineApiHistory,lineApiContent}=runInNewContext([
  section('function buildLineApiHistory(','function buildLineHistoryRecallContext('),
  section('function lineApiContent(','async function openLinePhotoPicker('),
  '({buildLineApiHistory,lineApiContent})'
].join('\n'),{
  isLineVoiceScaffoldMessage:()=>false,isLineInternalScaffoldMessage:()=>false,lineMessageContextSuffix:()=>''
});
const photo=(i,size)=>Object.freeze({role:'user',type:'image',content:'照片附言 '+i,
  imageData:'data:image/jpeg;base64,'+String(i).padStart(4,'0')+'A'.repeat(size)});
const parts=rows=>Array.from(rows).flatMap(m=>Array.isArray(m.content)?m.content:[{type:'text',text:m.content}]);
const urls=items=>items.filter(p=>p.type==='image_url').map(p=>p.image_url.url);

test('current upload reserves space before trimming older images, including on non-cache requests',()=>{
  const rows=Object.freeze([photo(1,1500000),Object.freeze({role:'assistant',content:'我有看到喔'}),photo(2,1500000),photo(3,1500000)]);
  const incoming=lineApiContent(photo(4,1500000));
  const original=JSON.stringify([rows,incoming]);
  for(const cache of [false,true]){
    const history=buildLineApiHistory(rows,600,90000,cache?incoming:undefined,true,incoming);
    const all=[...parts(history),...incoming];
    assert.deepEqual(urls(all).map(url=>url.split(',',2)[1].slice(0,4)),['0003','0004']);
    assert.ok(urls(all).join('').length<=3_600_000);
    const text=all.map(p=>p.text||'').join('');
    assert.match(text,/照片附言 1.*我有看到喔.*照片附言 2.*照片附言 3.*照片附言 4/s);
    assert.equal(JSON.stringify([rows,incoming]),original);
  }
});

test('the edition-specific image count also applies to a burst of small uploads',()=>{
  const limit=html.includes('LINE_CALL_CHARACTER_ID="chen"')?2:50;
  const rows=Object.freeze(Array.from({length:55},(_,i)=>photo(i,20)));
  const current=lineApiContent(photo(55,20));
  const result=buildLineApiHistory(rows,600,90000,current,true);
  assert.deepEqual(urls([...parts(result),...current]),[...rows,photo(55,20)].slice(-limit).map(r=>r.imageData));
  const followUp=buildLineApiHistory(rows,600,90000,'最後一張拍在哪裡？',true);
  assert.deepEqual(urls(parts(followUp)),rows.slice(-limit).map(r=>r.imageData));
  assert.equal(parts(followUp).filter(p=>p.text?.includes('照片附言')).length,55);
});
