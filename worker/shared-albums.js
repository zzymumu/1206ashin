// Called only after authentication. Membership is scoped to this game's player DB.
export async function sharedAlbums(db, me, body, respond) {
  const ok = (v={}) => respond({ok:true,...v},200);
  const fail = (error,status=400) => respond({error},status);
  const denied = () => fail("你已無法取用這個相簿",403);
  const q = (text,...a) => db.prepare(text).bind(...a);
  const rows = async (...a) => (await q(...a).all()).results;
  const id = () => crypto.randomUUID();
  const trim = (s,n) => typeof s==="string"?s.trim().slice(0,n):"";
  const now = Date.now(), op=body.op, title=trim(body.title,80), photo=trim(body.photo,80);
  const key = op==="create"?id():trim(body.album,80);
  // Pending invitations disclose only who invited you and the album name.
  if(op==="list"){
    const albums=await rows(`SELECT a.id,a.title,a.owner,p.display_name AS ownerName,s.status,
      CASE WHEN s.status='pending' THEN s.updated ELSE a.updated END AS updated,
      CASE WHEN s.status='member' THEN (SELECT COUNT(*) FROM shared_photos f WHERE f.album=a.id) END AS count,
      CASE WHEN s.status='member' THEN (SELECT f.id FROM shared_photos f WHERE f.album=a.id ORDER BY f.created DESC LIMIT 1) END AS cover
      FROM photo_subscribers s JOIN photo_albums a ON a.id=s.album JOIN players p ON p.id=a.owner
      WHERE s.player=? ORDER BY updated DESC`,me);
    return ok({albums,me});
  }
  if(op==="thumbs"){
    const ids=Array.isArray(body.ids)?[...new Set(body.ids.filter(v=>typeof v==='string'&&v.length<=80))]:[];
    if(!ids.length||ids.length>24)return fail("請分批讀取照片");
    const photos=await rows(`SELECT f.id,f.thumb FROM shared_photos f
      JOIN photo_subscribers s ON s.album=f.album WHERE s.player=? AND s.status='member'
      AND f.id IN (${ids.map(()=>'?').join(',')})`,me,...ids);
    return ok({photos});
  }
  if(op==="respond"){
    const result=await (body.accept===true?
      q("UPDATE photo_subscribers SET status='member',updated=? WHERE album=? AND player=? AND status='pending'",now,key,me):
      q("DELETE FROM photo_subscribers WHERE album=? AND player=? AND status='pending'",key,me)).run();
    if(!result.meta.changes)return fail("這份邀請已失效",409);
    await q("UPDATE photo_albums SET updated=? WHERE id=?",now,key).run();
    return ok();
  }
  const album=op==="create"?null:await q(`SELECT a.* FROM photo_albums a JOIN photo_subscribers s
    ON a.id=s.album WHERE a.id=? AND s.player=? AND s.status='member'`,key,me).first();
  if(!album&&op!=="create")return denied();
  const owner=album?.owner===me;
  const touch=()=>q("UPDATE photo_albums SET updated=? WHERE id=?",now,key);
  if(op==="create"||op==="invite"){
    if(op==="invite"&&!owner)return denied();
    if(op==="create"&&!title)return fail("請輸入相簿名稱");
    const ids=[...new Set(Array.isArray(body.people)?body.people:[])];
    if(ids.length>40||ids.some(x=>typeof x!=="string"||x===me||!x||x.length>100))return fail("請檢查邀請名單");
    if(ids.length){
      const contacts=await rows(`SELECT CASE WHEN player_low=? THEN player_high ELSE player_low END AS pid
        FROM friendships WHERE player_low=? OR player_high=?`,me,me,me);
      const allowed=new Set(contacts.map(x=>x.pid));
      if(ids.some(x=>!allowed.has(x)))return fail("只能邀請已加入的玩家好友",403);
    }
    const cast=[...new Set(Array.isArray(body.cast)?body.cast:[])];
    if(cast.some(x=>!["monster","ashin","stone","masa","guanyou"].includes(x)))return fail("找不到這位角色");
    const invites=ids.map(pid=>q(`INSERT INTO photo_subscribers(album,player,status,updated)
      VALUES(?,?,'pending',?) ON CONFLICT(album,player) DO UPDATE SET updated=excluded.updated
      WHERE photo_subscribers.status='pending'`,key,pid,now));
    cast.forEach((actor,i)=>invites.push(q("INSERT OR IGNORE INTO photo_characters(album,character,joined) VALUES(?,?,?)",key,actor,now+3200+i*2400)));
    if(op==="create"){
      await db.batch([q("INSERT INTO photo_albums(id,title,owner,created,updated) VALUES(?,?,?,?,?)",key,title,me,now,now),
        q("INSERT INTO photo_subscribers(album,player,status,updated) VALUES(?,?,'member',?)",key,me,now),...invites]);
    }else await db.batch([...invites,touch()]);
    return ok({id:key});
  }
  if(op==="detail"){
    const people=await rows(`SELECT p.id,p.display_name AS name,s.status,s.updated FROM photo_subscribers s JOIN players p ON p.id=s.player
      WHERE s.album=? AND (s.status='member' OR ?=1) ORDER BY s.updated`,key,owner?1:0);
    const photos=await rows(`SELECT f.id,f.author,p.display_name AS name,f.created,f.caption,
      (SELECT COUNT(*) FROM shared_photo_notes n WHERE n.photo=f.id AND n.comment IS NULL) AS likes,
      (SELECT COUNT(*) FROM shared_photo_notes n WHERE n.photo=f.id AND n.comment IS NOT NULL) AS comments,
      EXISTS(SELECT 1 FROM shared_photo_notes n WHERE n.photo=f.id AND n.author=? AND n.comment IS NULL) AS liked
      FROM shared_photos f JOIN players p ON p.id=f.author WHERE f.album=? ORDER BY f.created DESC`,me,key);
    const activity=await rows(`SELECT n.photo,n.comment,n.created,p.display_name AS name FROM shared_photo_notes n
      JOIN shared_photos f ON f.id=n.photo JOIN players p ON p.id=n.author WHERE f.album=? ORDER BY n.created DESC LIMIT 45`,key);
    const cast=await rows("SELECT character AS id,joined FROM photo_characters WHERE album=? ORDER BY joined",key);
    return ok({album,photos,people,activity,cast,me});
  }
  if(op==="uncast"){
    if(!owner)return denied();
    await db.batch([q("DELETE FROM photo_characters WHERE album=? AND character=?",key,trim(body.person,50)),touch()]);
    return ok();
  }
  if(op==="remove"||op==="leave"){
    const who=op==="leave"?me:trim(body.person,100);
    if(who===album.owner||(!owner&&who!==me))return denied();
    await db.batch([q("DELETE FROM photo_subscribers WHERE album=? AND player=?",key,who),touch()]);
    return ok();
  }
  if(op==="delete"||op==="rename"||op==="posting"){
    if(!owner)return denied();
    if(op==="rename"&&!title)return fail("請輸入相簿名稱");
    if(op==="delete")await q("DELETE FROM photo_albums WHERE id=? AND owner=?",key,me).run();
    if(op==="rename")await q("UPDATE photo_albums SET title=?,updated=? WHERE id=? AND owner=?",title,now,key,me).run();
    if(op==="posting")await q("UPDATE photo_albums SET posting=?,updated=? WHERE id=? AND owner=?",body.enable===true?1:0,now,key,me).run();
    return ok();
  }
  if(op==="post"){
    if(!owner&&!album.posting)return fail("製作者已關閉參與者發佈",403);
    const jpeg=(v,max)=>typeof v==="string"&&v.length<max&&v.startsWith("data:image/jpeg;base64,/9j/")&&/^[a-zA-Z0-9+/]+=*$/.test(v.slice(23));
    if(!jpeg(body.data,960000)||!jpeg(body.thumb,45000))return fail("無法加入這張照片，請選擇較小的照片",413);
    const fid=id();
    const result=await db.batch([
      q(`INSERT INTO shared_photos(id,album,author,caption,created,thumb)
        SELECT ?,a.id,?,?,?,? FROM photo_albums a JOIN photo_subscribers s ON a.id=s.album
        WHERE a.id=? AND s.player=? AND s.status='member' AND (a.posting=1 OR a.owner=?)`,fid,me,trim(body.caption,1000),now,body.thumb,key,me,me),
      q("INSERT INTO shared_photo_media(photo,data) SELECT id,? FROM shared_photos WHERE id=?",body.data,fid),
      q("UPDATE photo_albums SET updated=? WHERE id=? AND EXISTS(SELECT 1 FROM shared_photos WHERE id=?)",now,key,fid)
    ]);
    if(!result[0].meta.changes)return denied();
    return ok({id:fid});
  }
  const item=await q("SELECT author FROM shared_photos WHERE id=? AND album=?",photo,key).first();
  if(!item)return fail("找不到這張照片",404);
  if(op==="view"){
    const file=await q(`SELECT m.data FROM shared_photo_media m JOIN shared_photos f ON f.id=m.photo
      JOIN photo_subscribers s ON s.album=f.album WHERE s.player=? AND s.status='member' AND f.album=? AND f.id=?`,me,key,photo).first();
    if(!file)return denied();
    const notes=await rows(`SELECT n.id,n.author,p.display_name AS name,n.comment,n.created FROM shared_photo_notes n
      JOIN players p ON p.id=n.author WHERE n.photo=? ORDER BY n.created`,photo);
    return ok({data:file.data,notes});
  }
  if(op==="drop"){
    if(!owner&&item.author!==me)return denied();
    await db.batch([q("DELETE FROM shared_photos WHERE id=? AND album=?",photo,key),touch()]);
  }else if(op==="like"){
    await db.batch([body.enable===true?
      q("INSERT OR IGNORE INTO shared_photo_notes(id,photo,author,created) VALUES(?,?,?,?)",id(),photo,me,now):
      q("DELETE FROM shared_photo_notes WHERE photo=? AND author=? AND comment IS NULL",photo,me),touch()]);
  }else if(op==="comment"){
    const message=trim(body.comment,600);
    if(!message)return fail("請輸入留言");
    await db.batch([q("INSERT INTO shared_photo_notes(id,photo,author,comment,created) VALUES(?,?,?,?,?)",id(),photo,me,message,now),touch()]);
  }else if(op==="uncomment"){
    await db.batch([q("DELETE FROM shared_photo_notes WHERE photo=? AND id=? AND comment IS NOT NULL AND (author=? OR ?=1)",photo,trim(body.note,80),me,owner?1:0),touch()]);
  }else return fail("不支援的相簿操作");
  return ok();
}
