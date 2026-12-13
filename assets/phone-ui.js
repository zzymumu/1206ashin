/* Classic Phone presentation. No telephony, audio, storage or network work here. */
(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const tabs = [
    ['favorites','常用聯絡人'], ['recents','通話記錄'], ['contacts','聯絡人'],
    ['keypad','鍵盤'], ['voicemail','語音信箱']
  ];
  const icons = {
    favorites:'<path d="M12 1.2c.5 0 .8.4 1.1 1.2l2.1 6 6.4.1c1.5 0 1.8 1.1.6 2l-5.1 3.8 1.9 6.1c.5 1.5-.4 2.1-1.6 1.2L12 18l-5.4 3.6c-1.2.9-2.1.3-1.6-1.2l1.9-6.1-5.1-3.8c-1.2-.9-.9-2 .6-2l6.4-.1 2.1-6c.3-.8.6-1.2 1.1-1.2Z"/>',
    recents:'<circle cx="12" cy="12" r="10.6"/><path fill="none" stroke="var(--telui-bar)" stroke-width="1.6" d="M12 5.2V12l4.7 2.6"/>',
    contacts:'<path fill-rule="evenodd" d="M5 1h12a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3M11 5.4a3 3.3 0 1 0 .01 0M5.7 17q0 1 1 1h8.6q1 0 1-1c0-5.6-10.6-5.6-10.6 0M21 4h.6q1 0 1 1v3q0 1-1 1H21m0 1h.6q1 0 1 1v3q0 1-1 1H21m0 1h.6q1 0 1 1v3q0 1-1 1H21"/>',
    keypad:Array.from({length:9},(_,i)=>`<circle cx="${5+i%3*7}" cy="${5+Math.floor(i/3)*7}" r="2.75"/>`).join(''),
    voicemail:'<g fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="5" cy="12" r="4.8"/><circle cx="19" cy="12" r="4.8"/><path d="M5 16.8h14"/></g>',
    phone:'<path d="M4.3 1.9C5.7.6 7 .9 7.9 2.4l2 3.7c.6 1.2.4 2.1-.5 3l-1.3 1.2c-.4.4-.3.9.2 1.6a16 16 0 0 0 4 4c.7.5 1.2.5 1.6.1l1.3-1.4c.9-.9 1.7-1 2.8-.4l3.7 2.1c1.5.9 1.7 2.1.5 3.6-2.3 2.9-4.8 3.6-8.6 1.9C8.8 19.7 4.3 15.1 2.1 10.4.5 6.8 1.2 4.2 4.3 1.9Z"/>',
    info:'<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.65" fill="none"/><circle cx="12" cy="7.2" r="1.35"/><path d="M10.7 11h1.5v6m-1.6 0h3.2" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    search:'<g stroke="currentColor" stroke-width="2.2" fill="none"><circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/></g>',
    clear:'<path fill-rule="evenodd" d="M12 1a11 11 0 1 1-.01 0M8.4 7.1 7.1 8.4l3.6 3.6-3.6 3.6 1.3 1.3 3.6-3.6 3.6 3.6 1.3-1.3-3.6-3.6 3.6-3.6-1.3-1.3-3.6 3.6Z"/>',
    back:'<path fill="none" d="m16 3-9 9 9 9" stroke="currentColor" stroke-width="2.9"/>',
    erase:'<path fill-rule="evenodd" d="M1 11 7 4.5A2 2 0 0 1 8.6 4H21a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8.6a2 2 0 0 1-1.6-.5l-6-6.4q-1-1 0-2.1M10 9l3 3-3 3 1.2 1.2 3-3 3 3 1.2-1.2-3-3 3-3-1.2-1.2-3 3-3-3Z"/>',
    play:'<path d="M6 4q0-2 2-1l13 8q1.6 1 0 2L8 21q-2 1-2-1Z"/>',
    pause:'<rect x="5" y="3" width="5" height="18" rx="1.4"/><rect x="14" y="3" width="5" height="18" rx="1.4"/>',
    mute:'<path d="M8 6V5a4 4 0 1 1 8 0v7.5L8 5ZM8 10l6 5c-3 1.8-6-.8-6-3Z"/><path d="M5 10v1.5A7 7 0 0 0 16 17M19 10v2l-.3 2M12 18.5v3.2m-3.2 0h6.4M2 3l20 18" fill="none" stroke="currentColor" stroke-width="1.9"/>',
    speaker:'<path d="M1 10q0-2 2-2h3l5-4q1.6-1.2 1.6 1v14q0 2-1.6 1l-5-4H3q-2 0-2-2Z"/><path d="M15 9q2.3 3 0 6m2.6-8.4q4.1 5.5 0 10.8M20 4q6 8 0 16" fill="none" stroke="currentColor" stroke-width="1.65"/>',
    user:'<circle cx="12" cy="8" r="5"/><path d="M3 20c0-8 18-8 18 0q0 1-1.4 1H4.4Q3 21 3 20Z"/>',
    arrow:'<path d="M12 20V4m-7 7 7-7 7 7" stroke="currentColor" stroke-width="2.4" fill="none"/>',
    outgoing:'<path d="M5 19 19 5M8 5h11v11" stroke="currentColor" stroke-width="3" fill="none"/>'
  };
  const icon = id => `<svg class="telui-icon telui-i-${id}" viewBox="0 0 24 24" aria-hidden="true">${icons[id]}</svg>`;
  function avatar(p) {
    const fallback = p.self ? icon('user') : escape(Array.from(p.canonical || p.name)[0]);
    return `<span class="telui-avatar" aria-hidden="true">${fallback}${p.avatar ?
      `<img alt="" ${p.self?'':'data-telui-portrait'} src="${escape(p.avatar)}" onerror="this.hidden=true">`:''}</span>`;
  }
  function timeStamp(time, full = false) {
    const d = new Date(time);
    if (!Number.isFinite(d.getTime())) return '';
    const now = new Date();
    const day = t => Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
    const age = (day(now) - day(d)) / 86400000;
    const clock = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    if (full) return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日　${clock}`;
    if (age === 0) return clock;
    if (age === 1) return '昨天';
    if (age > 1 && age < 7) return '星期' + '日一二三四五六'[d.getDay()];
    return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`;
  }
  const direction = item => ({missed:'未接來電', outgoing:'撥出電話', incoming:'已接來電'})[item.direction] || '通話';
  const callAction = p => p.canCall ? 'data-phone-action="outgoing"' : 'disabled';
  function row(p, item, index = '') {
    const info = `data-telui-info="${index}"`;
    const missed = item?.direction === 'missed';
    const action = p.canCall ? callAction(p) : info;
    return `<div class="telui-row">
      <button class="telui-person" ${action} aria-label="${p.canCall?'撥打':''}${escape(p.name)}${item?' '+direction(item):''}">
        ${avatar(p)}<span class="telui-label"><strong class="${missed?'telui-missed':''}">${escape(p.name)}</strong>
          <small>${item ? (item.direction==='outgoing' ? icon('outgoing') : '') : icon('phone')}手機</small>
        </span>${item ? `<time>${timeStamp(item.time)}</time>` : ''}
      </button><button class="telui-info" aria-label="聯絡人資訊" ${info}>${icon('info')}</button></div>`;
  }
  function searchBar() {
    return `<div class="telui-search"><label>${icon('search')}<input type="search" placeholder="搜尋" aria-label="搜尋" autocomplete="off" autocorrect="off" spellcheck="false"></label>
      <button data-telui-clear aria-label="清除搜尋" hidden>${icon('clear')}</button></div>`;
  }
  function details(p, title, item) {
    const field = (label,text) => `<div class="telui-field"><small>${escape(label)}</small>${escape(text)}</div>`;
    return `<section class="telui-card">
      <header><button data-telui-back>${icon('back')}${escape(title)}</button></header>
      <div class="telui-hero">${avatar(p)}<h2>${escape(p.name)}</h2>
      ${!p.self && p.canCall ? `<button data-phone-action="outgoing">${icon('phone')}通話</button>` : ''}</div>
      ${item ? `<div class="telui-group">${field(direction(item),timeStamp(item.time,true))}</div>` : ''}
      <div class="telui-group">${field(p.self?'我的名片':'姓名',p.canonical || p.name)}
      ${p.alias && p.alias!==p.name ? field('暱稱',p.alias):''}</div>
    </section>`;
  }
  const keyLabels = ['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','+',''];
  function keypad(p, inCall=false) {
    const bottom = inCall ? `<button class="telui-dial telui-red" data-phone-action="hangup" aria-label="結束通話">${icon('phone')}</button>
      <button class="telui-hide" data-phone-action="toggle-keypad">隱藏</button>` :
      `<button class="telui-dial" ${callAction(p)} aria-label="${p.canCall?'撥打'+escape(p.name):'無法撥號'}">${icon('phone')}</button>
      <button class="telui-erase" data-telui-erase aria-label="刪除數字" hidden>${icon('erase')}</button>`;
    return `<div class="telui-pad"><output aria-label="輸入的號碼"></output><div class="telui-keys">
      ${Array.from('123456789*0#',(key,i)=>`<button class="telui-key" data-telui-key="${key}" aria-label="${key}">
      <span>${key==='*'?'∗':key}</span>${key==='*'||key==='#'?'':`<small>${keyLabels[i]}</small>`}</button>`).join('')}
      ${bottom}</div></div>`;
  }
  function bindKeys(root, value='', change=()=>{}) {
    const output = root.querySelector('output');
    const erase = root.querySelector('[data-telui-erase]');
    function show() {
      output.textContent = value;
      output.style.setProperty('--telui-chars', Math.max(10,Array.from(value).length));
      output.scrollLeft = output.scrollWidth;
      if (erase) erase.hidden = !value;
    }
    root.addEventListener('click', event => {
      const key = event.target.closest('[data-telui-key],[data-telui-erase]');
      if (!key) return;
      value = key.hasAttribute('data-telui-erase') ? value.slice(0,-1) : value + key.dataset.teluiKey;
      show();
      change(value);
    });
    show();
  }

  function render(host, p) {
    const title = tabs.find(([id])=>id===p.tab)[1];
    const history = p.recents.filter(item => item && Number.isFinite(new Date(item.time).getTime()));
    const self = {name:p.player, self:true, avatar:/^data:image\/(jpeg|png|webp);base64,/.test(p.playerAvatar)?p.playerAvatar:''};
    const contacts = p.tab === 'contacts';
    const recent = p.tab === 'recents';
    const filter = `<div class="telui-switch"><button data-telui-filter="all" aria-pressed="true">全部</button>
      <button data-telui-filter="missed" aria-pressed="false">未接</button></div>`;
    const nav = tabs.map(([id,name])=>`<button data-phone-tab="${id}" ${id===p.tab?'aria-current="page"':''}>
      ${icon(id)}<span>${name}</span></button>`).join('');
    host.innerHTML = `<div class="app-status-spacer"></div><main class="telui-ui">
      <section class="telui-panel" aria-label="${title}">${p.tab==='keypad' ? keypad(p) :
        `<div class="telui-top">${recent ? filter : ''}</div><h1>${title}</h1>
        ${contacts || recent ? searchBar() : ''}<div class="telui-list"></div>`}
      </section><nav aria-label="電話">${nav}</nav></main>
      <div class="app-homebar" role="button" aria-label="回到主畫面"></div>`;
    const root = host.querySelector('.telui-ui');
    document.querySelector('#status')?.classList.toggle('dark', !matchMedia('(prefers-color-scheme: dark)').matches);
    if (p.tab==='keypad') {
      bindKeys(root, p.digits, p.onDigits);
      return;
    }
    const search = root.querySelector('input');
    const list = root.querySelector('.telui-list');
    function update() {
      const q = search?.value.trim().toLocaleLowerCase() || '';
      const matches = text => text.toLocaleLowerCase().includes(q);
      const found = matches([p.name,p.canonical,p.alias].join(' '));
      const missed = root.querySelector('[data-telui-filter="missed"]')?.getAttribute('aria-pressed')==='true';
      let rows = '';
      if (contacts) {
        if (matches(self.name)) rows += `<button class="telui-person telui-self" data-telui-info="self">${avatar(self)}
          <span class="telui-label"><strong>${escape(self.name)}</strong><small>我的名片</small></span></button>`;
        if (found) rows += `<div class="telui-letter">${escape(Array.from(p.canonical)[0])}</div>
          <button class="telui-entry" data-telui-info="">${escape(p.name)}</button>`;
      } else if (recent) {
        history.forEach((item,index)=>{
          if ((!missed || item.direction==='missed') && (found || matches(direction(item)))) rows += row(p,item,index);
        });
      } else if (p.tab==='favorites') rows = row(p);
      const empty = q ? '找不到結果' : missed ? '沒有未接來電' : recent ? '沒有通話記錄' : '沒有語音留言';
      list.innerHTML = rows || `<p class="telui-empty">${empty}</p>`;
      if (search) root.querySelector('[data-telui-clear]').hidden = !search.value;
    }
    search?.addEventListener('input',update);
    root.addEventListener('click',event=>{
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-telui-clear')) {
        search.value = '';
        search.focus();
        update();
      } else if (button.hasAttribute('data-telui-filter')) {
        root.querySelectorAll('[data-telui-filter]').forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
        update();
      } else if (button.hasAttribute('data-telui-info')) {
        const id = button.dataset.teluiInfo;
        root.querySelector('.telui-panel').inert = true;
        root.insertAdjacentHTML('beforeend',details(id==='self'?self:p,title,history[id]));
      } else if (button.hasAttribute('data-telui-back')) {
        root.querySelector('.telui-card').remove();
        root.querySelector('.telui-panel').inert = false;
      }
    });
    update();
    return src => {
      if (!src || src===p.avatar || !root.isConnected) return;
      p.avatar=src;
      host.querySelectorAll('[data-telui-portrait]').forEach(img=>{img.hidden=false;img.src=src;});
    };
  }
  function call(p) {
    const active = p.mode==='active';
    const dial = active && p.keypad;
    function button(action, symbol, label, style='', attrs='') {
      return `<button class="telui-tool ${style}" ${action?`data-phone-action="${action}"`:''} ${attrs}>
        <span>${icon(symbol)}</span>${label}</button>`;
    }
    let status, controls;
    if (p.mode==='incoming') {
      status = '行動電話';
      controls = `<div class="telui-pair">${button('decline-call','phone','拒絕','telui-red')}${button('answer-call','phone','接聽','telui-green')}</div>`;
    } else if (p.mode==='ended') {
      status = '<span id="phoneCallEndNote">通話已結束</span>';
      controls = '<button class="telui-done" data-phone-action="back-to-phone">完成</button>';
    } else {
      status = active ? '<span id="phoneCallTimer">00:00</span>' : '正在呼叫⋯';
      const reply = p.awaiting ? `<button class="telui-reply" data-phone-action="reply-next">${escape(p.reply)}<span>${icon('arrow')}</span></button>` :
        p.sent ? `<div class="telui-reply telui-sent">${escape(p.reply)}</div>` : '';
      const playback = `<button class="telui-tool" data-phone-action="toggle-playback" ${!active || p.sent?'disabled':''}>
        <span>${icon('play')}${icon('pause')}</span><b class="telui-start">${p.awaiting?'重播':'播放'}</b><b class="telui-stop">暫停</b></button>`;
      controls = dial ? keypad(p,true) : `${active ? reply : ''}<div class="telui-tools">
        ${button('toggle-speaker','speaker','擴音')}
        ${playback}
        ${button('toggle-mute','mute','靜音','',active?`aria-pressed="${p.muted}"`:'disabled')}
        ${button('','user','聯絡人','','data-telui-contact')}
        ${button('hangup','phone','結束','telui-red')}
        ${button('toggle-keypad','keypad','鍵盤','',active?'':'disabled')}
      </div>`;
    }
    return `<div class="phone-call-layer ${p.mode} ${p.playing?'playing':''}" role="dialog" aria-modal="true" aria-label="電話">
      ${p.avatar?`<img class="telui-cover" data-telui-portrait src="${escape(p.avatar)}" alt="" onerror="this.hidden=true">`:''}
      <div class="telui-face ${dial?'telui-tones':''}"><div class="telui-caller">
        ${avatar(p)}<div class="telui-status">${status}</div><h2>${escape(p.name)}</h2>
        <span hidden id="phoneCallStatus"></span><span hidden id="phoneCallAudioNote"></span>
      </div>${controls}</div></div>`;
  }
  function bindCall(host,p) {
    const root = host.querySelector('.phone-call-layer');
    if (root.querySelector('.telui-pad')) bindKeys(root);
    root.addEventListener('click', event=>{
      if (event.target.closest('[data-telui-contact]')) {
        root.insertAdjacentHTML('beforeend',details({...p,canCall:false},'通話'));
      } else if (event.target.closest('[data-telui-back]')) root.querySelector('.telui-card')?.remove();
    });
  }
  window.DevicePhone = {render,call,bindCall};
})();
