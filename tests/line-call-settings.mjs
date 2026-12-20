import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const lead=source.includes('data-phone="1128"')?'monster':'chen';
const fn=name=>{
  const start=source.indexOf('  function '+name+'(');
  assert.notEqual(start,-1);
  return source.slice(start,source.indexOf('\n  }',start)+4);
};
const reset=source.match(/const resetCallSettings=normalizeLineCallSettings\(lineStore.callSettings\);\s*lineStore.callSettings=.*?;/)[0];
function phone(settings){
  const events=[],inputs={'#lineIncomingEnabled':{checked:true},'#lineDndStart':{value:'22:45'},'#lineDndEnd':{value:'07:30'},'#lineCallFrequency':{value:String(settings.frequencyHours||48)}};
  const context={lineStore:{callSettings:settings},lineIcons:{back:'←'},lineEscape:String,
    lineDisplayNameFor(id){assert.equal(id,lead);return '好友'},
    $(id){assert(id in inputs,id);return inputs[id]},
    saveLineMetadata(){events.push('save');return !context.fail},
    finishLineIncomingCall(kind){events.push(kind)},lineIncomingCallActive:true,
    renderLine(){events.push('render')},showToast(msg){events.push(msg)},
    scheduleLineIncomingCall(){events.push('queue')},linePushRetryAt:0,scheduleLineProactiveMessages(){}};
  const api=runInNewContext([fn('normalizeLineCallSettings'),fn('lineCallSettingsPage'),fn('saveLineCallSettings'),
    '({read:normalizeLineCallSettings,page:lineCallSettingsPage,save:saveLineCallSettings,reset(){'+reset+'}})'].join('\n'),context);
  return {api,events,inputs,context,store:context.lineStore};
}
test('legacy scheduled intervals remain available beside story calls on one switch',()=>{
  for(const frequencyHours of [24,48,72]){
    const {api,events,store}=phone({frequencyHours,nextIncomingAt:999,enabled:false,lastIncomingAt:101});
    assert.deepEqual({...api.read(store.callSettings)},{enabled:false,dndStart:'23:00',dndEnd:'08:00',frequencyHours,nextIncomingAt:999,lastIncomingAt:101,lastIncomingKey:''});
    const html=api.page();
    assert.match(html,/依照目前的劇情/);
    assert.match(html,/不會收到定時來電或劇情來電/);
    assert.match(html,/劇情來電不受定時來電頻率限制/);
    assert.equal(html.match(/type="checkbox"/g).length,1);
    assert.ok(html.includes('value="'+frequencyHours+'" selected'));
    assert.doesNotMatch(html,/checked/);
    api.save();
    assert.deepEqual({...store.callSettings},{enabled:true,dndStart:'22:45',dndEnd:'07:30',frequencyHours,nextIncomingAt:999,lastIncomingAt:101,lastIncomingKey:''});
    assert.ok(events.includes('queue'));
  }
});
test('changing the scheduled interval preserves the last story trigger and updates only the scheduled timer',()=>{
  const {api,store,inputs}=phone({lastIncomingKey:'story one',frequencyHours:72,lastIncomingAt:1000,nextIncomingAt:999});
  inputs['#lineCallFrequency'].value='24';
  api.save();
  assert.equal(store.callSettings.lastIncomingKey,'story one');
  assert.equal(store.callSettings.frequencyHours,24);
  assert.equal(store.callSettings.lastIncomingAt,1000);
  assert.ok(store.callSettings.nextIncomingAt>=1000+24*3600000&&store.callSettings.nextIncomingAt<1000+30*3600000);
});
test('changing quiet hours keeps the last story event; resetting the story clears it',()=>{
  const {api,store,inputs,events}=phone({lastIncomingKey:'a'.repeat(280),lastIncomingAt:15,nextIncomingAt:200,frequencyHours:72});
  inputs['#lineIncomingEnabled'].checked=false;
  api.save();
  assert.equal(store.callSettings.lastIncomingKey,'a'.repeat(256));
  assert.equal(api.read({lastIncomingKey:24}).lastIncomingKey,'');
  assert.deepEqual(events.slice(0,2),['save','disabled']);
  api.reset();
  assert.deepEqual({...store.callSettings},{enabled:false,dndStart:'22:45',dndEnd:'07:30',frequencyHours:72,nextIncomingAt:0,lastIncomingAt:0,lastIncomingKey:''});
});
test('a failed save neither stops the current call nor reports success',()=>{
  const {api,events,inputs,context,store}=phone({enabled:true,lastIncomingKey:'active'});
  inputs['#lineIncomingEnabled'].checked=false;
  context.fail=true;
  api.save();
  assert.deepEqual(events,['save']);
  assert.equal(store.callSettings.enabled,true);
  assert.equal(store.callSettings.lastIncomingKey,'active');
});
