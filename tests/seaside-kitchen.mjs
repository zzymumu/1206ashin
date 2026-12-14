// Run with node tests/seaside-kitchen.mjs, no network or canvas needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../seaside-kitchen.html',import.meta.url),'utf8');
const src=html.split('<script>')[1].split('</script>')[0];
const setup=src.slice(0,src.indexOf('const $=id=>document.getElementById'));
const {stages,Kitchen,chatter}=runInNewContext(setup+'return {stages,Kitchen,chatter}})()');
assert.equal(stages.length,10);
assert.equal(new Set(stages.map(s=>s.map.join(''))).size,10);
for(const id of ['monster','ashin','masa','stone','guanyou']){
  for(const event of ['start','yesWash','yesFire','yesHelp','roast','praise','finish']){
    assert.ok(chatter[id][event].length>1,id+' '+event);
  }
}

for(const [level,spec] of stages.entries()){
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
const swap=new Kitchen(0,'ashin',false,()=>{},()=>0.5);
const requested=swap.crew[0].focus;
swap.crew[1].hold={id:'fish',team:2};
swap.command('yesHelp');
for(let i=0;i<30*5;i++)swap.tick(1/30);
assert.equal(swap.crew[1].focus,requested);
console.log('Ten kitchens passed independent partner, cooperation, order switch, fire, plates and goal checks.');
