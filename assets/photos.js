/* Local Photos for the two phone games */
(()=>{
'use strict';
const photoGlyphs=(()=>{
  const solid=' fill="currentColor" stroke="none"';
  const p=(d,a='')=>'<path d="'+d+'"'+a+'/>';
  const c=(x,y,r,a='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+a+'/>';
  const box=(x,y,w,h,r=2.5,a='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"'+a+'/>';
  const ring=c(12,12,9.7);
  const heart='M12 21C10.2 19.7 2 13.8 2 8.3A5.4 5.4 0 0 1 12 5.4 5.4 5.4 0 0 1 22 8.3C22 13.8 13.8 19.7 12 21Z';
  const lens=c(10,10,7.6)+p('M15.5 15.5 22 22');
  const landscape=box(2,4,20,16,3)+c(7.3,9,1.65,solid)+p('M2.5 17.4 8 12.6l3 2.6 5.6-6 5.4 5.7');
  const undo=p('M8.6 4 2.8 9.7l5.8 5.7M3.5 9.7H15c8.2 0 8.2 10.3 0 10.3h-2');
  const before=p('M2 13V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2');
  const plus=p('M12 3v18M3 12h18');
  return {
    people:c(8.6,8,3.5)+p('M1 19c0-6.8 15.2-6.8 15.2 0 0 1.1-.6 1.6-1.6 1.6h-12Q1 20.6 1 19ZM14.5 4.1a3.5 3.5 0 1 1 .6 6.6M17.8 13c3 .4 5.2 1.9 5.2 4.5q0 1.6-1.7 1.6h-2.7'),
    refresh:p('M20.2 6v5h-5M20 10a8.4 8.4 0 1 0-.5 6'),
    comment:p('M12 3C6.2 3 2 6.6 2 11c0 2.7 1.6 5 4.3 6.5l-.8 4 5.2-2.5H12c5.8 0 10-3.6 10-8s-4.2-8-10-8Z'),
    library:before+box(5.8,7,16.2,14,2.4)+c(10.1,11.1,1.4,solid)+p('M6.2 18.7 11 14.5l2.4 2 4.4-4.8 4.2 4.7'),
    collections:p('M7 2.5h10M5 5.5h14')+box(2.6,8.5,18.8,13.2,3),
    album:box(3,2.5,18,19,3)+p('M7.5 3v18M11.5 7h5.7'),
    search:lens,plus,
    sort:p('M7 21V3m-4.5 4.5L7 3l4.5 4.5M17 3v18m-4.5-4.5L17 21l4.5-4.5'),
    more:[4.5,12,19.5].map(x=>c(x,12,1.8,solid)).join(''),
    video:box(1.5,5,14,14,3)+p('M15.5 10 22 6.4v11.2L15.5 14Z'),
    filter:p('M2 6.5h20M5.5 12h13M9 17.5h6',' stroke-width="2"'),
    heart:p(heart),heartFill:p(heart,' fill="currentColor"'),image:landscape,
    hidden:p('M3 2.5 21 21.5M5.9 6.2Q3.2 8.1 1.4 12q5.5 10.3 15.3 7M9.3 4.9q8.4-2 13.3 7.1-1.2 2.7-3.4 4.5M9.4 9.3a3.8 3.8 0 0 0 5.2 5.4'),
    eye:p('M1.3 12C6 2 18 2 22.7 12 18 22 6 22 1.3 12Z')+c(12,12,3.7),
    lock:box(4.8,10,14.4,11.8,2.5)+p('M7.6 10V6.8a4.4 4.4 0 1 1 8.8 0V10'),
    trash:p('M3 5.6h18M9 5.6V4a1.7 1.7 0 0 1 1.7-1.7h2.6A1.7 1.7 0 0 1 15 4v1.6M5.1 6l.8 13.5q.2 2.3 2.4 2.3h7.4q2.2 0 2.4-2.3L18.9 6M10 9.6l.2 8.1M14 9.6l-.2 8.1'),
    calendar:box(2.5,4.3,19,17.2,3)+p('M2.5 9h19M7.5 2v4M16.5 2v4M7 13h.5m4 0h.5m4 0h.5M7 17h.5m4 0h.5'),
    photoPlus:p('M12 4H5Q2 4 2 7v10q0 3 3 3h14q3 0 3-3v-6M2.5 17.2l5.4-4.5 3.1 2.7 5-5 6 6M18.8 1.6v6.2M15.7 4.7h6.2')+c(7.2,8.6,1.5,solid),
    zoomIn:lens+p('M6.5 10h7M10 6.5v7'),zoomOut:lens+p('M6.5 10h7'),
    check:p('M3.7 12.4 9.5 18 20.5 5.8',' stroke-width="2.4"'),
    close:p('M5.3 5.3l13.4 13.4M18.7 5.3 5.3 18.7',' stroke-width="2"'),
    back:p('M15.8 3.4 7.1 12l8.7 8.6',' stroke-width="2.4"'),
    forward:p('M8.2 3.4 16.9 12l-8.7 8.6',' stroke-width="2.4"'),
    share:p('M8 9H5.8q-2 0-2 2v8.7q0 2 2 2h12.4q2 0 2-2V11q0-2-2-2H16M12 14.8V1.7M7.8 5.9 12 1.7l4.2 4.2'),
    info:ring+c(12,7.3,1.35,solid)+p('M10.5 11H12v6m-1.8 0h3.7'),
    sliders:p('M2 5h3m4.5 0H22M2 12h12.5m4.5 0h3M2 19h5.5m4.5 0h10')+c(7.2,5,2.1)+c(16.8,12,2.1)+c(9.8,19,2.1),
    play:p('M5.5 4.2q0-2.8 2.4-1.4l13 7.8q2.3 1.4 0 2.8l-13 7.8q-2.4 1.4-2.4-1.4Z',solid),
    recover:p('M2.5 10V3.5M2.5 10H9M2.7 10a9.5 9.5 0 1 1 1.4 7'),
    pause:box(4.5,3,5.4,18,1.5,solid)+box(14.1,3,5.4,18,1.5,solid),
    undo,redo:'<g transform="translate(24 0) scale(-1 1)">'+undo+'</g>',
    filters:c(12,7.7,5.8)+c(7.6,15.5,5.8)+c(16.4,15.5,5.8),
    crop:p('M5.5 1.7v14.8q0 2 2 2h14.8M1.7 5.5h14.8q2 0 2 2v14.8'),
    rotate:box(3,9,12,12,2)+p('M21 15V9q0-5-5-5H8m3.5-3L8 4l3.5 3'),
    flip:p('M12 1.5v21M8.6 4.4v15.2H1.8Zm6.8 0v15.2h6.8Z'),
    aspect:box(2,5,20,14,2)+p('M7 5v14M17 5v14'),
    copy:box(8,7.8,13,14.2,2.5)+p('M16 4.5Q16 2 13.5 2h-8Q3 2 3 4.5v9.7q0 2.5 2.5 2.5'),
    download:p('M12 2v13m-5-5 5 5 5-5M3 15.5v3.3Q3 21 5.2 21h13.6q2.2 0 2.2-2.2v-3.3'),
    edit:p('M3.8 15.8 16.7 2.9q1.4-1.4 2.8 0l1.6 1.6q1.4 1.4 0 2.8L8.2 20.2l-5.8 1.4ZM14.6 5l4.4 4.4'),
    wallpaper:box(5,1.6,14,20.8,3)+p('M10.5 4.8h3M5 17q9-2.4 14-10M9 22q2-6 10-8'),
    person:c(12,7,4.5)+p('M3.6 19.5c0-7.3 16.8-7.3 16.8 0q0 1.8-1.9 1.8h-13q-1.9 0-1.9-1.8Z'),
    camera:p('M4.5 6.5h2.3l1.4-2.3Q8.8 3 10 3h4q1.2 0 1.8 1.2l1.4 2.3h2.3q3 0 3 3v8q0 3-3 3h-15q-3 0-3-3v-8q0-3 3-3Z')+c(12,13,4.3),
    pin:p('M12 3.5 20.5 12M13 4.5l-6.5 5-3 .3L14.2 20.5l.3-3 5-6.5M9 15l-6.5 6.5'),
    star:p('M12 1.6 15 9l7.7.5-6 5 2 7.4-6.7-4.3-6.7 4.3 2-7.4-6-5L9 9Z'),
    clock:ring+p('M12 6v6l4.2 2.4'),
    duplicate:before+box(6,7,16,14,2.5)+p('M14 10.5v7M10.5 14h7'),
    remove:ring+p('M7.4 12h9.2'),
    tickCircle:ring+p('M7 12.2 10.4 16 17 8.3'),
    stack:p('M12 2 1.5 7.6 12 13.1 22.5 7.6ZM2 12.3l10 5.2 10-5.2M2 16.9l10 5.2 10-5.2'),
    map:p('M2 5.4 8.6 2l6.8 3.4L22 2v16.6L15.4 22l-6.8-3.4L2 22ZM8.6 2v16.6M15.4 5.4V22'),
    screenshot:box(5,1.5,14,21,3)+p('M10.2 4.5h3.6M9.4 19.6h5.2'),
    expand:p('M3 10V3h7M3 3l7 7m4 4 7 7m-7 0h7v-7'),
    collapse:p('M3 10h7V3M3 3l7 7m4 4 7 7m0-7h-7v7'),
    revert:p('M8 1.6 3 6.5l5 4.9M3 6.5h10a7.5 7.5 0 1 1-7 10'),
    down:p('M4 8.5 12 16.5 20 8.5',' stroke-width="2.2"'),
    gif:p('M8.2 9a3.3 3.3 0 0 0-6.3 1.4v3.2a3.3 3.3 0 0 0 6.6 0V12H6M12.1 7v10M16.4 17V7h6M16.4 12h4.7')
  };
})();
function icon(name,size=22){
  const px=Number.isFinite(+size)&&+size>0?+size:22;
  const body=Object.prototype.hasOwnProperty.call(photoGlyphs,name)?photoGlyphs[name]:photoGlyphs.image;
  return '<svg aria-hidden="true" focusable="false" width="'+px+'" height="'+px+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
}

async function photoMetadata(file) {
  const type = (file.type || '').toLowerCase();
  const guess = !type || type === 'application/octet-stream';
  const video = type.startsWith('video/') || (guess && /\.(mov|m4v|mp4|webm|3gp|avi|mkv|ogv)$/i.test(file.name));
  const failure = () => new Error('無法讀取這個檔案，請選擇可播放的影片或圖片。');
  if (!file.size || (!video && !guess && !type.startsWith('image/'))) throw failure();

  function timestamp(value, zone) {
    const parts = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(value);
    if (!parts) return;
    const [, year, month, day, hour, minute, second] = parts.map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    if (year < 1000 || date.getUTCFullYear() !== year || date.getUTCMonth() + 1 !== month ||
        date.getUTCDate() !== day || hour > 23 || minute > 59 || second > 59) return;
    const offset = /^([+-])(\d\d):(\d\d)$/.exec(zone);
    if (offset && +offset[2] <= 14 && +offset[3] < 60) {
      return date.getTime() - (offset[1] === '-' ? -1 : 1) * (+offset[2] * 60 + +offset[3]) * 60000;
    }
    return new Date(year, month - 1, day, hour, minute, second).getTime();
  }

  // Offsets in EXIF are relative to the TIFF header, never the whole file.
  function readExif(tiff) {
    const fits = (p, size) => p >= 0 && p + size <= tiff.byteLength;
    if (!fits(0, 8)) return {};
    const order = tiff.getUint16(0);
    if (order !== 0x4949 && order !== 0x4d4d) return {};
    const u16 = p => tiff.getUint16(p, order === 0x4949);
    const u32 = p => tiff.getUint32(p, order === 0x4949);
    if (u16(2) !== 42) return {};
    function directory(offset) {
      if (!Number.isInteger(offset) || offset < 8 || !fits(offset, 2)) return () => {};
      const start = offset + 2, size = u16(offset) * 12;
      if (!fits(start, size)) return () => {};
      return (tag, index = 0) => {
        for (let p = start; p < start + size; p += 12) {
          if (u16(p) !== tag) continue;
          const kind = u16(p + 2), count = u32(p + 4);
          const unit = [0, 1, 1, 2, 4, 8][kind];
          if (!unit || index >= count) return;
          const pos = count * unit <= 4 ? p + 8 : u32(p + 8);
          if (!fits(pos, count * unit)) return;
          const at = pos + index * unit;
          if (kind === 1) return tiff.getUint8(at);
          if (kind === 3) return u16(at);
          if (kind === 4) return u32(at);
          if (kind === 5) return u32(at + 4) ? u32(at) / u32(at + 4) : undefined;
          let text = '';
          for (let i = 0; i < Math.min(count, 180); i++) {
            const c = tiff.getUint8(pos + i);
            if (!c) break;
            if (c >= 32 && c < 127 && c !== 60 && c !== 62) text += String.fromCharCode(c);
          }
          return text.trim();
        }
      };
    }
    const image = directory(u32(4));
    const exif = directory(image(0x8769)), gps = directory(image(0x8825));
    const result = {};
    const taken = timestamp(exif(0x9003), exif(0x9011)) ??
      timestamp(exif(0x9004), exif(0x9012)) ?? timestamp(image(0x132), exif(0x9010));
    if (Number.isFinite(taken)) result.takenAt = taken;
    const make = String(image(0x10f) || ''), model = String(image(0x110) || '');
    if (make || model) result.camera = model.toLowerCase().startsWith(make.toLowerCase()) ?
      model : [make, model].filter(Boolean).join(' ');
    const lens = exif(0xa434);
    if (typeof lens === 'string' && lens) result.lens = lens;
    const mm = exif(0x920a), f = exif(0x829d), seconds = exif(0x829a), iso = exif(0x8827);
    const round = n => Math.round(n * 100) / 100;
    const settings = [];
    if (Number.isFinite(mm) && mm > 0) settings.push(round(mm) + ' mm');
    if (Number.isFinite(f) && f > 0) settings.push('ƒ/' + round(f));
    if (Number.isFinite(seconds) && seconds > 0) {
      settings.push((seconds <= 0.5 ? '1/' + Math.round(1 / seconds) : round(seconds)) + ' s');
    }
    if (Number.isFinite(iso) && iso > 0) settings.push('ISO ' + iso);
    if (settings.length) result.exposure = settings.join(' · ');

    function coordinate(tag, positive, negative, max) {
      const ref = gps(tag - 1), d = gps(tag), m = gps(tag, 1), s = gps(tag, 2);
      if (![d, m, s].every(Number.isFinite) || m >= 60 || s >= 60) return;
      const n = d + m / 60 + s / 3600;
      if (n <= max && (ref === positive || ref === negative)) return ref === negative ? -n : n;
    }
    const lat = coordinate(2, 'N', 'S', 90), lon = coordinate(4, 'E', 'W', 180);
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      result.latitude = lat;
      result.longitude = lon;
    }
    return result;
  }

  async function jpegInfo() {
    if (video || (!guess && !/^image\/(p?jpeg|jpg)$/.test(type))) return {};
    const buf = await file.slice(0, 512 * 1024).arrayBuffer();
    const data = new DataView(buf);
    if (buf.byteLength < 4 || data.getUint16(0) !== 0xffd8) return {};
    let p = 2;
    while (p + 4 <= buf.byteLength && data.getUint8(p) === 0xff) {
      while (p < buf.byteLength && data.getUint8(p) === 0xff) p++;
      if (p + 3 > buf.byteLength) break;
      const marker = data.getUint8(p++);
      if (marker === 0xda || marker === 0xd9) break;
      const size = data.getUint16(p);
      if (size < 2 || p + size > buf.byteLength) break;
      if (marker === 0xe1 && size >= 16 && data.getUint32(p + 2) === 0x45786966 && data.getUint16(p + 6) === 0) {
        return readExif(new DataView(buf, p + 8, size - 8));
      }
      p += size;
    }
    return {};
  }

  const media = video ? document.createElement('video') : new Image();
  const url = URL.createObjectURL(file);
  let timer;
  try {
    const ready = new Promise((resolve, reject) => {
      media.onerror = () => reject(failure());
      if (video) {
        media.preload = 'metadata';
        media.muted = media.playsInline = true;
        media.onloadedmetadata = () => resolve();
      } else media.onload = () => resolve();
      media.src = url;
    });
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(failure()), 15000);
    });
    const [info] = await Promise.race([Promise.all([jpegInfo().catch(() => ({})), ready]), timeout]);
    info.width = video ? media.videoWidth : media.naturalWidth;
    info.height = video ? media.videoHeight : media.naturalHeight;
    if (!info.width || !info.height) throw failure();
    if (video && Number.isFinite(media.duration) && media.duration >= 0) info.duration = media.duration;
    const now = Date.now();
    if (info.takenAt == null) info.takenAt = Number.isFinite(file.lastModified) ? Math.min(file.lastModified, now) : now;
    return info;
  } finally {
    clearTimeout(timer);
    media.onload = media.onloadedmetadata = media.onerror = null;
    media.removeAttribute('src');
    if (video) media.load();
    URL.revokeObjectURL(url);
  }
}

