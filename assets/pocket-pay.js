/* The wallet is an in-story view. All state and spending belong to the current story. */
(() => {
  'use strict';
  const html = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const money = value => 'NT$ ' + Number(value || 0).toLocaleString('zh-TW');
  const icons = {
    search:'<circle cx="10.5" cy="10.5" r="7.1" stroke-width="2.3"/><path d="m16 16 5.4 5.4" stroke-width="2.7"/>',
    more:'<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.85"/><circle cx="12" cy="12" r="1.85"/><circle cx="19" cy="12" r="1.85"/></g>',
    numbers:'<rect x="2" y="4" width="20" height="16" rx="3" stroke-width="1.7"/><path d="M2 9h20" stroke-width="1.6"/><text x="5" y="17.2" stroke="none" fill="currentColor" font-size="8" font-weight="700">123</text>',
    back:'<path d="m15.5 3.5-8.5 8.5 8.5 8.5" stroke-width="2.8"/>',
    next:'<path d="m9 4 8 8-8 8" stroke-width="2.7"/>',
    plus:'<path d="M12 4v16M4 12h16" stroke-width="2.4"/>',
    close:'<path d="m5 5 14 14M5 19 19 5" stroke-width="2.6"/>',
    check:'<path d="m4.2 12 5.3 5.2 10-11" stroke-width="2.8"/>',
    history:'<path d="M3.4 8a9 9 0 1 1-.23 7.3M2 4v5h5M12 7v5l3.8 2.3"/>',
    card:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 9h20M6.5 15h3"/>',
    bag:'<rect x="3" y="6.8" width="18" height="15" rx="3"/><path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4"/>',
    signal:'<path d="M5 9q2 3 0 6M9 6.6q3.5 5.4 0 10.8M13 4.5q4.9 7.5 0 15M17 2q6.5 10 0 20"/>',
    edit:'<path d="m4.5 15.5 12-12q1.5-1.5 3 0l1 1q1.5 1.5 0 3l-12 12L3 21Zm10-10 4 4"/>',
    trash:'<path d="M3.5 6h17M6 6l.8 14a1.5 1.5 0 0 0 1.5 1.4h7.4a1.5 1.5 0 0 0 1.5-1.4L18 6M9 6V3.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V6m-5 4 .3 7M14 10l-.3 7"/>',
    partner:'<path d="M12 21 3.6 12.4C-2.5 5.9 6.8-.9 12 5.9c5.2-6.8 14.5 0 8.4 6.5Z" fill="currentColor" stroke="none"/>',
    wallet:'<g stroke="none"><rect x="2" y="2" width="20" height="19" rx="4" fill="#25272d"/><rect x="4" y="4" width="16" height="11" rx="1.5" fill="#ffae42"/><rect x="4" y="6.6" width="16" height="10" rx="1.5" fill="#f85849"/><rect x="4" y="9.2" width="16" height="10" rx="1.5" fill="#44c8da"/><path d="M4 11.8h16v6q0 1.2-1.5 1.2h-13Q4 19 4 17.8Z" fill="#fafafa"/><circle cx="12" cy="12" r="2.5" fill="#44c8da"/></g>'
  };
  const icon = key => `<svg class="pp-icon pp-${key}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
  const btn = (action, label, cls='', id='', aria='') => `<button type="button" class="${cls}" data-pp="${action}" data-key="${html(id)}"${aria ? ` aria-label="${html(aria)}"` : ''}>${label}</button>`;
  const styles = ['jade','midnight','rose','line'];
  const styleOf = c => styles.includes(c.style) ? c.style : 'midnight';
  const line = c => c.id === 'line';
  const funds = c => c.partner ? null : c.amount ?? 0;
  const suffix = c => line(c) || !c.last4 ? '' : ' •••• ' + html(c.last4);
  const title = c => line(c) ? 'LINE 錢包' : html(c.bank) + ' ' + html(c.name);
  const current = ctx => {
    const m = ctx.model();
    const unlocked = c => !c.partner || m.eligible;
    const cards = m.cards.filter(unlocked);
    const available = m.available.filter(c => unlocked(c) && (!c.partner || m.partnerInvited) && !line(c) && !cards.some(saved => saved.id === c.id));
    return {...m, cards, available};
  };
  const cardById = (m,id) => m.cards.find(c => c.id === id);
  const defaultCard = m => cardById(m,m.defaultId) || m.cards[0];

  // Engraved contours are shared by cards, previews and the small payment method thumbnails.
  const repeat = (n,fn) => Array.from({length:n},(_,i) => fn(i)).join('');
  const art = {
    jade: `<circle cx="267" cy="71" r="43" fill="#d3e6c1" opacity=".12"/>
      <path fill="#cfffe7" opacity=".21" d="M-8 192 58 173 92 136 106 138 130 119 175 98 197 81 205 84 235 54 259 73 266 72 281 88 314 105 348 139V220H-8Z"/>
      <path fill="#effce6" opacity=".48" d="m170 101 27-20 8 3 30-30 24 19 7-1 15 16-22-10 3 5-22-12 9 13-18-16-23 27 8-15-13 9-6-3Z"/>
      <path fill="#0f655e" opacity=".48" d="m45 210 86-72 28-6 24-16 26-6 25-20 20 3 41-16 58 38v104H45Z"/>
      <path fill="#0b4049" opacity=".4" d="m20 209 90-55 32-7 24-11 32-5 50-17 17 2 79-27 6 123H20Z"/>
      <g fill="none" stroke="#fffde3" stroke-width=".57" opacity=".49">${repeat(23, i => `<path d="M-8 ${87+i*6}C121 ${158+i*2} 221 ${151+i*4} 352 ${51+i*6}"/>`)}</g>`,
    midnight: `<g fill="none" stroke="#eadabd" opacity=".48" stroke-width=".55" transform="rotate(-32 245 115)">${repeat(20,i=>`<ellipse cx="255" cy="${105+i}" rx="${135+i*4}" ry="${38+i*3}"/>`)}</g>
      <g fill="#fff9e5">${repeat(49,i=>`<circle cx="${(i*113)%343}" cy="${(i*i*139)%199}" r="${i%3===0?.8:.48}" opacity="${.35+i%5*.13}"/>`)}
      <path opacity=".9" d="M263 49a30 30 0 1 0 34 40 32 32 0 0 1-34-40Z"/>
      <path d="M223 65q1 10 8 10-7 1-8 10-1-9-8-10 7 0 8-10Zm71-8q1 5 5 6-4 1-5 6-1-5-5-6 4-1 5-6Z"/></g>`,
    rose: `<g fill="none" stroke="#fff3d6" opacity=".45" stroke-width=".7">${repeat(37,i=>`<ellipse cx="242" cy="99" rx="${80+i*1.5}" ry="${36+i*1.8}" transform="rotate(${i*6} 260 100)"/>`)}</g><circle cx="251" cy="93" r="31" fill="#ffe4ce" opacity=".19"/>`,
    line: `<path d="M157 220C318 129 149 4 312-12H352V220Z" fill="#8cebb8" opacity=".26"/><path d="M162 220C290 167 235 25 359 4V220Z" fill="#8bf5ed" opacity=".26"/><path d="M162 220C325 182 282 75 359 58V220Z" fill="#d6ffc3" opacity=".27"/><path d="M162 220C329 189 300 145 359 123V220Z" fill="#e3ffff" opacity=".22"/>`
  };
  const emblem = {
    jade:'<circle cx="16" cy="16" r="15"/><path d="M2 20 12 9l2.8 3.1L18 7.8l12 14-11.7-9.1-3.4 4.3-3-3Z" fill="#00736f"/>',
    midnight:'<path d="M17 1 20 12 31 16 20 19 17 31 13 19 1 16 13 12Z"/><path d="m26 2 1.6 4L31 7.6l-3.4 1.6L26 13l-1.6-3.8L21 7.6 24.4 6Z"/>',
    rose:repeat(6,i=>`<ellipse cx="16" cy="8" rx="3.5" ry="7.4" transform="rotate(${i*60} 16 16)"/>`),
    line:'<path d="M16 2C7.2 2 .7 7.2.7 14c0 6.3 5.2 10.9 12.5 12 .8.1 1 .4.8 1.5l-.4 2.4q-.1 1 1.1.6C23.4 26.8 31.3 20.2 31.3 14 31.3 7.2 24.8 2 16 2Z"/><path d="M6 10.8v6.4h3.8m2-6.4v6.4m3 0v-6.4l5 6.4v-6.4m6.1 0h-3.4v6.4h3.4M22.5 14h3" fill="none" stroke="#03a34a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>'
  };
  const logo = style => `<svg viewBox="0 0 32 32" aria-hidden="true" class="pp-emblem" fill="currentColor">${emblem[style]}</svg>`;
  const chip = `<span class="pp-chip"><svg viewBox="0 0 42 32" fill="none" stroke="#644820" stroke-width=".75" aria-hidden="true"><path d="M0 9h13l2-2V0m12 0v7l2 2h13M0 16h13m16 0h13M0 23h13l2 2v7m12 0v-7l2-2h13M13 9v14m16-14v14M15 7h12M15 25h12"/></svg></span>`;
  function mini(c) {
    const style = styleOf(c);
    return `<span class="pp-mini pp-${style}" aria-hidden="true"><svg viewBox="0 0 344 214">${art[style]}</svg>${logo(style)}${line(c) ? '' : chip}</span>`;
  }
  function card(c, detail=false, behind=false) {
    const style = styleOf(c);
    const number = detail && c.number ? c.number : '•••• ' + c.last4;
    return `<span class="pp-face pp-${style}${detail?' pp-full':''}" data-face="${html(c.id)}" aria-hidden="true">
      <svg class="pp-art" viewBox="0 0 344 214">${art[style]}</svg>
      <span class="pp-brand">${logo(style)}<b>${line(c)?'LINE 錢包':html(c.bank)}</b>${style==='jade'?'<small>E.SUN BANK</small>':''}
        <span>${c.partner ? icon('partner') : ''}${line(c)?(behind?money(c.amount):'TWD'):html(c.name)}</span></span>
      ${line(c) ? `<span class="pp-balance">可用餘額<strong>${money(c.amount)}</strong></span>` :
        `<span class="pp-hardware">${chip}${icon('signal')}</span><span class="pp-number">${html(number)}</span>`}
      <span class="pp-holder">${html(c.owner)}</span>
      ${line(c)?'':`<span class="pp-network">${style==='rose'?'<i></i><i></i>':'VISA'}</span>`}
    </span>`;
  }
  function cardRow(c, subtitle, action, checked) {
    const pick = checked !== undefined;
    return `<button type="button" class="pp-row" data-pp="${action}" data-key="${html(c.id)}" ${pick?`aria-pressed="${checked}"`:''}>${mini(c)}
      <span class="pp-copy"><strong>${title(c)}</strong><small>${subtitle}</small>${pick?`<b>${line(c)?'LINE 錢包':c.partner?'玉山附卡':html(c.bank)}</b>`:''}</span>
      ${pick?`<span class="pp-radio">${checked?icon('check'):''}</span>`:icon('next')}</button>`;
  }
  function stamp(val,full=false) {
    const d = new Date(val);
    return Number.isFinite(+d) ? d.toLocaleString('zh-TW',{year:full?'numeric':undefined,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}) : '';
  }
  const refunded = t => t.refunded === true || t.status === 'refunded' || t.type === 'refund';
  function transaction(t) {
    // Food receipts use "delivery app · restaurant" as their merchant.
    const [app,...store] = String(t.merchant || '').split(' · ');
    const restaurant = t.food && store.length;
    const merchant = restaurant ? store.join(' · ') : t.merchant;
    const channel = t.location || (t.food ? [restaurant ? app : '', t.pickup?'到店取餐':'外送'].filter(Boolean).join(' · ') : 'App 內購物');
    const date = new Date(t.at);
    return {merchant,channel,date:Number.isFinite(+date) ? date.toLocaleDateString('zh-TW') : ''};
  }
  function history(entries) {
    return `<div class="pp-group pp-history">${entries.length ? entries.map(t=>{
      const {merchant,channel,date}=transaction(t);
      return btn('receipt',`<strong>${html(merchant)}</strong>
        <span class="pp-cost">${refunded(t)?'已退款':money(t.amount)}${icon('next')}</span>
        <small>${html(channel)}</small><small>${date}</small>`,'pp-transaction',t.id);
    }).join('') :
      `<div class="pp-empty">${icon('history')}<b>尚無交易記錄</b><small>付款後，消費明細會顯示在這裡。</small></div>`}</div>`;
  }
  const addLabel = icon('plus') + '加入卡片';
  function offer(m) {
    const invited=m.available.find(c=>c.partner);
    const partner=m.cards.some(c=>c.partner)?'':
      `<h2>伴侶附卡</h2><div class="pp-group">${invited?
        cardRow(invited,html(invited.owner)+suffix(invited),'preview'):
        `<div class="pp-brief">${m.eligible?
          `先到 LINE 私聊，請${html(m.partnerName)}把附卡傳給你。收到後，點一下卡片就能加入錢包。`:
          `和${html(m.partnerName)}交往後，就能在 LINE 私聊向他索取附卡。`}</div>`}</div>`;
    return `<h2>個人卡片</h2><div class="pp-group">${m.available.filter(c => !c.partner).map(c =>
      cardRow(c,'共用個人卡餘額','preview')).join('') || '<div class="pp-brief">所有個人卡都已加入錢包。</div>'}</div>
      ${partner}<p class="pp-note">請勿輸入真實卡號或銀行資料。</p>`;
  }
  function editor(c,m,edit=false) {
    return `<div class="pp-preview">${card(c,c.partner)}</div>
      ${c.partner ? `<div class="pp-group">${field('主卡持有人',html(c.owner || m.partnerName))}${field('卡片號碼',html(c.number))}</div>` :
        `<label class="pp-field"><span>卡面暱稱</span>
        <input type="text" autocomplete="off" maxlength="20" value="${html(c.owner)}" placeholder="暱稱" spellcheck="false" enterkeyhint="done"></label>`}
      <p class="pp-note">${c.partner?'請確認附卡號碼。':'請使用暱稱，勿填入真實卡號或銀行資料。'}${edit?'':'加入後會設為預設付款方式。'}</p>
      <p class="pp-error" role="alert"></p>${btn('save',edit?'儲存暱稱':'加入錢包','pp-primary',c.id)}`;
  }
  function save(root,c,ctx) {
    const name = root.querySelector('.pp-field input')?.value.trim();
    const error = root.querySelector('.pp-error');
    if(!c.partner && (!name || /(?:\d[\s-]*){8}/.test(name.normalize('NFKC')))){
      error.textContent = '請填寫暱稱，勿輸入真實卡號或銀行資料。';
      return false;
    }
    if(!ctx.add(c.id,name)){
      error.textContent = '無法儲存這張卡片，請稍後再試。';
      return false;
    }
    return true;
  }
  function previewName(e) {
    if (!e.target.matches('.pp-field input')) return;
    e.currentTarget.querySelector('.pp-holder').textContent = e.target.value;
    e.currentTarget.querySelector('.pp-error').textContent = '';
  }
  const field = (name,text) => `<div class="pp-info"><span>${name}</span><strong>${text}</strong></div>`;
  function deck(m) {
    const front = defaultCard(m);
    const stack = m.cards.filter(c=>c!==front).reverse().concat(front);
    return `<div class="pp-stack">${stack.map(c=>btn('details',card(c,false,c!==front),'pp-slot',c.id,
      (c===front?'預設卡片，':'')+(line(c)?'LINE 錢包，'+money(c.amount):c.bank+' '+c.name+'，末四碼 '+c.last4))).join('')}</div>`;
  }
  function results(m,q='',id='') {
    const term=q.trim().toLowerCase();
    const matches=(...parts)=>parts.join(' ').toLowerCase().includes(term);
    const cards=id?[]:m.cards.filter(c=>matches(c.bank,c.name,c.owner,c.last4));
    const records=m.history.filter(t=>{
      if(id && t.cardId!==id)return false;
      const {channel,date}=transaction(t);
      return matches(t.merchant,channel,date,t.summary,t.recipientName,t.amount,money(t.amount),t.method,t.last4,refunded(t)?'已退款':'',
        ...(t.items||[]).flatMap(item=>[item.brand,item.name,item.color,item.size]));
    });
    return (cards.length ? `<h2>卡片</h2><div class="pp-group">${cards.map(c=>cardRow(c,html(c.owner)+suffix(c),'details')).join('')}</div>`:'')+
      (records.length?`<h2>交易記錄</h2>${history(records)}`:'')+
      (!cards.length && !records.length?`<div class="pp-empty">${icon('search')}<b>找不到相符的${id?'':'卡片或'}交易</b></div>`:'');
  }
  function details(c,m) {
    return `<div class="pp-preview">${card(c)}</div>
      <div class="pp-detail-body"><h2>近期交易</h2>${history(m.history.filter(t=>t.cardId===c.id))}</div>`;
  }
  function manage(c,m) {
    const preferred = c === defaultCard(m);
    return `<div class="pp-group">${cardRow(c,html(c.owner)+suffix(c),'back')}</div>
      <h2>卡片資訊</h2><div class="pp-group">
      ${c.partner?field('主卡持有人',html(c.owner)):`<div class="pp-spending"><span>${line(c)?'LINE 錢包餘額':'個人卡可用餘額'}</span><strong>${money(funds(c))}</strong></div>`}
      ${preferred?`<div class="pp-info pp-current">預設付款方式${icon('check')}</div>`:btn('prefer',icon('card')+'設為預設付款方式','pp-action',c.id)}
      ${!line(c) && !c.partner ? btn('edit',icon('edit')+'編輯卡面暱稱','pp-action',c.id):''}</div>
      ${!line(c)?btn('remove',icon('trash')+'移除卡片','pp-action pp-remove',c.id):''}`;
  }
  function receipt(t,m) {
    const c = cardById(m,t.cardId) || m.available.find(c=>c.id===t.cardId);
    const products = t.items?.length ? t.items.map((item,i)=>{
      const variant = [item.color,item.size].filter(Boolean).map(html).join(' · ');
      return field(i===0?'商品':'',html(item.brand && !String(item.name).startsWith(item.brand)?item.brand+' '+item.name:item.name)+' × '+html(item.qty || 1)+(variant?`<small>${variant}</small>`:''));
    }).join('') : field('商品',html(t.summary));
    return `<div class="pp-receipt">${icon('bag')}<h2>${html(t.merchant)}</h2>
      <strong>${money(t.amount)}</strong><small>${stamp(t.at,true)}</small></div>
      <div class="pp-tracking" aria-live="polite"></div>
      <div class="pp-group">${products}${t.recipientName?field('收件人',html(t.recipientName)):''}
      ${field('付款方式',c?title(c)+suffix(c):html(t.method||'已移除的卡片'))}
      ${field('付款狀態',refunded(t)?'已退款':'付款完成')}</div>`;
  }

  function open(host,ctx) {
    host.innerHTML = '<div class="app-status-spacer"></div><main class="ppay pp-app"></main><div class="app-homebar" role="button" aria-label="回到主畫面"></div>';
    const root = host.querySelector('.pp-app');
    host.querySelector('.app-homebar').onclick = () => ctx.home();
    const trail = [{view:'home'}];
    if(ctx.openPartner) {
      const m=current(ctx);
      if(cardById(m,'partner')) trail.push({view:'details',id:'partner'});
      else if(m.available.some(c=>c.partner)) trail.push({view:'preview',id:'partner'});
      else trail.push({view:'add'});
    }
    const screen = () => trail[trail.length-1];
    let nextStep;
    function track(item) {
      const target = root.querySelector('.pp-tracking');
      if(!target?.isConnected || !ctx.active()) return;
      const progress = ctx.tracking?.(item);
      if(!progress) return;
      const {label,steps}=progress;
      target.innerHTML=`<div class="pp-group">
        ${field(item.pickup?'取餐進度':'配送進度',html(label))}
        <div class="pp-steps">${steps.map(step=>`<span class="${step.done?'pp-done':''}"><i>${step.done?icon('check'):''}</i>${html(step.label)}</span>`).join('')}</div>
      </div>`;
      const next = steps.find(step=>!step.done);
      if(next) nextStep = setTimeout(()=>track(item),Math.max(100,next.at-Date.now()+25));
    }
    function navigate(view,id) {
      screen().offset = root.querySelector('.pp-scroll').scrollTop;
      trail.push({view,id});
      render();
    }
    function back() {
      if(trail.length===1) return ctx.home();
      trail.pop();
      render();
    }
    function reset(id) {
      trail.length=1;
      if(id) trail.push({view:'details',id});
      render();
    }
    function render() {
      clearTimeout(nextStep);
      const {view,id,offset} = screen();
      const old=root.dataset.view;
      const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
      const morph=motion && ((old==='home' && view==='details') || (old==='details' && view==='home'));
      const before=new Map();
      if(morph) root.querySelectorAll('[data-face]').forEach(n=>before.set(n.dataset.face,n.getBoundingClientRect()));
      root.dataset.view=view;
      const m = current(ctx);
      const c = view==='preview' ? m.available.find(a=>a.id===id) : cardById(m,id);
      const item = m.history.find(t=>String(t.id)===id);
      if((['details','manage','edit','preview','remove','numbers'].includes(view) && !c) || (view==='receipt' && !item)) return reset();
      let content, heading;
      switch(view) {
        case 'home': heading='錢包'; content=deck(m); break;
        case 'search':
          heading=id?'搜尋此卡交易':'搜尋';
          content=`<label class="pp-find">${icon('search')}<input type="search" aria-label="${id?heading:'搜尋卡片與交易'}" autocomplete="off" value="${html(screen().q)}" placeholder="${id?'商家、商品、金額或日期':'卡片、商家或交易'}"></label><div class="pp-results">${results(m,screen().q,id)}</div>`;
          break;
        case 'details': heading=line(c)?'LINE 錢包':'卡片詳細資訊'; content=details(c,m); break;
        case 'manage': heading='管理卡片'; content=manage(c,m); break;
        case 'numbers':
          heading='卡片號碼';
          content=`<div class="pp-preview">${card(c,true)}</div><div class="pp-group">${field('卡片號碼',html(c.number))}${field(c.partner?'主卡持有人':'卡面暱稱',html(c.owner))}</div>`;
          break;
        case 'history': heading='交易記錄'; content=history(m.history); break;
        case 'receipt': heading='交易明細'; content=receipt(item,m); break;
        case 'add': heading='加入卡片'; content=offer(m); break;
        case 'preview': case 'edit': heading=view==='edit'?'編輯卡片':'加入錢包'; content=editor(c,m,view==='edit'); break;
        case 'remove':
          heading='移除卡片';
          content=`<div class="pp-preview">${card(c)}</div><h2>要從錢包移除這張卡片嗎？</h2>
            <p class="pp-note">交易記錄會保留。${c.partner?'若要重新加入，請在 LINE 私聊再次索取附卡。':'之後可以再從錢包加入卡片。'}</p>
            ${btn('delete','確認移除','pp-primary pp-destructive',id)}${btn('back','取消','pp-action pp-cancel')}`;
          break;
      }
      const nav = view==='home'
        ? `<header class="pp-title"><h1>錢包</h1>${btn('add',icon('plus'),'pp-circle','','加入卡片')}<div class="pp-tools">${btn('search',icon('search'),'','','搜尋卡片與交易')}${btn('history',icon('more'),'','','交易記錄')}</div></header>`
        : view==='details' ? `<header class="pp-focus">${btn('back',icon('close'),'pp-circle','','返回')}<div class="pp-tools">${line(c)?'':btn('numbers',icon('numbers'),'',c.id,'卡片號碼')}${btn('manage',icon('more'),'',c.id,'管理卡片')}</div></header>`
        : `<header class="pp-nav">${btn('back',icon('back')+(trail.length===2?'錢包':'返回'),'','','返回')}<h1>${heading}</h1></header>`;
      root.innerHTML = nav+`<div class="pp-scroll"><div class="pp-page">${content}</div></div>`+(view==='details'?btn('search',icon('search'),'pp-circle pp-floating',c.id,'搜尋此卡交易'):'');
      if(view==='receipt') track(item);
      root.querySelector('.pp-scroll').scrollTop = offset || 0;
      if(view==='search' && !screen().q) root.querySelector('input').focus({preventScroll:true});
      if(morph) {
        root.querySelectorAll('[data-face]').forEach(n=>{
          const start=before.get(n.dataset.face);
          if(!start) return;
          const end=n.getBoundingClientRect();
          n.animate([{transform:`translate(${start.left-end.left}px,${start.top-end.top}px) scale(${start.width/end.width})`},
            {transform:'none'}],{duration:460,easing:'cubic-bezier(.2,.86,.22,1)'});
        });
      }
    }
    root.addEventListener('input',previewName);
    root.addEventListener('input',e=>{
      if(!e.target.matches('.pp-find input')) return;
      screen().q=e.target.value;
      root.querySelector('.pp-results').innerHTML=results(current(ctx),screen().q,screen().id);
    });
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape') back();
      if(e.key==='Enter' && !e.isComposing && e.target.matches('input')) root.querySelector('[data-pp=save]')?.click();
    });
    root.addEventListener('click',e=>{
      const b = e.target.closest('[data-pp]');
      if(!b || !ctx.active()) return;
      const {pp:action,key:id} = b.dataset;
      const m = current(ctx);
      switch(action) {
        case 'back': back(); break;
        case 'prefer':
          if(ctx.prefer(id)) {render();ctx.toast('已設為預設付款方式')}
          else ctx.toast('暫時無法更改預設付款方式');
          break;
        case 'delete':
          if(id!=='line' && ctx.remove(id)) {reset();ctx.toast('已移除卡片')}
          else ctx.toast('暫時無法移除卡片');
          break;
        case 'save': {
          const edit = screen().view==='edit';
          const c = edit ? cardById(m,id) : m.available.find(a=>a.id===id);
          if(!c) return reset();
          if(save(root,c,ctx)) {reset(id);ctx.toast(edit?'已更新暱稱':'卡片已加入錢包')}
          break;
        }
        default: navigate(action,id);
      }
    });
    render();
  }

  function checkout(m,selected,{merchant,amount,summary},expanded) {
    const first = defaultCard(m);
    const methods = [first,...m.cards.filter(c=>c!==first && line(c)),...m.cards.filter(c=>c!==first && !line(c))];
    const options = methods.map(c=>{
      const balance = funds(c);
      const hint = c.partner ? html(c.owner) : (line(c)?'餘額 ':'可用 ')+money(balance);
      return cardRow(c, (line(c)?'':suffix(c)+' · ')+hint, 'pick', selected===c.id);
    }).join('');
    const c = cardById(m,selected);
    const insufficient = !c || (!c.partner && amount>funds(c));
    return `<div class="pp-content">
        ${expanded?'':btn('expand',card(c),'pp-selected',c.id,'更改付款方式')}
        <div class="pp-total"><b>${html(merchant)}</b><strong>${money(amount)}</strong><span>${html(summary)}</span></div>
        <div class="pp-section"><button type="button" data-pp="expand" aria-expanded="${expanded}">${expanded?'收起付款方式':'更改付款方式'}${icon('next')}</button>${m.available.length ? btn('add',addLabel) : ''}</div>
        <div class="${expanded?'pp-group':'pp-choices'}">${options}</div>
      </div>
      <div class="pp-payment">
        <p class="pp-error" role="alert">${insufficient ? `${c && line(c)?'LINE 錢包餘額':'個人卡額度'}不足，請更換付款方式。` : ''}</p>
        <button type="button" class="pp-primary" data-pp="confirm" ${insufficient?'disabled':''}>${icon('card')}確認付款</button>
        ${c?.partner?`<p class="pp-note">由${html(c.owner)}支付。</p>`:''}
      </div>`;
  }

  // A checkout has one active confirmation. Leaving its story cancels an unsubmitted sheet.
  let paying = false;
  async function present(host,ctx,order) {
    if(paying || !ctx.active() || !host?.isConnected) return null;
    const {amount,confirm} = order;
    const initial = defaultCard(current(ctx));
    if(!initial || !Number.isSafeInteger(amount) || amount <= 0) return null;
    const previous = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className='ppay pp-overlay';
    overlay.innerHTML='<section class="pp-sheet" tabindex="-1" role="dialog" aria-label="錢包付款" aria-modal="true"></section>';
    const sheet = overlay.firstChild;
    let selected=initial.id, view='pay', preview, busy=false, ended=false, watch, expanded=false;
    paying=true;
    host.appendChild(overlay);
    try {
      return await new Promise(resolve=>{
        const alive = () => overlay.isConnected && ctx.active();
        watch = setInterval(()=>{ if(!busy && !alive()) finish(null); },350);
        function finish(result) {
          if(ended) return;
          ended=true;
          resolve(result);
        }
        function back() {
          if(busy || ended) return;
          if(view==='pay') return finish(null);
          view=view==='preview'?'add':'pay';
          draw();
        }
        function draw() {
          const m=current(ctx);
          if(!cardById(m,selected)) selected=defaultCard(m)?.id;
          const choose=view==='pay';
          const title=choose ? icon('wallet')+'錢包付款' : view==='add' ? '加入卡片' : '加入錢包';
          const bar=`<header class="pp-sheetbar">${choose?'':btn('back',icon('back'),'','','返回')}<h1>${title}</h1>
            ${btn('cancel',icon('close'),'pp-circle','','取消付款')}</header>`;
          sheet.innerHTML=bar+(choose ? checkout(m,selected,order,expanded) :
            `<div class="pp-content">${view==='add'?offer(m):editor(preview,m)}</div>`);
          sheet.focus({preventScroll:true});
        }
        async function submit() {
          const m=current(ctx);
          const c=cardById(m,selected);
          if(!c || (!c.partner && amount>funds(c))) return draw();
          busy=true;
          sheet.querySelectorAll('button').forEach(b=>b.disabled=true);
          const control=sheet.querySelector('[data-pp=confirm]');
          control.innerHTML='<span class="pp-spinner"></span>處理中';
          let result;
          try { result=await confirm(c.id); }
          catch { result=null; }
          if(!result){
            busy=false;
            if(!alive())return finish(null);
            draw();
            const error=sheet.querySelector('.pp-error');
            if(!error.textContent) error.textContent='付款未完成，請確認付款方式與餘額。';
            return;
          }
          control.classList.add('pp-approved');
          control.setAttribute('role','status');
          control.innerHTML=icon('check')+'付款完成';
          setTimeout(()=>finish(result),580);
        }
        sheet.addEventListener('input',previewName);
        overlay.addEventListener('click',e=>{
          e.stopPropagation();
          if(busy || ended) return;
          if(e.target===overlay || !alive()) return finish(null);
          const b=e.target.closest('[data-pp]');
          if(!b || b.disabled) return;
          const {pp:action,key:id}=b.dataset;
          switch(action) {
            case 'back': return back();
            case 'cancel': return finish(null);
            case 'expand': expanded=!expanded;break;
            case 'pick': {
              expanded=false;
              selected=id;
              draw();
              sheet.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
              return;
            }
            case 'add': view='add'; break;
            case 'preview':
              preview=current(ctx).available.find(a=>a.id===id);
              if(preview) view='preview';
              break;
            case 'save':
              if(!current(ctx).available.some(a=>a.id===id)) {view='pay';break;}
              if(!save(sheet,preview,ctx)) return;
              selected=id;
              expanded=false;
              view='pay';
              break;
            case 'confirm': return submit();
          }
          draw();
        });
        sheet.addEventListener('keydown',e=>{
          if(e.key==='Escape'){e.preventDefault();back()}
          if(e.key==='Enter' && !e.isComposing && e.target.matches('input')) sheet.querySelector('[data-pp=save]')?.click();
          if(e.key!=='Tab') return;
          const items=sheet.querySelectorAll('button:enabled,input');
          const first=items[0], last=items[items.length-1];
          if(!first || (e.shiftKey && [sheet,first].includes(e.target)) || (!e.shiftKey && e.target===last)){
            e.preventDefault();
            (e.shiftKey?last:first)?.focus();
          }
        });
        draw();
      });
    } finally {
      clearInterval(watch);
      paying=false;
      overlay.remove();
      if(previous?.isConnected && ctx.active()) previous.focus?.({preventScroll:true});
    }
  }
  window.PocketPay={open,present,card};
})();
