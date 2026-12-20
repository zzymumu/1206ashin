import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

test("STAYREAL shop and size choices use the correct brand photos",()=>{
  const window={};
  for (const path of ["stayreal","shop-catalog"]) {
    runInNewContext(readFileSync(new URL("../assets/"+path+".js",import.meta.url),"utf8"),{window});
  }
  const items=window.StayrealCatalog;
  assert(items.length>=240);
  assert.equal(new Set(items.map(p=>p.id)).size,items.length);
  for(const p of items){
    assert(p.price>0 && p.sizes.length && p.photos.length,p.name);
    assert.equal(new Set(p.photos.map(s=>s.color)).size,p.photos.length,p.id);
    assert.equal(new Set(p.sizes).size,p.sizes.length,p.id);
    for(const f of p.photos) {
      assert.match(f.image,/^https:\/\//);
      assert.match(f.page,/^https:\/\//);
    }
  }
  const products=items.map(p=>({...p,storeName:"STAYREAL"}));
  for (const query of ["stay real","STAYREAL","阿信的潮牌","鼠小小","五月天"]) {
    assert(window.PhoneGoods.match(products,query).length>0,query);
  }
});
