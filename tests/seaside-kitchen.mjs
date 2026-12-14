// Run with node tests/seaside-kitchen.mjs, no network or canvas needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../seaside-kitchen.html',import.meta.url),'utf8');
const src=html.split('<script>')[1].split('</script>')[0];
const setup=src.slice(0,src.indexOf('const $=id=>document.getElementById'));
const {stages,Kitchen,chatter,KitchenRoute}=runInNewContext(setup+'return {stages,Kitchen,chatter,KitchenRoute}})()');
assert.equal(stages.length,10);
assert.equal(new Set(stages.map(s=>s.map.join(''))).size,10);
for(const id of ['monster','ashin','masa','stone','guanyou']){
  for(const event of ['start','yesWash','yesFire','yesHelp','roast','praise','finish']){
    assert.ok(chatter[id][event].length>1,id+' '+event);
  }
}

// No wrapping, no free advance on a loss, no unlocking across a legacy gap.
const route=new KitchenRoute();
assert.equal(route.resume(9),0);
assert.equal(route.open(-1),false);
assert.equal(route.finish(0,0,190),false);
assert.equal(route.open(1),false);
for(let i=0;i<10;i++){
  assert.ok(route.open(i));
  assert.equal(route.open(i+1),false);
  assert.ok(route.finish(i,1,200));
  assert.equal(route.finish(i,0,80),false);
  assert.equal(route.record[i].stars,1);
  assert.equal(route.record[i].score,200);
}
assert.equal(route.cleared,10);
assert.equal(route.open(10),false);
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
      assert.ok(game.path(player,cell),spec.name+' '+cell.type);
    }
  }
  game.gate=false;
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
console.log('Ten kitchens passed progression, legacy save, partner recovery, cooperation, fire, plates and goal checks.');
