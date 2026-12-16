// Run the real pointer handlers over a fixed phone grid with a controllable clock.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const src=readFileSync(new URL('../assets/home-screen.js',import.meta.url),'utf8');
const project=readFileSync(new URL('../index.html',import.meta.url),'utf8').includes('data-phone="1206"')?'1206':'1128';
function section(start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i+1);
  assert.ok(i>=0&&j>i,start);return src.slice(i,j);
}
const handlers=[
  section('  const span=', '  const esc='),
  section('  const storageKey=', '  const hasWeather='),
  section('    const byId=', '    const itemName='),
  section('    let board=restore(', '    const nameOf='),
  section('    function setEdit(', '    function goBack('),
  section('    function click(e)', '    home.addEventListener("contextmenu"'),
  'paint();state=()=>({board,page,edit,swallow,dragging:!!drag});reload=()=>restore(read(project),ids,dockIds,project);'
].join('\n');
const box=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
function center(slot){
  return slot<0?[45+90*(-slot-1),700]:[45+90*(slot%4),100+90*Math.floor(slot%24/4)];
}
function phone(t,layout){
  t.mock.timers.enable({apis:['setTimeout']});
  const ids=['line','music','notes','maps','phone'],dockIds=['phone'],listeners={},memory=new Map(),actions=[];
  if(layout)memory.set(project+':phone-desktop:v1',JSON.stringify(layout));
  const classes=()=>{const set=new Set();return {add:k=>set.add(k),remove:k=>set.delete(k),contains:k=>set.has(k),toggle:(k,on)=>on?set.add(k):set.delete(k)}};
  const noop=()=>{},grid={getBoundingClientRect:()=>box(0,70,360,540)},nodes=new Map();
  const home={getBoundingClientRect:()=>box(0,0,360,800),classList:classes(),setPointerCapture:noop,append:noop,
    addEventListener:(name,fn)=>{listeners[name]=fn}};
  const ui={
    project,ids,dockIds,home,crypto,setTimeout,clearTimeout,
    localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},
    visible:()=>true,art:new Map(),tap:noop,closePanel:noop,closeFolder:noop,drawFolder:noop,toast:assert.fail,
    env:{open:k=>actions.push('open '+k)},menu:k=>actions.push('menu '+k),
    mergeHint:{textContent:''},guide:{style:{},hidden:true},dock:{getBoundingClientRect:()=>box(0,660,360,80)},
    track:{style:{},children:[{firstElementChild:grid},{firstElementChild:grid}]},
    many:q=>Array.from(nodes.values()).filter(c=>q==='.hd-cell'||c.classList.contains(q.slice(1))),
    one:(q,cell)=>cell?.icon,
    paint(){
      nodes.clear();
      for(const it of ui.items()){
        const [x,y]=center(it.at),classList=classes();
        const cell={classList,dataset:{key:it.id},getBoundingClientRect:()=>box(x-45,y-30,90,90),
          closest:q=>(q==='.hd-cell'||(q==='#dock'&&it.at<0))?cell:null,
          cloneNode:()=>({classList:classes(),style:{},querySelectorAll:()=>[],remove:noop})};
        if(it.kind!=='widget')cell.icon={offsetWidth:60,offsetHeight:60,getBoundingClientRect(){
          const d=classList.contains('hd-merge')?48:60;return box(x-d/2,y-d/2,d,d);
        }};
        nodes.set(it.id,cell);
      }
    }
  };
  runInNewContext('items=()=>{nPages=edit?2:1;return board.items};function slide(n){page=clamp(n,0,nPages-1)}\n'+handlers,ui);
  let source;
  function send(type,[clientX,clientY],target=source){
    listeners[type]({type,clientX,clientY,target,isPrimary:true,isTrusted:true,pointerId:4,
      pointerType:'touch',button:0,detail:1,preventDefault:noop,stopImmediatePropagation:noop});
  }
  const down=(key='line')=>{source=nodes.get(key);send('pointerdown',center(at(key)))};
  const at=k=>ui.state().board.items.find(i=>i.id===k)?.at;
  const tick=ms=>t.mock.timers.tick(ms);
  const move=(s,dx=0)=>{const [x,y]=center(s);send('pointermove',[x+dx,y])};
  return {ui,home,at,tick,actions,nodes,down,move,send,
    hold(key){down(key);tick(370)},up(s){send('pointerup',center(s))},
    saved:()=>structuredClone(ui.reload()).items,
    hint:()=>ui.mergeHint.textContent};
}
test('tap and swipe remain independent of a long press and its shortcut menu',t=>{
  const d=phone(t);
  d.down();d.up(8);d.send('click',center(8));d.tick(900);
  assert.deepEqual(d.actions,['open line']);
  d.down('notes');d.move(8);d.up(8);d.tick(900);
  assert.equal(d.ui.state().edit,false);assert.equal(d.at('notes'),10);
  d.hold();assert.ok(d.nodes.get('line').classList.contains('hd-grab'));
  assert.deepEqual(d.actions,['open line']);d.up(8);d.send('click',center(8));
  assert.deepEqual(d.actions,['open line','menu line']);
});
test('dropping over a filled slot before the hint inserts and saves, even after a little finger drift',t=>{
  const d=phone(t);
  d.down();d.move(8,9);d.tick(370);d.move(10);d.tick(599);
  assert.equal(d.hint(),'');assert.equal(d.ui.guide.hidden,false);d.up(10);
  assert.equal(d.at('line'),10);assert.equal(d.at('music'),8);assert.equal(d.at('notes'),9);
  d.send('click',center(10));d.tick(900);
  assert.equal(d.hint(),'');assert.deepEqual(d.actions,[]);assert.equal(d.saved().find(i=>i.id==='line').at,10);
  assert.equal(d.ui.state().edit,true);
  d.down('line');d.move(9);d.up(9);assert.equal(d.at('line'),9);
});
test('stationary hover creates one folder only on release, then another pause can add to it',t=>{
  const d=phone(t);
  d.hold();d.move(9,21);d.tick(600);
  assert.equal(d.hint(),'放開建立資料夾');assert.equal(d.ui.guide.hidden,true);
  assert.equal(d.at('music'),9);assert.equal(d.at('line'),8);
  d.send('pointerup',[156,280]);
  assert.equal(d.hint(),'');
  assert.deepEqual(d.saved().find(i=>i.kind==='folder').children,['music','line']);
  d.down('notes');d.move(9);d.tick(620);assert.equal(d.hint(),'放開加入資料夾');d.up(9);
  assert.deepEqual(d.saved().find(i=>i.kind==='folder').children,['music','line','notes']);
});
test('motion, changing targets and leaving the center disarm a folder',t=>{
  const d=phone(t);
  d.hold();d.move(9,-16);d.tick(480);d.move(9,12);d.tick(400);assert.equal(d.hint(),'');
  d.move(10);d.tick(380);assert.equal(d.hint(),'');d.tick(220);assert.ok(d.hint());
  d.move(10,34);assert.equal(d.hint(),'');d.up(10);
  assert.equal(d.at('line'),10);assert.equal(d.at('notes'),9);
});
test('cancelled drags, lost capture and invalid drops never commit a pending merge',t=>{
  const d=phone(t);
  for(const event of ['pointercancel','lostpointercapture','pointerup']){
    d.hold();d.move(9);d.tick(event==='pointercancel'?300:640);
    d.send(event,[110,20],d.home);d.tick(850);
    assert.equal(d.hint(),'');assert.equal(d.ui.state().dragging,false);
    assert.equal(d.at('line'),8);assert.equal(d.at('music'),9);
  }
});
test('swapping into the Dock or crossing a page edge discards earlier hover time',t=>{
  const d=phone(t);
  d.hold();d.tick(450);assert.ok(d.ui.state().edit);d.move(9);d.tick(520);
  d.move(-1);d.tick(280);d.up(-1);assert.equal(d.at('line'),-1);assert.equal(d.at('phone'),8);
  d.down('line');d.move(11);d.tick(490);d.send('pointermove',[354,280]);d.tick(540);
  assert.equal(d.ui.state().page,1);assert.equal(d.hint(),'');
  d.move(24);d.up(24);assert.equal(d.at('line'),24);
  assert.equal(d.saved().find(i=>i.id==='line').at,24);
});
test('quick drops beside a saved folder and moves to an empty slot preserve its children',t=>{
  const d=phone(t,{v:1,items:[{kind:'app',id:'line',at:8},
    {kind:'folder',id:'music-notes',at:9,name:'收藏',children:['music','notes']}]});
  d.hold();d.move(9);d.tick(240);d.up(9);
  assert.equal(d.at('line'),9);assert.equal(d.at('music-notes'),8);
  d.down('line');d.move(16);d.tick(900);assert.equal(d.hint(),'');d.up(16);
  const rows=d.saved();
  assert.equal(rows.find(i=>i.id==='line').at,16);
  assert.deepEqual(rows.find(i=>i.kind==='folder').children,['music','notes']);
});
test('slow continuous movement across the icon must not count as a pause, slight finger tremor can',t=>{
  const d=phone(t);
  d.hold();d.move(9,-20);
  for(let dx=-18;dx<=0;dx+=2){
    d.tick(200);d.move(9,dx);
    assert.equal(d.hint(),'','still moving at '+dx);
  }
  d.up(9);assert.equal(d.at('line'),9);
  d.down('line');d.move(8);
  for(const dx of [2,-1,1]){d.tick(210);d.move(8,dx)}
  assert.equal(d.hint(),'放開建立資料夾');
  d.up(8);assert.deepEqual(d.saved().find(i=>i.kind==='folder').children,['music','line']);
});
