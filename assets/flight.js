/* A position is measured from each seat's launch square. */
window.openFlightTable = function (root, roster, label, avatar, reply, visible) {
  const colors = ['#bd423b','#26774c','#276bac','#a36609'];
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const selected = new Set(roster.slice(0,1).map(p=>p.id));
  let game;
  function lobby() {
    game = null;
    root.innerHTML = '<h3>邀好友上桌</h3><p>選一到三位角色，一起玩飛行棋</p><div class="ft-friends"></div><button class="ft-main">開始對局</button>';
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
    root.innerHTML = '<div class="ft-seats"></div><div class="ft-board"><canvas width="640" height="640" aria-label="飛行棋盤"></canvas><div class="ft-stream" aria-hidden="true"></div></div><strong class="ft-status" aria-live="polite"></strong><div class="ft-controls"></div><div class="ft-comments" role="log"></div><form><input aria-label="彈幕" maxlength="100" placeholder="跟同桌說句話…" autocomplete="off"><button>送出</button></form><details><summary>玩法</summary><p>每人四架飛機，擲六起飛並再擲一次。順時針前進，落在自己的顏色跳四格；停在對手的位置會把對方撞回機棚。繞一圈後進入專屬跑道，超過終點的步數要退回。四架全到終點就獲勝</p></details>';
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
      feed.append(row); if(feed.children.length>25) feed.firstChild.remove();
      feed.scrollTop=feed.scrollHeight;
      const bubble=document.createElement('span');
      bubble.textContent=row.textContent;
      const stream=q('.ft-stream');
      if(stream.children.length>=3) stream.firstChild.remove();
      const lane=Number(stream.dataset.lane||0);
      stream.dataset.lane=(lane+1)%3;
      bubble.style.top=(5+lane*11)+'%';
      stream.append(bubble); setTimeout(()=>bubble.remove(),6300);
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
    const end=53;
    const square=(p,n)=>(seats[p]*12+n)%48;
    const tileColor=n=>(Math.floor(n/12)+n%4)%4;
    function destination(pos){
      if(pos<0)return 0;
      let n=pos+die;
      if(n<48 && tileColor(square(turn,n))===seats[turn]) n=Math.min(n+4,48);
      return n>end?2*end-n:n;
    }
    function roll(){
      if(done||die||!live())return;
      die=1+Math.floor(Math.random()*6);
      choices=pieces[turn].map((v,i)=>v<end&&(v>=0||die===6)?i:-1).filter(i=>i>=0);
      event(names[turn]+'擲出 '+die+' 點'+(choices.length?'':'，飛機還在等起飛'));
      render();
      if(!choices.length) later(next,950);
      else if(turn) later(()=>{
        const score=i=>{
          const n=destination(pieces[turn][i]);
          const hit=n<48&&pieces.some((group,p)=>p!==turn&&group.some(v=>v>=0&&v<48&&square(p,v)===square(turn,n)));
          return (n===end?150:0)+(hit?85:0)+(pieces[turn][i]<0?55:0)+n;
        };
        move(choices.slice().sort((a,b)=>score(b)-score(a))[0]);
      },750);
    }
    function move(i){
      if(!choices.includes(i)||!live())return;
      const old=pieces[turn][i], n=destination(old);
      choices=[];pieces[turn][i]=n;
      const hits=[];
      if(n<48)pieces.forEach((group,p)=>{
        if(p===turn)return;
        group.forEach((v,j)=>{if(v>=0&&v<48&&square(p,v)===square(turn,n)){group[j]=-1;hits.push(names[p]+'的 '+(j+1)+' 號機');}});
      });
      event(names[turn]+'的 '+(i+1)+' 號機'+(old<0?'起飛了':n===end?'抵達終點':n>old+die?'跳了四格':'前進了')+(hits.length?'，撞回'+hits.join('、'):''));
      if(pieces[turn].every(v=>v===end)){done=true;event(names[turn]+'的四架飛機都到齊了，拿下第一名！');}
      if(++moves===1||moves%7===0||done) chat();
      render();if(!done)later(next,950);
    }
    function later(fn,ms){setTimeout(()=>{if(live())fn();},ms);}
    function next(){if(die!==6)turn=(turn+1)%names.length;die=0;choices=[];render();if(turn)later(roll,800);}
    function rotate(x,y,k){while(k--){[x,y]=[12-y,x];}return [x,y];}
    function track(n){const t=n%12;return rotate(t<=6?6+t:12,t<=6?0:t-6,Math.floor(n/12));}
    function board(){
      const ctx=q('canvas').getContext('2d');ctx.setTransform(640/14,0,0,640/14,0,0);
      ctx.clearRect(0,0,14,14);
      function tile(x,y,color,t,size=.44){
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+1,y+1,size,0,Math.PI*2);ctx.fill();
        if(t){ctx.fillStyle='white';ctx.font='bold .42px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x+1,y+1);}
      }
      for(let n=0;n<48;n++)tile(...track(n),colors[tileColor(n)],n%12===0?['→','↓','←','↑'][Math.floor(n/12)]:'',.43);
      seats.forEach((s,p)=>{
        for(let k=1;k<=5;k++)tile(...rotate(6,k,s),colors[s],'·',.35);
        for(let i=0;i<4;i++)tile(...rotate(2+i%2,2+Math.floor(i/2),s),'#cbd4d5','',.46);
      });
      tile(6,6,'#334955','★',.65);
      const groups=new Map();
      pieces.forEach((group,p)=>group.forEach((v,i)=>{
        if(v===end)return;
        const s=seats[p], xy=v<0?rotate(2+i%2,2+Math.floor(i/2),s):v<48?track(square(p,v)):rotate(6,v-47,s);
        const key=xy.join();if(!groups.has(key))groups.set(key,[]);groups.get(key).push({xy,p,i});
      }));
      for(const stack of groups.values())stack.forEach(({xy,p,i},j)=>{
        const [x,y]=xy, small=stack.length>1;
        const dx=small?(j%2-.5)*.46:0,dy=small?(Math.floor(j/2)-.5)*.46:0;
        tile(x+dx,y+dy,'white','',small?.32:.49);tile(x+dx,y+dy,colors[seats[p]],String(i+1),small?.28:.43);
      });
    }
    function button(area,text,fn){
      const b=document.createElement('button');b.textContent=text;b.onclick=fn;area.append(b);
    }
    function render(){
      board();q('.ft-seats').innerHTML=names.map((n,p)=>'<span style="--seat:'+colors[seats[p]]+'" class="'+(p===turn?'current':'')+'">'+escape(n)+' '+pieces[p].filter(v=>v===end).length+'/4</span>').join('');
      const area=q('.ft-controls');area.replaceChildren();
      if(done)button(area,'再玩一局',lobby);
      else if(!turn && !die)button(area,'擲骰子',roll);
      else if(!turn && choices.length)for(const i of choices)button(area,'走 '+(i+1)+' 號機',()=>move(i));
      else area.textContent=turn?names[turn]+'的回合':'準備換手…';
    }
    event('妳先開始，擲個六讓飛機起飛吧');render();
  }
  lobby();
};
