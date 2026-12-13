// Anonymous public listings only. No player credentials, cookies or chat content.
const platforms = {
  shopee: {currency:"SGD", base:"https://shopee.sg", site:"site:shopee.sg"},
  taobao: {currency:"CNY", base:"https://s.taobao.com", site:"(site:item.taobao.com OR site:detail.tmall.com)"}
};
function secureUrl(raw, base) {
  try {
    const u = new URL(raw, base);
    return u.protocol === "https:" && !u.port && !u.username && !u.password ? u : null;
  } catch { return null; }
}
export function itemUrl(market, raw) {
  const u = secureUrl(raw, platforms[market]?.base);
  if (!u) return "";
  if (market === "shopee" && /^(?:www\.)?shopee\.sg$/.test(u.hostname)) {
    const ids = /^\/product\/(\d{1,22})\/(\d{1,22})\/?$/.exec(u.pathname)
      || /^\/[^/]+-i\.(\d{1,22})\.(\d{1,22})\/?$/.exec(u.pathname);
    if (ids) return "https://shopee.sg/product/" + ids[1] + "/" + ids[2];
  }
  const id = u.searchParams.get("id");
  if (market === "taobao" && /^(?:item\.taobao|detail\.tmall|item\.m\.taobao)\.com$/.test(u.hostname)
      && u.pathname === "/item.htm" && /^\d{1,22}$/.test(id || "")) return u.origin + "/item.htm?id=" + id;
  return "";
}
function imageUrl(raw) {
  const u = secureUrl(raw, "https://invalid.invalid");
  return u && /(?:^|\.)(?:susercontent\.com|shopee\.sg|alicdn\.com|tbcdn\.cn|taobaocdn\.com)$/.test(u.hostname)
    && u.href.length < 800 ? u.href : "";
}
function plain(value, decode) {
  return decode(String(value || "").replace(/<[^>]{0,1000}>/g," "))
    .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim();
}
function matches(q, name) {
  const clean = s => s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu,"");
  const title = clean(name);
  return q.split(/\s+/).map(clean).filter(Boolean).every(word => title.includes(word)
    || (word.length > 4 && word.endsWith("s") && title.includes(word.slice(0,-1))));
}
function amount(value) {
  const s = String(value || "").replace(/,/g,"");
  return /^\d{1,8}(?:\.\d{1,2})?$/.test(s) ? Number(s) : 0;
}

