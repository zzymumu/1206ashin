import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const window={};
runInNewContext(readFileSync(new URL('../assets/luxury-catalog.js',import.meta.url),'utf8'),{window});
const {items,photo,price:quote,range,swatch}=window.LuxuryCatalog;

test("boutique covers, swatches and all size/color quotes are distinct and valid",()=>{
  const covers=new Set(), loaded=new Map();
  const read = file => JSON.parse(readFileSync(new URL('../assets/ecrin/'+file+'.json',import.meta.url),'utf8'));
  const sources = {...read("sources"),...read("looks-sources")};
  const seen=new Set();
  const ids=new Set(), categories=new Map(), labels=new Set(), brands=new Set();
  let variants=0,choices=0;
  for(const i of items){
    const {id,name,brand,category,price,description}=i;
    assert.match(id,/^[a-z0-9_-]+$/i);
    assert(!ids.has(id),id);
    ids.add(id);
    assert(!labels.has(brand+name),id);
    labels.add(brand+name);
    brands.add(brand);
    categories.set(category,(categories.get(category)||0)+1);
    for(const s of [id,name,brand,category,description,...i.colors,...i.sizes]){
      assert.equal(typeof s,'string');
      assert(s.trim().length>0,id);
    }
    assert.equal(i.sizes.length,new Set(i.sizes).size);
    assert.equal(i.colors.length,new Set(i.colors).size);
    assert(i.colors.length>=1 && i.sizes.length>=1);
    assert(Number.isInteger(price)&&price>0);
    const quotes=i.sizes.flatMap(s=>i.colors.map(c=>quote(i,c,s)));
    assert(quotes.every(q=>q>0&&Number.isInteger(q)),id);
    assert.equal(quotes[0],i.price,id);
    assert.equal(quote(i),i.price,id);
    assert.deepEqual([...range(i)],[Math.min(...quotes),Math.max(...quotes)],id);
    if(i.colors.length>1)assert.notEqual(quote(i,i.colors[1]),i.price,id);
    if(i.sizes.length>1)assert.notEqual(quote(i,i.colors[0],i.sizes[1]),i.price,id);
    choices+=quotes.length;
    const main=photo(i);
    assert.equal(main.key,id);
    assert(i.colors.includes(main.color),id);
    for(const c of i.colors){
      variants++;
      assert.match(swatch(c),/^#[a-f\d]{6}$/i);
      for(const s of [undefined,...i.sizes]) {
        const {batch,key,exact,color}=photo(i,c,s);
        assert.equal(exact,color===c);
        assert(i.colors.includes(color),id);
        assert(key===id||key.startsWith(id+"_"),key);
        if(i.arrival)assert(exact,key);
        if(seen.has(key))continue;
        seen.add(key);
        if(batch.startsWith("looks-")){
          if(!loaded.has(batch))loaded.set(batch,read(batch));
          const record=loaded.get(batch)[key];
          assert.equal(record.image,sources[key].image,key);
          assert.match(sources[key].page,/^https?:\/\//);
          for(const url of [record.image,...record.alternates])assert.match(url,/^https:\/\//);
          assert(!covers.has(record.image),key);
          covers.add(record.image);
          continue;
        }
        assert.match(batch,/^set-[0-9a-f]{12}$/);
        if(!loaded.has(batch))loaded.set(batch,read(batch));
        const data=loaded.get(batch)[key];
        assert(data && !covers.has(data),key+" missing or repeated photograph");
        covers.add(data);
        const bytes=Buffer.from(data,"base64");
        assert.equal(bytes.toString("ascii",0,4),"RIFF");
        assert.equal(bytes.toString("ascii",8,12),"WEBP");
        assert.equal(bytes.length,bytes.readUInt32LE(4)+8);
        assert.match(sources[key].page,/^https?:\/\//);
        assert.match(sources[key].image,/^https:\/\//);
      }
    }
  }
  assert.equal(covers.size,Object.keys(sources).length);
  assert(covers.size>=items.length && items.length>=317);
  assert(choices>variants && variants>items.length);
  assert(brands.has("Gibson"));
  assert(categories.has("樂團器材"));
});

test("Kelly Doll has one 15 cm size and four separately priced photographs",()=>{
  const p=items.find(i=>i.id==="hermes-kelly-doll");
  assert.equal(p.brand,"Hermès");
  assert.deepEqual([...p.sizes],["15 cm"]);
  const prices={"櫻花粉":848000,"愛馬仕橘":738000,"璀璨紅":768000,"領帶藍":798000};
  assert.deepEqual([...p.colors],Object.keys(prices));
  assert.equal(photo(p).color,"櫻花粉");
  assert.deepEqual([...range(p)],[738000,848000]);
  const shots=new Set();
  for(const [color,amount] of Object.entries(prices)){
    const view=photo(p,color);
    assert(view.exact && view.color===color,color);
    assert.equal(quote(p,color,"15 cm"),amount);
    shots.add(view.key);
  }
  assert.equal(shots.size,4);
  assert.equal(new Set(p.colors.map(swatch)).size,4);
});

test("classic bags and equipment can be ordered by finish and size",()=>{
  const item=id=>items.find(i=>i.id===id);
  for (const id of ['hermes-garden','hermes-birkin','gibson-les-paul','chanel-pearl-crush','chanel-pearl-square']){
    const p=item(id);
    assert(p.colors.length>1);
    assert.notEqual(quote(p,p.colors[1],p.sizes[0]),p.price);
    if(p.brand==='Hermès')assert(p.sizes.length>=3);
  }
});

test("all 16 signature bag finishes, winter accessories and trench presets are available",()=>{
  const expected=[
    ["lv-speedy", "老花棕", "25 cm"],
    ["lv-carryall", "老花棕", "MM 39 cm"],
    ["lv-onthego", "老花棕", "BB 18 cm"],
    ["lv-neverfull", "老花棕", "MM 31 cm"],
    ["hermes-picotin", "大象灰", "18 cm"],
    ["hermes-garden", "象牙白", "30 cm"],
    ["hermes-garden-leather", "黑色", "36 cm"],
    ["hermes-herbag", "象牙白", "31 cm"],
    ["gucci-marmont", "黑色", "小型 26 cm"],
    ["gucci-dion", "GG米棕色", "小型 28 cm"],
    ["gucci-horsebit", "GG米棕色", "25 cm"],
    ["gucci-jackie", "GG米棕色", "小型 28 cm"],
    ["chanel-classic", "黑色", "中型 25.5 cm"],
    ["chanel-19", "黑色", "26 cm"],
    ["chanel-22", "黑色", "小型 35 cm"],
    ["chanel-boy", "黑色", "中型 25 cm"]
  ];
  for(const [id,color,size] of expected){
    const p=items.find(item=>item.id===id);
    assert(p?.colors.includes(color)&&p.sizes.includes(size),id);
    assert(quote(p,color,size)>0);
    assert(photo(p,color).exact,id);
  }
  assert(items.filter(p=>p.category==="絲巾").length>=35);
  const trench=items.filter(p=>p.brand==="Burberry"&&p.name.includes("風衣"));
  assert(trench.length>=6);
  for(const coat of trench)assert(["沙色","黑色"].every(c=>coat.colors.includes(c)),coat.id);
});


test("each featured colorway has a matching photo and other finishes are labelled accurately",()=>{
  for(const id of ["hermes-birkin","hermes-garden","hermes-garden-leather","chanel-pearl-crush","chanel-pearl-square","chanel-pearl-vanity","lv-speedy","chanel-classic","dior-lady","gibson-les-paul","rtw-trench"]){
    const p=items.find(i=>i.id===id);
    assert(p.colors.every(c=>photo(p,c).exact),id);
    assert.equal(new Set(p.colors.map(c=>photo(p,c).key)).size,p.colors.length);
  }
  const sg=items.find(i=>i.id==="gibson-sg");
  assert(photo(sg,sg.colors[1]).exact);
  assert(items.some(p=>p.colors.some(c=>!photo(p,c).exact)));
  assert(items.filter(p=>p.arrival).length>=215);
  assert(items.filter(p=>p.brand==="Jimmy Choo"&&p.heel).length>=10);
  for (const g of ["男","女"]) for(const cat of ["服裝","鞋履"]) {
    assert(items.filter(p=>p.gender===g&&p.category===cat&&p.arrival).length>=12);
  }
  const nord=items.find(p=>p.id==="nord-stage");
  assert.equal(new Set(nord.sizes.map(s=>photo(nord,nord.colors[0],s).key)).size,3);
});

test("device and fashion photo packs are local and cover the selected variants",()=>{
  const files = new Map(), stamps=new Set();
  for(const item of items){
    for(const color of item.colors) for(const size of item.sizes) {
      const {batch,local,key}=photo(item,color,size);
      if(!batch.startsWith("looks-") || stamps.has(key))continue;
      stamps.add(key);
      assert.match(local,/^local-[a-f0-9]{16}$/,key);
      if(!files.has(local))files.set(local,JSON.parse(readFileSync(new URL('../assets/ecrin/'+local+'.json',import.meta.url),'utf8')));
      const bytes=Buffer.from(files.get(local)[key],'base64');
      assert.equal(bytes.toString('ascii',0,4),'RIFF',key);
      assert.equal(bytes.toString('ascii',8,12),'WEBP',key);
      assert.equal(bytes.readUInt32LE(4)+8,bytes.length,key);
    }
  }
  assert(stamps.has("wear-chloe-ruffle")&&stamps.has("wear-miu-sailor"));
  assert(items.filter(x=>x.brand==='Acne Studios').length>=100);
  assert(items.filter(x=>x.category==='彩妝').length>=130);
  for(const kind of ['戒指','項鍊','手鐲'])assert(items.filter(p=>p.category==='珠寶' && p.name.includes(kind)).length>=20,kind);
  const apple={};
  runInNewContext(readFileSync(new URL('../assets/apple-products.js',import.meta.url),'utf8'),{window:apple});
  for (const family of new Set(apple.AppleProducts.map(p=>p.family))){
    const cover=apple.AppleProducts.find(p=>p.family===family).colors[0].image;
    assert.match(cover,/^assets\/store\/[\w-]+\.webp$/,family);
    const bytes=readFileSync(new URL('../'+cover,import.meta.url));
    assert.equal(bytes.toString("ascii",8,12),"WEBP");
  }
  const ipads=apple.AppleProducts.filter(p=>p.family==="iPad");
  const paths=new Set();
  for(const p of ipads)for(const c of p.colors){
    assert.match(c.image,/^assets\/store\/ipad[\w-]*\.webp$/);
    const bytes=readFileSync(new URL('../'+c.image,import.meta.url));
    assert.equal(bytes.toString("ascii",8,12),"WEBP");
    paths.add(c.image);
  }
  assert(ipads.length>=6 && paths.size>=18);
});

test("each makeup shade opens a separate local photo with the selected color",()=>{
  const makeup=items.filter(p=>p.category==="彩妝");
  const choices=makeup.filter(p=>p.colors.length>1);
  assert(choices.length>=120);
  for(const label of ["粉底","唇膏","腮紅","眼影","遮瑕","蜜粉"]){
    assert(choices.some(p=>p.name.includes(label)),label);
  }
  const packs=new Map(), seen=new Set();
  for(const p of makeup) for(const color of p.colors){
    const {key,local,batch}=photo(p,color);
    for(const size of p.sizes){
      const shot=photo(p,color,size);
      assert.equal(shot.color,color,p.id);
      assert.equal(shot.key,key,p.id);
    }
    const file=local||batch;
    if(!packs.has(file))packs.set(file,JSON.parse(readFileSync(new URL("../assets/ecrin/"+file+".json",import.meta.url),"utf8")));
    const data=packs.get(file)[key];
    assert.equal(typeof data,"string",key);
    assert(!seen.has(data),key);
    seen.add(data);
    assert.match(p.swatches?.[color]||swatch(color),/^#[a-f0-9]{6}$/i);
    const bytes=Buffer.from(data,"base64");
    assert.equal(bytes.toString("ascii",8,12),"WEBP",key);
    assert.equal(bytes.length,bytes.readUInt32LE(4)+8,key);
  }
  assert(seen.size>=590);
});
