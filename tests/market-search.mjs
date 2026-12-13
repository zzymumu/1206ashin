// node tests/market-search.mjs
import assert from 'node:assert/strict';
import {itemUrl, marketSearch} from '../worker/market-search.js';
import worker from '../worker/index.js';
const api = "https://example.test/commerce/search?";
const headers = {Origin:"https://zzymumu.github.io"};
const call = async q => worker.fetch(new Request(api+q,{headers}),{});
const mockHTML = text => new Response(text,{headers:{"Content-Type":"text/html"}});
const originals = globalThis.fetch;
try {
  let hits = 0;
  globalThis.fetch = async url => {
    hits++;
    if (String(url).startsWith("https://shopee.sg/list/")) return mockHTML(
      '<a href="/Phone-Case-i.123456.5266?extraParams=x"><img src="//down-sg.img.susercontent.com/phone" alt="iPhone 16 Case">Case $12.50</a>'+
      '<a href="/product/123456/5266">duplicate case $8</a><a href="/product/110/777">Phone Case US$78.99</a>'+
      '<a href="/product/110/888">Phone Case $3 - $8</a><a href="https://shopee.sg.example.org/product/9/9">Phone Case $20</a>');
    return mockHTML('<script type="application/ld+json">'+JSON.stringify({itemListElement:[
      {item:{name:"白色手机壳",url:"//item.taobao.com/item.htm?spm=123&id=23333",offers:{price:"31.8",priceCurrency:"CNY"}}},
      {item:{name:"手机壳",url:"//detail.tmall.com/item.htm?id=54",offers:{price:"200",priceCurrency:"TWD"}}},
      {item:{name:"裙子",url:"//item.taobao.com/item.htm?id=87"}}
    ]})+'</script>');
  };
  assert.equal((await call("market=blah&q=x")).status,400);
  assert.equal((await call("market=taobao&q=https://fake.org")).status,400);
  assert.equal(hits,0);
  const sg = (await (await call("market=shopee&q=phone%20case")).json()).products;
  assert.deepEqual(sg.map(x=>x.price),[12.5,0,0]);
  assert.equal(sg[0].productUrl,"https://shopee.sg/product/123456/5266");
  assert.equal(sg[0].imageUrl,"https://down-sg.img.susercontent.com/phone");
  const cn = (await (await call("market=taobao&q=手机壳")).json()).products;
  assert.deepEqual(cn.map(x=>x.price),[31.8,0]);
  assert.equal(cn[0].productUrl,"https://item.taobao.com/item.htm?id=23333");
  assert.equal(itemUrl('shopee','https://shopee.tw/product/22/44'),'');
  assert.equal(itemUrl('taobao','https://login.taobao.com/item.htm?id=456'),'');
  assert.equal(itemUrl('taobao','https://item.taobao.com/item.htm?id=123abc'),'');
  assert.equal(itemUrl('taobao','https://guest@item.taobao.com/item.htm?id=62'),'');
  assert.equal(itemUrl('shopee','https://shopee.sg/search?q=phone'),'');
  globalThis.fetch = async ()=>new Response("Sign in",{status:403});
  const fallback = await marketSearch(new URL(api+"market=taobao&q=相机"),{
    search:async()=>[{url:new URL("https://item.taobao.com/item.htm?id=789"),title:"便携相机"},{url:"https://example.com",title:"相机"}],
    decode:s=>s
  });
  assert.equal(fallback.products.length,1);
  assert.equal(fallback.products[0].via,"index");
  assert.equal(fallback.products[0].price,0);
  assert.deepEqual((await (await call("market=shopee&q=noitems")).json()).products,[]);
  console.log('Market URL, source, matching, price, currency and unavailable-page checks passed');
} finally { globalThis.fetch = originals; }
