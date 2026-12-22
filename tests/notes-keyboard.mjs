// Run with node --test tests/notes-keyboard.mjs. Use the phone's layout
// functions against synthetic WebKit measurements without a live account.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function source(file,from,to){
  const js=readFileSync(new URL('../assets/'+file,import.meta.url),'utf8');
  const a=js.indexOf(from),b=js.indexOf(to,a);
  assert.ok(a>=0&&b>a);
  return js.slice(a,b);
}
const layout=source('notes.js','  function sharedViewport(','  // Recheck after');
const reveal=source('notes-sharing.js','    function reveal(){','    function post(){');

function phone(installed=true){
  const values=new Map(),v={scale:1};
  const ctx={
    window:{visualViewport:v},
    document:{activeElement:{},documentElement:{classList:{contains:n=>installed&&n==='ios-home-launch'}}},
    alive:()=>true,one:s=>s==='.jn-commentbox',
    root:{style:{},contains:el=>!!el,getBoundingClientRect:()=>({top:62,bottom:852})},
    app:{classList:{toggle:(key,value)=>ctx.keyboard=value},
      getBoundingClientRect:()=>({top:0,bottom:852,width:393,height:852})},
    overlay:{classList:{contains:()=>false}},
    stage:{style:{getPropertyValue:k=>values.get(k),setProperty:(k,val)=>values.set(k,val)}},
    journal:{reveal:()=>ctx.calls++},calls:0
  };
  runInNewContext(layout,ctx);
  ctx.resize=(height,offsetTop)=>{
    Object.assign(v,{height,offsetTop});
    ctx.viewport();
    return [62+parseFloat(values.get('--jn-top')),852-parseFloat(values.get('--jn-bottom'))];
  };
  return ctx;
}

test('installed Notes does not reserve the keyboard above the thread too',()=>{
  const p=phone();
  assert.deepEqual(p.resize(480,335),[62,480]);
  assert.deepEqual(p.resize(480,372),[62,480]);
  assert.equal(p.calls,1,'same area lets the player scroll up');
  assert.deepEqual(p.resize(432,420),[62,432]);
  assert.equal(p.calls,2);
  assert.deepEqual(p.resize(175,305),[62,480]);
  assert.deepEqual(p.resize(852,0),[62,852]);
  assert.equal(p.keyboard,false);
  p.document.activeElement=null;
  assert.deepEqual(p.resize(480,335),[62,852]);
});

test('browser scrolling retains its real origin and clipped keyboard edge',()=>{
  const p=phone(false);
  assert.deepEqual(p.resize(480,116),[116,596]);
  assert.deepEqual(p.resize(480,0),[62,480]);
  p.window.visualViewport.scale=1.5;
  assert.deepEqual(p.resize(480,116),[62,852]);
});

test('ordinary comments follow the last row and replies keep their selected row stable',()=>{
  const input={},page={scrollTop:0,scrollHeight:1800,getBoundingClientRect:()=>({top:120,bottom:400,height:280})};
  let height=75;
  const row={getBoundingClientRect:()=>({top:800-page.scrollTop,bottom:800+height-page.scrollTop,height})};
  const ctx={page,input,document:{activeElement:input},quoted:null,
    thread:{querySelector:()=>row,querySelectorAll:()=>[{dataset:{k:'selected'},closest:()=>row}]},
    scrollEnd:()=>page.scrollTop=page.scrollHeight-280};
  runInNewContext(reveal,ctx);
  ctx.reveal();
  assert.equal(page.scrollTop,1520);
  ctx.quoted={id:'selected'};
  ctx.reveal();
  assert.equal(row.getBoundingClientRect().top,128);
  height=600;page.scrollTop=0;
  for(let i=0;i<4;i++){
    ctx.reveal();
    assert.equal(row.getBoundingClientRect().top,128);
  }
});
