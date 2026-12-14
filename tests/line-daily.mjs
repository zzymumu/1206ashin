// node tests/line-daily.mjs — offline regression checks for both delivery paths.
import assert from 'node:assert/strict';
import '../assets/line-proactive-corpus.js';
import '../assets/line-proactive-daily.js';
const daily = globalThis.LINE_DAILY;
const corpus = globalThis.LINE_PROACTIVE_CORPUS[daily.hero];
const seed = 'test-device';
const minute = 60000;
for (const [zone, offset] of [
  ['Asia/Taipei', '+08:00'], ['Asia/Kathmandu', '+05:45'],
  ['America/New_York', '-05:00'], ['Pacific/Kiritimati', '+14:00']
]) {
  // An old device can still submit its call preferences. They must have no effect.
  const legacy = {enabled:true, zone, stage:'friends', start:1140, end:600};
  const cfg = daily.normalize(legacy);
  assert.deepEqual(cfg, daily.normalize({enabled:true, zone, stage:'friends'}));
  const midnight = Date.parse('2027-01-01T00:00:00'+offset);
  const nine = midnight-180*minute;
  const day = daily.clock(zone, nine).day;
  for (const plan of [cfg, legacy]) {
    const chat = daily.next(plan,seed,nine-minute);
    assert.deepEqual(chat, {key:day*10+4, at:nine});
    const night = daily.next(plan,seed,nine,chat.key);
    assert.deepEqual(night, {key:day*10+5, at:midnight});
    assert.deepEqual(daily.next(plan,seed,midnight,chat.key),night);
    assert.equal(daily.deliveryDay(night.key),day+1);
    const morning = {key:(day+1)*10, at:midnight+480*minute};
    assert.deepEqual(daily.next(plan,seed,midnight,night.key),morning);
    assert.deepEqual(daily.next(plan,seed,midnight+31*minute),morning);
    assert.equal(daily.expires(plan,midnight),midnight+30*minute);
  }
  assert.equal(daily.next({enabled:false},seed,nine),null);
}
for (const row of corpus) {
  assert.equal(row.text.includes('晚安'),row.category==='goodnight',row.id);
  if (row.category==='night') assert.doesNotMatch(row.text,/睡|睏|好夢|被窩/);
}
for (const stage of ['new','friends','close','romantic','dating','conflict','reunion']) {
  const cfg = daily.normalize({enabled:true, zone:'Asia/Taipei', stage});
  let recent = [];
  for (let day=20800;day<20824;day++) {
    for (let slot=0;slot<6;slot++) {
      const key=day*10+slot, message=daily.pick(cfg,seed,key,recent);
      assert.equal(message.text.includes('晚安'),slot===5,stage+' '+message.text);
      recent=daily.record(recent,message);
    }
  }
}
console.log(daily.hero,'LINE daily schedule and lines passed');
