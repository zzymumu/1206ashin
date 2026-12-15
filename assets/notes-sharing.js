/* Shared text folders live alongside, but never enumerate, private Notes. */
(() => {
'use strict';
function attach(j,ui){
  const {app,stage,root,overlay,one,button,icon,round,glassTools,esc,layer,ask,dismiss,sheetHeader,
    mark,bottom,topTitle,group,pretty,dateFull,toast,tip,signal,share,haptic,parent}=ui;
  const scope=j.key();
  let id='',reading='',query='',offset=0,people=[],dirty=false;
  let conversation=null;
  const active=()=>!!id;
  const folder=()=>j.folders().find(f=>f.id===id);
  const person=m=>m.id==='user'?j.player():people.find(p=>p.id===m.id)||m;
  const unread=f=>f.notes.filter(n=>n.unread).length;
  const dot=amount=>amount?'<i class="jn-dot" aria-label="'+amount+' 則未讀"></i>':'';
  const nameList=members=>members.map(m=>person(m).name).join('、');
  const noteTitle=n=>n.by!=='user'&&n.title===n.name+'的隨筆'?'':n.title||'';
  const noteLabel=n=>noteTitle(n)||n.text.split('\n',1)[0]||'備忘錄';
  const source=m=>{
    const p=person(m),src=p.avatar||'';
    return /^(?:blob:|data:image\/(?:jpeg|png|webp|jpg);base64,|(?:\.?\/)?assets?\/|\/(?:1128hbd|1206ashin)\/)/.test(src)?src:'';
  };
  function avatar(m){
    const p=person(m),url=source(m);
    return '<span class="jn-avatar jn-'+(p.builtin?esc(p.id):'other')+'" aria-hidden="true">'+
      esc(Array.from(p.name||'我').at(-1))+(url?'<img alt="" src="'+esc(url)+'">':'')+'</span>';
  }
  root.addEventListener('error',e=>{if(e.target.matches?.('.jn-avatar img'))e.target.remove()},{capture:true,signal});
  function stack(members){
    return '<span class="jn-stack">'+members.slice(0,3).map(avatar).join('')+
      (members.length>3?'<span class="jn-avatar">+'+(members.length-3)+'</span>':'')+'</span>';
  }
  function shortcut(){
    const count=j.folders().reduce((a,f)=>a+unread(f),0);
    return button('jn-home','共享檔案夾',icon('people',20)+'共享'+dot(count),'','jn-open nt-glass');
  }
  function section(){
    people=j.roster();
    const list=j.folders().sort((a,b)=>(b.notes[0]?.at||b.at)-(a.notes[0]?.at||a.at));
    return '<section class="jn-section"><h2>共享</h2><div class="nt-group">'+list.map(f=>
      button('jn-folder',f.name,icon('sharedFolder',26)+'<span>'+esc(f.name)+'</span>'+dot(unread(f))+
        '<small>'+f.notes.length+'</small>'+icon('next',15),f.id,'nt-folder jn-folder')
    ).join('')+(j.canRecover()?button('jn-recover','取回舊共享備忘錄',icon('sharedFolder',24)+
      '<span>取回舊共享備忘錄</span>'+icon('next',15),'','nt-folder jn-create'):'')+
      button('jn-create','新增共享檔案夾',icon('personAdd',24)+'<span>新增共享檔案夾</span>','','nt-folder jn-create')+'</div></section>';
  }
  function change(fn){
    if(j.key()!==scope){toast('故事已切換，請重新開啟備忘錄');return false}
    try{return j.edit(fn)}
    catch(e){toast(e instanceof SyntaxError?'無法讀取共享備忘錄，已保留原本資料':e.message);return false}
  }
  function recover(){
    if(scope!==j.key()||!j.canRecover())return;
    const verify=j.beginRecovery();
    const panel=layer(sheetHeader('取回舊共享備忘錄',button('jn-verify','取回','','','jn-commit'))+
      '<p class="jn-info">請在原本的裝置和故事線輸入妳自己寫過的一則備忘錄或留言，至少連續 8 字。核對只在這台裝置進行。</p>'+
      '<label class="jn-titlefield">'+icon('sharedFolder',24)+'<input id="jn-old-name" aria-label="舊檔案夾名稱" placeholder="檔案夾完整名稱（選填）" maxlength="100" autocomplete="off"></label>'+
      '<label class="jn-titlefield">'+icon('note',24)+'<input id="jn-proof" aria-label="妳寫過的連續原文" placeholder="妳寫過的連續原文" maxlength="1000" autocomplete="off" spellcheck="false" autocorrect="off"></label>'+
      '<p class="jn-info">核對成功後，這個檔案夾會歸入目前的玩家帳號。成員可繼續每日更新與回覆，使用已設定的 AI 模型可能產生費用。</p>'+
      '<p class="jn-info" role="status"></p><div class="jn-tail"></div>','jnform');
    const name=panel.querySelector('#jn-old-name'),proof=panel.querySelector('#jn-proof');
    const submit=panel.querySelector('[data-na=jn-verify]'),status=panel.querySelector('[role=status]');
    const active=()=>panel.isConnected&&!signal.aborted;
    submit.onclick=async()=>{
      if(submit.disabled)return;
      submit.disabled=true;
      try{
        const target=await verify(name.value,proof.value,active);
        if(!active())return;
        name.value=proof.value='';
        openFolder(target);toast('已取回這個共享檔案夾');j.wake();
      }catch(error){status.textContent=error.message||'請稍後再試'}
      finally{submit.disabled=false}
    };
    proof.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit.click()};
  }
  function manage(f){
    people=j.roster();
    const selected=new Set(f?.members.map(m=>m.id)||[]);
    const contacts=[...people,...(f?.members||[]).filter(m=>!people.some(p=>p.id===m.id))];
    const tile=m=>{
      const available=people.some(p=>p.id===m.id),label=m.name;
      const caption=!available?'已不在好友名單，不再更新':'';
      return button('jn-pick',label,avatar(m)+'<span class="jn-name">'+esc(label)+
        (caption?'<small>'+esc(caption)+'</small>':'')+'</span>'+mark(selected.has(m.id)),m.id,'nt-opt jn-pick');
    };
    const panel=layer(sheetHeader(f?'管理共享檔案夾':'新增共享檔案夾',button('jn-save',f?'完成':'邀請','','','jn-commit'))+
      '<label class="jn-titlefield">'+icon('sharedFolder',25)+'<input id="jn-name" aria-label="共享檔案夾名稱" maxlength="40" autocomplete="off" value="'+esc(f?.autoName?'':f?.name)+'"></label>'+
      '<h3>邀請 LINE 角色好友</h3><div class="nt-group">'+contacts.map(tile).join('')+'</div>'+
      (!contacts.length?'<p class="jn-info">先在 LINE 加入角色好友，就可以邀請對方一起寫了</p>':'')+
      '<p class="jn-info" id="jn-who"></p>'+
      '<p class="jn-info">每位角色每天記一則。新增備忘錄或留言時，會有一位角色回覆。使用設定的 AI 模型可能產生費用，私人備忘錄不會分享</p>'+
      (f?button('jn-drop','刪除共享檔案夾','','','nt-danger jn-drop'):'')+
      '<div class="jn-tail"></div>','jnform');
    const field=panel.querySelector('#jn-name'),save=panel.querySelector('[data-na=jn-save]');
    const picked=()=>contacts.filter(m=>selected.has(m.id)).map(m=>({id:m.id,name:m.name}));
    function update(){
      save.disabled=!f&&!selected.size;
      for(const b of panel.querySelectorAll('[data-na=jn-pick]')){
        const on=selected.has(b.dataset.k);
        b.lastElementChild.outerHTML=mark(on);
        b.setAttribute('aria-pressed',String(on));
      }
      const members=picked(),solo=members.length===1;
      field.placeholder=j.suggestedName(members);
      panel.querySelector('#jn-who').textContent=!members.length?(f?'移除所有人會停止更新，已寫的內容會保留':'選擇一位或多位好友一起寫'):
        (solo?'只有你和'+members[0].name+'。可以記要買的東西、列待辦，也能寫日記、互相留言。對方可以提到你們的私訊和約會':'多人共享時只聊大家能看的事，不會引用私訊和單獨約會')+
        (f?'。變更成員後，新成員看不到之前的內容':'');
    }
    update();
    panel.addEventListener('click',e=>{
      const pick=e.target.closest('[data-na=jn-pick]');
      if(!pick)return;
      const who=pick.dataset.k;
      if(selected.has(who))selected.delete(who);
      else if(people.some(p=>p.id===who))selected.add(who);
      update();haptic(4);
    });
    save.onclick=()=>{
      const members=picked(),autoName=!field.value.trim(),name=field.value.trim()||field.placeholder;
      const target=f?.id||j.uid();
      if(!f&&!members.length)return;
      if(!change(list=>{
        if(list.some(x=>x.id!==target&&x.name===name))throw Error('已經有同名的共享檔案夾，換個名字吧');
        if(f){
          const original=list.find(x=>x.id===target);
          if(!original||original.rev!==f.rev)throw Error('成員已變更，請重新開啟這個檔案夾');
          const changed=j.audience(original)!==j.audience({members});
          if(changed||original.name!==name)original.rev=j.uid();
          if(changed)for(const note of original.notes)delete note.outbox;
          Object.assign(original,{name,members,autoName});
        }else list.unshift({id:target,rev:j.uid(),name,members,autoName,at:Date.now(),notes:[],last:{}});
      }))return;
      const added=members.filter(m=>!f?.members.some(old=>old.id===m.id));
      openFolder(target);haptic(8);
      if(added.length)toast(nameList(added)+' 已加入');
      else if(!members.length)toast('已停止每日更新');
      j.wake();
    };
    field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)field.blur()};
  }
  function openFolder(k){
    dismiss();id=k;reading=query='';offset=0;
    render();
  }
  function back(){
    dismiss();
    if(reading){reading='';render();return}
    if(query){query='';offset=0;render();return}
    id='';app.classList.remove('nt-writing');parent();
  }
  function author(n){return person({id:n.by,name:n.name})}
  function byline(n){
    const p=author(n);
    return '<div class="jn-byline">'+avatar(p)+'<span>'+esc(p.name)+'</span><time>'+esc(dateFull(n.at))+'</time></div>';
  }
  function listHTML(f){
    const term=query.trim().normalize().toLowerCase();
    const rows=f.notes.filter(n=>!term||[n.title,n.text,author(n).name,...(n.comments||[]).map(c=>c.text)].join(' ').normalize().toLowerCase().includes(term));
    const present=f.members.filter(m=>people.some(p=>p.id===m.id));
    const waiting=present.filter(m=>['writing','waiting'].includes(j.status(f,m.id)));
    const failed=present.find(m=>j.status(f,m.id)==='failed');
    let html='<h1>'+esc(f.name)+'</h1>';
    if(term)html+='<p class="jn-info">'+rows.length+' 則搜尋結果</p>';
    else{
      html+=button('jn-manage','管理共享成員',stack(f.members)+
        '<span>'+(f.members.length?'與'+esc(nameList(f.members))+'共享':'邀請角色好友')+'</span>'+icon('next',13),'','jn-members');
      if(waiting.length)html+='<div class="jn-status" role="status"><i></i>'+esc(person(waiting[0]).name)+' 正在寫備忘錄…</div>';
      if(failed)html+=button('jn-retry','再試一次','<span>'+esc(j.error(f,failed.id))+'</span><b>重試</b>','','jn-retry');
      if(!present.length)html+='<p class="jn-info">目前已停止更新，可以再邀請角色好友</p>';
    }
    if(!rows.length)return html+(term?tip('search','找不到結果'):waiting.length?'':tip('compose','還沒有備忘錄','點右下角寫下第一則'));
    const groups=new Map();
    for(const n of rows){
      const label=group(n.at);
      if(!groups.has(label))groups.set(label,[]);
      groups.get(label).push(n);
    }
    for(const [label,notes] of groups){
      html+='<h2>'+esc(label)+'</h2><div class="nt-group">'+notes.map(n=>{
        const p=author(n),label=noteLabel(n);
        const preview=(noteTitle(n)?n.text:n.text.slice(label.length)).replace(/\s+/g,' ').trim();
        return button('jn-read',label,avatar(p)+'<span class="nt-copy"><b>'+esc(label)+'</b>'+
          (preview&&preview!==label?'<small><span>'+esc(preview)+'</span></small>':'')+
          '<em><strong>'+esc(p.name)+'</strong>'+
          (n.comments?.length?'<span class="jn-count">'+icon('bubble',14)+n.comments.length+'</span>':'')+
          '<time>'+esc(pretty(n.at))+'</time></em></span>'+dot(n.unread),n.id,'nt-face jn-row');
      }).join('')+'</div>';
    }
    return html;
  }
  function updateList(){
    const f=folder(),box=one('.jn-results');
    if(!f){id=reading='';app.classList.remove('nt-writing');parent();return}
    if(!box)return;
    people=j.roster();
    box.innerHTML=listHTML(f);
    const count=one('.nt-smalltitle small');if(count)count.textContent=f.notes.length+' 則備忘錄';
  }
  function readers(f,n){
    return j.canSee(n,f)?f.members.filter(m=>people.some(p=>p.id===m.id)).map(person):[];
  }
  function content(n){
    if(!n.checklist)return '<p>'+esc(n.text)+'</p>';
    return n.text.split('\n').map((line,i)=>{
      if(!line.trim())return '';
      const done=n.checked?.includes(i);
      return '<button type="button" data-na="jn-tick" data-k="'+i+'" role="checkbox" aria-checked="'+!!done+'" class="jn-task">'+
        '<i>'+(done?icon('check',15):'')+'</i><span>'+esc(line)+'</span></button>';
    }).join('');
  }
  function discussion(f,n,available){
    const comments=n.comments||[],map=new Map(comments.map(c=>[c.id,c]));
    if(!comments.length&&!available.length)return '';
    const rows=comments.map(c=>{
      const p=author(c),parent=map.get(c.replyTo);
      const quote=parent?'<div class="jn-quote">'+esc(author(parent).name)+'　'+esc(parent.text)+'</div>':'';
      return '<div class="jn-comment">'+avatar(p)+'<div><div class="jn-meta"><strong>'+esc(p.name)+'</strong>'+
        '<time>'+esc(pretty(c.at))+'</time></div>'+quote+'<p>'+esc(c.text)+'</p>'+
        (available.some(m=>m.id===c.by)?button('jn-reply','回覆'+p.name,'回覆',c.id,'jn-answer'):'')+'</div></div>';
    }).join('');
    const outbox=(n.outbox||[]).filter(e=>available.some(m=>m.id===e.to));
    const failed=outbox.find(e=>j.commentStatus(f,e)==='failed');
    const next=outbox.find(e=>j.commentStatus(f,e)!=='failed');
    const who=e=>esc(available.find(m=>m.id===e.to).name);
    return '<h2>留言'+(comments.length?'<span>'+comments.length+'</span>':'')+'</h2>'+rows+
      (next?'<div class="jn-status" role="status"><i></i>'+who(next)+(j.commentStatus(f,next)==='writing'?' 正在留言…':' 還沒回覆')+'</div>':'')+
      (failed?button('jn-retry-comment','重試留言','<span>'+who(failed)+' 暫時沒能回覆</span><b>重試</b>',failed.id,'jn-retry'):'')+
      (!comments.length&&!outbox.length?'<p class="jn-info">還沒有留言</p>':'');
  }
  function commentBar(available){
    return '<div class="jn-commentbox">'+
      '<div class="jn-target" hidden><span></span>'+button('jn-unquote','取消回覆',icon('close',13))+'</div>'+
      (available.length>1?'<label class="jn-to">留言給 <select aria-label="選擇回覆的角色">'+
        available.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join('')+'</select>'+icon('down',12)+'</label>':'')+
      '<div class="jn-entry"><input type="text" autocomplete="off" maxlength="500" placeholder="留言…" aria-label="留言" enterkeyhint="send">'+
      button('jn-send','送出留言',icon('up',19),'','jn-send',true)+'</div></div>';
  }
  // Only update the discussion, never replace a focused input as answers arrive.
  function bindThread(f,n,available){
    const input=one('.jn-entry input'),send=one('.jn-send'),target=one('.jn-target'),to=one('.jn-to select');
    const page=one('.jn-paper'),thread=one('.jn-thread');
    const draftKey=scope+'/comment/'+f.id+'/'+f.rev+'/'+n.id;
    const primary=available.find(m=>m.id===n.by)||available[0];
    let draft,quoted=null,previous='',tasks='';
    try{draft=JSON.parse(sessionStorage.getItem(draftKey))}catch{}
    const scrollEnd=()=>{page.scrollTop=page.scrollHeight};
    function saveDraft(){
      send.disabled=!input.value.trim();
      try{
        if(!input.value&&!quoted)sessionStorage.removeItem(draftKey);
        else sessionStorage.setItem(draftKey,JSON.stringify({text:input.value,to:to?.value,replyTo:quoted?.id}));
      }catch{}
    }
    function quote(c){
      if(!input)return;
      quoted=c||null;
      target.hidden=!c;
      target.firstElementChild.textContent=c?'回覆'+author(c).name+'　'+c.text:'';
      if(to)to.parentElement.hidden=!!c;
      input.placeholder=c?'回覆'+author(c).name+'…':'留言…';
      saveDraft();
    }
    function reveal(){
      if(!input||document.activeElement!==input||!quoted)return;
      const row=Array.from(thread.querySelectorAll('.jn-answer')).find(b=>b.dataset.k===quoted.id)?.closest('.jn-comment');
      if(!row)return;
      const bounds=page.getBoundingClientRect(),line=row.getBoundingClientRect();
      if(line.bottom>bounds.bottom-12)page.scrollTop+=line.bottom-bounds.bottom+12;
      else if(line.top<bounds.top+8)page.scrollTop+=line.top-bounds.top-8;
    }
    function post(){
      const text=input?.value.trim();
      if(!text||send.disabled)return;
      const destination=quoted?.by||to?.value||primary.id;
      if(!change(list=>{
        const dest=list.find(item=>item.id===f.id),entry=dest?.notes.find(x=>x.id===n.id);
        if(!entry||dest.rev!==f.rev||entry.at!==n.at||!j.canSee(entry,dest))throw Error('備忘錄或成員有變更，請重新開啟');
        if(quoted&&!entry.comments?.some(c=>c.id===quoted.id&&c.by===destination))throw Error('找不到這則留言');
        const comment={id:j.uid(),text,by:'user',name:'我',at:Date.now(),replyTo:quoted?.id||'',to:destination};
        (entry.comments??=[]).push(comment);
        if(!j.enqueue(dest,entry,destination,comment.id))throw Error('這位好友已不在共享名單');
      }))return;
      if(to)to.value=destination;
      input.value='';quote(null);input.blur();haptic(4);
      scrollEnd();j.wake();
    }
    if(input){
      input.value=draft?.text||'';
      if(to){
        to.value=available.find(m=>m.id===draft?.to)?.id||primary.id;
        to.onchange=saveDraft;
      }
      quote(n.comments?.find(c=>c.id===draft?.replyTo&&available.some(m=>c.by===m.id)));
      input.oninput=saveDraft;
      input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();post()}};
    }
    function update(){
      const fresh=folder(),item=fresh?.notes.find(x=>x.id===n.id);
      if(!item||fresh.rev!==f.rev||n.at!==item.at){render();return}
      const members=readers(fresh,item);
      if(members.map(m=>m.id).join('|')!==available.map(m=>m.id).join('|')){render();return}
      const ticked=JSON.stringify(item.checked||[]);
      if(ticked!==tasks){
        tasks=ticked;
        one('.jn-body').innerHTML=content(item);
      }
      const signature=JSON.stringify([item.comments,item.outbox?.map(e=>[e.id,j.commentStatus(fresh,e)])]);
      if(previous!==signature){
        const follow=!!previous&&page.scrollHeight-page.clientHeight-page.scrollTop<65;
        previous=signature;thread.innerHTML=discussion(fresh,item,members);
        if(follow)scrollEnd();
      }
      if(item.unread&&!document.hidden)change(list=>{
        const entry=list.find(x=>x.id===f.id)?.notes.find(x=>x.id===item.id);
        if(!entry?.unread)return false;
        entry.unread=false;
      });
    }
    return {update,post,reveal,reply(c){
      if(!input)return;
      quote(c);input.focus({preventScroll:true});reveal();
    }};
  }
  function render(){
    people=j.roster();
    const f=folder();
    if(!f){id=reading='';app.classList.remove('nt-writing');parent();return}
    const note=f.notes.find(n=>n.id===reading);
    app.classList.toggle('nt-writing',!!note);
    conversation=null;
    stage.style.removeProperty('--jn-top');stage.style.removeProperty('--jn-bottom');
    if(note){
      const available=readers(f,note);
      const nav=round('jn-back','返回檔案夾','back')+glassTools(
        (note.by==='user'?button('jn-edit','編輯',icon('compose')):'')+
        button('jn-share','傳送副本',icon('share'))+button('jn-delete','刪除備忘錄',icon('trash')));
      stage.innerHTML='<header class="nt-nav">'+nav+'</header><main class="nt-page nt-forward jn-paper">'+
        byline(note)+'<article>'+(noteTitle(note)&&noteTitle(note)!==note.text?'<h1>'+esc(noteTitle(note))+'</h1>':'')+
        '<div class="jn-body"></div></article>'+
        (!j.canSee(note,f)?'<p class="jn-info">這一則保留給原本的成員</p>':'')+
        '<section class="jn-thread" aria-label="留言" aria-live="polite"></section></main>'+
        bottom((available.length?commentBar(available):button('jn-back',f.name,icon('sharedFolder',19)+'<span>'+esc(f.name)+'</span>','','jn-location nt-glass'))+
        round('jn-compose','新增備忘錄','compose','','nt-compose',24));
      conversation=bindThread(f,note,available);
      conversation.update();
      return;
    }
    reading='';
    stage.innerHTML='<header class="nt-nav">'+round('jn-back','檔案夾','back')+
      topTitle(f.name,f.notes.length+' 則備忘錄')+round('jn-manage','管理共享檔案夾','people')+
      '</header><main class="nt-feed"><div class="nt-results jn-results">'+listHTML(f)+'</div><div class="nt-spacer"></div></main>'+
      bottom('<label class="nt-glass nt-search">'+icon('search')+'<input type="search" placeholder="搜尋備忘錄" aria-label="搜尋備忘錄" value="'+esc(query)+'"><button type="button" aria-label="清除搜尋" data-na="jn-clear" '+(!query?'hidden':'')+'>'+icon('close',15)+'</button></label>'+
        round('jn-compose','新增備忘錄','compose','','nt-compose',24));
    const feed=one('.nt-feed'),input=one('input[type=search]');
    feed.onscroll=()=>one('.nt-nav')?.classList.toggle('nt-compact',feed.scrollTop>40);
    feed.scrollTop=offset;feed.onscroll();
    input.oninput=()=>{query=input.value;input.nextElementSibling.hidden=!query;updateList();feed.scrollTop=0};
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)input.blur()};
  }
  function compose(f,n){
    const draftKey=scope+'/draft/'+f.id+'/'+f.rev+'/'+(n?.id||'new');
    let draft=null;
    try{draft=JSON.parse(sessionStorage.getItem(draftKey))}catch{}
    const panel=layer(sheetHeader(n?'編輯備忘錄':'新增備忘錄',button('jn-post','完成','','','jn-commit'))+
      '<div class="jn-readers">'+icon('people',18)+'<span>'+esc(f.members.length?'與'+nameList(f.members)+'共享':'目前只有你看得到')+'</span>'+
      button('jn-checklist','待辦清單',icon('todo',23),'','jn-checklist')+'</div>'+
      '<div class="jn-fields"><input placeholder="標題（選填）" aria-label="備忘錄標題（選填）" maxlength="60" autocomplete="off" enterkeyhint="next">'+
      '<textarea aria-label="備忘錄內容" placeholder="記下要買的、要做的，或今天的小事…" maxlength="6000"></textarea></div>',
      'jneditor',()=>{stage.inert=false});
    stage.inert=true;
    panel.setAttribute('aria-label',n?'編輯備忘錄':'新增備忘錄');
    const title=panel.querySelector('input'),body=panel.querySelector('textarea'),save=panel.querySelector('[data-na=jn-post]');
    title.value=draft?.title??n?.title??'';body.value=draft?.text??n?.text??'';
    const toggle=panel.querySelector('.jn-checklist');
    let checklist=draft?.checklist??n?.checklist??false;
    function displayMode(){
      toggle.setAttribute('aria-pressed',String(checklist));
      body.placeholder=checklist?'每行一項，完成後可以打勾':'記下要買的、要做的，或今天的小事…';
    }
    displayMode();
    toggle.onclick=()=>{checklist=!checklist;displayMode();refresh();body.focus({preventScroll:true})};
    function refresh(){
      save.disabled=!body.value.trim();
      try{sessionStorage.setItem(draftKey,JSON.stringify({title:title.value,text:body.value,checklist}))}catch{}
    }
    save.disabled=!body.value.trim();
    title.oninput=body.oninput=refresh;
    title.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();body.focus({preventScroll:true})}};
    save.onclick=()=>{
      const text=body.value.trim(),label=title.value.trim();
      if(!text)return;
      if(!change(list=>{
        const target=list.find(x=>x.id===f.id);
        if(!target||target.rev!==f.rev)throw Error('成員已變更，請確認後重新開啟檔案夾');
        let existing;
        if(n){
          const idx=target.notes.findIndex(x=>x.id===n.id&&x.by==='user');
          if(idx<0||target.notes[idx].at!==n.at)throw Error('原本的備忘錄已變更，請先拷貝這段文字');
          existing=target.notes.splice(idx,1)[0];
        }
        const same=existing&&j.canSee(existing,target);
        const note={id:same?n.id:j.uid(),name:'我',by:'user',at:Date.now(),day:j.dayOf(),checklist,
          title:label,text,audience:j.audience(target)};
        if(same){
          note.comments=existing.comments;note.outbox=existing.outbox;
          note.unread=existing.unread;
          if(checklist&&existing.checklist){
            // Match checked items by text, including duplicate lines, after a reorder.
            const old=existing.text.split('\n'),done=(existing.checked||[]).map(i=>old[i]);
            note.checked=[];
            text.split('\n').forEach((line,i)=>{
              const index=done.indexOf(line);
              if(index!==-1){note.checked.push(i);done.splice(index,1)}
            });
          }
        }else if(existing){
          // Sharing a copy with different members must never carry the old discussion.
          target.notes.unshift(existing);
        }
        target.notes.unshift(note);
        if(!n)j.enqueue(target,note);
      }))return;
      try{sessionStorage.removeItem(draftKey)}catch{}
      haptic(5);openFolder(id);j.wake();
    };
    body.focus({preventScroll:true});
  }
  function refresh(){
    if(signal.aborted||scope!==j.key())return;
    if(id){
      if(overlay.childElementCount){dirty=true;return}
      if(reading){people=j.roster();conversation?.update();return}
      updateList();
    }else{
      const btn=one('.jn-open'),hub=one('.jn-section');
      if(btn)btn.outerHTML=shortcut();
      if(hub)hub.outerHTML=section();
    }
  }
  function afterDismiss(){
    if(dirty&&!signal.aborted){dirty=false;queueMicrotask(refresh)}
  }
  j.subscribe(refresh,signal);
  function handle(a,k){
    if(!['jn-pick','jn-post','jn-save','jn-retry'].includes(a))one('.nt-toast')?.classList.remove('nt-up');
    const f=folder(),n=f?.notes.find(x=>x.id===reading);
    if(a==='jn-home')return j.read().length||j.canRecover()?parent():manage();
    if(a==='jn-recover')return recover();
    if(a==='jn-create')return manage();
    if(a==='jn-folder')return openFolder(k);
    if(a==='jn-back')return back();
    if(!f)return;
    switch(a){
      case 'jn-manage':return manage(f);
      case 'jn-drop':
        return ask('永久刪除「'+f.name+'」和裡面的 '+f.notes.length+' 則備忘錄？刪除後無法復原','刪除',()=>{
          if(change(list=>{
            const index=list.findIndex(item=>item.id===f.id);if(index<0)return false;
            list.splice(index,1);
          })){id=reading='';parent()}
        });
      case 'jn-compose':return compose(f);
      case 'jn-edit':
        if(n?.by!=='user')return;
        if(!j.canSee(n,f))return ask('要另存副本給目前的成員嗎？原本的留言會留在舊備忘錄裡','繼續',()=>compose(f,n),false);
        return compose(f,n);
      case 'jn-read':
        offset=one('.nt-feed')?.scrollTop||0;
        reading=k;
        return render();
      case 'jn-tick':{
        const i=Number(k);
        if(!n?.checklist||!n.text.split('\n')[i]?.trim())return;
        if(change(list=>{
          const dest=list.find(x=>x.id===f.id),entry=dest?.notes.find(x=>x.id===n.id);
          if(!entry||entry.at!==n.at||dest.rev!==f.rev)return false;
          const checked=new Set(entry.checked||[]);
          if(checked.has(i))checked.delete(i);else checked.add(i);
          entry.checked=[...checked];
        }))haptic(4);
        return;
      }
      case 'jn-reply':return conversation?.reply(n?.comments?.find(c=>c.id===k&&c.by!=='user'));
      case 'jn-unquote':return conversation?.reply(null);
      case 'jn-send':return conversation?.post();
      case 'jn-retry-comment':{
        const event=n?.outbox?.find(e=>e.id===k);
        if(event)j.retryComment(f,event);
        return;
      }
      case 'jn-share':if(n)return share({text:[noteTitle(n)!==n.text&&noteTitle(n),n.text].filter(Boolean).join('\n')});return;
      case 'jn-delete':
        if(!n)return;
        return ask('永久刪除「'+Array.from(noteLabel(n)).slice(0,30).join('')+'」？刪除後無法復原','刪除',()=>{
          if(change(list=>{
            const dest=list.find(x=>x.id===id);if(!dest)return false;
            dest.notes=dest.notes.filter(x=>x.id!==n.id);
          })&&reading===n.id)back();
        });
      case 'jn-retry':return j.retry(f);
      case 'jn-clear':{
        const input=one('.nt-search input');input.value='';input.oninput();input.focus();
      }
    }
  }
  return {active,back,afterDismiss,reveal:()=>conversation?.reveal(),shortcut,section,handle:(a,k)=>{
    try{handle(a,k)}catch{toast('無法讀取共享檔案夾，原本的內容已保留')}
  }};
}
window.PhoneNotesSharing={attach};
})();
