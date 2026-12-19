// node tests/home-screen.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
globalThis.window={};
await import('../assets/home-screen.js');
const {restore,move,pin,cells,extract,normalize}=window.PhoneDesktop.model;
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ids=Array.from(src.split("const apps=[")[1].split("const dockIds=")[0].matchAll(/\bid\s*:\s*["']([^"']+)["']/g),x=>x[1]);
const dock=['safari','phone','music','messages'];
assert.ok(ids.length>=24);
// Mount the real icon renderer. An app button can exist even if its artwork is broken.
const iconCode=src.slice(src.indexOf("const iconSvg={"),src.indexOf("let desktop=null;"));
const boutique=runInNewContext(iconCode+`
iconWrap(apps.find(a=>a.id==="boutique"),false)`,{window:{}});
assert.match(boutique,/class="app-icon"><svg\b/);
assert.doesNotMatch(boutique,/ios18_boutique|<img\b/);
const start=(proj='1128')=>restore(null,ids,dock,proj);
const locate=(b,k)=>b.items.find(n=>n.id===k);
const at=(b,k)=>locate(b,k).at;
function invariant(b,available=ids) {
  const keys=b.items.flatMap(i=>i.kind==='folder'?i.children:i.kind==='app'?[i.id]:[]).concat(b.hidden);
  assert.deepEqual(keys.sort(),available.slice().sort());
  const places=b.items.flatMap(i=>{const group=cells(i);assert.ok(group.length>0);return group});
  assert.equal(new Set(places).size,places.length);
  assert.ok(b.items.every(i=>!i.children||i.children.length>1));
  assert.ok(b.items.every(i=>i.kind!=='widget'||i.at>=0));
}
const left=proj=>locate(start(proj),'initial-left').widget;
assert.equal(left('1128'),'notes');
assert.equal(left('1206'),'weather');
const oldLayout=restore(null,ids.filter(id=>id!=="boutique"),dock,"1206");
const updated=restore(oldLayout,ids,dock,"1206");
invariant(updated);
assert.ok(locate(updated,"boutique"));
for(const row of oldLayout.items)assert.equal(at(updated,row.id),row.at);
let board=start();invariant(board);
const linePos=at(board,'line'),igPos=at(board,'instagram');
const original=structuredClone(board);
board=move(board,'line',igPos,true);
assert.deepEqual(original,start());
const folder=board.items.find(i=>i.kind==='folder');
assert.deepEqual(folder.children,['instagram','line']);
board=move(board,'settings',folder.at,true);
assert.equal(locate(board,folder.id).children.length,3);
board=move(board,'settings',32,false);
board=move(board,'line',linePos,false);
assert.equal(at(board,'instagram'),igPos);
assert.ok(!locate(board,folder.id));
board=move(board,'line',-1,false);
assert.equal(at(board,'line'),-1);
assert.equal(at(board,'safari'),linePos);
assert.equal(move(board,'initial-left',-1,false),board);
const recover=restore({v:1,hidden:[],items:[...board.items,...board.items]},ids,dock,'1128');
invariant(recover);
const expanded=ids.concat('new-app');
invariant(restore(board,expanded,dock,'1128'),expanded);
assert.equal(restore(board,expanded,dock,'1128').items.find(x=>x.id==='line').at,-1);
let rng=90871;
const rand=n=>((rng=Math.imul(1664525,rng)+1013904223>>>0)%n);
for(let k=0;k<700;k++){
  const row=board.items[rand(board.items.length)];
  if(k%41===0){
    const widget={kind:'widget',widget:'photos',id:'photo-'+k,size:['s','m','l'][rand(3)]};
    assert.ok(pin(board.items,widget,rand(3)*24));
  }else if(k%53===0&&row.kind==='widget'){
    extract(board.items,row.id);
  }else{
    const id=row.children&&rand(2)?row.children[rand(row.children.length)]:row.id;
    board=move(board,id,rand(78)-4,!!rand(2));
  }
  normalize(board.items);
  invariant(board);
  board=restore(JSON.parse(JSON.stringify(board)),ids,dock,'1128');
  invariant(board);
}
console.log('Desktop model passed default, folder, Dock, restore and 700 mixed operations for',ids.length,'apps');