// Same origin and object store as Camera, with no version change. Auxiliary
// rows have no image bytes and are skipped by the existing phone pickers.
const shelfId='@photos:settings',monthMs=30*86400000;
function libraryStore({openWallpaperDB,inStory,isStarter,readBlobAsArrayBuffer,newPhotoId}){
  async function run(mode,prepare){
    const db=await openWallpaperDB();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('photos',mode),s=tx.objectStore('photos');
      let value,reason;
      tx.oncomplete=()=>resolve(value);
      tx.onabort=()=>reject(reason||tx.error||Error('照片儲存失敗'));
      const fail=e=>{reason=e;try{tx.abort()}catch(_){}};
      const read=(req,step)=>{req.onsuccess=()=>{try{step(req.result)}catch(e){fail(e)}}};
      try{prepare(s,read,v=>{value=v})}catch(e){fail(e)}
    });
  }
  const allowed=r=>r&&!r.deleted&&(r.data||r.blob)&&!['avatar','sticker'].includes(r.album)&&inStory(r);
  const purge=(s,r)=>{if(isStarter(r.id))s.put({id:r.id,deleted:true});else s.delete(r.id)};
  function view(r){
    r=globalThis.LineMomentUI?.displayRecord?.(r)??r;
    const {data,ph={},blob,...rest}=r;
    const {original,...fields}=ph;
    return {...rest,...fields,original:!!original,blob:blob||new Blob([data],{type:r.type||'image/jpeg'})};
  }
  // In lock-screen sessions, only read keys created in this session.
  // Thumbnail reads avoid building blobs for the entire library.
  function camera(ids,latest=false){
    return run('readonly',(s,read,done)=>{
      const rows=[];
      let last=null,prefs={albums:[],cols:3};
      const collect=r=>{
        if(!allowed(r)||r.ph?.hidden||r.ph?.deletedAt)return;
        if(!latest)rows.push(view(r));
        else if(!last||r.createdAt>=last.createdAt)last=r;
      };
      const finish=()=>done(latest?(last?view(last):null):{list:rows,prefs});
      if(ids){
        let left=ids.size;
        if(!left)finish();
        for(const id of ids)read(s.get(id),row=>{collect(row);if(!--left)finish()});
      }else read(s.openCursor(),cursor=>{
        if(!cursor)return finish();
        const row=cursor.value;
        if(!latest&&row.id===shelfId)prefs={...prefs,...row};else collect(row);
        cursor.continue();
      });
    });
  }
  function load(){
    return run('readwrite',(s,read,done)=>{
      const list=[];
      let prefs={albums:[],cols:3};
      read(s.openCursor(),cursor=>{
        if(!cursor){done({list,prefs});return}
        const row=cursor.value;
        if(row.id===shelfId)prefs={...prefs,...row};
        else if(allowed(row)){
          if(row.ph?.deletedAt&&Date.now()-row.ph.deletedAt>=monthMs)purge(s,row);
          else list.push(view(row));
        }
        cursor.continue();
      });
    });
  }
  function settings(patch){
    return run('readwrite',(s,read,done)=>read(s.get(shelfId),old=>{
      const next={...old,...patch,id:shelfId};
      s.put(next);done(next);
    }));
  }
  // Read the latest bytes inside each write transaction. Do not overwrite
  // captions, replies or story references added since this app was opened.
  function change(items,op){
    return run('readwrite',(s,read,done)=>{
      const results=[];
      done(results);
      for(const item of items)read(s.get(item.id),row=>{
        if(!allowed(row)||row.ph?.deletedAt!==item.deletedAt)throw Error('照片已變動，請重新開啟圖庫');
        row.ph||={};
        const result=op(row,row.ph,s);
        if(result==='purge'){
          if(!row.ph.deletedAt)throw Error('請先移至最近刪除');
          purge(s,row);results.push({id:row.id,removed:true});return;
        }
        const out=result||row;
        s.put(out);
        const updated=view(out);
        if(out===row&&row.type===item.type&&row.ph.revision===item.revision)updated.blob=item.blob;
        results.push(updated);
      });
    });
  }
  async function add(file,meta,album){
    const data=await readBlobAsArrayBuffer(file);
    const row={id:newPhotoId(),name:file.name||'照片',type:meta.type||file.type,createdAt:Date.now(),
      data,album:'library',caption:'',ph:{...meta,imported:true,albums:album?[album]:[]}};
    return run('readwrite',(s,read,done)=>{s.add(row);done(view(row))});
  }
  function duplicate(items){
    return change(items,(r,p)=>({id:newPhotoId(),name:r.name,type:r.type,createdAt:Date.now(),
      data:r.data,blob:r.blob,album:'library',caption:r.caption||'',ph:{...p,albums:[],favorite:false,hidden:false}}));
  }
  async function edit(item,blob){
    const data=blob&&await readBlobAsArrayBuffer(blob);
    const meta=blob&&await photoMetadata(blob);
    return change([item],(r,p)=>{
      if(p.revision!==item.revision)throw Error('照片已變動，請重新開啟圖庫');
      if(data){
        if(!p.original)p.original={data:r.data,blob:r.blob,type:r.type,width:p.width,height:p.height};
        delete r.blob;r.data=data;r.type=blob.type;
        p.width=meta.width;p.height=meta.height;
      }else{
        if(!p.original)throw Error('找不到原始照片');
        const o=p.original;
        r.data=o.data;r.blob=o.blob;r.type=o.type;p.width=o.width;p.height=o.height;
        delete p.original;
      }
      p.revision=Date.now();
    });
  }
  return {load,change,settings,add,duplicate,edit,camera};
}

