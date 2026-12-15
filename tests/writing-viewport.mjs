import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const html=read("index.html");
function fixture(installed){
  const props=new Map(),classes=new Set();
  const field={matches:()=>true,getBoundingClientRect:()=>({top:636,bottom:796,height:160})};
  const viewport={height:480,offsetTop:335};
  const panel={
    contains:el=>el===field,parentElement:{getBoundingClientRect:()=>({top:64,bottom:818})},
    style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)},
    classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k)}
  };
  const pane={scrollTop:0,getBoundingClientRect:()=>({top:110,bottom:480,height:370})};
  const doc={activeElement:field,documentElement:{classList:{contains:k=>installed&&k==="ios-home-launch"}}};
  const window={visualViewport:viewport};
  runInNewContext(read("assets/writing-viewport.js"),{window,document:doc});
  const fit=options=>window.fitWritingViewport(panel,pane,options);
  return {doc,viewport,panel,pane,props,classes,fit};
}
test("installed iOS keyboard offset cannot displace the writing panel or hide its controls",()=>{
  const {doc,viewport,pane,props,classes,fit}=fixture(true);
  fit();
  assert.equal(props.get("--writing-top"),"0px");
  assert.equal(props.get("--writing-height"),"416px");
  assert(pane.scrollTop>0);
  doc.activeElement=null;fit();
  assert(classes.has("writing-typing")); // button tap before keyboard finishes closing
  viewport.height=852;viewport.offsetTop=0;fit();
  assert.equal(classes.size,0);assert.equal(props.size,0);
});
test("browser viewport intersects the actual phone frame and both editors use the helper",()=>{
  const {viewport,props,fit}=fixture(false);
  viewport.offsetTop=104;fit();
  assert.equal(props.get("--writing-top"),"40px");
  assert.equal(props.get("--writing-height"),"480px");
  assert(html.includes("assets/writing-viewport.js?"));
  for(const name of ["date-ui","novel-simulator"]){
    assert(html.indexOf("assets/writing-viewport.js?")<html.indexOf("assets/"+name+".js?"));
    assert.match(read("assets/"+name+".js"),/window\.fitWritingViewport\(/);
    assert.match(read("assets/"+name+".css"),/height:var\(--writing-height\)/);
  }
});

test("a delayed iPhone resize makes room immediately, then respects the candidate bar and keyboard dismissal",()=>{
  const {viewport,props,fit,classes}=fixture(true);
  Object.assign(viewport,{height:852,offsetTop:0});
  assert.equal(fit({preparing:true}),false);
  assert(classes.has("writing-typing"));
  assert(parseFloat(props.get("--writing-height"))+64<480);
  Object.assign(viewport,{height:488,offsetTop:346});
  assert.equal(fit({preparing:true}),true);
  assert.equal(props.get("--writing-height"),"424px");
  viewport.height=452;fit();
  assert.equal(props.get("--writing-height"),"388px");
  viewport.height=852;viewport.offsetTop=0;fit();
  assert.equal(classes.size+props.size,0);
});

test("inline story fields fit inside the phone and the date reply dock does not scroll the story",()=>{
  const {panel,pane,props,fit}=fixture(true);
  panel.getBoundingClientRect=panel.parentElement.getBoundingClientRect;
  pane.contains=()=>false;
  fit({inline:true});
  assert.equal(props.get("--writing-bottom"),"338px");
  assert.equal(pane.scrollTop,0);
  pane.contains=()=>true;
  fit({inline:true});
  assert(pane.scrollTop>0);
});

test("the story and date editors share focus handling and stop following the keyboard on exit",()=>{
  for(const name of ["story-book","date-ui"]){
    assert(html.indexOf("assets/writing-viewport.js?")<html.indexOf("assets/"+name+".js?"));
    assert.match(read("assets/"+name+".js"),/window\.watchWritingViewport/);
    assert.match(read("assets/"+name+".css"),/height:var\(--writing-height\)/);
  }
  const root=Object.assign(new EventTarget(),{isConnected:true,matches:()=>true,contains:()=>true,
    blur(){this.blurred=true},classList:{toggle(){}},style:{removeProperty(){}}});
  const viewport=new EventTarget(),timers=new Map(),frames=new Map(),events=[];
  const window=Object.assign(new EventTarget(),{visualViewport:viewport,innerWidth:393,innerHeight:852});
  const document={activeElement:root,documentElement:{classList:{contains:k=>k==="ios-home-launch"}}};
  const controller=new AbortController();
  runInNewContext(read("assets/writing-viewport.js"),{window,document,
    requestAnimationFrame:fn=>{frames.set(1,fn);return 1},cancelAnimationFrame:id=>frames.delete(id),
    setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms},clearTimeout:id=>timers.delete(id)});
  window.watchWritingViewport(root,preparing=>{events.push(preparing);return viewport.height===480},controller.signal);
  root.dispatchEvent(new Event("focusin"));
  assert.deepEqual(events,[true]);
  viewport.height=480;
  // A late measurement with no viewport event must also get picked up.
  timers.values().next().value();
  frames.get(1)();
  viewport.dispatchEvent(new Event("scroll"));
  frames.get(1)();
  assert.deepEqual(events,[true,true,false]);
  controller.abort();
  viewport.dispatchEvent(new Event("resize"));
  root.dispatchEvent(new Event("focusin"));
  assert.equal(frames.size+timers.size,0);
  assert.equal(events.length,3);
  assert(root.blurred);
});
