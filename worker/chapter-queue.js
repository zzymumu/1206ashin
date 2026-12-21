// Each scheduled invocation advertises a short-lived inbox. Its decryption key
// is NOT persisted. A cron handler can outlive a mobile Safari connection, unlike
// fetch.waitUntil(), whose grace period after disconnect is only 30 seconds.
const curve={name:"ECDH",namedCurve:"P-256"};
const pair=()=>crypto.subtle.generateKey(curve,false,["deriveKey"]);
async function exchange(local,remote){
  const peer=await crypto.subtle.importKey("raw",remote,curve,false,[]);
  return crypto.subtle.deriveKey({name:"ECDH",public:peer},local.privateKey,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
const encode=text=>new TextEncoder().encode(text);
const receiptKey=token=>crypto.subtle.importKey("raw",Uint8Array.from(token.match(/../g),h=>parseInt(h,16)),"AES-GCM",false,["encrypt","decrypt"]);
async function seal(key,id,data,head=new ArrayBuffer(0)){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encode(id)},key,encode(JSON.stringify(data)));
  const bytes=new Uint8Array(head.byteLength+12+cipher.byteLength);
  bytes.set(new Uint8Array(head));bytes.set(iv,head.byteLength);bytes.set(new Uint8Array(cipher),head.byteLength+12);
  return bytes.buffer;
}
async function open(key,id,bytes){
  const raw=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:encode(id)},key,bytes.slice(12));
  return JSON.parse(new TextDecoder().decode(raw));
}
const receiptLife=86400000;
const lookup=(db,id,owner)=>db.prepare("SELECT state,packet,expires FROM chapter_jobs WHERE id=? AND owner=?").bind(id,owner).first();
const receiver=db=>db.prepare("SELECT slot,public_key,until_ms FROM chapter_receivers WHERE until_ms>? ORDER BY until_ms DESC LIMIT 1").bind(Date.now()+2000).first();
async function read(row,id,token){
  if(!row)return {state:"missing"};
  if(row.expires<=Date.now())return {state:"expired"};
  if(row.state==="ready")return {state:"ready",body:await open(await receiptKey(token),id,new Uint8Array(row.packet))};
  return {state:row.state};
}

export async function chapterEndpoint(request,env,respond,hash,validApi,retiredAction){
  if(request.method!=="POST")return respond({error:"Method not allowed"},405);
  const db=env?.DB;
  if(!db)return respond({state:"unavailable"},503);
  try{
    const raw=await request.text();
    if(encode(raw).length>1100000)return respond({error:"本局資料太長，請縮短劇本或世界書"},413);
    let args;
    try{args=JSON.parse(raw)}catch{}
    const {op,id,token,apiConfig,novelSimulator,push}=args||{};
    if(op==="check")return respond({available:!!await receiver(db)},200);
    if(!/^[a-f0-9]{32}$/.test(id)||typeof id!=="string"||typeof token!=="string"||!/^[a-f0-9]{64}$/.test(token))
      return respond({error:"無效的章節憑證"},400);
    const owner=await hash(token);
    if(op==="ack"||op==="cancel"){
      // A mobile cancel can overtake an upload. Retain only a short-lived
      // tombstone if the original request hasn't reached the queue yet.
      if(op==="cancel")await db.prepare("INSERT INTO chapter_jobs(id,owner,slot,state,expires) VALUES(?,?,'','cancelled',?) "+
        "ON CONFLICT(id) DO UPDATE SET state='cancelled',packet=NULL WHERE chapter_jobs.owner=excluded.owner")
        .bind(id,owner,Date.now()+120000).run();
      else await db.prepare("UPDATE chapter_jobs SET state='cancelled',packet=NULL WHERE id=? AND owner=? AND state='ready'")
        .bind(id,owner).run();
      return respond({state:"cancelled"},200);
    }
    const old=await lookup(db,id,owner);
    if(op==="status"||old)return respond(await read(old,id,token),200);
    if(op!=="start")return respond({error:"請重新開啟這一局"},400);
    const retired=retiredAction(novelSimulator);
    if(retired)return respond({error:retired},410);
    if(novelSimulator?.task!=="turn")return respond({error:"請重新開啟這一局"},400);
    let valid=false;
    try{valid=!!validApi(apiConfig)}catch{}
    if(!valid)return respond({error:"請到設定確認 API Key 與模型名稱"},400);
    const inbox=await receiver(db);
    if(!inbox)return respond({state:"unavailable"},503);
    const sender=await pair(), key=await exchange(sender,new Uint8Array(inbox.public_key));
    const header=await crypto.subtle.exportKey("raw",sender.publicKey);
    const packet=await seal(key,id,{token,apiConfig,novelSimulator,push},header);
    // Bound the work per receiver. The primary key makes retries idempotent.
    const inserted=await db.prepare("INSERT OR IGNORE INTO chapter_jobs(id,owner,slot,state,packet,expires) "+
      "SELECT ?,?,?,'queued',?,? WHERE ?<? AND (SELECT COUNT(*) FROM chapter_jobs WHERE slot=?)<12")
      .bind(id,owner,inbox.slot,packet,Date.now()+55000,Date.now(),inbox.until_ms,inbox.slot).run();
    if(inserted.meta.changes)return respond({state:"queued"},202);
    const existing=await lookup(db,id,owner);
    return existing?respond(await read(existing,id,token),200):respond({state:"unavailable"},503);
  }catch{return respond({state:"uncertain"},503)}
}

