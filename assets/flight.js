/* A position is measured from each seat's launch square. */
window.openFlightTable = function (root, roster, label, avatar, reply, visible) {
  const colors = ['#b24b52','#46816d','#4979a3','#ae7a32'];
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const selected = new Set(roster.slice(0,1).map(p=>p.id));
  let game;
  function lobby() {
    game = null;
    root.innerHTML = '<header class="ft-ticket"><div><h3>找誰一起飛？</h3><p>選 1 至 3 位同桌好友</p></div><span class="ft-ticket-art" aria-hidden="true">✈︎</span></header><div class="ft-friends"></div><button class="ft-main">開始對局 <span aria-hidden="true">→</span></button>';
    const grid = root.querySelector('.ft-friends');
    for (const p of roster) {
      const b = document.createElement('button');
      b.innerHTML = avatar(p) + '<span>'+escape(label(p))+'</span>';
      b.setAttribute('aria-pressed',selected.has(p.id));
      b.onclick = () => {
        if (selected.has(p.id)) selected.delete(p.id);
        else if (selected.size < 3) selected.add(p.id);
        lobby();
      };
      b.disabled = selected.size===3 && !selected.has(p.id);
      grid.append(b);
    }
    root.lastChild.disabled = !selected.size;
    root.lastChild.onclick = start;
  }
  function start() {
    const people = roster.filter(p=>selected.has(p.id));
    const names = ['妳',...people.map(label)];
    const seats = people.length===1 ? [0,2] : names.map((_,i)=>i);
    const pieces = names.map(()=>[-1,-1,-1,-1]);
    const logs = [], events = [];
    const session = game = {};
    let turn=0, die=0, choices=[], done=false, busy=false, queued=false, moves=0;
    const live = () => game===session && root.isConnected && visible();
    root.innerHTML = '<div class="ft-seats"></div><div class="ft-board"><div class="ft-map"></div><div class="ft-pieces" role="group" aria-label="飛機棋子"></div><div class="ft-stream" aria-hidden="true"></div></div><section class="ft-turn"><span class="ft-die" aria-hidden="true">⚀</span><div class="ft-move"><strong class="ft-status" aria-live="polite"></strong><div class="ft-controls"></div></div></section><details class="ft-chat-log"><summary>同桌彈幕</summary><div class="ft-comments" role="log" aria-label="同桌彈幕"></div></details><form><input aria-label="彈幕" maxlength="100" placeholder="跟同桌說句話…" autocomplete="off"><button>送出</button></form><details><summary>玩法</summary><p>每人四架飛機，擲六起飛並再擲一次。順時針前進，落在自己的顏色跳四格；停在對手的位置會把對方撞回機棚。繞一圈後進入專屬跑道，超過終點的步數要退回。四架全到終點就獲勝</p></details>';
    const q = s=>root.querySelector(s);
    function event(message) {
      events.push(message); if(events.length>8) events.shift();
      q('.ft-status').textContent=message;
    }
    function say(speaker, name, message) {
      logs.push({speaker,text:message}); if(logs.length>12) logs.shift();
      const row=document.createElement('div');
      row.textContent=name+'　'+message;
      const feed=q('.ft-comments');
      const atEnd=feed.scrollHeight-feed.scrollTop-feed.clientHeight<8;
      feed.append(row); if(feed.children.length>25) feed.firstChild.remove();
      if(atEnd||speaker==='user')feed.scrollTop=feed.scrollHeight;
      const stream=q('.ft-stream');
      const bubble=document.createElement('span');
      bubble.textContent=row.textContent;
      const lane=Number(stream.dataset.lane||0);
      stream.dataset.lane=(lane+1)%3;
      bubble.style.top=(5+11*lane)+'%';
      if(stream.children.length>=3)stream.firstChild.remove();
      stream.append(bubble);
      setTimeout(()=>bubble.remove(),6300);
    }
    async function chat(force=false) {
      if(!live()) return;
      if(busy){if(force) queued=true;return;}
      busy=true;
      try {
        const replies=await reply(people,events.slice(),logs.slice());
        if(!live())return;
        let count=0;
        for(const item of replies){
          const person=people.find(p=>p.id===item.speaker);
          if(person && typeof item.text==='string' && item.text.trim()){
            say(person.id,label(person),item.text.trim().slice(0,100)); if(++count===2) break;
          }
        }
        if(!count && force) q('.ft-status').textContent='這則彈幕暫時沒收到回覆';
      } catch { if(live()&&force) q('.ft-status').textContent='連線不穩，這則彈幕暫時沒收到回覆'; }
      finally {busy=false;if(queued && live()){queued=false;chat(true);}}
    }
    root.querySelector('form').onsubmit=e=>{
      e.preventDefault(); const input=q('input'), value=input.value.trim();
      if(value){say('user','妳',value);input.value='';chat(true);}
    };
    const end=58;
    const square=(p,n)=>(seats[p]*13+n)%52;
    const tileColor=n=>n%4;
    function destination(pos){
      if(pos<0)return 0;
      let n=pos+die;
      if(n<52 && tileColor(square(turn,n))===seats[turn]) n=Math.min(n+4,52);
      return n>end?2*end-n:n;
    }
    function roll(){
      if(done||die||!live())return;
      die=1+Math.floor(Math.random()*6);
      const face=q('.ft-die');
      face.textContent=['⚀','⚁','⚂','⚃','⚄','⚅'][die-1];
      choices=pieces[turn].map((v,i)=>v<end&&(v>=0||die===6)?i:-1).filter(i=>i>=0);
      event(names[turn]+'擲出 '+die+' 點'+(choices.length?(turn?'':'，點一架有紅圈的飛機'):'，飛機還在等起飛'));
      render();
      if(!choices.length) later(next,950);
      else if(turn) later(()=>{
        const score=i=>{
          const n=destination(pieces[turn][i]);
          const hit=n<52&&pieces.some((group,p)=>p!==turn&&group.some(v=>v>=0&&v<52&&square(p,v)===square(turn,n)));
          return (n===end?150:0)+(hit?85:0)+(pieces[turn][i]<0?55:0)+n;
        };
        move(choices.slice().sort((a,b)=>score(b)-score(a))[0]);
      },750);
    }
    function move(i){
      if(!choices.includes(i)||!live())return;
      const old=pieces[turn][i], n=destination(old);
      choices=[];
      const steps=[];
      if(old<0||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)steps.push(n);
      else {
        for(let k=1;k<=die;k++){
          const raw=old+k;
          steps.push(raw>end?2*end-raw:raw);
        }
        if(steps.at(-1)!==n)steps.push(n);
      }
      render();
      function advance(){
        pieces[turn][i]=steps.shift();
        if(steps.length){board();later(advance,145);return;}
        finishMove();
      }
      later(advance,110);
      function finishMove(){
      const hits=[];
      if(n<52)pieces.forEach((group,p)=>{
        if(p===turn)return;
        group.forEach((v,j)=>{if(v>=0&&v<52&&square(p,v)===square(turn,n)){group[j]=-1;hits.push(names[p]+'的 '+(j+1)+' 號機');}});
      });
      event(names[turn]+'的 '+(i+1)+' 號機'+(old<0?'起飛了':n===end?'抵達終點':n>old+die?'跳了四格':'前進了')+(hits.length?'，撞回'+hits.join('、'):''));
      if(pieces[turn].every(v=>v===end)){done=true;event(names[turn]+'的四架飛機都到齊了，拿下第一名！');}
      if(++moves===1||moves%7===0||done) chat();
      render();if(!done)later(next,950);
      }
    }
    function later(fn,ms){setTimeout(()=>{if(live())fn();},ms);}
    function next(){if(die!==6)turn=(turn+1)%names.length;die=0;choices=[];render();if(turn)later(roll,800);}
    const side = 15;
    const quarter = [[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6]];
    const tails = ['#a92b40','#087152','#1657aa','#985a06'];
    const lights = ['#ff8192','#56d5a7','#82baff','#ffd171'];
    const namesOfColors = ['紅','綠','藍','黃'];
    const planeNodes = [];
    function rotate(x,y,k){
      while(k--){[x,y]=[14-y,x];}
      return [x,y];
    }
    function track(n){return rotate(...quarter[n%13],Math.floor(n/13));}
    function parking(seat,i){
      const [cx,cy]=rotate(2.2,2.2,seat);
      return [cx+(i%2-.5)*2.05,cy+(Math.floor(i/2)-.5)*1.93+.4];
    }
    function position(p,i,v){
      const seat=seats[p];
      if(v<0)return parking(seat,i);
      if(v<52)return track(square(p,v));
      return rotate(7,v-51,seat);
    }
    function planeArt(seat,i){
      const outline='M32 3 C35 3 37 8 37 14 L38 24 L57 38 Q60 40 59 45 L38 38 L37 49 L45 56 L45 60 L32 56 L19 60 L19 56 L27 49 L26 38 L5 45 Q4 40 7 38 L26 24 L27 14 Q28 3 32 3Z';
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+outline+'" fill="'+tails[seat]+'" stroke="white" stroke-width="5" stroke-linejoin="round"/><path d="'+outline+'" fill="'+colors[seat]+'"/><path d="M32 5 Q36 8 35 25 L34 47 L32 52 L30 47 L29 25 Q28 10 32 5Z" fill="'+lights[seat]+'"/><path d="M29 15 Q32 11 35 15 L35 19 Q32 17 29 19Z" fill="#19324e"/><path d="M8 39 L26 28 L26 32 L8 42Z M56 39 L38 28 L38 32 L56 42Z" fill="#fff" opacity=".75"/></svg><small>'+(i+1)+'</small>';
    }
    function buildBoard(){
      const paper='#f9f4e7';
      let art='<svg viewBox="-.5 -.5 15 15" aria-hidden="true"><rect x="-.5" y="-.5" width="15" height="15" fill="'+paper+'"/>';
      for(let s=0;s<4;s++){
        const p=seats.indexOf(s),ink=colors[s];
        const [cx,cy]=rotate(2.2,2.2,s);
        art+='<rect x="'+(cx-2.5)+'" y="'+(cy-2.5)+'" width="5" height="5" rx=".58" fill="'+(p<0?'#a9aa9d':ink)+'" fill-opacity=".12" stroke="'+(p<0?'#a9aa9d':ink)+'" stroke-opacity=".32" stroke-width=".04"/>';
        if(p>=0){
          art+='<text x="'+cx+'" y="'+(cy-1.57)+'" fill="#4c5150" font-size=".48" text-anchor="middle" font-weight="600">'+(p===0?'妳的機棚':namesOfColors[s]+'隊機棚')+'</text>';
          for(let i=0;i<4;i++){
            const [x,y]=parking(s,i);
            art+='<circle cx="'+x+'" cy="'+y+'" r=".77" fill="'+paper+'" stroke="'+ink+'" stroke-opacity=".22" stroke-width=".035"/>';
          }
        }
        for(let k=1;k<=6;k++){
          const [x,y]=rotate(7,k,s);
          art+='<rect x="'+(x-.43)+'" y="'+(y-.43)+'" width=".86" height=".86" rx=".18" fill="'+ink+'" fill-opacity="'+(p<0?'.08':'.2')+'"/>';
          if(k===1||k===5)art+='<path transform="translate('+x+' '+y+') rotate('+s*90+')" d="M-.16 -.08 L0 .08 L.16 -.08" fill="none" stroke="'+ink+'" stroke-width=".07"/>';
        }
      }
      for(let n=0;n<52;n++){
        const [x,y]=track(n),ink=colors[tileColor(n)],start=n%13===0;
        art+='<rect x="'+(x-.46)+'" y="'+(y-.46)+'" width=".92" height=".92" rx=".18" fill="'+(start?ink:'#e9e4d8')+'"/>';
        if(start){
          const [nx,ny]=track((n+1)%52);
          const angle=Math.atan2(ny-y,nx-x)*180/Math.PI;
          art+='<path transform="translate('+x+' '+y+') rotate('+angle+')" d="M-.22 0 H.22 M.04 -.18 L.22 0 L.04 .18" fill="none" stroke="white" stroke-width=".085"/>';
        }else{
          art+='<circle cx="'+x+'" cy="'+y+'" r=".115" fill="'+ink+'"/>';
        }
      }
      art+='<circle cx="7" cy="7" r=".56" fill="#294c48"/><path d="M7 6.54 L7.15 6.88 L7.43 7 L7.14 7.12 L7 7.46 L6.86 7.12 L6.57 7 L6.86 6.88Z" fill="#f6dfae"/></svg>';
      q('.ft-map').innerHTML=art;
      names.forEach((name,p)=>{
        planeNodes[p]=pieces[p].map((_,i)=>{
          const b=document.createElement('button');
          b.type='button';b.className='ft-plane';b.innerHTML=planeArt(seats[p],i);
          b.setAttribute('aria-label',name+'的'+namesOfColors[seats[p]]+'色 '+(i+1)+' 號機');
          b.onclick=()=>{if(turn===0&&p===0)move(i);};
          q('.ft-pieces').append(b);return b;
        });
      });
    }
    function board(){
      const groups=new Map();
      pieces.forEach((group,p)=>group.forEach((v,i)=>{
        const b=planeNodes[p][i];b.hidden=v===end;
        if(b.hidden)return;
        const xy=position(p,i,v),key=xy.join();
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push({p,i,v,xy,b});
      }));
      for(const stack of groups.values())stack.forEach(({p,i,v,xy,b},j)=>{
        const compact=stack.length>1;
        const x=xy[0]+(compact?((j%2)-.5)*.54:0),y=xy[1]+(compact?(Math.floor(j/2)-.5)*.54:0);
        b.style.left=((x+.5)/side*100)+'%';b.style.top=((y+.5)/side*100)+'%';
        b.style.width=(v<0?11:compact?6:8.6)+'%';
        const next=position(p,i,Math.min(v+1,end));
        const angle=v<0?24:Math.atan2(next[1]-xy[1],next[0]-xy[0])*180/Math.PI+90;
        b.style.setProperty('--heading',angle+'deg');
        b.disabled=turn!==0||p!==0||!choices.includes(i);
        b.classList.toggle('pick',!b.disabled);
      });
    }
    function button(area,text,fn){
      const b=document.createElement('button');b.textContent=text;b.onclick=fn;area.append(b);
    }
    function render(){
      board();q('.ft-seats').innerHTML=names.map((n,p)=>'<span style="--seat:'+colors[seats[p]]+'" class="'+(p===turn?'current':'')+'"><b>'+escape(n)+'</b><small>'+pieces[p].filter(v=>v===end).length+'/4</small></span>').join('');
      const area=q('.ft-controls');area.replaceChildren();
      if(done)button(area,'再玩一局',lobby);
      else if(!turn && !die)button(area,'擲骰子',roll);
      else if(!turn && choices.length)for(const i of choices)button(area,'走 '+(i+1)+' 號機',()=>move(i));
      else area.textContent=turn?names[turn]+'的回合':'準備換手…';
    }
    buildBoard();event('妳是紅隊，擲個六讓第一架飛機起飛吧');render();
  }
  lobby();
};
