import "../assets/line-moments.js";

// Only individual, reviewed public previews. No post pages, profile feeds,
// client-provided URLs, accounts or redirects to arbitrary hosts.
const reviewed=new Map([
  ["blue",["https://www.instagram.com/p/DaS0yZBsCBx/media/?size=m","80db63f49679de395cc2595aa28e30bcad7e70e9cbb984fc48bd7d7fd3fa5d7f"]],
  ["lamp",["https://www.instagram.com/p/DPB2O6wkxj7/media/?size=m","757ab13a7736e1d5c23270ff9f382d99eefbd3462f27f85d1eec94daaf6c4ca8"]],
  ["moon",["https://www.instagram.com/p/DPB2O6dE4-t/media/?size=m","84425b7f403cfe6ed2fb7ebfd66ed5f7a5fbba75ebb82bfa90f96427c09fd417"]],
  ["cloud",["https://www.instagram.com/p/DPB2O6dE3hV/media/?size=m","a5ec7a299cb5f6e3e537f993726c5c671a5a60bf43e158b6aca24409ad4aa012"]],
  ["bridge",["https://www.instagram.com/p/DPB2O6zk7Wv/media/?size=m","5923cdd472ece9616f0556f37e95abedfcd455f3d6b6d9d208c92673b9f207a0"]],
  // https://news.nextapple.com/entertainment/20231128/93F04E987FA637147867C4D6B65E7110
  ["room",["https://static-cdn.nextapple.tw/prod/2023-11/93F04E987FA637147867C4D6B65E7110/cf7e96bed7489eaf7e06db1924282a1c_512.webp","e1d6ec6e7c9041288c16980776c4178d1280bee06dd51685d3870c872dfd479c"]],
  // https://star.ettoday.net/news/320176
  ["closeup",["https://cdn2.ettoday.net/images/512/d512656.jpg","ca4afcca0fc55d51cfe65bf30cf8aaa483c7402f7f97129c01362d24f4c863c3"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1679761680.A.28F
  ["pedals",["https://i.imgur.com/gIlzs6x.jpg","b3e88cb9c2011b1401b1584a5a48a3ba589be0fa7b747517122c13588e7dc81c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1473524877.A.D75
  ["banana",["https://i.imgur.com/IIDC03m.jpg","f15c7d366caeed802ae14910bb3d611504bf398a8ef00c1dac955be9e499084a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1541974382.A.3F1
  ["sea",["https://i.imgur.com/ycHZM8P.jpg","5ac71ebaf289c5a74c320f25c83f902bd764744ba74b2edb2f667e4d7855e3a6"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1480347265.A.35F
  ["rainbow",["https://i.imgur.com/z110UgK.jpg","b6f316fe8778a5ebc0782b694fa6b0dc5a2b12193fe21ad704ca58af3211b71a"]],
  // https://star.ettoday.net/news/154816
  ["cats",["https://cdn2.ettoday.net/images/237/d237791.jpg","6fe660845797a1fad4f761cbb9cf1a56de329d18c7a644aa8fa050e0deb13fce"]],
  // https://star.ettoday.net/news/154816
  ["lap",["https://cdn2.ettoday.net/images/237/d237793.jpg","3cf4fa8a704342148214fbabd6e7b62cd0c49f8fa76a5ccafe68d00127525641"]],
  // https://star.ettoday.net/news/154816
  ["paw",["https://cdn2.ettoday.net/images/237/d237790.jpg","ffe2a77cd55ea8c2295f4f758a9cdd86f7c2aa38a60c4be47f10b513c03a1f94"]],
  // https://star.ettoday.net/news/741262
  ["red",["https://cdn2.ettoday.net/images/1927/d1927004.jpg","f8551a834f37b3d9e73ba645eaceb27a2cc26857b1ab419a303e72a974defbc3"]],
  // https://star.ettoday.net/news/16283
  ["fingers",["https://cdn2.ettoday.net/images/26/d26916.jpg","fd73f1f67b4eeeb71384b83de8ed7ec0895c4fbe9f258f6ff5ae76cf7b407cf6"]],
  // https://star.ettoday.net/news/16283
  ["tape",["https://cdn2.ettoday.net/images/26/d26917.jpg","f112608784ee22bceeb093f144b37049d6e304ed4ea5beb3b1c8f0d77c454cdb"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1616337907.A.3BD
  ["jacket",["https://i.imgur.com/r2XBuOF.jpg","ff955f3134a907bc6a7ad6db58f2984d08b57e35c99332db9a2a4cf71c95f868"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1616231207.A.7FA
  ["pick",["https://i.imgur.com/twU8fAi.jpg","43f7938e11d7309f38597a7d8993df63de17e326809cd5130bcbd9596296a02c"]],
  // https://m.weibo.cn/status/4150611424846783
  ["write",["https://wx1.sinaimg.cn/large/64cf9bdcgy1fjf06eo8n4j21400qon2n.jpg","e472ac5afa8608d2d1aaeb564cbda7e76c3526897cb7db59aca5c3382f43bf00"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1283802903.A.94F
  ["kibble",["https://ss8.sinaimg.cn/orignal/64cf9bdcg8f9c91cd99b7&690","f2cc0f32ea6bd21d4eaa2c62b614f816b41eee326a4942f65ea2ee1706b43aef"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1366469671.A.D7B
  ["dusk",["https://ww3.sinaimg.cn/large/64cf9bdcgw1e3wgkbittqj216o1kwe2l.jpg","f98364de9e068931e8c86f9a45b63f7b6b43176109cf12caab21eed755be6c0e"]],
  // https://www.sina.cn/news/detail/4578145183997313.html
  ["bowl",["https://wx3.sinaimg.cn/middle/001nBTAIgy1glaxr7so55j60zo0zoavc02.jpg","e0b24ef6bf4ffe20c3eea6dffd087b2bca68f4a059256b81f5d95190a063c614"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1542127769.A.B1B
  ["score",["https://i.imgur.com/ATfnHtV.jpg","bf842bf95d016b541c3422db890ecc49f82ef74f0cad08bdd6a81c6975889e6a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1537704237.A.821
  ["market",["https://i.imgur.com/bdl3ASR.jpg","b6da13b632aa2a2eaa3e0fde5e69cb13351b9ef7a966af7fa6953abc0aae3366"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1537704237.A.821
  ["fruit",["https://i.imgur.com/QwKfF1S.jpg","a34cf588e19dd680e82172b86df71cc54e3ed99ee4f6722ddcd8cf2eb6f5f044"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1536502133.A.6C6
  ["soup",["https://i.imgur.com/vXsfYA4.jpg","a520bbefd8fa7630b4178af7bb823fcee2343f6ab1dfb4317b27dae47d657f34"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1527758948.A.CF5
  ["coffee",["https://i.imgur.com/4ioKzhk.jpg","d406d7951a220445f61d38c0907978db2be22807b6b836cab960dda056f54a06"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1495803366.A.150
  ["gold",["https://i.imgur.com/IcjWz1J.jpg","46f62d7c57e3c2a3581cf36fbcd24295235b1b2a506304656c2c93038462ae10"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1326100998.A.D19
  ["coat",["https://ww3.sinaimg.cn/large/64cf9bdcjw1dowax5xvy0j.jpg","9b17e799addd806048050a10092f448b584d36b4d3a19beb6fe3ad9ee1054d80"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1316103654.A.BBD
  ["hotpot",["https://ww2.sinaimg.cn/large/64cf9bdcgw1dl6ikqgocrj.jpg","95ae3c69aa2aee6f08a10ac676a24058bdbaabb095bcb6bc1ef6afb476124f73"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1293631211.A.C63
  ["nap",["https://ww1.sinaimg.cn/bmiddle/64cf9bdcjw6dcttw8bvwrj.jpg","b3e25f5062d65b08511b0abbfd445d9c35e54680e5326d196442a3ff8a690fcf"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1334837055.A.5CE
  ["wall",["https://ww3.sinaimg.cn/large/64cf9bdcgw1ds571c1w14j.jpg","005c36f248f080323ae3ccad3f946f1009df43baed92fc728ae76cae60f281f0"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1349250588.A.9C6
  ["sleep",["https://ww2.sinaimg.cn/large/64cf9bdcjw1dxi224328oj.jpg","69230769c65c88600ac62f4d71a34f52273c1bef3908fbf5b613399ab6187ebc"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1340541724.A.230
  ["airport",["https://ww1.sinaimg.cn/large/64cf9bdcjw1du9j25vm6ij.jpg","b3e4166a9391f1c116e878d2e6a3e4bf0e7d46ad6e057db430862302706f9560"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1559745914.A.4BE
  ["hide",["https://i.imgur.com/V2Jiodt.jpg","492e77407f3b318336905a958a3710037e9216b809488807dbf1ca9aa742321a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1554736337.A.EB5
  ["blossom",["https://i.imgur.com/pdk43cG.jpg","379860eb99459bb1d4dcc0c602ec8174d3057c8458a270b50991c928e72ae2f4"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1550143326.A.006
  ["plant",["https://i.imgur.com/3pRY1Dw.jpg","06cb27bcf1a7f47c1744e4e50e9b8635b370cc557483e2f6ac103fb11ebcdd5c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1546519940.A.BF1
  ["walk",["https://i.imgur.com/6z6N1BA.jpg","0fc60feeef16753b14650485d9b5de0b4a1162aa2bf0a8400ed69fd5acfcca92"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1543419324.A.9AB
  ["cook",["https://i.imgur.com/RvjUAHY.jpg","bf11b9cf0c2b289fbd338061d946172328d6042ae94c1e21e8cb4c379b388a24"]],
  // https://www.instagram.com/p/BoPEHAsHnBJ/
  ["shop",["https://i.imgur.com/NKjsfTN.jpg","e0d43a3fc6d474364d3793c12dfdaff22f7eb586bd468557f683c5e80d4add0a"]],
  // https://www.instagram.com/p/BoPEHAsHnBJ/
  ["duck",["https://i.imgur.com/y264JZS.jpg","160264ede19d2d9c181140c80ca6aebed9a452deb9fac8e1e3f76a55070eb7d5"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1537620632.A.6A6
  ["night",["https://i.imgur.com/LY6fv2t.jpg","9a2b5fa29152974ac245f49302928622cf0a6e2aa6d08df71ad57479dced83e9"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1537543448.A.864
  ["oyster",["https://i.imgur.com/GCiwgt2.jpg","0cb92731804f673db14450e786959fea4dcc6929dbf5d36c57e9376f82367a21"]],
  // https://www.facebook.com/279055845446523/posts/2236525989699489/
  ["floor",["https://i.imgur.com/kjoGw5n.jpg","9f6c55b185fa6e7f16b4fc17f3226a361961a4fbadfb41fb0c62879c50550854"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1544896606.A.ACB
  ["stool",["https://i.imgur.com/bbI00x4.jpg","d310332f06348a32d9f808fa61269d58a8a742798dfbc9bb74ed4750e35345b2"]],
  // https://star.ettoday.net/news/3089220
  ["noodles",["https://cdn2.ettoday.net/images/8551/e8551129.jpg","9161895ff658aca227c02db3d8c4714ca7db0902e4031ef5233e7dadc8a55e2f"]],
  // https://www.ettoday.net/news/20191006/1551076.htm
  ["sketch",["https://cdn2.ettoday.net/images/4420/d4420441.jpg","4dc56dccffb3120c0a9e9e070d125cb34171d04050733378a77be4a222bcdee0"]],
  // https://star.ettoday.net/news/636593
  ["snow",["https://cdn2.ettoday.net/images/1568/d1568932.jpg","a4329547bebb16388ae5e5cea78e84e54885180b8c2dbd7cce6cc83902ba20f6"]],
  // https://star.ettoday.net/news/1868823
  ["slurp",["https://cdn2.ettoday.net/images/5312/5312688.jpg","0bc8ff1c5c2562e4d22b528ba496ae9283124766fccfa8d9067a6ec54829be4a"]],
  // https://star.ettoday.net/news/1868823
  ["chopsticks",["https://cdn2.ettoday.net/images/5312/5312687.jpg","bf7148721bf59984b6cc0215f6fe0dec7f06a28d541789bb72ae7d81258e6ce9"]],
  // https://star.ettoday.net/news/1868823
  ["grin",["https://cdn2.ettoday.net/images/5312/5312686.jpg","ddcda3eda3f5985bc2214ff6432e1910323e3a16319cb0a37a01d6d52ed7ea51"]],
  // https://star.ettoday.net/news/1482282
  ["window",["https://cdn2.ettoday.net/images/4212/d4212168.jpg","26026b0777357029c39aacf41d2786303747b0d78b0063492d6e307aa4d378dc"]],
  // https://star.ettoday.net/news/1427274
  ["glance",["https://cdn2.ettoday.net/images/4040/d4040731.jpg","63ba2e552a07bc24abe886d3c7857d9697ed74bbb1282aed201e9392c50adef6"]],
  // https://star.ettoday.net/news/1232477
  ["chair",["https://cdn2.ettoday.net/images/3476/d3476372.jpg","7544bcd4b0535ee6ce5c64375a65e1177715cf5d36f938836ae79178bdaf43df"]]
]);

// Public IG cards use just the individually reviewed 320px thumbnails.
// Never fetch a carousel, related posts or login pages.
import {smallCards} from "./line-moment-cards.js";
async function fetchPhoto(src,type,timeout){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{
    const r=await fetch(src,{redirect:"manual",signal:controller.signal});
    if(r.status>=500||r.status===408)return null;
    if(r.status!==200 || r.headers.get("Content-Type")?.split(";")[0]!==type ||
       Number(r.headers.get("Content-Length"))>1200000)return false;
    const bytes=await r.arrayBuffer();
    return bytes.byteLength<=1200000&&bytes;
  }catch{return null}
  finally{clearTimeout(timer)}
}

export async function linePreview(request,url,headers,ctx){
  const key=url.pathname.slice("/line-moments/".length);
  const miss=()=>new Response(null,{status:404,headers:{...headers,"Cache-Control":"no-store"}});
  if(request.method!=="GET" || url.search || !reviewed.has(key) ||
    request.headers.get("Origin")!=="https://zzymumu.github.io")return miss();
  const [src,expected]=reviewed.get(key);
  const type=src.endsWith(".webp")?"image/webp":"image/jpeg";
  const cacheKey=url.origin+"/line-moments/cache/"+expected;
  const cache=globalThis.caches?.default;
  try{
    let bytes,remote=false;
    if(smallCards.has(key)){
      bytes=Uint8Array.from(atob(smallCards.get(key)),ch=>ch.charCodeAt(0));
    }else{
      try{bytes=await (await cache?.match(cacheKey))?.arrayBuffer()}catch{}
      if(!bytes){
        remote=true;
        // One retry for a slow connection or a transient server error only.
        bytes=await fetchPhoto(src,type,2400)??await fetchPhoto(src,type,3200);
      }
    }
    if(!bytes||bytes.byteLength>1200000)return miss();
    const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
    if(Array.from(hash,n=>n.toString(16).padStart(2,"0")).join("")!==expected)return miss();
    // Cache by digest only, never by player or message. Check cached bytes on read too.
    if(remote&&cache&&ctx?.waitUntil){
      const entry=new Response(bytes,{headers:{"Content-Type":type,"Cache-Control":"public, max-age=21600, no-transform"}});
      ctx.waitUntil(cache.put(cacheKey,entry).catch(()=>{}));
    }
    return new Response(bytes,{headers:{...headers,"Content-Type":type,"X-Content-Type-Options":"nosniff",
      "Cache-Control":"private, max-age=86400, no-transform"}});
  }catch{return miss()}
}
