// Run with node tests/shop-catalog.mjs
import {readFileSync, existsSync} from "node:fs";
import assert from "node:assert/strict";
globalThis.window = {};
await import("../assets/shop-catalog.js");
const goods=window.PhoneGoods;
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
for(const [id,currency] of [["shopee","SGD"],["taobao","CNY"]]){
  const market=html.split("    "+id+":{title:")[1].split('"categories":')[0];
  const products=JSON.parse(market.slice(market.indexOf("["),market.lastIndexOf("]")+1));
  const cfg={currency,products};
  const ids=products.map(p=>p.id);
  goods.init(cfg);
  goods.init(cfg);
  assert.deepEqual(products.slice(0,ids.length).map(p=>p.id),ids);
  assert.equal(products.length,new Set(products.map(p=>p.id)).size);
  assert.ok(products.length>=116);
  assert.equal(cfg.categories.length,25);
  for(const [name,number] of Object.entries(goods.departments)){
    assert.ok(products.filter(p=>p.category===name).length>=2,name);
    assert.ok(products.some(p=>p.tile===number),name);
  }
  for(const p of products){
    assert.equal(p.currency,currency);
    assert.ok(Number.isFinite(p.price)&&p.price>0&&p.variants.length,p.name);
    assert.ok(p.storeName&&!p.storeName.includes("undefined"),p.name);
    const image=goods.sprite(p).match(/url\(([^)]+)\)/)?.[1]||"assets/market/"+p.photoKey+".webp";
    assert.ok(existsSync(new URL("../"+image,import.meta.url)),image);
  }
  for(const query of ["耳機","手機殼","手机壳","phone case","充电宝","应援棒","小卡册","演唱會","连衣裙","耳机","藍牙耳機","鍵盤","拍立得","黑胶唱片"]){
    assert.ok(goods.match(products,query).length>0,query);
  }
  const links=goods.links(id);
  assert.equal(new Set(links.map(x=>x.productUrl)).size,links.length);
  assert.ok(goods.match(links,"手机壳").length>=2);
  assert.ok(goods.match(links,"耳機").length>=2);
  for(const ref of links){
    assert.equal(ref.via,"reference");
    assert.equal(ref.price,0);
    assert.match(ref.productUrl,id==="shopee"?/^https:\/\/shopee\.sg\/product\/\d+\/\d+$/:/^https:\/\/item\.taobao\.com\/item\.htm\?id=\d+$/);
  }
  console.log(id,products.length,"items,",cfg.categories.length-1,"departments,",links.length,"platform references");
}
assert.equal(goods.platformQuery("taobao","行動電源"),"充电宝");
assert.equal(goods.platformQuery("shopee","耳機"),"earphones");
