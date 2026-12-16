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
  'paint();state=()=>({board,page,edit,swallow,dragging:!!drag,folder});reload=()=>restore(read(project),ids,dockIds,project);'
].join('\n');
const box=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
function center(slot){
  return slot<0?[45+90*(-slot-1),700]:[45+90*(slot%4),100+90*Math.floor(slot%24/4)];
}
function phone(t,layout){
  t.mock.timers.enable({apis:['setTimeout']});
  const ids=layout?.ids||['line','music','notes','maps','phone'],dockIds=['phone'],listeners={},memory=new Map(),actions=[];
  if(layout)memory.set(project+':phone-desktop:v1',JSON.stringify(layout));
  const classes=()=>{const set=new Set();return {add:k=>set.add(k),remove:k=>set.delete(k),contains:k=>set.has(k),toggle:(k,on)=>on?set.add(k):set.delete(k)}};
  const noop=()=>{},grid={getBoundingClientRect:()=>box(0,70,360,540)},nodes=new Map();
  const home={isConnected:true,getBoundingClientRect:()=>box(0,0,360,800),classList:classes(),setPointerCapture:noop,append:noop,
    addEventListener:(name,fn)=>{listeners[name]=fn}};
  const ui={
    project,ids,dockIds,home,crypto,setTimeout,clearTimeout,reduced:{matches:false},writes:0,
    localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>{ui.writes++;memory.set(k,v)}},
    visible:()=>true,art:new Map(ids.map(id=>[id,true])),tap:noop,closePanel:noop,closeFolder:noop,drawFolder:()=>ui.paint(),toast:assert.fail,
    env:{open:k=>actions.push('open '+k)},menu:k=>actions.push('menu '+k),
    mergeHint:{textContent:''},guide:{style:{},hidden:true},dock:{getBoundingClientRect:()=>box(0,660,360,80)},
    track:{style:{},children:[{firstElementChild:grid},{firstElementChild:grid}]},
    many:q=>Array.from(nodes.values()).filter(c=>q==='.hd-cell'||c.classList.contains(q.slice(1))),
    one:(q,cell)=>q==='.hd-folder-grid'?{getBoundingClientRect:()=>box(0,250,270,270)}:cell?.icon,
    paint(previous){
      ui.previous=previous;
      nodes.clear();
      const rows=ui.items(),children=rows.find(r=>r.id===ui.state?.().folder)?.children||[];
      for(const it of rows.concat(children.map((id,i)=>({id,at:i+8,inside:true})))){
        const [x,y]=center(it.at),classList=classes();
        const cell={classList,style:{},dataset:{key:it.id},getBoundingClientRect(){
          const m=cell.style.transform?.match(/translate3d\(([-.\d]+)px,([-.\d]+)px,0\)/);
          return box(x-45+Number(m?.[1]||0),y-30+Number(m?.[2]||0),90,90);
        },
          closest:q=>(q==='.hd-cell'||(q==='#dock'&&it.at<0)||(q==='.hd-folder-grid'&&it.inside))?cell:null,
          cloneNode:()=>({classList:classes(),style:{},querySelectorAll:()=>[],remove:noop})};
        if(it.kind!=='widget')cell.icon={offsetWidth:60,offsetHeight:60,getBoundingClientRect(){
          const d=classList.contains('hd-merge')?48:60,b=cell.getBoundingClientRect();
          return box(b.left+45-d/2,b.top+30-d/2,d,d);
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
    position(key){const r=nodes.get(key).icon.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},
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
  d.hold();d.move(9,21);d.tick(500);assert.deepEqual(d.position('music'),center(8));
  d.move(9,21);d.tick(100);assert.deepEqual(d.position('music'),center(9));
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
test('inserting into a partially filled Dock or crossing a page edge discards earlier hover time',t=>{
  const d=phone(t);
  d.hold();d.tick(450);assert.ok(d.ui.state().edit);d.move(9);d.tick(520);
  d.move(-1);d.tick(280);assert.deepEqual(d.position('phone'),center(-2));
  d.up(-1);assert.equal(d.at('line'),-1);assert.equal(d.at('phone'),-2);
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
function layout(slots){
  return {v:1,items:Object.entries(slots).map(([id,at])=>({id,kind:'app',at}))};
}
test('neighbors slide as the finger passes them, reverse in place and save only on release',t=>{
  const d=phone(t);
  d.hold();d.move(11);
  const music=d.nodes.get('music');
  assert.deepEqual(['music','notes','maps'].map(d.position),[8,9,10].map(center));
  assert.deepEqual(['line','music','notes','maps'].map(d.at),[8,9,10,11]);
  assert.ok(d.nodes.get('line').classList.contains('hd-lift'));
  d.move(9);assert.deepEqual(['music','notes','maps'].map(d.position),[8,10,11].map(center));
  d.move(8);assert.deepEqual(['music','notes','maps'].map(d.position),[9,10,11].map(center));
  assert.equal(d.nodes.get('music'),music);
  d.move(10);assert.equal(d.ui.writes,0);
  d.up(10);assert.equal(d.ui.writes,1);
  assert.deepEqual(['line','music','notes','maps'].map(d.at),[10,8,9,11]);
  assert.equal(d.ui.previous.get('music').left,0);
  assert.equal(d.ui.previous.get('notes').left,90);
});
test('wrapping across rows and cancelling restores every icon without a save',t=>{
  const d=phone(t,layout({line:13,music:12,notes:11,maps:10,phone:-1}));
  d.hold();d.move(10);
  assert.deepEqual(['music','notes','maps'].map(d.position),[13,12,11].map(center));
  d.send('pointercancel',center(10));
  assert.deepEqual(['music','notes','maps'].map(d.position),[12,11,10].map(center));
  assert.equal(d.ui.writes,0);
  assert.ok(!d.nodes.get('line').classList.contains('hd-lift'));
});
test('reflow in a full Dock moves all intervening icons, and entering it swaps only the selected slot',t=>{
  const d=phone(t,layout({line:8,music:-1,notes:-2,maps:-3,phone:-4}));
  d.hold('phone');d.move(-1);
  assert.deepEqual(['music','notes','maps'].map(d.position),[-2,-3,-4].map(center));
  d.up(-1);d.down('line');d.move(-2);
  assert.deepEqual(d.position('music'),center(8));
  d.up(-2);
  assert.deepEqual(['line','music','notes','maps','phone'].map(d.at),[-2,8,-3,-4,-1]);
});
test('after a page flip the destination opens an insertion slot without swapping pages',t=>{
  const d=phone(t,layout({line:8,music:24,notes:25,maps:26,phone:9}));
  d.hold();d.send('pointermove',[355,280]);d.tick(540);d.move(24);
  assert.equal(d.ui.state().page,1);
  assert.deepEqual(['music','notes','maps'].map(d.position),[25,26,27].map(center));
  assert.equal(d.ui.writes,0);
  d.up(24);assert.deepEqual(['line','music','notes','maps'].map(d.at),[24,25,26,27]);
});
test('inside an open folder the other icons shift before release too',t=>{
  const d=phone(t,{v:1,items:[{kind:'folder',id:'collection',at:8,name:'收藏',children:['line','music','notes']}]});
  d.down('collection');d.up(8);d.send('click',center(8));
  d.send('pointerdown',center(8),d.nodes.get('line'));d.tick(370);d.move(10);
  assert.deepEqual(['music','notes'].map(d.position),[8,9].map(center));
  assert.equal(d.ui.writes,0);
  d.up(10);
  assert.deepEqual(d.saved().find(i=>i.id==='collection').children,['music','notes','line']);
});
test('a gap stops the shift and a completely filled page pushes only the overflow onto the next page',t=>{
  const ids=Array.from({length:26},(_,i)=>'app'+i);
  const d=phone(t,{ids,v:1,items:ids.map((id,at)=>({id,kind:'app',at:at===25?27:at}))});
  d.hold('app24');d.move(22);
  assert.deepEqual(d.position('app23'),[center(24)[0]+360,center(24)[1]]);
  assert.deepEqual(d.position('app22'),center(23));
  d.up(22);
  assert.deepEqual(['app24','app22','app23','app25'].map(d.at),[22,23,24,27]);
  d.send('pointerdown',center(24),d.nodes.get('app23'));
  d.send('pointermove',[355,280]);d.tick(540);d.move(27);
  assert.deepEqual(d.position('app25'),center(26));
  d.up(27);assert.equal(d.at('app25'),26);
});