export function parseListings(market, query, html, indexed, {decode, attr}) {
  const {currency} = platforms[market], found = new Map();
  function add(rawUrl, rawName, picture, price, via) {
    const productUrl = itemUrl(market,rawUrl);
    if (!productUrl || found.size >= 16) return;
    const name = plain(rawName,decode).replace(/\s*[|｜]\s*(?:Shopee Singapore|淘[寶宝][网網]?|天[貓猫]).*$/i,"").slice(0,160);
    if (name.length < 2 || !matches(query,name)) return;
    const existing = found.get(productUrl);
    if (existing) {
      if (!existing.imageUrl) existing.imageUrl = imageUrl(picture);
      if (!existing.price) existing.price = amount(price);
      return;
    }
    found.set(productUrl,{productUrl,name,imageUrl:imageUrl(picture),currency,price:amount(price),via});
  }

  // Structured item lists and product cards may be supplied separately.
  function visit(obj, depth=0) {
    if (!obj || typeof obj !== "object" || depth > 6 || found.size >= 16) return;
    if (Array.isArray(obj)) {
      for (const row of obj.slice(0,80)) visit(row,depth+1);
      return;
    }
    const product = obj.item && typeof obj.item === "object" ? obj.item : obj;
    const offer = Array.isArray(product.offers) ? product.offers[0] : product.offers;
    const image = Array.isArray(product.image) ? product.image[0] : product.image;
    if (product.name) add(product.url || obj.url || offer?.url, product.name, image?.url || image,
      offer?.priceCurrency === currency ? offer.price : 0,"platform");
    for (const key of ["@graph","itemListElement","mainEntity"]) visit(obj[key],depth+1);
  }
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { visit(JSON.parse(match[1])); } catch { /* skip incomplete JSON-LD */ }
  }
  for (const match of html.matchAll(/<a\b([^>]{1,2200})>([\s\S]{0,16000}?)<\/a>/gi)) {
    if (found.size >= 16) break;
    const link = attr("<a "+match[1]+">","href");
    if (!itemUrl(market,link)) continue;
    const inner = match[2], img = inner.match(/<img\b[^>]*>/i)?.[0] || "";
    const text = plain(inner,decode);
    const split = text.match(market === "shopee" ? /(?:S?\$|SGD)\s*([\d,.]+)/i : /(?:[￥¥]|CNY)\s*([\d,.]+)/i);
    const label = attr(img,"alt") || attr("<a "+match[1]+">","title");
    const name = matches(query, label) ? label : text.slice(0,split?.index ?? text.length);
    // Avoid guessing currency from numbers, mixed currencies, crossed-out or ranged prices.
    const price = split && !/US\$|NT\$|HK\$|USD|JPY|TWD|MYR|<del\b|<s\b|line-through/i.test(inner)
      && !/^\s*[-~–至]\s*(?:[$¥￥]|\d)/.test(text.slice(split.index+split[0].length)) ? split[1] : "";
    add(link,name,attr(img,"data-src") || attr(img,"src"),price,"platform");
  }
  for (const row of indexed) add(row.url?.href || row.url, row.title, "", 0, "index");
  return [...found.values()];
}

async function publicList(market, query) {
  const {base} = platforms[market];
  const path = market === "shopee" ? "/list/" + query.split(/\s+/).map(encodeURIComponent).join("/") :
    "/search?q=" + encodeURIComponent(query);
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),3600);
  try {
    const res = await fetch(base + path,{redirect:"manual",signal:controller.signal,
      headers:{Accept:"text/html","Accept-Language":market==="shopee" ? "en-SG,en" : "zh-CN,zh"}});
    if (!res.ok || !/text\/html/i.test(res.headers.get("Content-Type") || "") || !res.body) return "";
    const reader=res.body.getReader(), decoder=new TextDecoder();
    let html="", total=0;
    while (true) {
      const {value,done}=await reader.read();
      if (done) break;
      html+=decoder.decode(value,{stream:true});
      total+=value.byteLength;
      if (total>=2500000) { await reader.cancel(); break; }
    }
    return html;
  } catch { return ""; }
  finally { clearTimeout(timer); }
}

export async function marketSearch(url, helpers) {
  const market=url.searchParams.get("market");
  const query=(url.searchParams.get("q") || "").normalize("NFKC").trim().replace(/\s+/g," ");
  if (!Object.hasOwn(platforms,market) || !/^[\p{L}\p{N} .+&'_-]{1,80}$/u.test(query)
      || !/[\p{L}\p{N}]/u.test(query) || /(?:^| )\.{1,2}(?: |$)/.test(query)) return {ok:false,products:[]};
  const cache=globalThis.caches?.default;
  const cacheKey=new URL("/commerce/results/v1/"+market,url.origin);
  cacheKey.searchParams.set("q",query);
  if (cache) {
    const hit=await cache.match(cacheKey.href).catch(()=>null);
    if (hit) return hit.json();
  }
  const html=await publicList(market,query);
  let products=parseListings(market,query,html,[],helpers);
  if (!products.length) {
    const rows=await helpers.search(platforms[market].site+" "+query).catch(()=>[]);
    products=parseListings(market,query,"",rows,helpers);
  }
  const result={ok:true,products,checkedAt:Date.now()};
  if (cache) await cache.put(cacheKey.href,new Response(JSON.stringify(result),{headers:{
    "Content-Type":"application/json","Cache-Control":"public, max-age="+(products.length ? 900 : 90)
  }})).catch(()=>{});
  return result;
}
