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
  const fit=()=>window.fitWritingViewport(panel,pane);
  return {doc,viewport,pane,props,classes,fit};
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
