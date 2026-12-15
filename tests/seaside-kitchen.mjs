// Run with node tests/seaside-kitchen.mjs, no network or canvas needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../seaside-kitchen.html',import.meta.url),'utf8');
const src=html.split('<script>')[1].split('</script>')[0];
const setup=src.slice(0,src.indexOf('const $=id=>document.getElementById'));
const {stages,Kitchen,chatter,KitchenRoute,menu,raw,crates}=runInNewContext(setup+'return {stages,Kitchen,chatter,KitchenRoute,menu,raw,crates}})()');
assert.equal(stages.length,20);
assert.equal(new Set(stages.map(s=>s.map.join(''))).size,20);
for(const id of ['monster','ashin','masa','stone','guanyou']){
  for(const event of ['start','market','express','yesWash','yesFire','yesHelp','roast','praise','finish']){
    assert.ok(chatter[id][event].length>1,id+' '+event);
  }
}

// No wrapping, no free advance on a loss, no unlocking across a legacy gap.
const route=new KitchenRoute();
assert.equal(route.resume(9),0);
assert.equal(route.open(-1),false);
assert.equal(route.finish(0,0,190),false);
assert.equal(route.open(1),false);
for(let i=0;i<stages.length;i++){
  assert.ok(route.open(i));
  assert.equal(route.open(i+1),false);
  assert.ok(route.finish(i,1,200));
  assert.equal(route.finish(i,0,80),false);
  assert.equal(route.record[i].stars,1);
  assert.equal(route.record[i].score,200);
}
assert.equal(route.cleared,20);
assert.equal(route.open(20),false);
const oldFinale=new KitchenRoute({level:9,cleared:10,record:Array.from({length:10},()=>({stars:2,score:1220}))});
assert.equal(oldFinale.frontier,10);
assert.ok(oldFinale.open(10));
assert.equal(oldFinale.open(11),false);
assert.equal(oldFinale.finish(10,0,800),false);
assert.equal(oldFinale.open(11),false);
assert.equal(oldFinale.record[9].score,1220);
assert.equal(oldFinale.finish(10,1,1600),true);
assert.ok(new KitchenRoute(JSON.parse(JSON.stringify(oldFinale))).open(11));
assert.equal(route.frontier,19);
assert.equal(route.finish(20,3,9000),false);
const legacy=new KitchenRoute({record:[{stars:1},null,{stars:3,score:880}]});
assert.equal(legacy.resume(9),1);
assert.equal(legacy.finish(2,3,990),false);
assert.equal(legacy.finish(1,1,350),true);
assert.equal(legacy.open(3),false);
const restored=new KitchenRoute(JSON.parse(JSON.stringify(legacy)));
assert.equal(restored.frontier,2);
assert.equal(restored.record[2].score,880);
assert.ok(restored.finish(2,1,128));
assert.equal(restored.record[2].stars,3);

