// Run with node tests/phone-maps.mjs. No external network access needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {place,unique,parsePoint,coords,clean,appleLink,routeURL,parseRoute,readSaved,storageKey,category,instruction,duration}
  from '../assets/maps/geo.mjs';

const stop=parsePoint('25.0338352，121.5644995');
const other=parsePoint('25.0378, 121.5621');
assert.ok(stop&&other);
assert.equal(parsePoint('91,181'),null);
assert.equal(parsePoint('台北101'),null);
assert.equal(clean('臺北 101'),clean('台北101'));
assert.equal(category('restaurant','cafe'),'cafe');
const dto=place({
  geometry:{type:'Point',coordinates:[stop.lon,stop.lat]},
  properties:{countrycode:'TW',city:'台北市',district:'信義區',name:'台北101',street:'信義路五段',housenumber:'7'}
});
assert.equal(dto.address,'台北市信義區信義路五段7號');
assert.equal(place({geometry:{type:'Point',coordinates:[999,300]}}),null);
assert.equal(unique([null,dto,{...dto,name:'臺北101',lat:dto.lat+.00001}]).length,1);
assert.equal(new URL(appleLink(dto)).searchParams.get('ll'),coords(dto));
assert.equal(new URL(appleLink(dto,other,'transit')).searchParams.get('dirflg'),'r');
assert.equal(new URL(appleLink(dto,other,'bike')).searchParams.get('mode'),'cycling');
for(const mode of ['car','foot','bike']){
  const url=new URL(routeURL(other,dto,mode));
  assert.ok(url.pathname.startsWith('/routed-'+mode+'/route/v1/driving/121.562100,25.037800;'));
  assert.equal(url.searchParams.get('geometries'),'geojson');
}
assert.throws(()=>routeURL(other,dto,'transit'));
assert.equal(parseRoute({code:'NoRoute'}),null);
const r={code:'Ok',routes:[{distance:120,duration:88,geometry:{coordinates:[[121.5,25],[121.501,25.001]]}}]};
assert.deepEqual(parseRoute(r).path,[[25,121.5],[25.001,121.501]]);
r.routes[0].geometry.coordinates[0]=[121.5,200];
assert.equal(parseRoute(r),null);
assert.match(instruction({maneuver:{modifier:'left'},name:'市府路'}),/左轉.*市府路/);
assert.equal(duration(356),'6 分鐘');
assert.notEqual(storageKey('1128hbd'),storageKey('1206ashin'));
const saved=readSaved(JSON.stringify({shortcuts:{work:dto,home:{...stop,kind:'here'}},recent:[dto,{...stop,kind:'here'}],favorites:[dto,dto]}));
assert.equal(saved.shortcuts.work.name,dto.name);
assert.equal(saved.shortcuts.home,undefined);
assert.deepEqual(saved.recent,[dto]);
assert.deepEqual(saved.favorites,[dto]);
assert.deepEqual(readSaved('{').recent,[]);
const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
assert.equal(source.match(/\{id:"maps",name:"地圖"/g)?.length,1);
assert.match(source,/window\.PhoneMaps\.open\(/);
assert.equal(source.match(/window\.PhoneMaps\?\.close\(\)/g)?.length,3);
console.log('Maps checks passed for search, saved places, device location, routes, handoff and launcher.');
