// One ballot per person on the original message. Human rooms use the server
// session, character rooms keep the votes alongside the local group message.
(()=>{
  "use strict";
  const missing=()=>Error("找不到這則投票，請重新開啟聊天室");
  const valid=(p,i)=>Number.isInteger(i)&&i>=0&&i<p.options.length;
  const myVote=ballots=>ballots.find(b=>b.id==="me")?.choice;
  function summary(ballots){
    return ballots.length+" 人已投票 · "+(myVote(ballots)===undefined?"前往投票":"已投票，可改票");
  }
  function refreshCard(host,entry){
    for(const b of host.querySelectorAll(".ls-poll[data-share-mid]")){
      if(b.dataset.shareMid!==entry.messageId)continue;
      const label=b.querySelector(".ls-copy small"),next=summary(entry.ballots);
      if(label&&label.textContent!==next)label.textContent=next;
    }
  }
  function social(conversationId,api){
    const query="/polls?conversationId="+encodeURIComponent(conversationId);
    function result(data,mid){
      const entry=data.polls?.find(e=>e.messageId===mid);
      if(!entry)throw missing();
      return entry;
    }
    return {
      list:before=>api(query+(before?"&before="+encodeURIComponent(before):"")),
      read:async mid=>result(await api(query+"&messageId="+encodeURIComponent(mid)),mid),
      vote:async (messageId,choice)=>result(await api("/polls",{method:"POST",body:{conversationId,messageId,choice}}),messageId)
    };
  }
  const pending=new Set();
  function local({scope,snapshot,ask,rows,showNew,notify,failed}){
    const key=mid=>scope+"/"+mid;
    function details(s,m){
      const poll=LineShare.clean(m?.share);
      if(poll?.kind!=="poll"||m.deliveryStatus==="failed")throw missing();
      const people=s.members(m);
      const choices=new Map();
      if(Array.isArray(m.pollState?.ballots)){
        for(const b of m.pollState.ballots){
          if(b?.id&&valid(poll,b.choice))choices.set(b.id,b);
        }
      }else if(!poll.id.startsWith("v2-")){
        // Preserve confirmed votes on cards sent by the old message-based UI.
        for(const [id,choice] of LineShare.tally(poll,rows()).voters){
          const actor=people.find(p=>p.id===id);
          if(actor||id==="me")choices.set(id,{id,choice,name:actor?.name||"妳"});
        }
      }
      const ballots=Array.from(choices.values());
      const absent=people.filter(p=>!choices.has(p.id));
      return {entry:{messageId:m.id,poll,ballots,waiting:pending.has(key(m.id)),missing:absent.map(p=>p.name)},absent};
    }
    function find(mid){
      const s=snapshot(),m=s.visible.find(x=>x.id===mid);
      return {...details(s,m),s,m};
    }
    const read=mid=>find(mid).entry;
    async function store({s,m},ballots){
      const previous=m.pollState;
      m.pollState={ballots};
      await s.save(m,previous);
      const entry=read(m.id);
      notify(entry);
      return entry;
    }
    async function vote(mid,choice){
      const current=find(mid),{poll,ballots}=current.entry;
      if(!valid(poll,choice))throw Error("請選擇有效選項");
      return store(current,[...ballots.filter(b=>b.id!=="me"),{id:"me",name:"妳",choice}]);
    }
    async function retry(mid){
      const request=find(mid),{poll}=request.entry;
      if(!request.absent.length||pending.has(key(mid)))return request.entry;
      pending.add(key(mid));
      try{
        const requested=request.absent.slice(0,20);
        const data=await ask(poll,requested);
        const current=find(mid);
        if(data?.pollId!==poll.id||!Array.isArray(data.ballots)||
          JSON.stringify(current.entry.poll)!==JSON.stringify(poll))throw missing();
        const votes=[];
        // Re-check membership after the request. A player may have changed
        // her vote, or a character may have left while the model was running.
        for(const p of current.absent){
          if(p.id==="me"||p.id==="user"||!requested.some(r=>r.id===p.id))continue;
          const matches=data.ballots.filter(b=>b?.id===p.id);
          if(matches.length===1&&valid(poll,matches[0].choice))
            votes.push({id:p.id,name:p.name,choice:matches[0].choice});
        }
        if(!votes.length)throw Error("未收到有效選票，稍後可以重試");
        await store(current,[...current.entry.ballots,...votes]);
      }finally{pending.delete(key(mid))}
      return read(mid);
    }
    async function create(poll){
      const s=snapshot(),m=s.append(poll);
      await s.save(m,null,true);
      showNew();
      retry(m.id).catch(failed);
    }
    function list(){
      const s=snapshot();
      const polls=s.visible.filter(m=>m.share?.kind==="poll"&&m.deliveryStatus!=="failed"&&LineShare.clean(m.share))
        .reverse().map(m=>details(s,m).entry);
      return {polls,next:""};
    }
    return {create,list,read,vote,retry};
  }

  function mount({env,view,main,signal,alive,heading,send,act,esc,create,row}){
    const service=env.polls;
    let rev=0,entry,selected,saving=false,loading=false,syncFailed=false,interval;
    const stop=()=>clearInterval(interval);
    signal.addEventListener("abort",stop,{once:true});
    const current=stamp=>alive()&&stamp===rev;
    const errorText=e=>e?.message||"暫時無法更新投票，請再試一次";
    function fail(e,again){
      main.innerHTML='<p role="alert">'+esc(errorText(e))+'</p><button class="ls-add" type="button">重新載入</button>';
      main.querySelector(".ls-add").onclick=again;
    }
    function start(){
      rev++;stop();create();
      main.scrollTop=0;
      main.querySelector("form").insertAdjacentHTML("beforeend",'<p>單選，成員可以看到彼此的選擇。送出後可以改票'+
        (service.retry?"。發起投票會請妳設定的 AI 模型替群組角色選擇一次":"")+'</p>');
    }
    async function list(before="",prior=[]){
      const stamp=++rev;
      act("新增",start);
      main.innerHTML='<p role="status">正在載入投票…</p>';
      try{
        const page=await service.list(before);
        if(!current(stamp))return;
        const items=prior.concat(page.polls);
        if(view?.kind==="vote"){
          const original=items.find(e=>e.poll.id===view.id);
          if(original)return open(original.messageId);
          if(page.next)return list(page.next,items);
          throw missing();
        }
        if(!items.length&&!page.next){start();return}
        main.innerHTML=items.map((e,i)=>row("poll",e.poll.name,summary(e.ballots),i)).join("")+
          (page.next?'<button type="button" class="ls-add">較早的投票</button>':"");
        main.querySelectorAll("[data-row]").forEach(b=>b.onclick=()=>open(items[+b.dataset.row].messageId));
        if(page.next)main.querySelector(".ls-add").onclick=()=>list(page.next,items);
      }catch(e){if(current(stamp))fail(e,()=>list(before,prior))}
    }
    async function open(mid){
      const stamp=++rev;
      send.hidden=true;
      main.innerHTML='<p role="status">正在查看投票…</p>';
      try{
        const latest=await service.read(mid);
        if(!current(stamp))return;
        if(view&&latest.poll.id!==view.id)throw missing();
        entry=latest;selected=myVote(entry.ballots);
        render();main.scrollTop=0;
        interval=setInterval(refresh,env.social?3000:1000);
      }catch(e){if(current(stamp))fail(e,()=>open(mid))}
    }
    function render(){
      const {poll,ballots,waiting,missing}=entry;
      const total=ballots.length,mine=myVote(ballots);
      heading.textContent="投票";
      main.innerHTML='<h2>'+esc(poll.name)+'</h2><p class="ls-meta" role="status">'+total+' 人已投票 · 單選，投票結果公開</p>'+
        poll.options.map((v,i)=>{
          const voters=ballots.filter(b=>b.choice===i);
          const names=voters.map(b=>b.id==="me"?"妳":b.name).join("、");
          return '<button type="button" class="ls-option ls-ballot" aria-pressed="'+(i===selected)+'" style="--portion:'+(total?voters.length*100/total:0)+'%">'+
            '<span>'+esc(v)+(names?'<small>'+esc(names)+'</small>':"")+'</span><b>'+voters.length+' 票</b></button>';
        }).join("")+
        '<p class="ls-choice"></p><p role="alert"></p>'+
        (missing?.length?'<section class="ls-await"><p>'+esc(missing.join("、"))+(waiting?" 正在投票…":" 尚未投票")+'</p>'+
          (waiting?"":'<button type="button" class="ls-add">請未投票的角色投票</button>')+'</section>':"");
      act(mine===undefined?"投票":"改票",()=>submit(false));
      const options=main.querySelectorAll(".ls-option");
      function choose(choice){
        selected=choice;
        options.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===selected)));
        send.disabled=saving||selected===undefined||selected===mine;
        main.querySelector(".ls-choice").textContent=selected===undefined?"選擇一項，再按右上角「投票」":
          selected===mine?"妳已投給「"+poll.options[mine]+"」，點其他選項可改票":
          "按右上角「"+send.textContent+"」確認選擇「"+poll.options[selected]+"」";
      }
      options.forEach((b,i)=>b.onclick=()=>{if(!saving)choose(i)});
      choose(selected);
      const retry=main.querySelector(".ls-await button");
      if(retry)retry.onclick=()=>submit(true);
    }
    function showError(e){
      main.querySelector("[role=alert]").textContent=errorText(e);
    }
    async function submit(retrying){
      if(!alive()||saving||(!retrying&&send.disabled))return;
      const stamp=++rev;
      saving=true;
      send.disabled=true;
      main.querySelectorAll("button").forEach(b=>b.disabled=true);
      main.querySelector(".ls-choice").textContent=retrying?"正在詢問未投票的角色…":"正在儲存選票…";
      try{
        const result=await (retrying?service.retry(entry.messageId):service.vote(entry.messageId,selected));
        if(!current(stamp))return;
        entry=result;
        if(!retrying)selected=myVote(entry.ballots);
        saving=false;render();
      }catch(e){
        if(!current(stamp))return;
        saving=false;render();showError(e);
      }
    }
    async function refresh(){
      if(!alive()){stop();return}
      if(loading||saving||document.hidden||(!env.social&&!entry.waiting&&!entry.missing?.length))return;
      const stamp=rev;
      loading=true;
      try{
        const latest=await service.read(entry.messageId);
        if(!current(stamp))return;
        if(syncFailed||JSON.stringify(latest)!==JSON.stringify(entry)){
          syncFailed=false;
          if(selected===myVote(entry.ballots))selected=myVote(latest.ballots);
          entry=latest;render();
        }
      }catch(e){if(current(stamp)){syncFailed=true;showError(e)}}
      finally{loading=false}
    }
    if(view?.kind==="poll")open(env.mid);else list();
  }
  window.LinePoll={local,social,mount,summary,refreshCard};
})();