async function perform(db,inbox,row,generate,notify,hash){
  const {id,owner}=row,bytes=new Uint8Array(row.packet);
  const key=await exchange(inbox,bytes.slice(0,65));
  const {token,apiConfig,novelSimulator,push}=await open(key,id,bytes.slice(65));
  if(await hash(token)!==owner||novelSimulator?.task!=="turn")return;
  const claim=await db.prepare("UPDATE chapter_jobs SET state='running',packet=NULL,expires=? "+
    "WHERE id=? AND state='queued' AND expires>?").bind(Date.now()+360000,id,Date.now()).run();
  if(!claim.meta.changes)return;
  let body;
  try{
    const response=await generate({apiConfig,novelSimulator},async()=>{
      const current=await lookup(db,id,owner);
      return current?.state==="running" && current.expires>Date.now();
    });
    const data=await response.json();
    if(response.ok&&data.chapter?.scene)body=data;
    else if(typeof data.error==="string")body={error:data.error};
  }catch{}
  body||={error:"模型未能完成這一章，原進度和輸入已保留"};
  const packet=await seal(await receiptKey(token),id,body),expires=Date.now()+receiptLife;
  const saved=await db.prepare("UPDATE chapter_jobs SET state='ready',packet=?,expires=? WHERE id=? AND state='running'")
    .bind(packet,expires,id).run();
  if(!saved.meta.changes||!push||typeof push.deviceId!=="string"||typeof push.token!=="string")return;
  const device=await db.prepare("SELECT subscription_json FROM line_push_devices WHERE device_id=? AND token_hash=? AND enabled=1")
    .bind(push.deviceId,await hash(push.token)).first();
  if(device)await notify(JSON.parse(device.subscription_json),{novelJob:id,expires,success:!!body.chapter})
    .catch(()=>console.warn("Chapter saved without a push"));
}

export async function receiveChapters(env,generate,notify,hash,wait=ms=>new Promise(r=>setTimeout(r,ms))){
  const db=env?.DB;
  if(!db)return;
  const slot=crypto.randomUUID(),inbox=await pair(),now=Date.now(),until=now+76000;
  const publicKey=await crypto.subtle.exportKey("raw",inbox.publicKey);
  await db.batch([
    db.prepare("DELETE FROM chapter_receivers WHERE until_ms<=?").bind(now),
    db.prepare("DELETE FROM chapter_jobs WHERE expires<=?").bind(now),
    db.prepare("INSERT INTO chapter_receivers(slot,public_key,until_ms) VALUES(?,?,?)").bind(slot,publicKey,until)
  ]);
  const pending=[],seen=new Set();
  try{
    for(let n=0;n<14;n++){
      await wait(6500);
      const rows=await db.prepare("SELECT id,owner,packet FROM chapter_jobs WHERE slot=? AND state='queued' AND expires>?")
        .bind(slot,Date.now()).all();
      for(const row of rows.results){
        if(seen.has(row.id))continue;
        seen.add(row.id);
        pending.push(perform(db,inbox,row,generate,notify,hash).catch(()=>console.warn("Chapter delivery incomplete")));
      }
      if(Date.now()>until+1000||seen.size>=12)break;
    }
  }finally{await Promise.allSettled(pending)}
}


// Opt-in foreground fallback for a cold deployment, setup or recap. JSON
// whitespace keeps intermediaries active without exposing an unchecked draft.
export function chapterHeartbeat(turn,headers){
  let timer,closed=false;
  const body=new ReadableStream({
    async start(ctrl){
      const tick=()=>{if(!closed)ctrl.enqueue(encode(" \n"))};
      tick();timer=setInterval(tick,10000);
      try{
        const data=await (await turn).text();
        if(!closed)ctrl.enqueue(encode(data));
      }catch{
        if(!closed)ctrl.enqueue(encode(JSON.stringify({error:"暫時無法取得章節，原進度已保留"})));
      }finally{clearInterval(timer);if(!closed)ctrl.close()}
    },
    cancel(){closed=true;clearInterval(timer)}
  });
  const out=new Headers(headers);
  out.delete("Content-Length");out.set("Cache-Control","no-store, no-transform");
  return new Response(body,{headers:out});
}