for(const [level,spec] of stages.entries()){
  if(level)assert.ok(spec.targets.every((n,i)=>n>=stages[level-1].targets[i]));
  const layout=spec.map.join('');
  assert.equal(spec.map.length,7);
  for(const row of spec.map)assert.match(row,/^[BDSVWXPTRFC=.~<>|+]{7}$/);
  for(const col of [2,4])assert.equal(spec.map[3][col],'.');
  for(const dish of spec.menu){
    for(const part of menu[dish].parts){
      assert.ok([...layout].some(key=>crates[key]===raw[part]),spec.name+' unavailable '+part);
    }
  }
  assert.equal(layout.includes('C'),level>=10);
  assert.equal(!!spec.reverse,level>=11);
  assert.equal(layout.includes('V'),level>=13);
  assert.equal(!!spec.rushEvery,level>=15);
  assert.equal(layout.includes('+'),level>=17);
  if(level>=10){
    const prev=stages[level-1];
    assert.ok(spec.patience<=prev.patience && spec.swapEvery<=prev.swapEvery);
    assert.ok(spec.targets.some((goal,i)=>goal>prev.targets[i]),spec.name);
    if(prev.rushEvery)assert.ok(spec.rushEvery<=prev.rushEvery);
  }
  assert.equal(/[<>]/.test(layout),level>=2);
  assert.equal(!!spec.swapEvery,level>=3);
  assert.equal(layout.includes('~'),level>=4);
  assert.equal(layout.includes('|'),level>=5);
  const make=(notify=()=>{})=>new Kitchen(level,'monster',false,notify,()=>0.413);
  const tick=(g,t)=>{for(let i=0;i<Math.round(30*t);i++)g.tick(1/30)};
  const game=make(),[player,mate]=game.crew;
  for(const gate of [true,false]){
    game.gate=gate;
    for(const cell of game.tables.filter(s=>s.type!=='=')){
      for(const chef of game.crew)assert.ok(game.path(chef,cell),spec.name+' '+cell.type);
    }
    for(const cell of game.tiles.filter(f=>game.floor(f.x,f.y))){
      assert.ok(game.path(player,cell),spec.name+' disconnected '+cell.x+','+cell.y);
    }
  }
  game.gate=false;
  if(level>=10){
    const shift=make(),belt=shift.tiles.find(f=>f.type==='>'),crate=shift.list('C')[0];
    shift.t=shift.swapAt;
    shift.shift();
    assert.equal(belt.type,spec.reverse?'<':'>');
    assert.notEqual(crate.type,'C');
    shift.t=shift.swapAt;
    shift.shift();
    assert.equal(belt.type,'>');
    const rush=make();
    const o=rush.orders[0];
    assert.equal(o.express,!!spec.rushEvery);
    const normal=spec.patience+7*(menu[o.dish].parts.length-1);
    assert.equal(o.life,o.express?Math.ceil(normal*.8):normal);
    if(rush.dual){
      const [server,sous]=rush.crew;
      const plate={id:o.dish,uid:o.uid,team:1};
      server.hold=plate;rush.clean--;
      assert.equal(rush.nextStep(server).s.type,'S');
      rush.use(server,rush.list('V')[0]);
      assert.equal(rush.served,0);
      assert.equal(server.hold,plate);
      rush.pass(server);
      assert.equal(rush.think(sous).type,'S');
      rush.use(sous,rush.delivery(o.uid));
      assert.equal(rush.served,1);
      assert.equal(rush.involved,1);
      assert.equal(rush.points,70+menu[o.dish].parts.length*25+o.life+(o.express?80:0));
      assert.equal(rush.orders[0].counter,'V');
      assert.equal(rush.delivery(rush.orders[0].uid).type,'V');
    }
    if(layout.includes('+')){
      const pad=game.tiles.find(f=>f.type==='+');
      const stride=gate=>{
        const test=make(),chef=test.crew[0];
        test.gate=gate;
        Object.assign(chef,{x:pad.x,y:pad.y,vx:1});
        test.move(chef,.04);
        return chef.x-pad.x;
      };
      assert.ok(stride(true)>0 && stride(true)<stride(false));
    }
  }
  tick(game,spec.time+1);
  assert.equal(game.stars,0,'Leaving all the work to the partner should never count as a clear');
  assert.ok(mate.served>0 && mate.cut>0 && mate.washed>0);
  assert.ok(game.done);

  const rescue=make();
  const pan=rescue.pans[0];
  Object.assign(pan,{phase:'fire',fire:4,uid:rescue.orders[0].uid,since:0});
  rescue.command('yesFire');
  tick(rescue,8);
  assert.equal(rescue.crew[1].saves,1);
  const progress=[];
  const wash=make(({name,value})=>{if(name==='rinse')progress.push(value)});
  wash.clean-=2;wash.dirty=2;
  wash.command('yesWash');
  tick(wash,9);
  assert.equal(wash.crew[1].washed,2);
  assert.deepEqual(progress,[1,2,1,2],spec.name+' wash progress should reset for each plate');

  const round=make(),chef=round.crew[0];
  while(!round.done){
    if(!chef.dest){
      const step=round.nextStep(chef).s;
      if(step)round.moveTo(chef,step);
    }
    tick(round,.54);
    const plates=round.clean+round.dirty+round.returns.length+
      round.crew.filter(c=>c.hold?.id==='plate'||c.hold?.uid).length+
      round.tables.filter(c=>c.item?.id==='plate'||c.item?.uid).length;
    assert.equal(plates,level<3?4:3);
  }
  assert.ok(round.stars>0 && round.involved>=round.required,spec.name);
}
// Make each misstep reproducible without affecting either manual chef.
const events=[];
const busy=new Kitchen(0,'ashin',false,e=>events.push(e.name),()=>0);
const partner=busy.crew[1];
const tickBusy=seconds=>{for(let n=0;n<seconds*30;n++)busy.tick(1/30)};
partner.slipAt=0;
tickBusy(4);
assert.ok(events.includes('mixup'));
assert.equal(partner.mistakenItem,null);
tickBusy(24);
assert.ok(partner.served>0);
const forget=new Kitchen(0,'monster',false,e=>events.push(e.name),()=>0);
forget.crew[1].slipAt=0;
Object.assign(forget.pans[1],{uid:forget.crew[1].focus,parts:['cutFish'],phase:'ready',burn:14});
for(let n=0;n<11*30;n++)forget.tick(1/30);
assert.ok(events.includes('forgot'));
assert.ok(forget.crew[1].served>0);
const crowded=new Kitchen(0,'monster',false,e=>events.push(e.name),()=>0);
const helper=crowded.crew[1];
helper.slipAt=0;
crowded.dirty=2;crowded.clean-=2;
Object.assign(crowded.pans[1],{uid:helper.focus,parts:['cutFish'],phase:'ready',burn:14});
crowded.tick(1/30);
assert.ok(events.includes('swamped'));
crowded.command('yesFire');
assert.equal(helper.sinkUntil,0);
Object.assign(crowded.pans[0],{uid:crowded.crew[0].focus,phase:'fire',fire:4,since:0});
for(let n=0;n<8*30;n++)crowded.tick(1/30);
assert.equal(helper.saves,1);
const duo=new Kitchen(9,'monster',true,()=>{},()=>0);
for(let i=0;i<900;i++)duo.tick(1/30);
assert.equal(duo.crew[1].work,0);
const swap=new Kitchen(0,'ashin',false,()=>{},()=>0.5);
const requested=swap.crew[0].focus;
swap.crew[1].hold={id:'fish',team:2};
swap.command('yesHelp');
for(let i=0;i<30*5;i++)swap.tick(1/30);
assert.equal(swap.crew[1].focus,requested);
// Reproducible three-star routes. Use only player controls at 400 ms intervals,
// including dashes and order switches, with the normal fallible partner.
function play(level,seed,step){
 let rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const g=new Kitchen(level,"ashin",false,()=>{},rand);
 const [chef,buddy]=g.crew;
 // Only in-game actions. Choose the nearest deadline when free, dash on long paths.
 while(!g.done){
   if(!chef.dest){
     if(!chef.hold&&!g.pan(chef.focus)){
       const oldest=g.orders.filter(o=>!g.carried(o.uid)&&o.uid!==buddy.focus).sort((u,v)=>u.due-v.due)[0];
       if(oldest)g.choose(chef,oldest.uid)
     }
     const dest=g.nextStep(chef).s;
     if(dest)g.moveTo(chef,dest)
   }
   if(chef.route.length>=3)g.boost(chef);
   for(let n=0;n<Math.round(step*30);n++)g.tick(1/30)
 }
 return [g.stars,g.served,g.misses,g.involved,buddy.served]
}
const seeds=[1,1,1,1,1,2,2,1,7,11];
for(const [i,seed] of seeds.entries()){
 const [stars,served,misses,involved]=play(i+10,seed*1128,.4);
 assert.equal(stars,3,stages[i+10].name+' '+JSON.stringify({served,misses,involved}));
}
console.log('Twenty kitchens passed progression, legacy save, partner recovery, cooperation, fire, plates and goal checks.');
