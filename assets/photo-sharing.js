/* Shared Albums lives in Photos. Only a deliberate invitation to a player
   publishes local copies. The legacy album is read through the library. */
(()=>{
'use strict';
const uid=()=>crypto.randomUUID();
const local=id=>id?.startsWith('phone:');
const now=()=>Date.now();
function localStore(scope){
  let connection;
  function open(){
    return connection ||= new Promise((resolve,reject)=>{
      const req=indexedDB.open('shared-photos:'+scope,1);
      req.onupgradeneeded=()=>{for(const name of ['albums','images'])req.result.createObjectStore(name,{keyPath:'id'})};
      req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
    });
  }
  async function tx(write,fn){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const t=db.transaction(['albums','images'],write?'readwrite':'readonly');
      let value,err;
      const read=(req,done)=>{req.onsuccess=()=>{try{done(req.result)}catch(e){err=e;t.abort()}}};
      t.oncomplete=()=>resolve(value);t.onabort=()=>reject(err||t.error);
      fn(t.objectStore('albums'),t.objectStore('images'),read,v=>{value=v});
    });
  }
  const get=id=>tx(false,(a,f,read,set)=>read(f.get(id),set));
  const list=()=>tx(false,(a,f,read,set)=>read(a.getAll(),rows=>set(rows.map(r=>({...r.album,status:'member',count:r.photos.length,cover:r.photos[0]?.id})))));
  const change=(id,fn)=>tx(true,(a,f,read,set)=>read(a.get(id),r=>{
    if(!r)throw Error('找不到相簿');
    const result=fn(r,f);r.album.updated=now();a.put(r);set(result);
  }));
  const remove=id=>tx(true,(a,f,read)=>read(a.get(id),r=>{r?.photos.forEach(x=>f.delete(x.id));a.delete(id)}));
  const create=(title,cast,name)=>tx(true,(a,f,read,set)=>{
    const id='phone:'+uid(),created=now();
    a.add({id,album:{id,created,title,updated:created,owner:'self',posting:1},people:[{id:'self',name,status:'member',updated:created}],
      cast:cast.map((id,i)=>({id,joined:created+3200+i*2400})),photos:[],activity:[],me:'self'});set({id});
  });
  const detail=id=>tx(false,(a,f,read,set)=>read(a.get(id),set));
  async function call(id,op,b){
    if(op==='detail')return detail(id);
    if(op==='delete')return remove(id);
    if(op==='view'){
      const r=await detail(id),img=r?.photos.find(p=>p.id===b.photo);
      if(!img)throw Error('找不到照片');
      return {data:(await get(img.id)).data,notes:img.notes};
    }
    return change(id,(r,files)=>{
      if(op==='invite')r.cast.push(...b.cast.filter(k=>!r.cast.some(c=>c.id===k)).map((id,i)=>({id,joined:now()+3200+2400*i})));
      if(op==='uncast')r.cast=r.cast.filter(c=>c.id!==b.person);
      if(op==='rename')r.album.title=b.title;
      if(op==='posting')r.album.posting=Number(b.enable);
      if(op==='post'){
        const id='phone:'+uid();
        files.add({id,data:b.data,thumb:b.thumb});
        r.photos.unshift({id,name:r.people[0].name,author:'self',caption:b.caption,created:now(),likes:0,comments:0,notes:[]});
        return {id};
      }
      const img=r.photos.find(x=>x.id===b.photo);
      if(!img)return;
      if(op==='drop'){r.photos=r.photos.filter(x=>x!==img);files.delete(img.id);return}
      if(op==='like')img.notes=img.notes.filter(x=>x.comment!==null);
      if(op==='uncomment')img.notes=img.notes.filter(x=>x.id!==b.note);
      if(op==='comment'||op==='like'&&b.enable)img.notes.push({photo:img.id,id:uid(),author:'self',name:r.people[0].name,comment:b.comment||null,created:now()});
      img.liked=img.notes.some(x=>x.comment===null);img.likes=+img.liked;img.comments=img.notes.length-img.likes;
    });
  }
  return {list,get,remove,create,call,close:()=>connection?.then(db=>db.close()).catch(()=>{})};
}
async function encode(blob){
  const url=URL.createObjectURL(blob);
  try{
    const im=new Image();im.src=url;await im.decode();
    const c=document.createElement('canvas');
    const shrink=(max,quality)=>{
      const ratio=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));
      c.width=Math.max(1,Math.round(im.naturalWidth*ratio));c.height=Math.max(1,Math.round(im.naturalHeight*ratio));
      const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
      return c.toDataURL('image/jpeg',quality);
    };
    let data=shrink(2048,.85);
    if(data.length>=960000)data=shrink(1440,.76);
    if(data.length>=960000)data=shrink(1024,.65);
    let thumb=shrink(260,.68);if(thumb.length>=45000)thumb=shrink(156,.62);
    if(!data.startsWith('data:image/jpeg;')||data.length>=960000)throw Error();
    c.width=c.height=1;return {data,thumb};
  }catch{throw Error('無法處理照片，請嘗試其他照片')}
  finally{URL.revokeObjectURL(url)}
}
function mount({api,root,page,icon,escape:h,toast,fail,listen,art,ask,keyboard,media,archive,save}){
  const phone=localStore(api.scope),account=api.account(),cache=new Map();
  const actors=api.actors(),role=id=>actors.find(a=>a.id===id)||{id,name:'角色'};
  let albums=[],friends=[],state=null,ctx=null,picture=null,layer=null,route='',draft=null,dead=false,busy=false;
  let netError='',friendError='',running=false,revision=0,joinTimer=null,interval=null,gridScroll=0;
  const valid=()=>!dead&&root.isConnected;
  const user=()=>ctx?.me;
  const mine=()=>state?.owner===user();
  const canPost=()=>mine()||!!state?.posting;
  const clock=t=>new Date(t).toLocaleString('zh-TW',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  const glyph=(str,sz=22)=>'<svg aria-hidden="true" width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+str+'</svg>';
  const people=sz=>glyph('<circle cx="8" cy="8" r="3.5"/><path d="M1 19c0-6.9 14-6.9 14 0q0 1.3-1.5 1.3h-11Q1 20.3 1 19ZM14 4a3.6 3.6 0 0 1 0 7m3 2.3q6 .7 6 5.5h-5"/>',sz);
  const btn=(op,label,html='',id='',cls='',disabled=false)=>'<button type="button" data-sa="'+op+'" data-key="'+h(id)+'" aria-label="'+h(label)+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+(html||h(label))+'</button>';
  const round=(op,label,g,id='',cls='')=>btn(op,label,icon(g,21),id,'ph-glass ph-round '+cls);
  const next=icon('forward',15);
  const title=(label,op)=>'<h3>'+btn(op,label,h(label)+next,'','sa-heading')+'</h3>';
  const img=(id,alt='照片')=>!id?people(33):'<img data-sa-id="'+h(id)+'" alt="'+h(alt)+'" '+(cache.has(id)?'src="'+cache.get(id)+'"':'')+'>';
  const placeholder=(person,cls='')=>{
    const src=String(person?.avatar||'');
    const allowed=/^(?:data:image\/(?:png|jpeg|webp);base64,|blob:|\/?(?:1128hbd\/|1206ashin\/)?assets?\/)/.test(src);
    return '<span class="sa-face '+cls+'">'+(allowed?'<img src="'+h(src)+'" alt="">':h([...(person?.name||person?.displayName||'我')][0]))+'</span>';
  };
  const row=(op,name,ic,id='',extra='',cls='')=>btn(op,name,(ic?icon(ic,21):'')+'<span>'+h(name)+'</span>'+extra,id,'sa-line '+cls);
  const error=msg=>msg?'<div class="sa-error">'+h(msg)+btn('reload','重試')+'</div>':'';
  const accepted=()=>albums.filter(a=>a.status==='member');
  const pending=()=>albums.filter(a=>a.status==='pending');
  const cover=a=>btn('detail',a.title,'<div>'+img(a.cover,a.title)+'</div><b>'+h(a.title)+'</b><span>'+a.count+' 張照片</span>',a.id,'ph-card');
  const old=()=>media().filter(r=>r.album==='shared');
  const pin=()=>btn('list','共享的相簿','<div>'+img(accepted()[0]?.cover)+'</div><b>共享的相簿</b><span>'+(pending().length?pending().length+' 份邀請':accepted().length+' 本')+'</span>','','ph-card sa-pin');
  function invitations(){
    return '<section class="sa-invitations">'+pending().map(a=>'<article class="sa-invitation">'+
      '<div class="sa-inv-title"><span class="sa-inv-icon">'+people(18)+'</span>邀請</div>'+
      '<div class="sa-inv-text">'+placeholder({name:a.ownerName})+'<p>'+h(a.ownerName)+' 邀請你加入「'+h(a.title)+'」</p></div>'+
      '<div>'+btn('decline','拒絕','',a.id)+btn('accept','接受','',a.id,'sa-accept')+'</div></article>').join('')+'</section>';
  }
  const shelf=()=>'<section class="sa-shelf">'+title('共享的相簿','list')+'<div class="ph-strip">'+
    btn('activity','活動','<div>'+icon('clock',31)+(pending().length?'<i>'+pending().length+'</i>':'')+'</div><b>活動</b>','','ph-card sa-act')+
    accepted().slice(0,5).map(cover).join('')+btn('create','新增共享的相簿','<div>'+icon('plus',32)+'</div><b>新增共享相簿</b>','','ph-card')+'</div>'+error(netError)+'</section>';
  async function remote(op,params={}){
    if(!valid())throw new DOMException('','AbortError');
    if(!account||api.account()!==account)throw Error('請先登入這款遊戲的玩家帳號');
    const v=await api.call({op,...params});
    if(api.account()!==account||v.me&&v.me!==account)throw Error('帳號已變更，請重新打開照片');
    if(!v.ok)throw Error('無法讀取共享相簿');
    return v;
  }
  const call=(op,b={},key=state?.id)=>local(key)?phone.call(key,op,b):remote(op,{...b,album:key});
  let fetchLoop=false;
  const need=new Set();
  async function fill(){
    if(fetchLoop||!valid())return;
    fetchLoop=true;
    try{
      while(need.size&&valid()){
        const ids=[...need].slice(0,16);ids.forEach(id=>need.delete(id));
        const online=ids.filter(id=>!local(id));
        const entries=await Promise.all(ids.filter(local).map(phone.get));
        if(online.length)entries.push(...(await remote('thumbs',{ids:online})).photos);
        if(!valid())return;
        for(const v of entries)if(v?.thumb&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v.thumb))cache.set(v.id,v.thumb);
        while(cache.size>144)cache.delete(cache.keys().next().value);
        root.querySelectorAll('img[data-sa-id]:not([src])').forEach(el=>{
          const src=cache.get(el.dataset.saId);if(src)el.src=src;
        });
      }
    }catch(e){if(valid())toast('部分照片尚未載入，請重新整理')}
    finally{fetchLoop=false}
  }
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      const im=e.target;observer.unobserve(im);
      if(!im.isConnected||im.hasAttribute('src'))continue;
      const id=im.dataset.saId;if(cache.has(id))im.src=cache.get(id);else need.add(id);
    }
    fill();
  },{root,rootMargin:'180px 0px'});
  function painted(){
    observer.disconnect();root.querySelectorAll('img[data-sa-id]:not([src])').forEach(el=>observer.observe(el));
    const nav=page.querySelector('[data-ph="tab"][data-id="collections"]');
    nav?.classList.toggle('sa-pending',pending().length>0);
  }
  function patch(){
    if(!valid())return;
    const replace=(selector,html)=>{const el=page.querySelector(selector);if(el)el.outerHTML=html};
    replace('.sa-invitations',invitations());replace('.sa-shelf',shelf());replace('.sa-pin',pin());painted();
  }
  async function refresh(){
    const seq=++revision;
    const own=await phone.list();
    let from=[],msg='';
    if(account)try{from=(await remote('list')).albums}catch(e){
      msg=e.message||'共享相簿未連線';from=api.account()===account?albums.filter(x=>!local(x.id)):[];
    }
    if(!valid()||seq!==revision)return;
    albums=[...own,...from].sort((a,b)=>b.updated-a.updated);
    netError=msg;patch();
  }
  async function contacts(){
    friendError='';
    if(account)try{friends=await api.friends()}catch(e){friendError=e.message}
  }
  const nav=(name,back='back',actions='',large=false)=>'<header class="sa-nav">'+round(back,back==='quit'?'關閉':'返回',back==='quit'?'close':'back')+
    '<strong>'+h(large?'':name)+'</strong>'+actions+'</header>'+(large?'<h2>'+h(name)+'</h2>':'');
  const plus=()=>round('create','新增共享的相簿','plus');
  const blank=(label,note,action='')=>'<div class="sa-blank">'+people(53)+'<strong>'+h(label)+'</strong><p>'+h(note)+'</p>'+action+'</div>';
  function mountLayer(){
    if(layer)return;
    layer=document.createElement('div');layer.className='ph-page sa-layer';layer.setAttribute('aria-label','共享的相簿');
    page.inert=true;root.append(layer);
    let x,y;
    layer.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY};
    layer.ontouchend=e=>{
      if(route!=='photo'||busy||e.changedTouches.length!==1||!e.target.closest('.sa-full'))return;
      const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
      if(Math.abs(dx)>55&&Math.abs(dy)<40)run(()=>move(dx<0?1:-1));
    };
  }
  function show(name,head,content,bottom='',pos=0,style=''){
    if(!valid())return;
    mountLayer();route=name;page.inert=true;
    layer.className='ph-page sa-layer '+style;
    layer.innerHTML=head+'<div class="ph-scroll sa-scroll">'+content+'</div>'+bottom;
    layer.querySelector('.sa-scroll').scrollTop=pos;
    keyboard();painted();
  }
  function close(){
    revision++;clearTimeout(joinTimer);layer?.remove();layer=null;route='';
    state=ctx=picture=draft=null;page.inert=false;patch();
  }
  const position=()=>layer?.querySelector('.sa-scroll')?.scrollTop||0;
  function listPage(mode='list'){
    const choosing=mode==='choose',selected=accepted();
    const legacy=old();
    show(mode,nav(choosing?'加入共享的相簿':'共享的相簿','quit',round('reload','重新整理','refresh')+plus(),true),
      '<div class="sa-pad">'+(choosing?'':invitations()+row('activity','活動','clock','',next))+
      error(netError)+'<div class="sa-books">'+selected.map(cover).join('')+
      btn('create','新增共享的相簿','<div>'+icon('plus',33)+'</div><b>新增共享的相簿</b>','','ph-card')+'</div>'+
      (!choosing&&legacy.length?'<h3>在我的 iPhone 上</h3>'+btn('archive','舊相簿',art(legacy[0])+'<span>舊相簿<small>僅自己可見 · '+legacy.length+' 張照片</small></span>'+next,'','sa-line sa-archive'):'')+
      (!account?row('login','登入玩家帳號以邀請其他玩家','person','',next):'')+'</div>');
  }
  function activity(){
    const lines=accepted().map(a=>btn('detail',a.title,img(a.cover)+'<span>'+h(a.title)+'<small>'+clock(a.updated)+' · '+a.count+' 張照片</small></span>'+next,a.id,'sa-line sa-archive')).join('');
    show('activity',nav('活動','back',round('reload','重新整理','refresh'),true),'<div class="sa-pad">'+invitations()+error(netError)+
      (lines||(!pending().length?blank('沒有新活動','收到的共享相簿邀請會顯示在這裡。'):''))+'</div>');
  }
  function newDraft(items=[]){return {title:'',caption:'',items:new Map(items.map(r=>[r.id,r])),selected:new Set(),from:items.length?'choose':'list'}}
  function create(){
    const count=draft.items.size;
    show('create',nav('新增共享的相簿','back',btn('next','下一步','','','sa-navtext',!draft.title.trim())),
      '<div class="sa-pad sa-form"><div class="sa-preview">'+(count?art([...draft.items.values()][0]):people(63))+'</div>'+
      '<input id="sa-title" maxlength="80" placeholder="相簿名稱" aria-label="相簿名稱" value="'+h(draft.title)+'">'+
      row('pick','加入照片','photoPlus','', (count?'<small>'+count+' 張</small>':'')+next)+
      (count?caption():'')+'<p>下一步可以選擇要邀請的成員。</p></div>','','','sa-gray');
  }
  function caption(){return '<textarea rows="2" name="caption" maxlength="1000" aria-label="留言" placeholder="加入留言⋯">'+h(draft.caption)+'</textarea>'}
  function picker(){
    const all=media();
    show('pick',nav('照片','back',btn('picked','完成','','','sa-navtext')),
      all.length?'<div class="sa-grid">'+all.map(r=>btn('pickOne','選取照片',art(r)+'<i>'+icon('check',16)+'</i>',r.id,'sa-cell'+(draft.items.has(r.id)?' chosen':''))).join('')+'</div>':
      blank('沒有可分享的照片','先在圖庫中加入照片，再回來選取。'),
      '<div class="sa-count">已選取 '+draft.items.size+' 張照片</div>');
  }
  function publish(){
    const picks=[...draft.items.values()];
    show('publish',nav(state.title,'back',btn('post','發佈','','','sa-navtext',!picks.length)),
      '<div class="sa-pad sa-form"><div class="ph-strip sa-strip">'+picks.map(r=>art(r)).join('')+round('pick','選取照片','plus')+'</div>'+
      caption()+'<p>'+h(local(state.id)?'相簿中的遊戲角色可以參與。':'相簿中所有已加入和日後加入的成員都能查看這些照片。')+'</p></div>','','','sa-gray');
  }
  const choices=()=>[
    ...friends.map(p=>({id:'p:'+p.id,name:p.displayName,avatar:p.avatar,meta:p.friendCode})),
    ...actors.filter(a=>a.friend).map(p=>({id:'c:'+p.id,name:p.name,avatar:p.avatar,meta:'角色'}))
  ].filter(p=>!draft.add||!(p.id.startsWith('c:')?ctx.cast:ctx.people).some(x=>x.id===p.id.slice(2)));
  function sharingHint(){
    if([...draft.selected].some(id=>id.startsWith('p:')))return '玩家接受後可查看這本相簿內所有照片。角色會由遊戲模擬加入。';
    return (draft.add?'':'未邀請玩家時，相簿只保存在這台裝置。')+'角色會由遊戲模擬加入。';
  }
  function roster(){
    const make=p=>btn('person',p.name,placeholder(p)+'<span>'+h(p.name)+'<small>'+h(p.meta)+'</small></span><i>'+icon('check',16)+'</i>',p.id,'sa-line sa-person'+(draft.selected.has(p.id)?' chosen':''));
    const all=choices(),players=all.filter(x=>x.id.startsWith('p:')),cast=all.filter(x=>x.id.startsWith('c:'));
    const names=all.filter(x=>draft.selected.has(x.id)).map(p=>h(p.name)).join('、');
    show('invite',nav('邀請成員','back',btn('send',draft.add?'傳送':'製作','','','sa-navtext',draft.add&&!draft.selected.size)),
      '<div class="sa-pad"><label class="sa-search">'+icon('search',18)+'<input id="sa-search" type="search" placeholder="姓名或玩家 ID" autocomplete="off"></label>'+
      '<div class="sa-to">收件人：<b>'+names+'</b></div>'+
      '<h4>玩家好友</h4>'+error(friendError)+(players.map(make).join('')||
       (account?'<p class="sa-info">沒有其他可邀請的玩家好友。</p>':row('login','登入玩家帳號','person','',next)))+
      '<h4>遊戲角色</h4>'+(cast.map(make).join('')||'<p class="sa-info">沒有其他可邀請的角色。</p>')+
      '<p class="sa-info sa-policy">'+sharingHint()+'</p></div>');
    for(const el of layer.querySelectorAll('.sa-person'))el.setAttribute('aria-pressed',el.classList.contains('chosen'));
  }
  function peopleForAlbum(){
    return ctx.people.map(p=>({...p,avatar:p.id===user()?'':friends.find(f=>f.id===p.id)?.avatar})).concat(ctx.cast.map(c=>({
      ...role(c.id),actor:true,updated:c.joined,status:c.joined<=now()?'member':'pending'
    })));
  }
  // Simulated character activity has no player identity and never submits a
  // photo to an AI service. Derive it from the same IDs on all participants' devices.
  function characterLikes(item,includeFuture=false){
    if(item.author!==state?.owner)return [];
    const likes=[];
    for(const c of ctx.cast){
      let hash=5;
      for(const ch of c.id+item.id)hash=(hash*31+ch.charCodeAt(0))>>>0;
      if(hash%5>1&&ctx.photos.at(-1)?.id!==item.id)continue;
      const created=Math.max(c.joined,item.created)+18000+hash%74000;
      if(created<=now()||includeFuture)likes.push({photo:item.id,created,name:role(c.id).name,comment:null,actor:true});
    }
    return likes;
  }
  function detail(){
    const members=peopleForAlbum().filter(x=>x.status==='member');
    const head=nav(state.title,'back',btn('manage','管理共享的相簿',people(23),'','ph-glass ph-round')+round('menu','更多','more'));
    const peopleButton=btn('manage','參與者',members.slice(0,4).map(p=>placeholder(p)).join('')+
      '<span>'+members.length+' 位參與者</span>'+next,'','sa-faces');
    const grid=ctx.photos.map(f=>btn('photo',f.caption||'照片',img(f.id)+(f.comments||f.likes||characterLikes(f).length?'<b>'+icon(f.comments?'comment':'heartFill',15)+'</b>':''),f.id,'sa-cell')).join('');
    show('detail',head,'<div class="sa-members">'+peopleButton+btn('events','活動')+'</div>'+
      '<div class="sa-grid">'+(canPost()?btn('add','加入照片',icon('plus',36),'','sa-cell sa-add'):'')+grid+'</div>'+
      (grid?'<div class="sa-count">'+ctx.photos.length+' 張照片</div>':blank('還沒有照片',canPost()?'點一下加號，選擇要一起收藏的照片。':'等候製作者加入照片。')), '',gridScroll);
    schedule();
  }
  function schedule(){
    clearTimeout(joinTimer);
    const next=ctx?.cast.filter(c=>c.joined>now()).sort((a,b)=>a.joined-b.joined)[0];
    if(!next&&ctx?.cast.length&&route==='detail'){
      const due=ctx.photos.slice(0,12).flatMap(x=>characterLikes(x,true)).filter(x=>x.created>now()).sort((a,b)=>a.created-b.created)[0];
      if(due)joinTimer=setTimeout(()=>{
        if(!valid()||route!=='detail'||!ctx||busy||!ctx.photos.some(x=>x.id===due.photo))return;
        gridScroll=position();detail();toast(due.name+' 喜歡你的照片');
      },Math.max(80,due.created-now()+60));
    }
    if(next)joinTimer=setTimeout(()=>{
      if(!valid()||!ctx||!['detail','manage','events'].includes(route))return;
      if(busy)return;
      const pos=position();if(route==='manage')manage();else if(route==='detail'){gridScroll=pos;detail()}else eventsPage();
      layer.querySelector('.sa-scroll').scrollTop=pos;
      toast(role(next.id).name+' 已加入「'+state.title+'」');
    },Math.max(25,next.joined-now()+10));
  }
  function eventsPage(){
    const acts=[...ctx.activity,...ctx.photos.map(f=>({name:f.name,photo:f.id,created:f.created,post:true,comment:f.caption})),
      ...peopleForAlbum().filter(x=>x.status==='member').map(x=>({name:x.name,created:x.updated,joined:true}))];
    for(const f of ctx.photos)acts.push(...characterLikes(f));
    if(local(state.id))acts.push(...ctx.photos.flatMap(x=>x.notes));
    const body=acts.sort((a,b)=>b.created-a.created).map(a=>{
      const note=h(a.name)+(a.joined?' 加入了相簿':a.post?' 加入了照片':a.comment===null?' 喜歡這張照片':' 留了言');
      return btn(a.photo?'photo':'manage',a.name,(a.photo?img(a.photo):people(30))+'<span>'+note+(a.comment?'「'+h(a.comment)+'」':'')+'<small>'+clock(a.created)+'</small></span>',a.photo||'','sa-line sa-archive');
    }).join('');
    show('events',nav('活動','back'),'<div class="sa-pad">'+body+'</div>');schedule();
  }
  function manage(){
    const owner=mine(),members=peopleForAlbum();
    const contacts=members.map(p=>{
      const creator=p.id===state.owner&&!p.actor,waiting=p.status==='pending';
      const status=creator?'製作者':waiting?'已邀請':p.actor?'角色 · 已加入':'參與者';
      const id=(p.actor?'c:':'p:')+p.id;
      return '<div class="sa-line">'+placeholder(p)+'<span>'+h(p.name)+(p.id===user()?'（我）':'')+'<small>'+status+'</small></span>'+
        (owner&&!creator?(waiting&&!p.actor?btn('resend','重送邀請','',p.id,'sa-link'):'')+
        btn('remove','移除'+p.name,icon('remove',21),id,'sa-danger'):'')+'</div>';
    }).join('');
    show('manage',nav('管理共享的相簿','back',round('reload','重新整理','refresh')),
      '<div class="sa-pad"><h4>'+h(state.title)+'</h4><div class="sa-card">'+contacts+
      (owner?row('invite','邀請成員','plus','',next,'sa-link'):'')+'</div>'+
      (owner?'<h4>共享選項</h4><div class="sa-card">'+
        row('rename','重新命名相簿','edit','',next)+
        '<div class="sa-line"><span>參與者可以發佈</span><button type="button" data-sa="posting" role="switch" aria-label="參與者可以發佈" aria-checked="'+!!state.posting+'" class="sa-toggle"><i></i></button></div></div>'+
        '<p class="sa-info">關閉後，只有你能加入照片。其他成員仍可留言和按讚。</p>':'')+
      '<div class="sa-card">'+(owner?row('delete','刪除共享的相簿','trash','','','sa-danger'):row('leave','取消訂閱','remove','','','sa-danger'))+'</div></div>','','','sa-gray');
    schedule();
  }
  function menu(){
    show('menu',nav(state.title),'<div class="sa-pad"><div class="sa-card">'+
      (canPost()?row('add','加入照片','photoPlus'):'')+row('manage','管理共享的相簿','people')+row('events','活動','clock')+
      row('refreshAlbum','重新整理','refresh')+'</div></div>','','','sa-gray');
  }
  function viewPhoto(pos=0){
    const p=picture,likes=p.notes.filter(n=>n.comment==null).concat(characterLikes(p)),notes=p.notes.filter(n=>n.comment!=null);
    const i=ctx.photos.findIndex(x=>x.id===p.id),liked=likes.some(x=>x.author===user());
    const head=nav((i+1)+' / '+ctx.photos.length,'back',round('save','儲存影像','download')+((mine()||p.author===user())?round('drop','刪除照片','trash'):''));
    const noteRows=notes.map(n=>'<div class="sa-note"><div><b>'+h(n.name)+'</b> '+h(n.comment)+'<small>'+clock(n.created)+'</small></div>'+
      (mine()||n.author===user()?btn('uncomment','刪除留言',icon('remove',17),n.id):'')+'</div>').join('');
    show('photo',head,'<div class="sa-full"><img alt="共享照片" src="'+h(p.data)+'">'+
      (i?btn('prev','上一張',icon('back',18)):'')+(i<ctx.photos.length-1?btn('nextPic','下一張',icon('forward',18)):'')+'</div>'+
      '<div class="sa-pad"><div class="sa-credit"><span>'+h(p.name)+'<small>'+clock(p.created)+'</small></span>'+
      btn('like',liked?'取消喜歡':'喜歡',icon(liked?'heartFill':'heart',24)+(likes.length||''),'',liked?'sa-red':'')+'</div>'+
      (p.caption?'<p class="sa-caption">'+h(p.caption)+'</p>':'')+(likes.length?'<div class="sa-likes">'+h(likes.map(x=>x.name).join('、'))+' 喜歡這張照片</div>':'')+noteRows+'</div>',
      '<form class="sa-comment"><input name="comment" aria-label="加入留言" placeholder="加入留言⋯" maxlength="600" autocomplete="off">'+
      btn('comment','傳送',glyph('<path d="M12 20V4m-7 7 7-7 7 7" stroke-width="2.5"/>',19))+'</form>',pos);
  }
  async function loadAlbum(id,where='detail'){
    const result=await call('detail',{},id);
    if(!result?.album)throw Error('找不到相簿');
    ctx=result;state=ctx.album;picture=null;
    if(where==='manage')manage();else if(where==='events')eventsPage();else detail();
  }
  async function loadPhoto(id,pos=0){
    const p=ctx.photos.find(x=>x.id===id);if(!p)throw Error('找不到照片');
    const result=await call('view',{photo:id});
    p.likes=result.notes.filter(x=>x.comment===null).length;p.comments=result.notes.length-p.likes;
    if(local(state.id))p.notes=result.notes;
    picture={...p,...result};viewPhoto(pos);
  }
  const move=offset=>{
    const idx=ctx.photos.findIndex(x=>x.id===picture?.id),p=ctx.photos[idx+offset];
    if(p)return loadPhoto(p.id);
  };
  function back(){
    if(!valid())return;
    switch(route){
      case 'list':case 'choose':close();return;
      case 'activity':listPage();return;
      case 'detail':listPage();return;
      case 'manage':case 'events':case 'menu':detail();return;
      case 'photo':if(picture?.srcRoute==='events')eventsPage();else detail();return;
      case 'rename':manage();return;
      case 'invite':if(draft.add)manage();else create();return;
      case 'pick':if(!draft.posting)create();else if(draft.items.size)publish();else detail();return;
      case 'publish':if(draft.from==='choose')listPage('choose');else detail();return;
      case 'create':if(draft.from==='choose')listPage('choose');else listPage();return;
    }
  }
  function confirm(title,subtitle,label,fn,danger=false){
    ask(title,subtitle,label,async()=>{if(layer)page.inert=true;await run(fn)},danger);
  }
  function progress(text){
    if(!layer)return;
    let status=layer.querySelector('.sa-progress');
    if(!status){status=document.createElement('div');status.className='sa-progress';status.setAttribute('role','status');layer.append(status)}
    status.textContent=text;
  }
  async function postBatch(id,items,caption){
    let sent=0;
    const chosen=new Set(media().map(x=>x.id));
    for(const r of items){
      if(!valid())throw new DOMException('','AbortError');
      if(!chosen.has(r.id))throw Error('選取的照片已變動，請重新選擇');
      progress('正在加入 '+(++sent)+' / '+items.length);
      const data=await encode(r.blob);
      if(!valid())throw new DOMException('','AbortError');
      await call('post',{...data,caption},id);
      draft.items.delete(r.id);
    }
  }
  async function sendInvite(){
    const people=[],cast=[];
    for(const value of draft.selected)(value.startsWith('p:')?people:cast).push(value.slice(2));
    if(draft.add&&!people.length&&!cast.length)return;
    if(draft.add&&local(state.id)&&people.length){
      const original=state.id;
      return confirm('邀請玩家加入？','接受邀請的玩家可看到「'+state.title+'」目前的 '+ctx.photos.length+' 張照片、照片說明和之後發佈的照片。舊留言會留在這台裝置。','邀請',async()=>{
        const result=await remote('create',{title:state.title,cast:[...new Set([...ctx.cast.map(x=>x.id),...cast])]});
        const key=result.id;
        try{
          let count=0;
          for(const item of [...ctx.photos].reverse()){
            progress('正在準備照片 '+(++count)+' / '+ctx.photos.length);
            const file=await phone.get(item.id);
            await remote('post',{album:key,data:file.data,thumb:file.thumb,caption:item.caption});
          }
          await remote('invite',{album:key,people});
        }catch(e){
          if(valid())await remote('delete',{album:key}).catch(()=>{});
          throw e;
        }
        if(ctx.photos.some(x=>x.notes?.length))await phone.call(original,'rename',{title:state.title+'（本機留存）'});
        else await phone.remove(original);
        await refresh();await loadAlbum(key,'manage');toast('已傳送邀請');
      });
    }
    if(draft.add){
      await call('invite',{people,cast});await loadAlbum(state.id,'manage');toast('已傳送邀請');return;
    }
    const title=draft.title.trim();if(!title)throw Error('請輸入相簿名稱');
    // Nothing is shared from the picker until the final creation action.
    const key=(people.length?await remote('create',{people,cast,title}):await phone.create(title,cast,api.userName())).id;
    let problem='';
    try{await postBatch(key,[...draft.items.values()],draft.caption)}catch(e){problem=e.message}
    await refresh();gridScroll=0;await loadAlbum(key);
    if(problem&&valid()){draft.posting=true;draft.from='detail';publish();toast('相簿已建立，未發佈的照片可重試。'+problem)}
    else toast(people.length||cast.length?'已製作相簿並傳送邀請':'已製作共享的相簿');
  }
  async function open(mode,items=[]){
    if(!valid())return;
    if(mode==='create'||mode==='choose')draft=newDraft(items);
    if(mode==='create')create();
    else if(mode==='activity')activity();
    else listPage(mode);
    await refresh();
    if(route===mode&&mode!=='create'){if(mode==='activity')activity();else listPage(mode)}
  }
  async function run(fn){
    if(!valid()||busy)return;
    busy=true;
    const wait=setTimeout(()=>{if(valid()&&layer&&busy)progress('正在處理⋯')},550);
    try{await fn()}catch(e){
      if(!valid())return;
      if(/無法取用|找不到相簿|已失效/.test(e.message)){ctx=state=picture=null;cache.clear();await refresh().catch(()=>{});listPage()}
      fail(e);
    }finally{
      clearTimeout(wait);busy=false;layer?.querySelector('.sa-progress')?.remove();
      if(layer)page.inert=true;
    }
  }
  async function action(op,id,b){
    switch(op){
      case 'list':case 'activity':return open(op);
      case 'quit':close();return;
      case 'back':back();return;
      case 'login':close();api.login();return;
      case 'reload':
        if(route==='invite'){await contacts();roster();return}
        if(route==='manage'){await loadAlbum(state.id,'manage');return}
        await refresh();if(route==='list'||route==='choose')listPage(route);else if(route==='activity')activity();return;
      case 'archive':close();archive();return;
      case 'accept':case 'decline':
        await remote('respond',{album:id,accept:op==='accept'});await refresh();
        if(op==='accept'){gridScroll=0;await loadAlbum(id)}
        else if(route==='activity')activity();else if(route==='list')listPage();
        return;
      case 'create':if(route!=='choose')draft=newDraft();create();layer.querySelector('#sa-title')?.focus();return;
      case 'detail':{
        const choosing=route==='choose';if(!choosing)draft=null;
        gridScroll=0;await loadAlbum(id);
        if(choosing&&draft?.items.size){
          if(!canPost()){listPage('choose');toast('製作者已關閉參與者發佈');return}
          draft.posting=true;publish();
        }
        return;
      }
      case 'refreshAlbum':await refresh();return loadAlbum(state.id);
      case 'add':if(!canPost())return;draft=newDraft();draft.posting=true;draft.from='detail';picker();return;
      case 'pick':picker();return;
      case 'pickOne':{
        const item=media().find(r=>r.id===id);if(!item)return;
        if(draft.items.has(id))draft.items.delete(id);else draft.items.set(id,item);
        b.classList.toggle('chosen',draft.items.has(id));b.setAttribute('aria-pressed',draft.items.has(id));
        layer.querySelector('.sa-count').textContent='已選取 '+draft.items.size+' 張照片';return;
      }
      case 'picked':
        if(draft.posting){if(!draft.items.size)return toast('請先選取照片');publish()}else create();return;
      case 'post':{
        if(!draft.items.size)return;
        try{await postBatch(state.id,[...draft.items.values()],draft.caption)}
        catch(e){publish();throw e}
        draft=null;await refresh();gridScroll=0;await loadAlbum(state.id);toast('已發佈');return;
      }
      case 'next':if(!draft.title.trim())return;await contacts();roster();return;
      case 'person':{
        const input=layer.querySelector('#sa-search'),text=input.value;
        if(draft.selected.has(id))draft.selected.delete(id);else draft.selected.add(id);
        b.classList.toggle('chosen',draft.selected.has(id));b.setAttribute('aria-pressed',draft.selected.has(id));
        layer.querySelector('.sa-to b').textContent=choices().filter(p=>draft.selected.has(p.id)).map(p=>p.name).join('、');
        layer.querySelector('[data-sa=send]').disabled=draft.add&&!draft.selected.size;
        layer.querySelector('.sa-policy').textContent=sharingHint();
        if(text){input.value='';filterContacts('')}return;
      }
      case 'send':return sendInvite();
      case 'menu':gridScroll=position();menu();return;
      case 'events':if(route==='detail')gridScroll=position();await loadAlbum(state.id,'events');return;
      case 'manage':if(route==='detail')gridScroll=position();await Promise.all([contacts(),refresh()]);return loadAlbum(state.id,'manage');
      case 'invite':draft=newDraft();draft.add=true;await contacts();roster();return;
      case 'resend':await call('invite',{people:[id]});toast('已重新傳送邀請');return;
      case 'remove':{
        const c=id.startsWith('c:'),pid=id.slice(2),name=peopleForAlbum().find(p=>!!p.actor===c&&p.id===pid)?.name;
        return confirm('移除「'+name+'」？','移除後，這位成員就不能再檢視此相簿。','移除',async()=>{
          await call(c?'uncast':'remove',{person:pid});await loadAlbum(state.id,'manage');
        },true);
      }
      case 'posting':await call('posting',{enable:!state.posting});return loadAlbum(state.id,'manage');
      case 'rename':show('rename',nav('重新命名','back',btn('saveTitle','完成','','','sa-navtext')),
        '<div class="sa-pad sa-form"><input id="sa-rename" maxlength="80" aria-label="相簿名稱" value="'+h(state.title)+'"></div>');layer.querySelector('#sa-rename').select();return;
      case 'saveTitle':{
        const title=layer.querySelector('#sa-rename').value.trim();if(!title)return toast('請輸入相簿名稱');
        await call('rename',{title});await refresh();return loadAlbum(state.id,'manage');
      }
      case 'delete':case 'leave':
        return confirm(op==='delete'?'刪除「'+state.title+'」？':'取消訂閱「'+state.title+'」？',op==='delete'?'所有參與者都會失去這本相簿和留言。圖庫原有的照片會保留。':'你將無法再查看相簿。已儲存到圖庫的照片會保留。',op==='delete'?'刪除共享的相簿':'取消訂閱',async()=>{
          await call(op);cache.clear();ctx=state=picture=null;draft=null;await refresh();listPage();
        },true);
      case 'photo':{
        const origin=route;if(route==='detail')gridScroll=position();await loadPhoto(id);picture.srcRoute=origin;return;
      }
      case 'nextPic':case 'prev':return move(op==='prev'?-1:1);
      case 'save':{
        const raw=atob(picture.data.split(',')[1]),blob=new Blob([Uint8Array.from(raw,x=>x.charCodeAt(0))],{type:'image/jpeg'});
        await save(blob,picture.caption);toast('已儲存至圖庫');return;
      }
      case 'drop':return confirm('刪除照片？','這張照片會從所有參與者的共享相簿中移除，圖庫原有的照片會保留。','刪除照片',async()=>{
        await call('drop',{photo:picture.id});cache.delete(picture.id);await refresh();await loadAlbum(state.id);
      },true);
      case 'comment':case 'like':case 'uncomment':{
        const item=picture,field=layer.querySelector('[name=comment]'),value=field.value;
        if(op==='comment'&&!value.trim())return;
        await call(op,{photo:item.id,comment:op==='comment'?value.trim():undefined,note:id,enable:!item.notes.some(n=>n.author===user()&&n.comment===null)});
        await loadPhoto(item.id,op==='comment'?1e7:position());
        if(op!=='comment')layer.querySelector('[name=comment]').value=value;return;
      }
    }
  }
  function filterContacts(term){
    layer.querySelectorAll('.sa-person').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(term.trim().toLowerCase()));
  }
  listen(root,'click',e=>{
    const b=e.target.closest('[data-sa]');if(!b||b.disabled)return;
    e.preventDefault();e.stopPropagation();run(()=>action(b.dataset.sa,b.dataset.key||'',b));
  });
  listen(root,'input',e=>{
    if(!layer?.contains(e.target))return;
    if(e.target.id==='sa-title'){draft.title=e.target.value;layer.querySelector('[data-sa=next]').disabled=!draft.title.trim()}
    if(e.target.id==='sa-search')filterContacts(e.target.value);
    if(e.target.name==='caption')draft.caption=e.target.value;
  });
  listen(root,'submit',e=>{if(e.target.matches('.sa-comment')){e.preventDefault();run(()=>action('comment'))}});
  listen(document,'keydown',e=>{
    if(!layer||root.querySelector('.ph-overlay'))return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!busy)back()}
    if(e.key==='Enter'&&['sa-title','sa-rename'].includes(e.target.id)){e.preventDefault();run(()=>action(e.target.id==='sa-title'?'next':'saveTitle'))}
    if(route==='photo'&&!e.target.matches('input')&&['ArrowLeft','ArrowRight'].includes(e.key))run(()=>move(e.key==='ArrowLeft'?-1:1));
  },{capture:true});
  async function sync(){
    if(!valid()||busy||running||document.hidden||root.querySelector('.ph-overlay'))return;
    running=true;
    try{
      const current=state?.id,screen=route,prev=albums.find(x=>x.id===current)?.updated;
      await refresh();
      if(!valid()||busy||screen!==route||current!==state?.id)return;
      if(netError&&api.account()===account)return;
      if(current&&!albums.some(x=>x.id===current)&&['detail','manage','photo','events'].includes(route)){
        state=ctx=picture=null;cache.clear();listPage();toast('已無法取用這本相簿');return;
      }
      if(route==='list'||route==='activity'){
        const pos=position();if(route==='list')listPage();else activity();layer.querySelector('.sa-scroll').scrollTop=pos;
      }else if(current&&['detail','manage','events'].includes(route)&&prev!==albums.find(x=>x.id===current)?.updated){
        if(route==='detail')gridScroll=position();
        await run(()=>loadAlbum(current,route));
      }
    }catch(e){if(valid())fail(e)}finally{running=false}
  }
  listen(document,'visibilitychange',()=>{if(!document.hidden)sync()});
  return {invitations,pin,shelf,painted,open,active:()=>!!layer,
    init(){sync();if(account)interval=setInterval(sync,16000)},
    dispose(){dead=true;revision++;clearInterval(interval);clearTimeout(joinTimer);observer.disconnect();phone.close();cache.clear();need.clear();layer?.remove()}
  };
}
window.PhoneSharing={mount};
})();