// The library owns the blob URLs. Only the current photo and a small strip are mounted.
function createMemories({host, items, title, url, icon, onClose}) {
  const list = items.filter(r => r && !r.deletedAt && !r.hidden && !/^video\//i.test(r.type || r.blob?.type || ''));
  const n = list.length, interval = 3000, events = new AbortController();
  const listen = (el, type, fn) => el.addEventListener(type, fn, {signal:events.signal});
  const get = s => host.querySelector(s);
  const clamp = i => Math.max(0, Math.min(n - 1, i));
  let index = 0, playing = n > 1, ended = false, disposed = false, gesture = null;
  let timer = 0, remaining = interval, deadline = 0, suspended = false;
  const button = (key, label, glyph) => '<button type="button" data-pm="'+key+'" aria-label="'+label+'">'+icon(glyph)+'</button>';
  host.innerHTML = '<div class="pm-head">'+button('close','關閉回憶','close')+
    '<div class="pm-heading"><strong></strong><span></span></div><div class="pm-count"></div></div>'+
    '<div class="pm-stage" tabindex="-1" role="group" aria-label="回憶照片"></div>'+
    '<div class="pm-bottom"><div class="pm-track" tabindex="0" role="slider" aria-label="瀏覽回憶" aria-valuemin="1"></div>'+
    '<div class="pm-controls">'+button('prev','上一張','back')+button('play','暫停','pause')+
    button('next','下一張','forward')+'</div></div>';
  const stage = get('.pm-stage'), track = get('.pm-track'), toggle = get('[data-pm=play]');
  get('.pm-heading strong').textContent = title || '回憶';
  get('.pm-bottom').hidden = n < 2;
  track.setAttribute('aria-valuemax', String(n));

  function schedule() {
    if (timer) {
      clearTimeout(timer);
      timer = 0;
      remaining = Math.max(0, deadline - performance.now());
    }
    if (disposed || !playing || suspended || document.hidden || gesture) return;
    deadline = performance.now() + remaining;
    timer = setTimeout(() => {
      timer = 0;
      if (!host.isConnected) return destroy();
      if (index < n - 1) show(index + 1);
      else {
        playing = false;
        ended = true;
        controls();
      }
    }, remaining);
  }
  function controls() {
    toggle.setAttribute('aria-label', playing ? '暫停' : ended ? '重新播放' : '播放');
    toggle.innerHTML = icon(playing ? 'pause' : 'play', 25);
    get('[data-pm=prev]').disabled = !index;
    get('[data-pm=next]').disabled = index >= n - 1;
  }
  function playPause() {
    if (n < 2) return;
    playing = !playing;
    if (ended) return show(0);
    controls();
    schedule();
  }
  function strip() {
    if (n < 2 || disposed) return;
    const limit = Math.max(1, Math.floor(track.clientWidth / 34));
    const count = Math.min(n, limit);
    // Sample long albums across the full timeline, matching the drag position.
    const selected = Math.floor(index * count / n);
    for (let i = 0; i < count; i++) {
      const which = i === selected ? index : i === count - 1 ? n - 1 : Math.ceil(i * n / count);
      let thumb = track.children[i];
      if (!thumb) {
        thumb = new Image();
        thumb.alt = ''; thumb.draggable = false; thumb.decoding = 'async';
        track.append(thumb);
      }
      if (thumb.dataset.pmIndex !== String(which)) {
        thumb.dataset.pmIndex = String(which);
        thumb.src = url(list[which]);
      }
      thumb.classList.toggle('pm-selected', which === index);
    }
    while (track.children.length > count) track.lastElementChild.remove();
    track.setAttribute('aria-valuenow', String(index + 1));
    track.setAttribute('aria-valuetext', '第 '+(index + 1)+' 張，共 '+n+' 張');
  }
  function show(next) {
    if (disposed || !list[next]) return;
    index = next;
    ended = false;
    clearTimeout(timer); timer = 0; remaining = interval;
    const item = list[index], date = new Date(item.takenAt ?? item.createdAt);
    get('.pm-heading span').textContent = Number.isFinite(+date) ?
      date.getFullYear()+'年'+(date.getMonth()+1)+'月'+date.getDate()+'日' : '';
    get('.pm-count').textContent = (index + 1)+' / '+n;
    const photo = new Image();
    photo.alt = item.name || '照片'; photo.draggable = false; photo.decoding = 'async';
    photo.onerror = () => {if (photo.parentNode === stage) stage.textContent = '無法載入這張照片'};
    stage.replaceChildren(photo);
    photo.src = url(item);
    strip(); controls(); schedule();
  }
  function close() {
    if (disposed) return;
    destroy();
    onClose?.();
  }
  listen(get('[data-pm=close]'), 'click', close);
  listen(get('[data-pm=prev]'), 'click', () => show(index - 1));
  listen(get('[data-pm=next]'), 'click', () => show(index + 1));
  listen(toggle, 'click', playPause);
  function seek(e) {
    const box = track.getBoundingClientRect();
    const width = Math.min(box.width, track.childElementCount * 34);
    if (!width) return;
    const fraction = (e.clientX - box.left - (box.width - width) / 2) / width;
    const target = clamp(Math.floor(fraction * n));
    if (target !== index) show(target);
  }
  for (const el of [stage, track]) {
    listen(el, 'pointerdown', e => {
      if (n < 2 || gesture || !e.isPrimary || e.button !== 0) return;
      gesture = {id:e.pointerId, x:e.clientX, y:e.clientY};
      el.setPointerCapture(e.pointerId);
      schedule();
    });
    listen(el, 'pointermove', e => {
      if (gesture?.id === e.pointerId && el === track && Math.abs(e.clientX - gesture.x) > 4) seek(e);
    });
    const finish = e => {
      if (gesture?.id !== e.pointerId) return;
      const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
      gesture = null;
      if (e.type === 'pointerup') {
        if (el === track) {
          const hit = document.elementFromPoint(e.clientX, e.clientY)?.dataset.pmIndex;
          if (Math.abs(dx) < 5 && hit != null) show(+hit);
          else seek(e);
        } else if (Math.abs(dx) > Math.max(32, Math.abs(dy))) show(index - Math.sign(dx));
        else if (Math.hypot(dx,dy) < 8) playPause();
      }
      schedule();
    };
    for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(el,type,finish);
  }
  listen(host, 'keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(n - 1);
    else if (e.key === ' ' && !e.target.closest('button')) playPause();
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  listen(document, 'visibilitychange', schedule);
  listen(window, 'pagehide', () => {suspended = true; gesture = null; schedule()});
  listen(window, 'pageshow', () => {suspended = false; schedule()});
  const resize = new ResizeObserver(strip);
  resize.observe(track);
  if (n) show(0);
  else stage.textContent = '沒有可播放的照片';
  stage.focus({preventScroll:true});
  function destroy() {
    if (disposed) return;
    disposed = true;
    clearTimeout(timer);
    resize.disconnect();
    events.abort();
    host.replaceChildren();
  }
  return destroy;
}

// URLs are leased by the surrounding Photos library, which also owns mutations.
// The still remains mounted, so swiping, zoom and sharing keep their usual target.
function addMotionButton({slide,record,host}){
  const image=slide.querySelector('.pv-image');
  if(!image||!record?.motion?.byteLength||!record.motionType?.startsWith('video/'))return ()=>{};
  const badge=document.createElement('button'),events=new AbortController();
  badge.type='button';badge.className='pv-motion-badge pv-glass';
  badge.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">'+
    '<circle cx="12" cy="12" r="10.5" stroke-dasharray=".3 3" stroke-linecap="round"/>'+
    '<circle cx="12" cy="12" r="7.2"/><circle cx="12" cy="12" r="3.65"/></svg><span>動態</span>';
  const label=badge.querySelector('span');
  const on=(type,fn)=>badge.addEventListener(type,fn,{signal:events.signal});
  let video,src,hold,played=false,timeout,reset;
  function status(state){
    badge.classList.toggle('is-playing',state==='play');
    label.textContent=state==='error'?'無法播放':'動態';
    badge.setAttribute('aria-label',state==='play'?'正在播放動態照片（靜音）':state==='error'?'無法播放，點一下重試':'播放動態照片（靜音）');
  }
  function sync(){
    if(!video)return;
    video.style.transition=image.style.transition;
    video.style.transform=image.style.transform;
  }
  const zoom=new MutationObserver(sync);
  function stop(){
    clearTimeout(timeout);clearTimeout(reset);zoom.disconnect();
    if(video){
      video.onended=video.onerror=video.onplaying=null;
      video.pause();video.removeAttribute('src');video.load();video.remove();video=null;
    }
    if(src){URL.revokeObjectURL(src);src=null}
    status('idle');
  }
  function play(){
    if(video||events.signal.aborted||!host.contains(slide)||!slide.contains(image))return;
    clearTimeout(reset);
    const clip=video=document.createElement('video');
    function fail(){
      if(video!==clip)return;
      stop();status('error');reset=setTimeout(()=>status('idle'),2200);
    }
    try{
      clip.className='pv-motion-clip';clip.setAttribute('aria-hidden','true');
      clip.playsInline=true;clip.muted=true;clip.defaultMuted=true;
      clip.disablePictureInPicture=true;clip.disableRemotePlayback=true;
      clip.onended=stop;clip.onerror=fail;
      clip.onplaying=()=>{clip.classList.add('is-playing');status('play')};
      src=URL.createObjectURL(new Blob([record.motion],{type:record.motionType}));
      sync();zoom.observe(image,{attributes:true,attributeFilter:['style']});
      slide.insertBefore(clip,badge);clip.src=src;
      timeout=setTimeout(fail,8000);
      clip.play().catch(fail);
    }catch{fail()}
  }
  // A held press also generates a click on release. Consume that click only.
  on('pointerdown',e=>{
    e.stopPropagation();
    if(!e.isPrimary||e.button!==0)return;
    played=false;clearTimeout(hold);
    badge.setPointerCapture(e.pointerId);
    hold=setTimeout(()=>{played=true;play()},310);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    on(type,e=>{e.stopPropagation();clearTimeout(hold)});
  }
  on('contextmenu',e=>e.preventDefault());
  on('click',e=>{
    e.stopPropagation();
    if(!played||e.detail===0)play();
    played=false;
  });
  status('idle');slide.append(badge);
  return ()=>{clearTimeout(hold);events.abort();stop();badge.remove()};
}

function createViewer({host,items,id,url,icon,escape,action,onChange,restricted=false}) {
  const events=new AbortController();
  const listen=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal:events.signal});
  const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
  const videoOf=r=>String(r?.type||r?.blob?.type||'').startsWith('video/');
  const motion=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const button=(key,title,glyph,extra='pv-glass',size=23,text='')=>
    '<button type="button" class="pv-button '+extra+'" data-pv="'+key+'" aria-label="'+title+'">'+icon(glyph,size)+text+'</button>';
  let list=[],index=-1,slide=null,media=null,source='',gone=false;
  let scale=1,x=0,y=0,peek=null,peekIndex=-1,drag=null,pinch=null,scrub=null;
  let pendingTap=0,priorTap=null;
  const active=new Map();
  const current=()=>list[index]||null;

  host.innerHTML='<div class="pv-stage" tabindex="0" role="group" aria-label="照片檢視器"></div>'+
    '<div class="pv-top">'+button('back','返回','back','pv-glass',24)+
    '<button class="pv-date pv-glass" type="button" aria-label="顯示照片資訊" aria-live="polite"></button>'+
    button('more','更多','more')+'</div>'+
    '<div class="pv-bottom"><div class="pv-track" role="group" aria-label="快速瀏覽"></div>'+
    '<div class="pv-controls" role="group" aria-label="照片工具"></div></div>';
  const get=s=>host.querySelector(s);
  const stage=get('.pv-stage'),track=get('.pv-track'),tools=get('.pv-controls'),dateButton=get('.pv-date');
  const chrome=[get('.pv-top'),get('.pv-bottom')];
  function immersive(on){
    host.classList.toggle('pv-immersive',on);
    chrome.forEach(el=>{el.inert=on});
    if(on)stage.focus({preventScroll:true});
  }
  function stamp(record){
    const date=new Date(record.takenAt||record.createdAt);
    if(!Number.isFinite(+date))return {day:'日期未知',time:''};
    const now=new Date(),yesterday=new Date();
    yesterday.setDate(now.getDate()-1);
    const day=date.toDateString()===now.toDateString()?'今天':
      date.toDateString()===yesterday.toDateString()?'昨天':
      (date.getFullYear()!==now.getFullYear()?date.getFullYear()+'年':'')+(date.getMonth()+1)+'月'+date.getDate()+'日';
    const h=date.getHours();
    return {day,time:(h<12?'上午':'下午')+(h%12||12)+':'+String(date.getMinutes()).padStart(2,'0')};
  }
  function controls(){
    const record=current(),removed=!!record?.deletedAt;
    tools.hidden=!record;dateButton.hidden=!record;dateButton.disabled=removed;
    get('[data-pv=more]').hidden=!record||removed;
    if(!record)return;
    const {day,time}=stamp(record);
    if(restricted){
      dateButton.disabled=true;get('[data-pv=more]').hidden=true;
    }
    dateButton.innerHTML='<strong>'+day+'</strong>'+(time?'<small>'+time+'</small>':'');
    dateButton.setAttribute('aria-label',day+' '+time+(removed?'':'，顯示資訊'));
    tools.classList.toggle('pv-deleted',removed);
    const focus=tools.contains(document.activeElement)?document.activeElement.dataset.pv:null;
    if(restricted){
      tools.innerHTML=button('trash','刪除','trash');
    }else if(removed){
      tools.innerHTML=button('delete','永久刪除','trash','pv-glass',19,'刪除')+
        button('recover','復原','recover','pv-glass',20,'復原');
    }else{
      tools.innerHTML=button('share','分享','share')+'<div class="pv-group pv-glass">'+
        button('favorite',record.favorite?'取消喜好項目':'加入喜好項目',record.favorite?'heartFill':'heart','pv-favorite',24)+
        button('info','資訊','info','',23)+(videoOf(record)||record.type==='image/gif'?'':button('edit','編輯','sliders','',23))+'</div>'+
        button('trash','刪除','trash');
      get('.pv-favorite').setAttribute('aria-pressed',String(!!record.favorite));
    }
    if(focus)tools.querySelector('[data-pv="'+focus+'"]')?.focus({preventScroll:true});
  }
  function strip(){
    track.hidden=list.length<2;
    if(track.hidden){track.replaceChildren();return}
    // Render only the visible window. Scrubbing very long albums must not mount
    // one decoder or request one object URL for every photo.
    const step=parseFloat(getComputedStyle(track).getPropertyValue('--pv-step'))||22;
    const count=Math.ceil(host.clientWidth/(2*step))+2;
    const fragment=document.createDocumentFragment();
    for(let i=Math.max(index-count,0);i<=Math.min(index+count,list.length-1);i++){
      const item=list[i],offset=i-index;
      const thumb=document.createElement('button');
      thumb.type='button';thumb.className='pv-thumb';thumb.dataset.index=String(i);
      thumb.style.setProperty('--pv-offset',(offset*step+Math.sign(offset)*13)+'px');
      thumb.setAttribute('aria-label',(videoOf(item)?'影片':'照片')+' '+(i+1)+' / '+list.length);
      if(!offset)thumb.setAttribute('aria-current','true');
      if(videoOf(item))thumb.innerHTML='<span class="pv-poster">'+icon('play',13)+'</span>';
      else {
        const img=document.createElement('img');
        img.alt='';img.draggable=false;img.decoding='async';img.src=url(item);
        thumb.append(img);
      }
      fragment.append(thumb);
    }
    track.replaceChildren(fragment);
  }
  function build(item,src,preview=false){
    const node=document.createElement('div');
    node.className='pv-slide';
    if(!item){
      node.innerHTML='<div class="pv-media-error">沒有照片或影片</div>';
      return node;
    }
    const movie=videoOf(item);
    const el=document.createElement(movie?'video':'img');
    if(movie){
      el.className='pv-video';el.playsInline=true;el.controls=!preview;el.preload='metadata';
      el.setAttribute('aria-label',item.name||'影片');
    }else{
      el.className='pv-image';el.draggable=false;el.decoding='async';el.alt=item.name||'照片';
    }
    if(preview)node.setAttribute('aria-hidden','true');
    el.addEventListener('error',()=>{
      if(el.parentNode!==node||!node.isConnected)return;
      node.innerHTML='<div class="pv-media-error">'+icon(movie?'video':'info',29)+(movie?'無法播放這部影片':'無法載入這張照片')+'</div>';
    },{once:true});
    node.append(el);el.src=src;
    if(!preview&&!movie&&item.motion&&!item.original&&!item.deletedAt)node.stopMotion=addMotionButton({slide:node,record:item,host});
    return node;
  }
  function release(node){
    if(!node)return;
    node.stopMotion?.();
    node.remove();
    const movie=node.querySelector('video');
    if(movie){movie.pause();movie.removeAttribute('src');movie.load()}
  }
  function clearPeek(){release(peek);peek=null;peekIndex=-1}
  function stopTap(){
    clearTimeout(pendingTap);
    pendingTap=0;priorTap=null;
  }
  function show(i,entry=0,force=false){
    if(gone||(!force&&(i===index||!list[i])))return;
    stopTap();active.clear();drag=pinch=null;
    index=i;
    const item=current(),src=item?url(item):'';
    clearPeek();
    if(!slide||source!==src||!item||!media?.isConnected||media?.tagName!==(videoOf(item)?'VIDEO':'IMG')){
      source=src;scale=1;x=y=0;
      stage.classList.remove('pv-enlarged');
      release(slide);
      slide=build(item,src);media=slide.firstElementChild;
      stage.append(slide);
      if(entry&&motion())slide.animate([{transform:'translateX('+entry+'px)'},{transform:'none'}],{duration:180,easing:'ease-out'});
    }else{
      slide.style.transform='none';
      if(!videoOf(item))media.alt=item.name||'照片';
    }
    stage.setAttribute('aria-label',item?(videoOf(item)?'影片':'照片')+' '+(index+1)+' / '+list.length:'沒有項目');
    controls();strip();
    if(!force&&item)onChange?.(item);
  }
  function update(next,newId){
    if(gone)return;
    const target=newId??current()?.id;
    list=next||[];
    const found=list.findIndex(item=>item.id===target);
    const nextIndex=found<0?Math.min(Math.max(0,index),list.length-1):found;
    if(!list.length)immersive(false);
    show(nextIndex,0,true);
  }
  function invoke(key){
    const item=current();
    if(!item&&key!=='back')return;
    if(item?.deletedAt&&!['back','delete','recover'].includes(key))return;
    if(['recover','delete'].includes(key)&&!item?.deletedAt)return;
    stopTap();action(key,item);
  }
  listen(host,'click',e=>{
    if(dateButton.contains(e.target)&&!dateButton.disabled){invoke('info');return}
    const btn=e.target.closest('[data-pv]');
    if(btn&&!btn.disabled){e.preventDefault();invoke(btn.dataset.pv)}
    const thumb=e.target.closest('.pv-thumb');
    if(thumb&&e.detail===0)show(Number(thumb.dataset.index));
  });
  // Keep pointer capture on the persistent track while its children are replaced.
  listen(track,'pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();stopTap();
    const thumb=e.target.closest('.pv-thumb');
    scrub={id:e.pointerId,start:e.clientX,index,hit:thumb?Number(thumb.dataset.index):index,moved:false};
    track.setPointerCapture(e.pointerId);
  });
  listen(track,'pointermove',e=>{
    if(!scrub||scrub.id!==e.pointerId)return;
    const dx=e.clientX-scrub.start;
    if(Math.abs(dx)>4)scrub.moved=true;
    if(scrub.moved)show(limit(scrub.index-Math.round(dx/16),0,list.length-1));
  });
  listen(track,'pointerup',e=>{
    if(!scrub||scrub.id!==e.pointerId)return;
    if(!scrub.moved)show(scrub.hit);
    scrub=null;
  });
  listen(track,'lostpointercapture',()=>{scrub=null});
  function pan(s,tx,ty,smooth=false){
    if(!media?.naturalWidth)return;
    const w=stage.clientWidth,h=stage.clientHeight;
    const fit=Math.min(w/media.naturalWidth,h/media.naturalHeight);
    const bound=(v,raw,n)=>{const d=Math.max(0,(raw*fit*s-n)/2);return limit(v,-d,d)};
    scale=s;x=bound(tx,media.naturalWidth,w);y=bound(ty,media.naturalHeight,h);
    stage.classList.toggle('pv-enlarged',s>1);
    media.style.transition=smooth&&motion()?'transform .22s ease-out':'none';
    media.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
  }
  function point(e){
    const box=stage.getBoundingClientRect();
    return {x:e.clientX-box.left-box.width/2,y:e.clientY-box.top-box.height/2};
  }
  function pair(){
    const [a,b]=active.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function tap(p){
    if(!priorTap||Math.hypot(p.x-priorTap.x,p.y-priorTap.y)>38){
      stopTap();priorTap=p;
      pendingTap=setTimeout(()=>{immersive(!host.classList.contains('pv-immersive'));stopTap()},250);
    }else{
      stopTap();
      if(!videoOf(current())){
        if(scale>1)pan(1,0,0,true);
        else pan(2.6,-p.x*1.6,-p.y*1.6,true);
      }
    }
  }
  function resetSlide(){
    clearPeek();
    slide.style.transition=motion()?'transform .2s ease-out':'none';
    slide.style.transform='none';
  }
  function swipe(dx){
    const dir=Math.sign(-dx),next=index+dir,w=stage.clientWidth+12;
    if(peekIndex!==next)clearPeek();
    if(list[next]&&!peek&&dir){
      peekIndex=next;peek=build(list[next],url(list[next]),true);
      stage.append(peek);
    }
    const offset=peek?dx:dx*.22;
    slide.style.transform='translateX('+offset+'px)';
    if(peek)peek.style.transform='translateX('+(offset+dir*w)+'px)';
  }
  listen(stage,'pointerdown',e=>{
    if(!current()||e.button!==0||active.size>=2)return;
    // Let native video controls own their complete hit area.
    if(e.target===media&&videoOf(current())&&e.clientY>media.getBoundingClientRect().bottom-66)return;
    const p=point(e);
    active.set(e.pointerId,p);
    if(e.target!==media||!videoOf(current()))stage.setPointerCapture(e.pointerId);
    slide.style.transition='none';
    if(active.size===1)drag={...p,tx:x,ty:y,time:performance.now(),axis:'',canTap:true};
    else{
      stopTap();clearPeek();slide.style.transform='none';
      pinch={...pair(),tx:x,ty:y,s:scale};drag=null;
    }
  });
  listen(stage,'pointermove',e=>{
    if(!active.has(e.pointerId))return;
    const p=point(e);
    active.set(e.pointerId,p);
    if(pinch&&active.size===2){
      const c=pair(),s=limit(pinch.s*c.d/pinch.d,1,6);
      pan(s,c.x-(pinch.x-pinch.tx)*s/pinch.s,c.y-(pinch.y-pinch.ty)*s/pinch.s);
      return;
    }
    if(!drag)return;
    const dx=p.x-drag.x,dy=p.y-drag.y;
    if(!drag.axis&&Math.hypot(dx,dy)<7)return;
    stopTap();
    if(!drag.axis)drag.axis=scale>1||!drag.canTap?'pan':Math.abs(dx)>Math.abs(dy)?'x':'y';
    if(drag.axis==='pan')pan(scale,drag.tx+dx,drag.ty+dy);
    else if(drag.axis==='x')swipe(dx);
    else slide.style.transform='translateY('+dy*.68+'px) scale('+(1-limit(dy/stage.clientHeight,0,.18))+')';
  });
  function finish(e){
    if(!active.delete(e.pointerId))return;
    const cancelled=e.type!=='pointerup';
    if(pinch){
      pinch=null;
      if(scale<1.05)pan(1,0,0,true);
      if(active.size)drag={...active.values().next().value,tx:x,ty:y,axis:'pan',canTap:false};
      return;
    }
    const start=drag;drag=null;
    if(!start||cancelled){resetSlide();return}
    const p=point(e),dx=p.x-start.x,dy=p.y-start.y;
    const speed=Math.abs(dx)/Math.max(1,performance.now()-start.time);
    if(start.axis==='pan')return;
    if(start.axis==='x'&&(Math.abs(dx)>stage.clientWidth*.2||(Math.abs(dx)>30&&speed>.42))){
      const dir=Math.sign(-dx);
      if(list[index+dir]){
        show(index+dir,dx+dir*(stage.clientWidth+12));return;
      }
    }
    resetSlide();
    if(start.axis==='y'&&Math.abs(dy)>68)invoke(dy>0?'back':'info');
    else if(!start.axis&&start.canTap&&Math.hypot(dx,dy)<8)tap(p);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(stage,type,finish);
  listen(stage,'contextmenu',e=>{if(!videoOf(current()))e.preventDefault()});
  listen(document,'keydown',e=>{
    if(gone||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||!host.isConnected||!host.getClientRects().length||host.closest('[inert]'))return;
    if(!host.contains(e.target)&&e.target!==document.body)return;
    const bounds=host.getBoundingClientRect();
    if(!host.contains(document.elementFromPoint(bounds.left+bounds.width/2,bounds.top+bounds.height/2)))return;
    if(e.target.tagName==='VIDEO'&&e.key!=='Escape')return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const dir=e.key==='ArrowRight'?1:-1;
      show(index+dir,dir*stage.clientWidth);
    }else if(e.key==='Escape'){
      if(scale>1)pan(1,0,0,true);
      else invoke('back');
    }else if(e.key==='ArrowUp')invoke('info');
    else if(e.key==='ArrowDown')invoke('back');
    else return;
    e.preventDefault();e.stopPropagation();
  });
  const resize=new ResizeObserver(()=>{
    if(gone)return;
    if(scale>1)pan(scale,x,y);
    strip();
  });
  resize.observe(host);
  update(items,id);
  stage.focus({preventScroll:true});
  return {current,update,destroy(){
    if(gone)return;
    gone=true;events.abort();resize.disconnect();stopTap();active.clear();
    clearPeek();release(slide);list=[];
    host.classList.remove('pv-immersive');host.replaceChildren();
  }};
}

// Editor coordinates are normalized to the current, oriented image, not to the
// phone display. The preview can therefore be resized without changing the crop.
function createEditor({host,record,url,icon,escape,onSave,onCancel,toast}){
  const $=selector=>host.querySelector(selector);
  const targets=(selector,fn)=>host.querySelectorAll(selector).forEach(fn);
  const button=(action,text,symbol)=>'<button type="button" data-pe="'+action+'" aria-label="'+text+'">'+(symbol?icon(symbol,21):text)+'</button>';
  const adjustments={exposure:'曝光',light:'亮部',shadow:'陰影',contrast:'對比',bright:'亮度',saturation:'飽和度',warmth:'色溫',vignette:'暈邊'};
  // Contrast, saturation, warmth and luminance for the full-strength looks.
  const looks=[
    ['原圖',1,1,0,0],['鮮明',1.12,1.32,0,5],['鮮暖',1.1,1.2,17,7],
    ['鮮冷',1.13,1.16,-17,6],['戲劇',1.35,.72,-4,-9],['單色',1.04,0,0,6],
    ['銀色',.87,0,0,11],['黑白',1.52,0,0,-5]
  ];
  const ratios=['自由','1:1','4:3','3:4','16:9','9:16'];
  const fresh=()=>({angle:0,flip:false,box:[0,0,1,1],ratio:0,look:0,amount:100,
    ...Object.fromEntries(Object.keys(adjustments).map(k=>[k,0]))});
  const reset=fresh();
  let state=fresh(),history=[JSON.stringify(state)],pos=0,tab='adjust',key='exposure';
  let ready=false,dead=false,saving=false,compare=false,pointer=null,paintId=0;
  const img=new Image(),clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  host.innerHTML='<div class="pe-top">'+button('cancel','取消')+
    '<div class="pe-history">'+button('undo','還原','undo')+button('redo','重做','redo')+'</div>'+button('save','完成')+'</div>'+
    '<div class="pe-stage"><div class="pe-image"><canvas aria-label="照片預覽"></canvas>'+
    '<div class="pe-mask" hidden><div class="pe-box" role="group" aria-label="裁切範圍" tabindex="0">'+
    ['nw','ne','sw','se'].map((d,i)=>'<button type="button" class="pe-corner" data-corner="'+d+'" aria-label="調整'+['左上','右上','左下','右下'][i]+'角"></button>').join('')+
    '</div></div></div><span class="pe-before" hidden>原圖</span></div>'+
    '<div class="pe-tools"><div class="pe-info">'+button('reset','重設')+'<output></output>'+button('compare','按住比對')+'</div>'+
    '<div class="pe-options"></div><div class="pe-control"></div></div>'+
    '<div class="pe-tabs">'+[['adjust','sliders','調整'],['filter','filters','濾鏡'],['crop','crop','裁切']].map(([id,sym,label])=>
      '<button type="button" data-pe="'+id+'">'+icon(sym,24)+'<span>'+label+'</span></button>').join('')+'</div>'+
    '<div class="pe-shade" role="status">正在載入照片⋯</div>'+
    '<div class="pe-confirm" role="dialog" aria-modal="true" aria-label="捨棄更動" hidden><div>'+button('discard','捨棄更動')+button('continue','繼續編輯')+'</div></div>';
  const stage=$('.pe-stage'),frame=$('.pe-image'),canvas=$('canvas'),box=$('.pe-box'),mask=$('.pe-mask');
  const shade=$('.pe-shade'),modal=$('.pe-confirm'),options=$('.pe-options'),controls=$('.pe-control');
  const find=name=>$('[data-pe="'+name+'"]');
  const announce=message=>{if(!dead)toast(message)};
  const changed=()=>state.flip||state.angle||state.box.some((x,i)=>Math.abs(x-reset.box[i])>1e-8)||
    (state.look&&state.amount>0)||Object.keys(adjustments).some(k=>state[k]!==0);
  function commit(){
    const next=JSON.stringify(state);
    if(history[pos]===next)return;
    history.splice(pos+1);history.push(next);
    if(history.length>60)history.shift();
    pos=history.length-1;sync();
  }
  function bounds(s,full){
    const odd=s.angle%2,W=odd?img.naturalHeight:img.naturalWidth,H=odd?img.naturalWidth:img.naturalHeight;
    const [x,y,w,h]=full?reset.box:s.box;
    const left=clamp(Math.round(x*W),0,W-1),top=clamp(Math.round(y*H),0,H-1);
    return {W,H,left,top,w:clamp(Math.round((x+w)*W)-left,1,W-left),h:clamp(Math.round((y+h)*H)-top,1,H-top)};
  }
  // Apply identical pixel operations to the thumbnail, preview and export.
  // Block processing avoids another full-size RGBA allocation on mobile Safari.
  function develop(ctx,s,w,h){
    if(!(s.look&&s.amount)&&!Object.keys(adjustments).some(k=>s[k]))return;
    const [,c,sat,t,l]=looks[s.look],a=s.amount/100;
    const contrast=(1+(c-1)*a)*Math.pow(2,s.contrast/100),saturation=(1+(sat-1)*a)*(1+s.saturation/100);
    const warm=t*a+s.warmth*.43,bias=128*(1-contrast)+l*a+s.bright*.92;
    const gain=contrast*Math.pow(2,s.exposure/78),lights=s.light*.72,shadows=s.shadow*.72,v=s.vignette/100;
    const step=Math.max(1,Math.floor(512000/w));
    for(let start=0;start<h;start+=step){
      const rows=Math.min(step,h-start),pixels=ctx.getImageData(0,start,w,rows),d=pixels.data;
      for(let y=0,i=0;y<rows;y++){
        const dy=((y+start+.5)*2/h-1)**2;
        for(let x=0;x<w;x++,i+=4){
          const r=d[i],g=d[i+1],b=d[i+2],m=.2126*r+.7152*g+.0722*b,p=m/255;
          const edge=v?Math.max(0,((x+.5)*2/w-1)**2+dy-.13)*v*.42:0;
          const factor=gain*(1-edge);
          const base=(m*(1-saturation)+lights*p*p+shadows*(1-p)*(1-p))*factor+bias;
          const mult=saturation*factor;
          d[i]=r*mult+base+warm;d[i+1]=g*mult+base+warm*.1;d[i+2]=b*mult+base-warm;
        }
      }
      ctx.putImageData(pixels,0,start);
    }
  }
  function render(dest,s,b,scale){
    const w=Math.max(1,Math.round(b.w*scale)),h=Math.max(1,Math.round(b.h*scale));
    if(dest.width!==w)dest.width=w;
    if(dest.height!==h)dest.height=h;
    const ctx=dest.getContext('2d',{willReadFrequently:true});
    if(!ctx)throw Error('照片太大，請先裁切再試一次');
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.scale(w/b.w,h/b.h);
    ctx.translate(b.W/2-b.left,b.H/2-b.top);
    if(s.flip)ctx.scale(-1,1);
    ctx.rotate(s.angle*Math.PI/2);
    ctx.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);
    ctx.restore();
    develop(ctx,s,w,h);
  }
  function moveBox(){
    const [x,y,w,h]=state.box;
    Object.assign(box.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
    const b=bounds(state,false);
    $('output').textContent=b.w+' × '+b.h;
  }
  function paint(){
    paintId=0;
    if(!ready||dead||saving)return;
    const cropping=tab==='crop'&&!compare,s=compare?reset:state;
    const b=bounds(s,cropping),pad=cropping?32:0;
    const fit=Math.min((stage.clientWidth-pad)/b.w,(stage.clientHeight-pad)/b.h);
    if(fit<=0)return;
    frame.style.width=b.w*fit+'px';frame.style.height=b.h*fit+'px';
    mask.hidden=!cropping;
    $('.pe-before').hidden=!compare;
    if(cropping)moveBox();
    render(canvas,s,b,Math.min(1,fit*Math.min(devicePixelRatio||1,2),1400/Math.max(b.w,b.h)));
  }
  function queue(){if(!paintId&&!dead)paintId=requestAnimationFrame(paint)}
  const observer=new ResizeObserver(queue);
  observer.observe(stage);
  function sync(){
    find('undo').disabled=!pos;find('redo').disabled=pos===history.length-1;
    find('reset').disabled=!changed()&&!state.ratio;
    find('save').disabled=!ready||saving;
    const range=controls.querySelector('input');
    if(range){
      const val=state[tab==='adjust'?key:'amount'];
      range.value=val;
      range.style.setProperty('--pe-pos',(val-range.min)/(range.max-range.min)*100+'%');
      $('output').textContent=tab==='adjust'?adjustments[key]+'  '+(val>0?'+':'')+val:
        looks[state.look][0]+(state.look?'  '+val:'');
    }else moveBox();
    targets('[data-key]',el=>{
      el.setAttribute('aria-pressed',key===el.dataset.key);
      el.classList.toggle('pe-adjusted',!!state[el.dataset.key]);
    });
    targets('[data-look]',el=>el.setAttribute('aria-pressed',+el.dataset.look===state.look));
    targets('[data-ratio]',el=>el.setAttribute('aria-pressed',+el.dataset.ratio===state.ratio));
  }
  function panel(){
    for(const t of ['adjust','filter','crop'])find(t).setAttribute('aria-pressed',tab===t);
    options.className='pe-options pe-'+tab;
    if(tab==='crop'){
      options.innerHTML=ratios.map((r,i)=>'<button type="button" data-ratio="'+i+'">'+r+'</button>').join('');
      controls.innerHTML=button('mirror','水平翻轉','flip')+button('rotate','向右旋轉','rotate')+button('full','重設裁切');
    }else{
      if(tab==='adjust'){
        options.innerHTML=Object.keys(adjustments).map(k=>'<button type="button" data-key="'+k+'">'+adjustments[k]+'</button>').join('');
      }else{
        options.innerHTML=looks.map(([name],i)=>'<button type="button" data-look="'+i+'"><canvas aria-hidden="true"></canvas>'+name+'</button>').join('');
        targets('[data-look]',el=>{
          const s={...state,look:+el.dataset.look,amount:100},b=bounds(s,false);
          render(el.firstElementChild,s,b,Math.min(1,144/Math.max(b.w,b.h)));
        });
      }
      const a=tab==='adjust';
      controls.innerHTML='<input type="range" aria-label="'+(a?adjustments[key]:'濾鏡強度')+'" min="'+(a&&key!=='vignette'?-100:0)+'" max="100" step="1" '+(!a&&!state.look?'disabled':'')+'>';
    }
    sync();
    const selected=options.querySelector('[aria-pressed=true]');
    if(selected)options.scrollLeft=selected.offsetLeft+selected.offsetWidth/2-options.clientWidth/2;
    queue();
  }
  function changeRatio(index){
    state.ratio=index;
    if(!index)return;
    const [rw,rh]=ratios[index].split(':').map(Number),{W,H}=bounds(state,true);
    const ratio=rw/rh*H/W;
    const w=Math.min(1,ratio),h=Math.min(1,1/ratio);
    state.box=[(1-w)/2,(1-h)/2,w,h];
  }
  function transform(action){
    const [x,y,w,h]=state.box;
    if(action==='rotate'){
      state.angle=(state.angle+(state.flip?3:1))%4;
      state.box=[1-y-h,x,h,w];
      if(state.ratio>1)state.ratio+=state.ratio%2?-1:1;
    }else if(action==='mirror'){
      state.flip=!state.flip;state.box=[1-x-w,y,w,h];
    }else{state.ratio=0;state.box=[0,0,1,1]}
  }
  function drag(corner,orig,dx,dy){
    const [x,y,w,h]=orig;
    if(!corner){
      state.box=[clamp(x+dx,0,1-w),clamp(y+dy,0,1-h),w,h];
    }else{
      const west=corner.includes('w'),north=corner.includes('n');
      const ax=west?x+w:x,ay=north?y+h:y,limitW=west?ax:1-ax,limitH=north?ay:1-ay;
      const fw=frame.clientWidth||1,fh=frame.clientHeight||1;
      let width=w+(west?-dx:dx),height=h+(north?-dy:dy);
      if(state.ratio){
        const k=((width*w*fw*fw)+(height*h*fh*fh))/((w*fw)**2+(h*fh)**2);
        const f=Math.min(limitW/w,limitH/h,Math.max(k,Math.min(1,38/(w*fw),38/(h*fh))));
        width=w*f;height=h*f;
      }else{
        width=Math.min(limitW,Math.max(width,Math.min(.5,38/fw)));
        height=Math.min(limitH,Math.max(height,Math.min(.5,38/fh)));
      }
      state.box=[west?ax-width:ax,north?ay-height:ay,width,height];
    }
    moveBox();
  }
  function start(e){
    if(!e.isPrimary||e.button!==0||!ready||saving||!modal.hidden||pointer)return;
    const handle=e.target.closest('[data-corner]');
    if(tab==='crop'&&box.contains(e.target)){
      pointer={id:e.pointerId,corner:handle?.dataset.corner,x:e.clientX,y:e.clientY,box:state.box};
      box.setPointerCapture(e.pointerId);
    }else if(find('compare').contains(e.target)||(tab!=='crop'&&frame.contains(e.target))){
      pointer={id:e.pointerId,compare:true};
      e.target.setPointerCapture(e.pointerId);compare=true;queue();
    }
  }
  function move(e){
    if(!pointer||pointer.id!==e.pointerId||pointer.compare)return;
    const b=frame.getBoundingClientRect();
    drag(pointer.corner,pointer.box,(e.clientX-pointer.x)/b.width,(e.clientY-pointer.y)/b.height);
  }
  function end(e){
    if(!pointer||pointer.id!==e.pointerId)return;
    if(pointer.compare){compare=false;queue()}
    else if(e.type==='pointercancel'){state.box=pointer.box;moveBox()}
    else commit();
    pointer=null;
  }
  async function save(){
    if(!changed()){onCancel();return}
    saving=true;shade.textContent='正在儲存⋯';shade.hidden=false;
    const out=document.createElement('canvas');
    try{
      await new Promise(resolve=>setTimeout(resolve,30));
      if(dead)return;
      const b=bounds(state,false),scale=Math.min(1,8192/Math.max(b.w,b.h),Math.sqrt(16000000/(b.w*b.h)));
      if(scale<1&&!window.confirm('這張照片尺寸較大。要以縮小尺寸儲存編輯結果，並保留原始照片嗎？'))return;
      const format=record.blob.type==='image/jpeg'?'image/jpeg':'image/png';
      render(out,state,b,scale);
      const blob=await new Promise(resolve=>out.toBlob(resolve,format,.96));
      if(!blob||!blob.size)throw Error('儲存失敗，請試著裁切照片後再試一次');
      if(!dead)await onSave(blob);
    }catch(error){announce(error.message||'無法儲存照片')}
    finally{
      out.width=out.height=1;saving=false;
      if(!dead){shade.hidden=true;sync();queue()}
    }
  }
  function click(e){
    const el=e.target.closest('button');
    if(dead||!el||saving||pointer)return;
    const a=el.dataset.pe;
    if(a==='cancel'){
      if(!changed())return onCancel();
      modal.hidden=false;find('continue').focus({preventScroll:true});return;
    }
    if(a==='discard')return onCancel();
    if(a==='continue'){modal.hidden=true;find('cancel').focus({preventScroll:true});return}
    if(!ready||!modal.hidden)return;
    if(a==='save')return void save();
    if(a==='undo'||a==='redo'){
      pos=clamp(pos+(a==='undo'?-1:1),0,history.length-1);
      state=JSON.parse(history[pos]);panel();return;
    }
    if(['adjust','filter','crop'].includes(a)){tab=a;panel();return}
    if(el.dataset.key){key=el.dataset.key;panel();return}
    if(el.dataset.ratio!==undefined)changeRatio(+el.dataset.ratio);
    else if(el.dataset.look!==undefined){
      if(state.look===+el.dataset.look)return;
      state.look=+el.dataset.look;state.amount=100;
      controls.querySelector('input').disabled=!state.look;
    }else if(a==='reset')state=fresh();
    else if(['mirror','rotate','full'].includes(a))transform(a);
    else return;
    commit();
    if(a==='reset')panel();
    else queue();
  }
  function keydown(e){
    if(!ready||saving)return;
    if(e.key==='Escape'){
      e.preventDefault();e.stopPropagation();
      if(!modal.hidden)modal.hidden=true;else find('cancel').click();
    }
    if(tab==='crop'&&box.contains(e.target)&&e.key.startsWith('Arrow')){
      e.preventDefault();e.stopPropagation();
      const d=e.shiftKey?.05:.01;
      drag(e.target.dataset.corner,state.box,({ArrowLeft:-d,ArrowRight:d})[e.key]||0,({ArrowUp:-d,ArrowDown:d})[e.key]||0);
      commit();
    }
  }
  function slider(e){
    if(e.target.type!=='range'||saving||dead)return;
    state[tab==='adjust'?key:'amount']=Number(e.target.value);
    sync();queue();
    if(e.type==='change')commit();
  }
  const handlers={pointerdown:start,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end,click,keydown,input:slider,change:slider};
  for(const [name,handler] of Object.entries(handlers))host.addEventListener(name,handler);
  find('save').disabled=true;
  img.onload=()=>{if(!dead){ready=true;shade.hidden=true;panel()}};
  img.onerror=()=>{if(!dead)shade.textContent='無法讀取照片，請返回後再試'};
  img.src=url;
  return ()=>{
    dead=true;observer.disconnect();cancelAnimationFrame(paintId);
    for(const [name,handler] of Object.entries(handlers))host.removeEventListener(name,handler);
    img.onload=img.onerror=null;
    targets('canvas',el=>{el.width=el.height=1});
    host.replaceChildren();
  };
}

function mount(api){
  const win=api.appWindow,db=libraryStore(api),events=new AbortController();
  win.classList.add('photos-window');
  win.innerHTML='<div class="app-status-spacer"></div><main class="ph-root" aria-label="照片"><div class="ph-page"></div><input type="file" multiple accept="image/*,video/*" hidden aria-label="從裝置加入照片或影片"><div class="ph-toast" role="status" hidden></div></main><div class="app-homebar"></div>';
  const root=win.querySelector('.ph-root'),$=q=>root.querySelector(q),page=$('.ph-page'),fileInput=$('input[type=file]');
  const listen=(el,type,fn,o={})=>el.addEventListener(type,fn,{...o,signal:events.signal});
  const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const d=r=>new Date(r.takenAt||r.createdAt||Date.now()),pad=n=>String(n).padStart(2,'0');
  const key=r=>[d(r).getFullYear(),pad(d(r).getMonth()+1),pad(d(r).getDate())].join('-');
  const daytime=r=>key(r)+'T'+pad(d(r).getHours())+':'+pad(d(r).getMinutes());
  const date=r=>d(r).toLocaleDateString('zh-TW',{year:'numeric',month:'long',day:'numeric'});
  const video=r=>r.type?.startsWith('video/'),shot=r=>/screenshot|螢幕快照|截[圖图屏]|屏幕快照/i.test(r.name);
  const length=r=>Math.floor(r.duration/60)+':'+pad(Math.floor(r.duration%60));
  const btn=(name,label,html='',id='',cls='')=>'<button type="button" data-ph="'+name+'" data-id="'+escape(id)+'" class="'+cls+'" aria-label="'+escape(label)+'">'+(html||escape(label))+'</button>';
  const round=(name,label,glyph,id='',cls='')=>btn(name,label,icon(glyph,22),id,'ph-glass ph-round '+cls);
  const row=(name,label,glyph,id='',cls='',note='')=>btn(name,label,icon(glyph,21)+'<span>'+escape(label)+'</span>'+note,id,'ph-row '+cls);
  const videoLabel=r=>video(r)?'<span class="ph-duration">'+(r.duration?length(r):icon('video',14))+'</span>':'';
  const titles={favorites:'喜好項目',hidden:'已隱藏',trash:'最近刪除',videos:'影片',photos:'照片',edited:'已編輯',shots:'螢幕快照',gif:'動態圖片',shared:'共享的相簿',imports:'輸入項目',camera:'相機',recent:'最近儲存',places:'地點',captions:'附有說明',all:'所有項目'};
  const glyphs={favorites:'heartFill',hidden:'hidden',trash:'trash',videos:'video',photos:'image',edited:'sliders',shots:'screenshot',gif:'gif',shared:'people',imports:'download',camera:'camera',recent:'clock',places:'map',captions:'info'};
  const notify=$('.ph-toast'),urls=new Map(),unlocked=new Set();
  let list=[],prefs={},visible=[],tab='library',detail='',period='all',filter='all',search='',searching=false,expanded=true;
  let selection=null,adding='',sheet=null,viewer=null,editor=null,movie=null,dead=false,busy=false,toastTimer,scroll=0,returnScroll=0,photoCount=0;
  const url=r=>{
    let entry=urls.get(r.id);
    if(entry?.blob!==r.blob){
      if(entry)URL.revokeObjectURL(entry.url);
      entry={blob:r.blob,url:URL.createObjectURL(r.blob)};urls.set(r.id,entry);
    }
    return entry.url;
  };
  const art=(r,lazy=true)=>r?(video(r)?'<video muted playsinline preload="metadata" src="'+url(r)+'#t=0.01"></video>':'<img draggable="false" '+(lazy?'loading="lazy"':'')+' decoding="async" src="'+url(r)+'" alt="'+escape(r.name)+'">'):'';
  function toast(t){if(dead)return;notify.textContent=t;notify.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>notify.hidden=true,2650)}
  function fail(e){if(e?.name!=='AbortError')toast(e?.name==='QuotaExceededError'?'儲存空間不足，請釋放空間後再試':e?.message||'操作未完成')}
  const album=id=>prefs.albums.find(a=>a.id===id);
  function title(id){
    if(id.startsWith('day:'))return new Date(id.slice(4)+'T12:00').toLocaleDateString('zh-TW',{year:'numeric',month:'long',day:'numeric'});
    return id==='shared'&&detail==='shared'?'舊相簿':titles[id]||album(id)?.name||'圖庫';
  }
  function matches(r,k){
    switch(k){
      case 'all':case '':return true;
      case 'favorites':return r.favorite;
      case 'videos':return video(r);
      case 'photos':return !video(r);
      case 'edited':return r.original;
      case 'shots':return shot(r);
      case 'gif':return r.type==='image/gif';
      case 'shared':return r.album==='shared';
      case 'imports':return r.imported;
      case 'camera':return r.name==='相機照片'||r.camera;
      case 'recent':return r.createdAt>Date.now()-monthMs;
      case 'places':return Number.isFinite(r.latitude);
      case 'captions':return !!r.caption;
      default:return k.startsWith('day:')?key(r)===k.slice(4):r.albums?.includes(k);
    }
  }
  function group(k=''){
    if(k==='trash')return list.filter(r=>r.deletedAt).sort((a,b)=>a.deletedAt-b.deletedAt);
    if(k==='hidden')return list.filter(r=>r.hidden&&!r.deletedAt);
    return list.filter(r=>!r.hidden&&!r.deletedAt&&matches(r,k));
  }
  function searchMatch(r){
    const terms=search.toLowerCase().trim().split(/\s+/);
    const fields=[r.name,r.caption,date(r),key(r),key(r).replaceAll('-','/'),daytime(r).slice(11),r.camera,r.lens,
      ...Object.keys(glyphs).filter(k=>!['hidden','trash'].includes(k)&&matches(r,k)).map(k=>titles[k]),
      ...(r.albums||[]).map(id=>album(id)?.name)];
    if(d(r).toDateString()===new Date().toDateString())fields.push('今天');
    const text=fields.join(' ').toLowerCase();
    return terms.every(t=>text.includes(t));
  }
  function compute(){
    if(api.review)return group().sort((a,b)=>a.createdAt-b.createdAt);
    const rows=group(adding?'':detail).filter(r=>adding?!r.albums?.includes(adding):searching?searchMatch(r):matches(r,filter));
    const time=r=>(detail==='trash'?r.deletedAt:prefs.added||detail==='recent'?r.createdAt:r.takenAt)||r.createdAt;
    rows.sort((a,b)=>(time(a)-time(b))*(prefs.reverse?-1:1));
    return rows;
  }
  function tile(r){
    const mark=selection?.has(r.id);
    const days=r.deletedAt?Math.max(1,Math.ceil((monthMs+r.deletedAt-Date.now())/86400000)):0;
    const details=(r.motion&&!r.original?'<span class="ph-motion-mark" aria-label="動態照片">◎</span>':'')+(r.favorite?'<span class="ph-liked">'+icon('heartFill',15)+'</span>':'')+videoLabel(r)+(days?'<span class="ph-days">'+days+' 天</span>':'');
    return btn('open',r.name||'照片',art(r)+details+(selection?'<i>'+icon('check',15)+'</i>':''),r.id,'ph-tile'+(mark?' chosen':''));
  }
  const empty=(text,glyph='library',sub='')=>'<div class="ph-empty">'+icon(glyph,52)+'<strong>'+escape(text)+'</strong>'+sub+'</div>';
  const counts=rows=>{const n=rows.filter(video).length;return [rows.length>n?(rows.length-n)+' 張照片':'',n?n+' 部影片':''].filter(Boolean).join('、')};
  function grid(rows){
    if(!rows.length){
      if(adding)return empty('所有項目都已加入','album');
      if(detail==='trash')return empty('沒有照片或影片','trash','<p>刪除的項目會在這裡保留 30 天。</p>');
      if(searching&&search.trim())return empty('找不到符合的項目','search');
      if(filter!=='all')return empty('沒有符合的項目','filter',btn('filter','清除過濾條件','','all'));
      if(album(detail))return empty('相簿是空的','album',btn('addExisting','加入照片'));
      if(detail)return empty('沒有照片或影片',glyphs[detail]);
      return empty('沒有照片或影片','library',btn('import','加入照片和影片'));
    }
    const cols=prefs.cols===3&&rows.length===2?2:prefs.cols;
    return '<div class="ph-grid'+(prefs.fit?' fitted':'')+'" style="--ph-cols:'+cols+'">'+rows.map(tile).join('')+'</div><div class="ph-count">'+counts(rows)+'</div>';
  }
  function byDay(rows,n=10){
    const dates=new Map();
    for(const r of rows){const k=key(r).slice(0,n);if(!dates.has(k))dates.set(k,[]);dates.get(k).push(r)}
    return [...dates];
  }
  function periods(){
    if(!visible.length)return grid([]);
    return '<div class="ph-period">'+byDay(visible,period==='year'?4:7).map(([k,rows])=>{
      const month=period==='month',days=byDay(rows),cover=rows.find(r=>r.favorite)||rows.at(-1);
      const name=k.slice(0,4)+'年'+(month?Number(k.slice(5,7))+'月':'');
      return '<section id="ph-'+k+'"><h3>'+name+'</h3>'+btn('period',name,art(cover),cover.id,'ph-hero')+(month&&days.length>1?'<div class="ph-days-row">'+days.map(([day,a])=>btn('period',day,art(a.at(-1))+'<b>'+Number(day.slice(8))+'</b>',a.at(-1).id)).join('')+'</div>':'')+'</section>';
    }).join('')+'</div>';
  }
  const sharing=!api.review&&api.shared?window.PhoneSharing?.mount({root,page,api:api.shared,icon,escape,fail,toast,listen,art,ask,keyboard,
    media:()=>group().filter(r=>!video(r)).sort((a,b)=>d(b)-d(a)),
    archive:()=>collection('shared'),
    save:async(blob,caption)=>{
      const file=new File([blob],'共享的照片.jpg',{type:'image/jpeg'});
      let r=await db.add(file,await photoMetadata(file));
      if(caption)[r]=await db.change([r],row=>{row.caption=caption});
      merge([r]);
    }
  }):null;
  function startSharing(items){
    if(!sharing)return toast('請重新整理後再試');
    if(viewer)closeViewer();
    if(selection){selection=null;adding='';paint()}
    sharing.open('choose',items).catch(fail);
  }
  function collectionCard(id,rows,label=title(id)){
    if(id==='shared'&&sharing)return sharing.pin();
    const r=rows.find(p=>p.id===album(id)?.cover)||rows.at(-1);
    return btn('collection',label,'<div>'+ (r?art(r):icon(glyphs[id]||'album',32))+'</div><b>'+escape(label)+'</b><span>'+rows.length+'</span>',id,'ph-card');
  }
  function rowsFor(ids){
    return '<div class="ph-group">'+ids.map(id=>{
      const secure=['hidden','trash'].includes(id);
      const end=(secure?icon('lock',16):'<small>'+group(id).length+'</small>')+icon('forward',14);
      return row('collection',title(id),glyphs[id],id,'',end);
    }).join('')+'</div>';
  }
  function collections(){
    const data=group().sort((a,b)=>d(a)-d(b));
    const days=byDay(data).reverse().slice(0,24);
    const pins=prefs.pins||['favorites','recent','shared'];
    const strip=html=>'<div class="ph-strip">'+html+'</div>';
    const still=data.filter(r=>!video(r));
    return '<div class="ph-collections">'+(sharing?.invitations()||'')+
      (days.length?'<h3>最近的日子</h3>'+strip(days.map(([k,a])=>btn('collection',date(a[0]),art(a.find(r=>r.favorite)||a.at(-1))+'<strong>'+date(a[0])+'</strong>','day:'+k,'ph-day')).join('')):'')+
      '<h3>已釘選的選集'+btn('pins','修改')+'</h3>'+strip(pins.map(id=>collectionCard(id,group(id))).join('')||btn('pins','加入選集'))+
      '<h3>相簿'+round('newAlbum','新增相簿','plus')+'</h3>'+strip(prefs.albums.map(a=>collectionCard(a.id,group(a.id))).join('')+btn('newAlbum','新增相簿','<div>'+icon('plus',32)+'</div><b>新增相簿</b>','','ph-card'))+
      (sharing?.shelf()||'')+
      (still.length>1?'<h3>回憶</h3>'+btn('movie','播放回憶',art(still.find(r=>r.favorite)||still.at(-1))+icon('play',25)+'<strong>美好時光</strong>','','ph-day ph-highlight'):'')+
      '<h3>媒體類型</h3>'+rowsFor(['videos','shots','gif','camera','edited'])+
      '<h3>工具程式</h3>'+rowsFor(['imports','places','hidden','trash'])+'</div>';
  }
  function tabs(){
    const compact=!expanded&&tab==='library';
    const set=['library','collections'].map((t,i)=>{
      const text=i?'選集':'圖庫';
      return btn('tab',text,icon(t,24)+'<span>'+text+'</span>',t,tab===t?'active':'');
    }).join('');
    return '<footer class="ph-foot'+(compact?' compact':'')+'">'+(compact?
      round('expand','顯示圖庫與選集','library')+'<nav class="ph-glass ph-segments">'+['year','month','all'].map((t,i)=>btn('mode',['年','月','全部'][i],'',t,period===t?'active':'')).join('')+'</nav>':
      '<nav class="ph-glass ph-tabs">'+set+'</nav>')+round('search','搜尋','search')+'</footer>';
  }
  const chosen=()=>visible.filter(r=>selection?.has(r.id));
  function selectionBar(){
    const n=selection.size;
    if(adding)return '<footer class="ph-foot"><div class="ph-glass ph-count-pill">已選取 '+n+' 個項目</div>'+btn('addDone','加入','','','ph-glass ph-primary')+'</footer>';
    const trash=detail==='trash';
    return '<footer class="ph-foot">'+(trash?btn('recover',n?'復原':'全部復原','','','ph-glass'):round('share','分享','share'))+
      '<span class="ph-glass ph-count-pill">'+(n?'已選取 '+n+' 個項目':'選取項目')+'</span>'+
      (trash?btn('delete',n?'刪除':'全部刪除','','','ph-glass ph-danger'):round('trash','刪除','trash')+round('more','更多','more'))+'</footer>';
  }
  function header(){
    if(selection)return '<header class="ph-head ph-select">'+btn('all',selection.size===visible.length?'取消全選':'全選','','','ph-glass')+btn('cancel','取消','','','ph-glass')+'</header>';
    if(searching)return '<header class="ph-head ph-search"><label>'+icon('search',20)+'<input type="search" enterkeyhint="search" placeholder="搜尋照片、相簿或日期" value="'+escape(search)+'"></label>'+btn('back','取消')+'</header>';
    const select=visible.length?btn('select','選取','','','ph-glass'):'';
    if(detail)return '<header class="ph-head ph-detail">'+round('back','返回','back')+'<b>'+escape(title(detail))+'</b>'+select+(detail!=='trash'?round('options','更多','more'):'')+'</header>';
    const titleBar='<div><h2>'+(tab==='collections'?'選集':'圖庫')+'</h2>'+(tab==='library'&&visible.length?'<small class="ph-date">'+date(visible.at(-1))+'</small>':'')+'</div>';
    return '<header class="ph-head">'+titleBar+round('import','加入照片和影片','plus')+(tab==='library'?round('options','排序與過濾','filter','',filter!=='all'?'active':'')+select:round('options','選集選項','more'))+'</header>';
  }
  function paint(position='keep'){
    if(dead)return;
    const top=$('.ph-scroll')?.scrollTop||0;
    visible=compute();
    const collectionTab=!detail&&!searching&&tab==='collections';
    const content=collectionTab?collections():(!detail&&!searching&&period!=='all'&&!selection?periods():grid(visible));
    const full=!detail&&!searching&&!collectionTab&&period==='all'&&visible.length>=prefs.cols*3&&!prefs.fit;
    page.className='ph-page'+(full?' ph-full':'')+(selection?' ph-selecting':'');
    win.classList.toggle('ph-flow',full);
    page.innerHTML=header()+'<div class="ph-scroll">'+content+'</div>'+(selection?selectionBar():!detail&&!searching?tabs():'');
    const sc=$('.ph-scroll');
    sc.scrollTop=position==='latest'&&!prefs.reverse?sc.scrollHeight:position==='start'||position==='latest'?0:typeof position==='number'?position:top;
    sharing?.painted();
    readDate();
    sc.onscroll=readDate;
    if(full&&!selection){
      const compact=()=>{if(expanded&&sc.scrollHeight>sc.clientHeight+2){expanded=false;$('.ph-foot').outerHTML=tabs()}};
      sc.addEventListener('wheel',compact,{passive:true,once:true});
      sc.addEventListener('touchmove',compact,{passive:true,once:true});
    }
  }
  function readDate(){
    const sc=$('.ph-scroll'),el=$('.ph-date');
    if(!el||!visible.length)return;
    const gridEl=$('.ph-grid');
    const idx=gridEl?Math.max(0,Math.floor((sc.scrollTop-gridEl.offsetTop+45)/(gridEl.firstElementChild.offsetWidth+1)))*prefs.cols:0;
    el.textContent=filter==='all'?date(visible[Math.min(visible.length-1,idx)]):title(filter);
  }

  function clearToast(){clearTimeout(toastTimer);notify.hidden=true}
  function closeSheet(){
    if(!sheet)return;
    sheet.remove();sheet=null;page.inert=!!viewer||!!movie||!!sharing?.active();
    if(viewer)$('.ph-viewer').inert=!!editor;
  }
  function keyboard(){
    const vv=window.visualViewport;
    if(!vv||dead)return;
    const inset=root.getBoundingClientRect().bottom-vv.height-vv.offsetTop;
    root.style.setProperty('--ph-kb',Math.max(0,inset)+'px');
  }
  function panel(label,body,callback,submit='',center=false){
    closeSheet();if(dead)return;clearToast();
    page.inert=true;
    if(viewer)$('.ph-viewer').inert=true;
    const layer=sheet=document.createElement('div');
    layer.className='ph-overlay'+(center?' ph-center':'');
    layer.innerHTML='<form role="dialog" aria-modal="true" class="ph-dialog" aria-label="'+escape(label)+'"><header><strong>'+escape(label)+'</strong>'+round('dismiss','關閉','close')+'</header>'+body+
      (submit?'<button type="submit" class="ph-submit">'+escape(submit)+'</button>':'')+'</form>';
    root.append(layer);keyboard();
    layer.onclick=e=>{
      const b=e.target.closest('[data-ph]');
      if(e.target===layer||b?.dataset.ph==='dismiss'){e.stopPropagation();closeSheet();return}
      e.stopPropagation();
      if(b?.dataset.ph==='stop'){closeSheet();return}
      if(b)run(()=>callback(b.dataset.ph,b.dataset.id,layer));
    };
    const form=layer.querySelector('form');
    form.onsubmit=e=>{e.preventDefault();e.stopPropagation();run(()=>callback('submit',new FormData(form),layer))};
    layer.querySelector('[autofocus]')?.focus({preventScroll:true});
    return layer;
  }
  function ask(label,note,confirm,callback,danger=false){
    panel(label,'<p>'+escape(note)+'</p>'+btn('confirm',confirm,'','',danger?'ph-submit ph-warn':'ph-submit')+btn('dismiss','取消','','','ph-dismiss'),async()=>{closeSheet();await callback()},'',true);
  }
  function closeEditor(){editor?.();editor=null;$('.ph-editor')?.remove();if(viewer)$('.ph-viewer').inert=false}
  function closeViewer(){
    closeEditor();viewer?.destroy();viewer=null;$('.ph-viewer')?.remove();page.inert=false;
    win.classList.remove('ph-viewing');
    if(!dead&&api.review)api.review();
  }
  function show(id){
    if(!id||viewer||dead)return;clearToast();
    const host=document.createElement('div');host.className='ph-viewer';root.append(host);
    win.classList.add('ph-viewing');page.inert=true;
    viewer=createViewer({host,items:visible,id,url,icon,escape,restricted:!!api.sessionIds,
      action:(name,r)=>run(()=>act(name,[r])),
      onChange:r=>{if(r)reveal(r.id,'nearest')}});
  }
  function reveal(id,block='center'){
    const tile=page.querySelector('[data-ph=open][data-id="'+CSS.escape(id)+'"]');
    tile?.scrollIntoView({block,inline:'nearest',behavior:'instant'});
  }
  function play(items,label){
    const stills=items.filter(r=>!video(r)&&!r.deletedAt&&!r.hidden);
    if(stills.length<2)return toast('請選擇至少兩張照片');
    const host=document.createElement('div');host.className='ph-memories';root.append(host);
    win.classList.add('ph-viewing');page.inert=true;
    const dispose=createMemories({host,items:stills,title:label,url,icon,onClose:()=>movie?.()});
    movie=()=>{dispose();movie=null;host.remove();win.classList.remove('ph-viewing');page.inert=false};
  }
  function merge(results){
    if(dead)return;
    const id=viewer?.current()?.id,idx=visible.findIndex(r=>r.id===id);
    const updated=new Map(results.map(r=>[r.id,r]));
    list=list.map(r=>{const next=updated.get(r.id);updated.delete(r.id);return next||r}).filter(r=>!r.removed).concat([...updated.values()]);
    selection=null;adding='';
    if(api.review)visible=compute();else paint();
    if(viewer){
      if(!visible.length)closeViewer();
      else viewer.update(visible,visible.some(r=>r.id===id)?id:visible[Math.min(Math.max(0,idx),visible.length-1)].id);
    }
    for(const r of results)if(r.removed&&urls.has(r.id)){URL.revokeObjectURL(urls.get(r.id).url);urls.delete(r.id)}
  }
  async function modify(items,op,msg){
    merge(await db.change(items,op));if(msg)toast(msg);
  }
  async function save(patch){
    const settings=await db.settings(patch);Object.assign(prefs,settings);
  }
  function edit(r){
    if(video(r)||r.type==='image/gif')return;
    const host=document.createElement('div');host.className='ph-editor';root.append(host);
    $('.ph-viewer').inert=true;
    editor=createEditor({host,record:r,url:url(r),icon,escape,toast,onCancel:closeEditor,
      onSave:async blob=>{const result=await db.edit(r,blob);if(dead)return;closeEditor();merge(result);toast('已儲存編輯')}});
  }
  function info(r){
    const size=r.blob.size/1024;
    const location=Number.isFinite(r.latitude)?r.latitude.toFixed(4)+', '+r.longitude.toFixed(4):'';
    const details=[r.camera,r.lens,r.exposure,location].filter(Boolean);
    const layer=panel('資訊','<div class="ph-file">'+art(r,false)+'<div><b>'+escape(r.name)+'</b><small>'+escape((r.type||'').split('/').pop().toUpperCase())+' · '+(size>1024?(size/1024).toFixed(1)+' MB':Math.ceil(size)+' KB')+'</small><small class="ph-res"></small></div></div>'+
      '<textarea rows="2" name="caption" maxlength="200" placeholder="加入說明" aria-label="加入說明">'+escape(r.caption)+'</textarea>'+
      '<label>日期與時間<input type="datetime-local" name="date" required value="'+daytime(r)+'"></label>'+
      details.map(s=>'<div class="ph-meta">'+escape(s)+'</div>').join('')+
      (r.album==='shared'?'<p>這張照片保存在舊相簿中，僅自己可見。</p>'+((r.monsterReply||r.chenReply)?'<p>'+escape(r.monsterReply||r.chenReply)+'</p>':''):''),async(_,form)=>{
        const text=String(form.get('caption')).trim(),value=form.get('date');
        const stamp=new Date(value).getTime();
        if(!Number.isFinite(stamp))return toast('請輸入有效日期');
        await modify([r],(row,p)=>{row.caption=text;if(value!==daytime(r))p.takenAt=stamp});
        closeSheet();
      },'完成');
    const image=layer.querySelector('img,video');
    const update=()=>{const w=r.width||image.naturalWidth||image.videoWidth,h=r.height||image.naturalHeight||image.videoHeight;
      if(w&&h)layer.querySelector('.ph-res').textContent=w+' × '+h+(video(r)?' · '+length(r):' · '+(w*h<100000?(w*h/1e6).toFixed(2):(w*h/1e6).toFixed(1))+' MP')};
    update();image.onload=image.onloadedmetadata=update;
  }
  function transfer(items){
    const r=items[0],one=items.length===1,wall=one&&!video(r);
    const files=items.map(a=>{
      const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4','video/quicktime':'mov'}[a.type]||a.type?.split('/').pop()||'jpg';
      return new File([a.blob],(a.name||'照片').replace(/\.[a-z0-9]{2,6}$/i,'').replace(/[/\\]/g,'_')+'.'+ext,{type:a.type||a.blob.type});
    });
    let canShare=false;
    try{canShare=!!navigator.share&&!!navigator.canShare?.({files})}catch(_){}
    panel('分享','<div class="ph-file">'+art(r,false)+'<div><b>'+escape(one?r.name:counts(items))+'</b><small>檔案可能包含拍攝時間和位置資訊</small></div></div>'+
      (sharing&&items.every(a=>!a.hidden&&!video(a))?row('shared','加入共享的相簿','people'):'')+
      (canShare?row('system','分享至其他 App','share'):'')+
      row('download',one?'儲存到檔案':'下載所選檔案','download')+
      (!items.some(a=>a.hidden)?row('album','加入相簿','photoPlus'):'')+(wall?row('wallpaper','作為遊戲背景圖片','wallpaper'):'')+
      (wall&&navigator.clipboard?.write&&window.ClipboardItem?row('copy','拷貝照片','copy'):''),
      async name=>{
        closeSheet();
        if(name==='shared')return startSharing(items);
        if(name==='system')await navigator.share({files});
        if(name==='album')pickAlbum(items);
        if(name==='wallpaper')panel('設定背景圖片',['鎖定畫面','主畫面','兩者'].map((v,i)=>row('wall',v,'wallpaper',['lock','home','both'][i])).join(''),async(_,target)=>{closeSheet();await api.wallpaper(files[0],target)});
        if(name==='download')files.forEach((f,i)=>{const a=document.createElement('a');a.href=url(items[i]);a.download=f.name;root.append(a);a.click();a.remove()});
        if(name==='copy'){
          const png=(async()=>{const im=new Image();im.src=url(r);await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);
            return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('無法拷貝照片')),'image/png'))})();
          await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);toast('已拷貝照片');
        }
      });
  }
  const defaults=['favorites','recent','shared'];
  function pins(){
    const picked=new Set(prefs.pins||defaults);
    panel('已釘選的選集',['favorites','recent','shared','imports','edited','shots','videos','places',...prefs.albums.map(a=>a.id)].map(k=>
      '<label class="ph-pin">'+icon(glyphs[k]||'album',22)+escape(title(k))+'<input type="checkbox" name="pin" value="'+escape(k)+'" '+(picked.has(k)?'checked':'')+'></label>').join(''),
    async(_,data)=>{await save({pins:data.getAll('pin')});closeSheet();paint()},'完成');
  }
  async function addAlbum(items,k){
    if(!items.length)return;
    await modify(items,(row,p)=>{p.albums=[...new Set([...(p.albums||[]),k])]},'已加入「'+title(k)+'」');
  }
  function nameAlbum(items=[],id=''){
    const old=album(id);
    panel(old?'重新命名':'新增相簿','<input name="name" aria-label="相簿名稱" autocomplete="off" placeholder="相簿名稱" required maxlength="52" value="'+escape(old?.name)+'" autofocus>',
      async(_,data)=>{
        const name=data.get('name').trim();
        if(!name)return toast('請輸入相簿名稱');
        const next=old||{id:api.newPhotoId()};
        await save({albums:[...(old?prefs.albums.map(a=>a===old?{...a,name}:a):[{...next,name},...prefs.albums])]});
        closeSheet();
        if(items.length)await addAlbum(items,next.id);else paint();
      },'儲存',true);
  }
  function pickAlbum(items){
    panel('加入相簿',row('new','新增相簿','plus')+prefs.albums.map(a=>row('album',a.name,'album',a.id)).join(''),
      async(name,id)=>{closeSheet();if(name==='new')nameAlbum(items);else await addAlbum(items,id)});
  }
  function options(){
    const a=album(detail);
    const sort=(name,label,yes)=>row(name,label,yes?'check':'sort');
    const content=!detail&&tab==='collections'?row('newAlbum','新增相簿','plus')+row('newShared','新增共享的相簿','people')+row('pins','修改已釘選的選集','pin'):(
      (a?row('addExisting','加入照片','photoPlus')+row('rename','重新命名','edit'):'')+
      (detail==='hidden'?'':row('import','加入照片和影片','plus'))+
      (visible.filter(r=>!video(r)&&!r.hidden).length>1?row('movie','播放幻燈片秀','play'):'')+
      (!detail?row('expand',expanded?'顯示年、月、全部':'顯示圖庫與選集','calendar'):'')+
      '<hr>'+sort('taken','依拍攝日期排序',!prefs.added)+sort('added','依加入日期排序',prefs.added)+row('reverse',prefs.reverse?'最舊的在前':'最新的在前','sort')+
      row('filters','過濾條件','filter','','','<small>'+title(filter)+'</small>'+icon('forward',14))+
      '<hr>'+row('fit',prefs.fit?'正方形格狀顯示':'顯示原始比例','aspect')+
      (prefs.cols>2?row('bigger','放大','zoomIn'):'')+(prefs.cols<8?row('smaller','縮小','zoomOut'):'')+
      (a?'<hr>'+row('dropAlbum','刪除相簿','trash','','ph-danger'):''));
    panel(a?a.name:'顯示選項',content,async(name)=>{
      closeSheet();
      if(name==='dropAlbum')return ask('刪除「'+a.name+'」？','照片和影片仍會保留在圖庫。','刪除相簿',async()=>{
        await save({albums:prefs.albums.filter(x=>x!==a),pins:(prefs.pins||defaults).filter(k=>k!==detail)});
        back();
      },true);
      if(name==='rename')return nameAlbum([],detail);
      if(name==='filters')return panel('過濾條件',['all','favorites','edited','photos','videos','shots'].map(k=>row('filter',title(k),filter===k?'check':glyphs[k]||'stack',k)).join(''),
        (_,k)=>{closeSheet();filter=k;period='all';paint('latest')});
      if(['added','taken','reverse','fit'].includes(name)){
        await save(name==='reverse'?{reverse:!prefs.reverse}:name==='fit'?{fit:!prefs.fit}:{added:name==='added'});
        paint('latest');return;
      }
      await navigate(name,'');
    });
  }

  function more(items){
    const r=items[0],one=items.length===1,liked=items.every(x=>x.favorite),hidden=items.every(x=>x.hidden);
    panel(counts(items),row('favorite',liked?'從喜好項目中移除':'加入喜好項目',liked?'heartFill':'heart')+
      (sharing&&items.every(a=>!a.hidden&&!video(a))?row('shared','加入共享的相簿','people'):'')+
      (!hidden?row('album','加入相簿','photoPlus'):'')+
      (album(detail)?(one?row('cover','設為相簿封面','image'):'')+row('remove','從相簿移除','remove'):'')+
      (!hidden?row('duplicate','複製','duplicate'):'')+row('hide',hidden?'取消隱藏':'隱藏',hidden?'eye':'hidden')+
      (one?row('info','顯示資訊','info')+(r.original?row('revert','回復原始狀態','revert','','ph-danger'):''):'')+
      (items.filter(x=>!video(x)&&!x.hidden).length>1?row('movie','播放幻燈片秀','play'):''),
      async name=>{closeSheet();await act(name,items)});
  }
  async function act(name,items){
    if(api.sessionIds&&!['back','trash'].includes(name))return;
    if(name==='back'){closeViewer();return}
    const r=items[0];
    if(!r)return toast('請先選取項目');
    if(items.some(x=>x.deletedAt)&&!['delete','recover','info'].includes(name))return;
    const n=items.length,subject=n>1?n+' 個項目':video(r)?'影片':'照片';
    const shared=items.some(x=>x.album==='shared');
    switch(name){
      case 'edit':return edit(r);
      case 'info':if(!r.deletedAt)info(r);return;
      case 'more':return more(items);
      case 'share':return transfer(items);
      case 'shared':return startSharing(items);
      case 'album':return pickAlbum(items);
      case 'movie':return play(items,title(detail));
      case 'cover':await save({albums:prefs.albums.map(a=>a.id===detail?{...a,cover:r.id}:a)});toast('已設定封面');return;
      case 'remove':return modify(items,(_,p)=>{p.albums=(p.albums||[]).filter(k=>k!==detail)},'已從相簿移除，仍保留在圖庫');
      case 'duplicate':merge(await db.duplicate(items));toast('已複製'+subject);return;
      case 'favorite':{
        const yes=!items.every(x=>x.favorite);
        return modify(items,(_,p)=>{p.favorite=yes},n>1?(yes?'已加入喜好項目':'已從喜好項目移除'):'');
      }
      case 'hide':{
        if(items.every(x=>x.hidden))return modify(items,(_,p)=>{p.hidden=false},'已取消隱藏');
        return ask('隱藏'+subject+'？','之後可以用遊戲解鎖碼在「已隱藏」中查看。'+(shared?'舊相簿也會隱藏這些項目。':''),'隱藏',()=>modify(items,(_,p)=>{p.hidden=true},'已隱藏'));
      }
      case 'revert':return ask('回復原始狀態？','將移除這張照片上的所有編輯。','回復原始狀態',async()=>{merge(await db.edit(r,null));toast('已回復原始照片')},true);
      case 'trash':return ask('刪除'+subject+'？','可以在「最近刪除」中復原，30 天後會永久刪除。'+(shared?'也會從舊相簿移除。':''),'刪除'+subject,()=>modify(items,(_,p)=>{p.deletedAt=Date.now()},'已移至最近刪除'),true);
      case 'recover':return ask('復原'+subject+'？','項目會回到原本的相簿。','復原',()=>modify(items,(_,p)=>{delete p.deletedAt},'已復原'));
      case 'delete':return ask('永久刪除'+subject+'？','這項操作無法復原。','永久刪除',()=>modify(items,()=> 'purge','已永久刪除'),true);
    }
  }
  function collection(id){
    if(['hidden','trash'].includes(id)&&!unlocked.has(id)){
      const digits=api.pinLength?.()===6?6:4;
      panel(title(id),`<p role="status">輸入遊戲的 ${digits} 位數解鎖碼</p><input autofocus type="password" name="pin" inputmode="numeric" pattern="[0-9]{${digits}}" maxlength="${digits}" aria-label="遊戲解鎖碼" autocomplete="off" required>`,
        async(_,data,layer)=>{
          const field=layer.querySelector('input');
          const verified=await api.verify(data.get('pin'));
          if(dead||sheet!==layer||document.hidden)return;
          if(verified!==true){
            layer.querySelector('p').textContent='解鎖碼錯誤，請再試一次';
            field.value='';field.focus();return;
          }
          closeSheet();unlocked.add(id);collection(id);
        },'解鎖',true);return;
    }
    returnScroll=$('.ph-scroll').scrollTop;
    detail=id;filter='all';paint('start');
  }
  function back(){
    if(sheet)return closeSheet();
    if(movie)return movie();
    if(viewer)return closeViewer();
    if(selection){selection=null;adding='';paint();return}
    if(searching){searching=false;search='';paint(scroll);return}
    unlocked.clear();detail='';filter='all';paint(returnScroll);
  }
  function mark(id,yes){
    if(yes)selection.add(id);else selection.delete(id);
    const cell=page.querySelector('[data-ph=open][data-id="'+CSS.escape(id)+'"]');
    cell?.classList.toggle('chosen',yes);cell?.setAttribute('aria-pressed',yes);
    $('.ph-foot').outerHTML=selectionBar();$('.ph-head').outerHTML=header();
  }
  async function scale(go,focus){
    const choices=[2,3,4,5,8],n=choices[choices.indexOf(prefs.cols)+go];
    if(!n)return;
    await save({cols:n});period='all';paint();if(focus)reveal(focus);
  }
  async function navigate(name,id){
    clearToast();
    switch(name){
      case 'open':if(selection)mark(id,!selection.has(id));else show(id);break;
      case 'import':fileInput.click();break;
      case 'tab':
        if(id==='library'&&tab===id){expanded=false;$('.ph-foot').outerHTML=tabs();return}
        tab=id;period='all';filter='all';paint(id==='library'?'latest':'start');break;
      case 'expand':expanded=!expanded;$('.ph-foot').outerHTML=tabs();break;
      case 'mode':period=id;paint('latest');break;
      case 'period':{
        const r=visible.find(x=>x.id===id);
        if(period==='year'){period='month';paint();$('#ph-'+key(r).slice(0,7))?.scrollIntoView({block:'center'})}
        else{period='all';paint();reveal(id)}
        break;
      }
      case 'select':period='all';selection=new Set();paint();break;
      case 'all':selection=selection.size===visible.length?new Set():new Set(visible.map(r=>r.id));paint();break;
      case 'cancel':case 'back':back();break;
      case 'search':{
        scroll=$('.ph-scroll').scrollTop;searching=true;search='';paint('start');
        $('.ph-search input').focus({preventScroll:true});break;
      }
      case 'collection':if(id==='shared'&&sharing)return sharing.open('list');collection(id);break;
      case 'newShared':sharing?.open('create');break;
      case 'newAlbum':nameAlbum();break;
      case 'pins':pins();break;
      case 'addExisting':adding=detail;selection=new Set();filter='all';paint('latest');break;
      case 'addDone':if(!selection.size)return toast('請先選取項目');await addAlbum(chosen(),adding);break;
      case 'options':options();break;
      case 'bigger':case 'smaller':return scale(name==='bigger'?-1:1);
      case 'filter':filter=id;period='all';paint('latest');break;
      case 'movie':play(visible,detail?title(detail):'美好時光');break;
      case 'retry':return init();
      default:if(selection)return act(name,detail==='trash'&&!selection.size?visible:chosen());
    }
  }
  async function run(work){
    if(busy||dead)return;
    busy=true;
    try{await work()}catch(e){fail(e)}finally{busy=false}
  }
  async function files(batch){
    let failed=0,stop=false,lastError='',saved=[];
    const a=album(detail)?.id;
    const progress=panel('加入圖庫','<progress max="'+batch.length+'" value="0"></progress><p></p>'+btn('stop','停止加入','','','ph-dismiss'),()=>{stop=true});
    for(const f of batch){
      if(dead||stop||progress!==sheet)break;
      progress.querySelector('p').textContent=(saved.length+failed+1)+' / '+batch.length;
      try{
        const meta=await photoMetadata(f);
        if(dead||stop||progress!==sheet)break;
        if(!f.type||f.type==='application/octet-stream'){
          const ext=f.name.split('.').pop().toLowerCase();
          meta.type=({png:'image/png',webp:'image/webp',gif:'image/gif',mov:'video/quicktime',webm:'video/webm'})[ext]||(meta.duration!=null?'video/mp4':'image/jpeg');
        }
        saved.push(await db.add(f,meta,a));
      }catch(e){
        failed++;
        if(e.name==='QuotaExceededError'){lastError='儲存空間不足';break}
        lastError=e.message||'無法讀取檔案';
      }
      progress.querySelector('progress').value=saved.length+failed;
    }
    if(dead)return;
    closeSheet();
    if(saved.length){
      filter='all';if(!a){tab='library';detail='';period='all';expanded=true}
      merge(saved);reveal(saved.at(-1).id);
    }
    toast('已加入 '+saved.length+' 個項目'+(failed?'，'+(batch.length-saved.length)+' 個未加入 · '+lastError:''));
  }
  listen(root,'click',e=>{
    e.stopPropagation();
    const b=e.target.closest('[data-ph]');
    if(b&&page.contains(b)&&!sheet&&!viewer&&!movie)run(()=>navigate(b.dataset.ph,b.dataset.id));
  });
  listen(root,'submit',e=>e.stopPropagation());
  listen(root,'input',e=>{
    if(!e.target.matches('.ph-search input'))return;
    search=e.target.value;visible=compute();$('.ph-scroll').innerHTML=grid(visible);$('.ph-scroll').scrollTop=0;
  });
  listen(fileInput,'change',()=>{const batch=Array.from(fileInput.files);fileInput.value='';if(batch.length)run(()=>files(batch))});
  listen(root,'contextmenu',e=>{
    const b=e.target.closest('.ph-tile');
    if(!b)return;e.preventDefault();if(selection||detail==='trash'||sheet)return;
    const r=visible.find(x=>x.id===b.dataset.id);if(r)more([r]);
  });
  // A sideways drag selects a range, vertical motion still scrolls the grid.
  let drag=null,pinch=null;
  const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  listen(page,'touchstart',e=>{
    const b=e.target.closest('.ph-tile');if(!b)return;
    if(e.touches.length===2){drag=null;pinch={d:dist(e.touches),focus:b.dataset.id};return}
    const t=e.touches[0];
    if(selection)drag={x:t.clientX,y:t.clientY,id:b.dataset.id,add:!selection.has(b.dataset.id),prev:new Set(selection)};
  },{passive:true});
  listen(page,'touchmove',e=>{
    if(e.touches.length===2&&pinch){
      if(e.cancelable)e.preventDefault();
      const ratio=dist(e.touches)/pinch.d;
      if(ratio>1.26||ratio<.78){
        const id=pinch.focus;pinch=null;run(()=>scale(ratio>1?-1:1,id));
      }
    }else if(drag&&selection){
      const t=e.touches[0],dx=Math.abs(t.clientX-drag.x),dy=Math.abs(t.clientY-drag.y);
      if(!drag.active&&dy>dx&&dy>7){drag=null;return}
      if(!drag.active&&dx<9)return;
      drag.active=true;if(e.cancelable)e.preventDefault();
      const id=document.elementFromPoint(t.clientX,t.clientY)?.closest('.ph-tile')?.dataset.id;
      if(!id||drag.last===id)return;drag.last=id;
      const a=visible.findIndex(r=>r.id===drag.id),b=visible.findIndex(r=>r.id===id);
      selection=new Set(drag.prev);
      for(const r of visible.slice(Math.min(a,b),Math.max(a,b)+1))if(drag.add)selection.add(r.id);else selection.delete(r.id);
      page.querySelectorAll('.ph-tile').forEach(el=>el.classList.toggle('chosen',selection.has(el.dataset.id)));
      $('.ph-foot').outerHTML=selectionBar();$('.ph-head').outerHTML=header();
    }
  },{passive:false});
  for(const type of ['touchend','touchcancel'])listen(page,type,()=>{pinch=null;drag=null});
  listen(document,'keydown',e=>{
    if(sharing?.active()&&!sheet)return;
    if(editor)return;
    if(sheet&&e.key!=='Escape'){if(['ArrowLeft','ArrowRight'].includes(e.key))e.stopPropagation();return}
    if(e.key==='Escape'&&(sheet||movie||viewer||detail||searching||selection)){
      e.preventDefault();e.stopImmediatePropagation();back();
    }
    if(e.key==='Enter'&&e.target.matches('.ph-search input'))e.target.blur();
  },{capture:true});
  if(window.visualViewport){
    listen(window.visualViewport,'resize',keyboard);listen(window.visualViewport,'scroll',keyboard);
  }
  listen(document,'visibilitychange',()=>{
    if(document.hidden&&sheet?.querySelector('input[name="pin"][type="password"]'))closeSheet();
    if(document.hidden&&unlocked.size){
      closeSheet();movie?.();closeViewer();selection=null;adding='';back();
    }
  });
  async function init(){
    page.innerHTML='<div class="ph-loading" role="status">正在載入圖庫…</div>';
    try{
      if(api.review){
        ({list,prefs}=await db.camera(api.sessionIds));
        if(dead)return;
        visible=compute();
        if(!visible.length){api.review();return}
        show(visible.at(-1).id);return;
      }
      await api.ensureStarterPhotos();
      if(dead)return;
      ({list,prefs}=await db.load());
      paint('latest');sharing?.init();
    }catch(e){if(!dead&&api.review){api.review(e);return}if(!dead)page.innerHTML=empty('無法開啟圖庫','library',btn('retry','再試一次'))}
  }
  init();
  return ()=>{
    dead=true;sharing?.dispose();events.abort();clearTimeout(toastTimer);closeSheet();movie?.();closeViewer();
    for(const a of urls.values())URL.revokeObjectURL(a.url);
    urls.clear();list=[];visible=[];win.classList.remove('photos-window','ph-flow','ph-viewing');win.replaceChildren();
  };
}
window.PhonePhotos={mount,metadata:photoMetadata,latest:(api,ids)=>libraryStore(api).camera(ids,true)};

})();
