import {clamp, createPlayer, loadEnvelope} from './voice-memos-player.js?v=20261213a';

const symbols = {
  left:'<path d="M15.6 4 7.5 12l8.1 8" stroke-width="2.6"/>',
  next:'<path d="m9 5 7 7-7 7" stroke-width="2.8"/>',
  down:'<path d="m4 8 8 8 8-8" stroke-width="2.7"/>',
  close:'<path d="M5.5 5.5 18.5 18.5M18.5 5.5l-13 13" stroke-width="2.45"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.6"/>',
  more:'<g fill="currentColor" stroke="none"><circle cx="4.6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19.4" cy="12" r="2"/></g>',
  search:'<circle cx="10" cy="10" r="7.3"/><path d="m15.5 15.5 6 6" stroke-width="2.55"/>',
  folder:'<path d="M2 7V5.8C2 4.5 2.7 4 4 4h5l2.5 2.5H20q2 0 2 2V18q0 2-2 2H4q-2 0-2-2ZM2 9h20"/>',
  newFolder:'<path d="M13 20H4q-2 0-2-2V6q0-2 2-2h5l2.5 2.5H20q2 0 2 2v5M2 9h20M19 15v7m-3.5-3.5h7"/>',
  wave:'<path d="M2 10v4M5.4 6.8v10.4m3.3-14v17.6m3.3-13v8.4m3.3-11.3v14.2m3.3-10.7v7.2M22 11v2" stroke-width="2.15"/>',
  play:'<path stroke="none" fill="currentColor" d="M4.9 3.65c0-1.55 1.42-2.25 2.75-1.46L21 10.31c1.35.79 1.35 2.59 0 3.38L7.65 21.81c-1.33.79-2.75.09-2.75-1.46Z"/>',
  pause:'<g stroke="none" fill="currentColor"><rect x="4" y="2" width="5.8" height="20" rx="1.4"/><rect x="14.2" y="2" width="5.8" height="20" rx="1.4"/></g>',
  favorite:'<path d="M12 2.15c.4 0 .6.22.79.8l2.32 6h6.29c.93 0 1.22.85.47 1.44l-5.12 4.03 1.83 6.09c.28.93-.34 1.39-1.14.91L12 17.78l-5.44 3.64c-.8.48-1.42.02-1.14-.91l1.83-6.09-5.12-4.03c-.75-.59-.46-1.44.47-1.44h6.29l2.32-6c.19-.58.39-.8.79-.8Z"/>',
  options:'<path d="M2 5h3m5 0h12M2 12h12m5 0h3M2 19h5m5 0h10"/><circle cx="7.5" cy="5" r="2.3"/><circle cx="16.5" cy="12" r="2.3"/><circle cx="9.5" cy="19" r="2.3"/>',
  pencil:'<path d="m4.3 15.6 12.9-13q1-1 2 0l2.1 2.1q1 1 0 2l-13 13-5.8 1.8ZM15 5l4 4"/>',
  minus:'<circle cx="12" cy="12" r="10" stroke="none" fill="currentColor"/><path d="M6.7 12h10.6" stroke="white" stroke-width="2.2"/>',
  handle:'<path d="M4 7h16M4 12h16M4 17h16" stroke-width="2.3"/>',
  slow:'<path fill="currentColor" stroke="none" d="M.7 14.3q2-1 2.4-2.2C5 4.7 15 4.7 17 12.2c.5.7 1 .6 1.4-.1C19 9.2 23 9.4 23.4 12c.4 2.7-2.9 4.2-5.9 3.6l.7 1.7c.7 2-2.4 2.3-3.2 1l-1.5-2.4H8l-1.4 2.4c-.9 1.4-3.9 1-3.2-.8l1-2.3q-3.5.2-3.7-.9Z"/>',
  fast:'<path fill="currentColor" stroke="none" d="M14.6 7.2c-5.9-4-4.1-8.1.4-4l2.9 3.6c4-1.1 6.9 4.5 5 5.5-1.5.8-3.3-.1-4.2 1.3l-1.5 2.9 3 2.5c1.8 1.8-.2 3.4-1.8 2.2l-4.7-3.1-4.5.9L5 21.2c-2 1-3.4-.8-1.6-2.1l2-1.5c-1.2-.7-2.4-2.2-2.3-4-3.2.2-3.1-4.5.4-3.7 2.8-3.6 6.5-1.1 9.4-.9Z"/>'
};
function icon(key, size = 22) {
  let body = key === 'star' ? symbols.favorite : symbols[key];
  if (key === 'back' || key === 'forward') {
    const flip = key === 'forward' ? 'translate(24 0) scale(-1 1)' : '';
    body = '<path transform="'+flip+'" d="M11.8 4.1a9.1 9.1 0 1 1-8.5 6M8.5 4.1l4-3v6Z" stroke-width="1.55" fill="none"/>'+
      '<text x="12.25" y="16.5" font-family="Arial,sans-serif" font-size="9.5" font-weight="600" letter-spacing="-.5" text-anchor="middle" stroke="none" fill="currentColor">15</text>';
  }
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true" fill="'+(key==='star'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
}
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (action,label,html,cls='',extra='') =>
  '<button type="button" data-vm-action="'+action+'" aria-label="'+esc(label)+'" class="'+cls+'" '+extra+'>'+html+'</button>';
const round = (action,label,key) => button(action,label,icon(key),'vm-round vm-glass');
const pad = n => String(n).padStart(2,'0');
function clock(t, fixed = false) {
  const s = Math.max(0, Math.floor(t || 0)), m = Math.floor(s / 60);
  return (m >= 60 ? Math.floor(m/60)+':'+pad(m%60) : fixed ? pad(m) : m)+':'+pad(s%60);
}
function dateLabel(raw, full = false) {
  const date = new Date(raw);
  if (!Number.isFinite(+date)) return '';
  const today = new Date(), yesterday = new Date();
  yesterday.setDate(today.getDate()-1);
  const time = date.toLocaleTimeString('zh-TW',{hour:'numeric', minute:'2-digit'});
  if (full) return date.toLocaleDateString('zh-TW',{year:'numeric',month:'long',day:'numeric'})+' '+time;
  if (date.toDateString() === today.toDateString()) return time;
  if (date.toDateString() === yesterday.toDateString()) return '昨天';
  if (date < today && today-date < 7*86400000) return date.toLocaleDateString('zh-TW',{weekday:'long'});
  return date.toLocaleDateString('zh-TW');
}
const storageKey = project => 'voice-memos:'+project+':library-v1';
const uid = () => 'folder-'+(globalThis.crypto?.randomUUID?.() || Date.now().toString(36));
const rates = [.5,.6,.7,.8,.9,1,1.1,1.25,1.5,1.75,2];
const ALL = 'all', FAVORITES = 'favorites';
let dispose;
function stop() {
  dispose?.();
  dispose = null;
}

function render(app, {project = document.documentElement.dataset.phone} = {}) {
  stop();
  const life = new AbortController(), {signal} = life;
  const screen = document.getElementById('screen');
  app.classList.add('voice-memos-window');
  screen?.classList.add('voice-memos-active');
  app.innerHTML = '<div class="app-status-spacer"></div>'+
    '<main class="vm-root" aria-label="語音備忘錄"><div class="vm-page"></div><div class="vm-layer"></div><div class="vm-toast" role="status"></div></main>'+
    '<button class="app-homebar" type="button" data-vm-home aria-label="回到主畫面"></button>';
  const root = app.querySelector('.vm-root'), $ = selector => root.querySelector(selector);
  const page = $('.vm-page'), layer = $('.vm-layer');
  let timer, library = {}, records = [], folders = [], folder = ALL, active = null;
  let selected = null, editing = false, detail = false, query = '', loading = true, failure = false;
  let modal = '', pendingIDs = [], dragFolder, focusBefore, surface, dragWave, edge;
  const player = createPlayer({changed:refresh, report, signal});
  const envelopes = fetch('assets/voice-memos/waveforms.json?v=20261213a',{signal})
    .then(r => r.ok ? r.json() : null).catch(() => null);
  try { library = JSON.parse(localStorage.getItem(storageKey(project))) || {}; } catch {}
  if (Array.isArray(library.folders)) folders = library.folders.filter(f => f?.id && f.name);
  function report(msg) {
    if (signal.aborted) return;
    const toast = $('.vm-toast');
    toast.textContent = msg;
    clearTimeout(timer);
    timer = setTimeout(() => toast.textContent = '', 2600);
  }
  function persist() {
    const items = Object.fromEntries(records.map(({id, favorite, rate, skip, enhance, group, alias}) =>
      [id, {favorite, rate, skip, enhance, group, alias}]));
    try { localStorage.setItem(storageKey(project),JSON.stringify({folders, items})); }
    catch { report('儲存空間不足，這次變更僅在目前畫面有效'); }
  }
  const name = r => r.alias || r.title;
  const collection = id => id === ALL ? '所有錄音' : id === FAVORITES ? '喜好項目' : folders.find(f => f.id === id)?.name || '';
  const includes = (r,id) => id === ALL || (id === FAVORITES ? r.favorite : r.group === id);
  const matching = () => records.filter(r => includes(r,folder) && (!query.trim() ||
    [name(r), r.title, r.recordedAt, dateLabel(r.recordedAt), dateLabel(r.recordedAt,true),r.category]
      .join(' ').normalize('NFKC').toLowerCase().includes(query.trim().normalize('NFKC').toLowerCase())));
  const items = ids => records.filter(r => ids.includes(r.id));

  async function load() {
    loading = true;
    failure = false;
    draw();
    try {
      const res = await fetch('assets/voice-memos/manifest.json?v=3', {signal,cache:'no-store'});
      if (!res.ok) throw Error();
      const {recordings} = await res.json();
      if (signal.aborted) return;
      const base = new URL('assets/voice-memos/audio/',document.baseURI);
      records = recordings.filter(r => r?.id && r.src?.startsWith('assets/voice-memos/audio/') &&
        new URL(r.src,document.baseURI).href.startsWith(base.href)).map(r => {
          const pref = library.items?.[r.id] || {};
          return {id:String(r.id), src:r.src, title:r.title || '未命名錄音', category:r.category || '',
            duration:Math.max(0,Number(r.duration)||0), recordedAt:r.recordedAt || '',
            alias:String(pref.alias || ''), group:folders.some(f => f.id === pref.group) ? pref.group : '',
            favorite:!!pref.favorite, skip:!!pref.skip, enhance:player.canEnhance && !!pref.enhance,
            rate:rates.includes(pref.rate) ? pref.rate : 1};
        }).sort((a,b) => Date.parse(b.recordedAt)-Date.parse(a.recordedAt));
    } catch {
      if (signal.aborted) return;
      failure = true;
    }
    loading = false;
    if (records.length === 1 && folder === ALL && !query && !selected) choose(records[0]);
    // Keep focus (including uncommitted CJK input) if the user searched during fetch.
    if ($('#vmRecordList')) list(); else draw();
  }

  function choose(r) {
    if (active === r) return;
    active = r;
    player.select(r);
    if (!r || r.analysis) return;
    r.analysis = loadEnvelope(r,envelopes,signal).then(data => {
      if (signal.aborted || !data) return;
      r.envelope = data;
      if (r === active) {
        if (modal === 'options') $('[data-vm-action="skip"]').disabled = false;
        resetWave();
      }
    }).catch(() => {}); // An unavailable envelope must never block listening.
  }
  function navigate(id) {
    close();
    choose(null);
    folder = id;
    query = '';
    selected = null;
    editing = detail = false;
    draw(id ? 'vm-enter' : 'vm-back');
  }
  const option = (action,text,key,cls='',data='') =>
    button(action,text,'<span>'+esc(text)+'</span>'+icon(key,21),'vm-item '+cls,data);
  function folderRow(id, picking = false) {
    const count = records.filter(r => includes(r,id)).length;
    const custom = id !== ALL && id !== FAVORITES;
    const pic = id === ALL ? 'wave' : id === FAVORITES ? 'star' : 'folder';
    const attr = 'data-folder="'+esc(id)+'"';
    const tail = picking && pendingIDs.every(k => (records.find(r => r.id === k)?.group || ALL) === id) ?
      icon('check',20) : '<small>'+count+'</small>'+icon('next',15);
    const edit = !picking && editing && custom;
    return '<div class="vm-folder" '+attr+'>'+
      (edit ? button('remove-folder','刪除檔案夾',icon('minus',25),'vm-remove',attr) : '')+
      button(picking?'place':edit?'edit-folder':'open-folder',collection(id), icon(pic,24)+
        '<span>'+esc(collection(id))+'</span>'+(edit ? '' : tail), 'vm-folder-name',attr)+
      (edit ? button('reorder','調整順序',icon('handle',23),'vm-handle',attr) : '')+'</div>';
  }
  function folderPage() {
    const edit = folders.length ? button('edit',editing?'完成':'編輯', editing?'完成':'編輯','vm-pill vm-glass') : '';
    page.innerHTML = '<header class="vm-nav">'+edit+'<b></b>'+round('new-folder','新增檔案夾','newFolder')+'</header>'+
      '<div class="vm-scroll vm-folders"><h1>語音備忘錄</h1><div class="vm-group">'+folderRow(ALL)+folderRow(FAVORITES)+'</div>'+
      (folders.length ? '<h2>我的檔案夾</h2><div class="vm-group vm-custom">'+folders.map(f => folderRow(f.id)).join('')+'</div>' : '')+'</div>';
  }
  function navigation() {
    const all = selected && matching().every(r => selected.has(r.id));
    const left = selected ? button('all','切換全選', all?'取消全選':'全選', 'vm-pill vm-glass') : round('folders','返回檔案夾','left');
    const right = selected ? button('done','完成',icon('check'),'vm-round vm-done') :
      button('select','選取','選取','vm-pill vm-glass', matching().length ? '' : 'disabled');
    return left+'<h1>'+esc(selected ? selected.size ? '已選取 '+selected.size+' 項':'選取錄音' : collection(folder))+'</h1>'+right;
  }
  function searchDock() {
    return '<div class="vm-dock"><div class="vm-search vm-glass">'+icon('search',20)+
      '<input id="vmSearch" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="搜尋錄音" placeholder="搜尋" value="'+esc(query)+'">'+
      button('clear','清除搜尋',icon('close',12),'vm-clear',query?'':'hidden')+'</div>'+
      button('cancel','取消搜尋',icon('close'),'vm-round vm-glass vm-cancel',query?'':'hidden')+'</div>';
  }
  function batch() {
    const add = !items([...selected]).every(r => r.favorite);
    return '<div class="vm-dock"><div class="vm-batch vm-glass">'+
      button('favorite',add?'加入喜好項目':'移除喜好項目',icon(add?'favorite':'star',24),'',selected.size?'':'disabled')+
      button('move','搬移到檔案夾',icon('folder',25),'',selected.size?'':'disabled')+'</div></div>';
  }
  function draw(animation = '') {
    surface = null;
    page.className = 'vm-page '+animation;
    page.classList.toggle('vm-grouped', !folder);
    app.classList.toggle('vm-grouped', !folder);
    if (!folder) return folderPage();
    if (detail && active) {
      page.innerHTML = '<header class="vm-nav">'+round('collapse','收合波形','down')+'<b></b>'+round('menu','更多動作','more')+'</header>'+
        '<div class="vm-detail"><div class="vm-caption">'+button('rename',name(active),esc(name(active)),'vm-title')+
        '<p>'+esc(dateLabel(active.recordedAt,true))+'</p></div>'+
        '<div class="vm-zoom" role="slider" aria-label="拖移波形調整播放位置" aria-valuemin="0" tabindex="0"><canvas aria-hidden="true"></canvas><i></i></div>'+
        '<div class="vm-readout"></div>'+transport()+'</div>';
      bindTransport();
      return;
    }
    page.innerHTML = '<header class="vm-nav">'+navigation()+'</header>'+
      '<div class="vm-scroll vm-list" id="vmRecordList" aria-label="'+esc(collection(folder))+'"></div>'+
      (selected ? batch() : searchDock());
    list();
  }

  function empty(title,text = '',key = 'wave') {
    return '<div class="vm-empty">'+icon(key,52)+'<h2>'+esc(title)+'</h2><p>'+esc(text)+'</p></div>';
  }
  function row(r) {
    const expanded = active === r && !selected;
    const star = r.favorite ? '<span class="vm-star" aria-label="喜好項目">'+icon('star',14)+'</span>' : '';
    const checked = selected?.has(r.id);
    const mark = selected ? '<span class="vm-marker'+(checked?' vm-checked':'')+'">'+(checked?icon('check',16):'')+'</span>' : '';
    const meta = '<span class="vm-copy"><strong>'+esc(name(r))+'</strong><small>'+esc(dateLabel(r.recordedAt))+star+'</small></span>';
    const duration = '<time>'+clock(r.duration,true)+'</time>';
    const extra = 'data-vm-select="'+esc(r.id)+'" '+(selected ? 'aria-pressed="'+checked+'"' : 'aria-expanded="'+expanded+'"');
    return '<article class="vm-record'+(expanded?' vm-open':'')+'" data-vm-row="'+esc(r.id)+'"><div class="vm-head">'+
      button('row',name(r)+'，'+clock(r.duration,true),mark+meta+(expanded?'':duration),'vm-record-btn',extra)+
      (expanded ? button('menu','更多動作',icon('more',23),'vm-more'):'')+'</div>'+
      (expanded ? transport():'')+'</article>';
  }
  function list() {
    const node = $('#vmRecordList');
    if (!node) return;
    const shown = matching();
    if (active && !shown.includes(active)) choose(null);
    surface = null;
    if (loading) node.innerHTML = '<div class="vm-empty" role="status" aria-label="載入中"><i class="vm-spinner"></i></div>';
    else if (failure) node.innerHTML = '<div class="vm-empty">'+icon('wave',48)+'<h2>無法載入錄音</h2>'+button('retry','重新載入','重新載入')+'</div>';
    else if (!shown.length) node.innerHTML = query.trim() ? empty('找不到錄音','請嘗試其他搜尋字詞','search') :
      folder === FAVORITES ? empty('沒有喜好項目','點一下錄音旁的星號即可加入喜好項目','favorite') :
      empty('沒有錄音',folder === ALL ? '' : '搬移到這個檔案夾的錄音會顯示在這裡');
    else node.innerHTML = shown.map(row).join('');
    const select = $('[data-vm-action="select"]');
    if (select) select.disabled = !shown.length;
    if (active) bindTransport();
  }

  function transport() {
    return '<section class="vm-transport" aria-label="播放控制">'+
      '<div class="vm-track"><canvas id="vmWave" aria-hidden="true"></canvas><i></i>'+
      '<input id="vmSeek" type="range" min="0" step="0.01" aria-label="播放進度"></div>'+
      '<div class="vm-times"><time id="vmElapsed"></time><time id="vmRemaining"></time></div>'+
      '<div class="vm-controls">'+
        (detail ? button('options','選項',icon('options',24),'vm-tool') : button('detail','檢視波形',icon('wave',24),'vm-tool'))+
        button('back','倒轉 15 秒',icon('back',28))+
        button('toggle-play','播放',icon('play',35),'vm-play')+
        button('forward','快轉 15 秒',icon('forward',28))+
        button('favorite',active.favorite?'移除喜好項目':'加入喜好項目',icon(active.favorite?'star':'favorite',23),'vm-tool','aria-pressed="'+active.favorite+'"')+
      '</div></section>';
  }
  function bindTransport() {
    const seek = $('#vmSeek');
    surface = {
      seek, wave:$('#vmWave'), head:$('.vm-track i'), elapsed:$('#vmElapsed'), remaining:$('#vmRemaining'),
      play:$('.vm-play'), readout:$('.vm-readout'), zoom:$('.vm-zoom'), state:''
    };
    seek.addEventListener('input', () => player.scrub(seek.valueAsNumber));
    for (const event of ['change','pointerup','pointercancel','blur']) seek.addEventListener(event,player.endScrub);
    const zoom = surface.zoom;
    if (zoom) {
      zoom.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        zoom.setPointerCapture(e.pointerId);
        dragWave = {x:e.clientX, time:player.time(), pointer:e.pointerId};
      });
      zoom.addEventListener('pointermove', e => {
        if (dragWave?.pointer === e.pointerId) player.scrub(dragWave.time+(dragWave.x-e.clientX)/surface.scale);
      });
      zoom.addEventListener('lostpointercapture', () => { dragWave = null; player.endScrub(); });
      zoom.addEventListener('keydown', e => {
        const shifts = {ArrowLeft:-1,ArrowRight:1, Home:-player.duration(),End:player.duration()};
        if (Object.hasOwn(shifts,e.key)) { e.preventDefault(); player.seek(player.time()+shifts[e.key]); }
      });
    }
    resetWave();
  }
  function canvasContext(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.max(1,Math.round(w*scale));
    canvas.height = Math.max(1,Math.round(h*scale));
    const ctx = canvas.getContext('2d');
    ctx.scale(scale,scale);
    return {ctx,w,h};
  }
  function resetWave() {
    if (!surface || signal.aborted) return;
    const {ctx,w,h} = canvasContext(surface.wave);
    const colors = getComputedStyle(root);
    const peaks = active?.envelope?.peaks;
    ctx.fillStyle = colors.getPropertyValue('--vm-bar');
    ctx.fillRect(0, h/2-.5,w,1);
    if (peaks?.length) {
      const count = Math.max(1, Math.floor(w/2.5));
      for (let i = 0; i < count; i++) {
        const first = Math.floor(i*peaks.length/count), last = Math.ceil((i+1)*peaks.length/count);
        let energy = 0;
        for (let j=first; j<last; j++) energy += peaks[j]*peaks[j];
        const a = Math.max(1, Math.min(h, (h-2)*1.28*Math.sqrt(energy/(last-first))/255));
        ctx.fillRect((i+.5)*w/count-.82, (h-a)/2, 1.64,a);
      }
    }
    if (surface.zoom) {
      surface.large = canvasContext(surface.zoom.querySelector('canvas'));
      surface.scale = Math.max(41, surface.large.w/7);
      for (const key of ['red','muted','line']) surface[key] = colors.getPropertyValue('--vm-'+key);
    }
    refresh();
  }
  function drawZoom(pos, total) {
    const {large:{ctx,w,h}, scale, red, muted, line} = surface;
    const peaks = active.envelope?.peaks;
    const start = pos-w/(2*scale), end = pos+w/(2*scale), center = (h-34)/2;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = line;
    ctx.fillRect(0,center,w,1);
    ctx.fillRect(0,h-34,w,1);
    ctx.font = '11px -apple-system, Arial, sans-serif';
    ctx.textAlign = 'center';
    for (let n = Math.max(0,Math.ceil(start*10)); n <= Math.min(total,end)*10; n++) {
      const x = (n/10-start)*scale;
      ctx.fillStyle = n%10 ? line : muted;
      ctx.fillRect(x,h-34,1,n%10 ? 5 : 9);
      if (n%10 === 0) ctx.fillText(clock(n/10),x,h-8);
    }
    if (!peaks?.length || !total) return;
    ctx.fillStyle = red;
    const step = total/peaks.length;
    for (let i=Math.max(0, Math.floor(start/step)); i<Math.min(peaks.length,Math.ceil(end/step)); i++) {
      const height = Math.max(1,peaks[i]/255*(h-46));
      ctx.fillRect((i*step-start)*scale,center-height/2,Math.max(.8,step*scale*.8),height);
    }
  }
  // Update only the playhead and changed labels. Do not rebuild the list while playing.
  function refresh() {
    if (!surface || !active || signal.aborted) return;
    const s = surface, total = player.duration(), t = clamp(player.time(),0,total);
    const set = (node, str) => { if (node.textContent !== str) node.textContent = str; };
    const state = player.busy() ? 'busy' : player.playing() ? 'pause' : 'play';
    if (s.state !== state) {
      s.state = state;
      s.play.innerHTML = state==='busy' ? '<i class="vm-spinner"></i>' : icon(state,detail ? 44 : 35);
      s.play.setAttribute('aria-label',player.playing() ? '暫停' : '播放');
    }
    if (s.total !== total) {
      s.total = total;
      s.seek.max = String(total || 1);
      s.zoom?.setAttribute('aria-valuemax',String(total));
    }
    const stamp = clock(t);
    if (s.elapsed.textContent !== stamp) {
      set(s.elapsed,stamp);
      s.seek.setAttribute('aria-valuetext',stamp);
      s.zoom?.setAttribute('aria-valuenow',String(Math.floor(t)));
    }
    set(s.remaining,'−'+clock(total-t));
    if (Math.abs(s.seek.valueAsNumber-t)>.01) s.seek.value = String(t);
    s.head.style.left = (total ? t/total*100 : 0)+'%';
    if (s.large) {
      set(s.readout,clock(t,true)+'.'+pad(Math.floor(t*100)%100));
      drawZoom(t,total);
    }
  }

  function close() {
    if (!modal) return;
    modal = '';
    layer.replaceChildren();
    page.inert = false;
    root.classList.remove('vm-modal');
    app.classList.remove('vm-sheet-up');
    if (focusBefore?.isConnected && !focusBefore.matches('input')) focusBefore.focus({preventScroll:true});
    focusBefore = null;
  }
  function overlay(kind,title,content,style='vm-sheet') {
    if (!modal) focusBefore = document.activeElement;
    modal = kind;
    page.inert = true;
    root.classList.add('vm-modal');
    app.classList.toggle('vm-sheet-up',style==='vm-sheet');
    layer.innerHTML = '<div class="vm-shade" data-vm-action="close"></div>'+
      '<section class="'+style+'" role="dialog" aria-modal="true" aria-label="'+esc(title)+'">'+
      (style === 'vm-sheet' ? '<div class="vm-grip"></div><header><h2>'+esc(title)+'</h2>'+
        button('close','完成',icon('check',21),'vm-round vm-done')+'</header>' : '')+content+'</section>';
    const input = layer.querySelector('input[type=text]');
    if (input) { input.focus({preventScroll:true}); input.select(); }
    else layer.querySelector('button:not([disabled])')?.focus({preventScroll:true});
    const grip = $('.vm-grip');
    if (grip) {
      let start;
      grip.onpointerdown = e => { start = e.clientY; grip.setPointerCapture(e.pointerId); };
      grip.onpointermove = e => {
        if (start != null) grip.parentNode.style.transform = 'translateY('+Math.max(0,e.clientY-start)+'px)';
      };
      grip.onlostpointercapture = e => {
        if (!grip.isConnected) return;
        if (e.clientY-start > 65) close();
        else grip.parentNode.style.transform = '';
        start = null;
      };
    }
  }
  function menu() {
    const anchor = $('.vm-more') || $('[data-vm-action="menu"]');
    const rect = anchor.getBoundingClientRect(), frame = root.getBoundingClientRect();
    overlay('menu','更多動作',option('options','選項','options')+(detail ? '' : option('detail','檢視波形','wave'))+
      '<hr>'+option('favorite',active.favorite?'移除喜好項目':'加入喜好項目',active.favorite?'star':'favorite')+
      option('move','搬移到檔案夾','folder')+option('rename','重新命名','pencil'),'vm-menu vm-glass');
    const panel = $('.vm-menu');
    const top = rect.bottom-frame.top+2;
    panel.style.top = clamp(top,8,Math.max(8,frame.height-panel.offsetHeight-10))+'px';
  }
  function toggleOption(action,label,on,disabled=false) {
    return button(action,label,'<span>'+label+'</span><i></i>','vm-switch',
      'role="switch" aria-checked="'+on+'"'+(disabled?' disabled':''));
  }
  function options() {
    overlay('options','選項','<div class="vm-group"><div class="vm-speed"><label for="vmRate">播放速度</label>'+
      '<output for="vmRate">'+active.rate+'×</output></div><div class="vm-speed-dial">'+
      button('slower','降低播放速度',icon('slow',26))+
      '<input id="vmRate" type="range" min="0" max="'+(rates.length-1)+'" value="'+rates.indexOf(active.rate)+'" step="1" aria-valuetext="'+active.rate+' 倍">'+
      button('faster','提高播放速度',icon('fast',25))+'</div></div><div class="vm-group">'+
      toggleOption('skip','略過無聲處',active.skip,!active.envelope)+
      (player.canEnhance ? toggleOption('enhance','增強錄音',active.enhance) : '')+'</div>'+
      button('reset','重置播放選項','重置','vm-reset vm-group'));
    syncRate();
  }
  function syncRate() {
    const rate = $('#vmRate');
    rate.value = rates.indexOf(active.rate);
    rate.style.setProperty('--vm-rate',100 * rate.valueAsNumber / (rates.length - 1) + '%');
    rate.setAttribute('aria-valuetext',active.rate+' 倍');
    $('.vm-speed output').textContent = active.rate+'×';
  }
  function applyOptions() {
    player.settings();
    persist();
    syncRate();
    for (const field of ['skip','enhance']) $('[data-vm-action="'+field+'"]')?.setAttribute('aria-checked',String(active[field]));
  }
  function move(ids) {
    pendingIDs = ids;
    overlay('move','搬移到檔案夾','<div class="vm-group">'+folderRow(ALL,true)+folders.map(f => folderRow(f.id,true)).join('')+
      option('new-folder','新增檔案夾','newFolder','vm-blue')+'</div>');
  }
  function editName(kind,id) {
    const moving = modal === 'move';
    const initial = kind==='rename' ? name(active) : id ? collection(id) : '';
    const title = kind==='rename' ? '重新命名錄音' : id ? '重新命名檔案夾' : '新增檔案夾';
    overlay(kind,title,'<form><h2>'+title+'</h2><input type="text" autocomplete="off" maxlength="80" aria-label="名稱" value="'+esc(initial)+'" placeholder="名稱">'+
      '<p role="alert"></p><div>'+button('close','取消','取消')+'<button type="submit" class="vm-save">儲存</button></div></form>','vm-alert vm-glass');
    const input = $('.vm-alert input');
    const validate = () => {
      $('.vm-save').disabled = !input.value.trim();
      $('.vm-alert p').textContent = '';
    };
    input.addEventListener('input',validate);
    validate();
    $('.vm-alert form').onsubmit = e => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) return;
      if (kind === 'rename') active.alias = value === active.title ? '' : value;
      else {
        if ([ALL,FAVORITES,...folders.map(f => f.id)].some(k => k !== id && collection(k).toLowerCase() === value.toLowerCase())) {
          $('.vm-alert p').textContent = '這個名稱已被使用';
          return;
        }
        if (id) folders.find(f => f.id === id).name = value;
        else {
          const entry = {id:uid(),name:value};
          folders.push(entry);
          if (moving) return place(entry.id);
        }
      }
      close();
      persist();
      updateCollection();
    };
  }
  function updateCollection() {
    const offset = $('.vm-scroll')?.scrollTop;
    if (active && !matching().includes(active)) { choose(null); detail = false; }
    draw();
    if (offset && $('.vm-scroll')) $('.vm-scroll').scrollTop = offset;
  }
  function place(id) {
    for (const r of items(pendingIDs)) r.group = id===ALL ? '' : id;
    close();
    selected = null;
    persist();
    updateCollection();
  }
  function favorite() {
    const subset = selected ? items([...selected]) : [active];
    const on = !subset.every(r => r.favorite);
    for (const r of subset) r.favorite = on;
    selected = null;
    close();
    persist();
    updateCollection();
  }
  function reorder(id,over) {
    const start = folders.findIndex(f => f.id === id), end = folders.findIndex(f => f.id === over);
    if (start < 0 || end < 0 || end === start) return;
    folders.splice(end,0,folders.splice(start,1)[0]);
    persist();
    updateCollection();
  }
  function search(text) {
    query = text;
    const input = $('#vmSearch');
    if (input.value !== text) input.value = text;
    $('.vm-clear').hidden = !text;
    $('.vm-cancel').hidden = !text && input !== document.activeElement;
    $('#vmRecordList').scrollTop = 0;
    list();
  }
  function handle(b) {
    const action = b.dataset.vmAction, id = b.dataset.folder;
    const recordID = b.dataset.vmSelect;
    switch (action) {
      case 'folders': return navigate(null);
      case 'open-folder': return navigate(id);
      case 'edit': editing = !editing; return updateCollection();
      case 'edit-folder': return editName(action,id);
      case 'new-folder': return editName(action);
      case 'remove-folder':
        overlay('remove','刪除檔案夾','<h2>刪除「'+esc(collection(id))+'」？</h2><p>所有錄音都會保留在「所有錄音」中</p><div>'+
          button('close','取消','取消')+button('confirm-remove','刪除檔案夾','刪除檔案夾','vm-remove','data-folder="'+esc(id)+'"')+'</div>','vm-alert vm-glass');
        return;
      case 'confirm-remove':
        folders = folders.filter(f => f.id !== id);
        for (const r of records) if (r.group===id) r.group = '';
        if (!folders.length) editing = false;
        close(); persist(); return updateCollection();
      case 'retry': return load();
      case 'select': choose(null); selected = new Set(); return updateCollection();
      case 'done': selected = null; return updateCollection();
      case 'all':
        selected = selected.size===matching().length ? new Set() : new Set(matching().map(r => r.id));
        return updateCollection();
      case 'clear': search(''); return $('#vmSearch').focus({preventScroll:true});
      case 'cancel': search(''); $('#vmSearch').blur(); $('.vm-cancel').hidden = true; return;
      case 'row': {
        if (selected) {
          if (selected.has(recordID)) selected.delete(recordID); else selected.add(recordID);
          return updateCollection();
        }
        const hit = records.find(r => r.id === recordID);
        const rowTop = b.getBoundingClientRect().top, scroll = $('#vmRecordList');
        choose(active === hit ? null : hit);
        list();
        if (active) {
          const row = $('.vm-open'), viewport = scroll.getBoundingClientRect();
          scroll.scrollTop += row.getBoundingClientRect().top-clamp(rowTop,viewport.top,Math.max(viewport.top,viewport.bottom-row.offsetHeight-85));
        }
        return;
      }
      case 'detail': close(); detail = true; return draw('vm-rise');
      case 'collapse': detail = false; return draw();
      case 'toggle-play': return player.toggle();
      case 'back': return player.seek(player.time()-15);
      case 'forward': return player.seek(player.time()+15);
      case 'close': return close();
      case 'options': return options();
      case 'menu': return menu();
      case 'rename': return editName(action);
      case 'move': return move(selected ? [...selected] : [active.id]);
      case 'place': return place(id);
      case 'favorite': return favorite();
      case 'slower': case 'faster':
        active.rate = rates[clamp(rates.indexOf(active.rate)+(action==='slower'?-1:1),0,rates.length-1)];
        return applyOptions();
      case 'skip': case 'enhance': active[action] = !active[action]; return applyOptions();
      case 'reset':
        active.rate = 1; active.skip = active.enhance = false;
        return applyOptions();
    }
  }

  root.addEventListener('click',e => {
    const b = e.target.closest('[data-vm-action]');
    if (e.target.closest('.vm-open .vm-copy strong')) return editName('rename');
    if (b && !b.disabled && root.contains(b)) handle(b);
    else if (e.target.closest('.vm-search')) $('#vmSearch')?.focus({preventScroll:true});
  });
  root.addEventListener('input',e => {
    if (e.target.id === 'vmSearch') search(e.target.value);
    if (e.target.id === 'vmRate') { active.rate = rates[e.target.valueAsNumber]; applyOptions(); }
  });
  root.addEventListener('keydown',e => {
    if (e.isComposing) return;
    if (e.key==='Escape') {
      e.preventDefault(); e.stopPropagation();
      if (modal) close();
      else if (detail) { detail=false; draw(); }
      else if (selected || editing) { editing=false; selected=null; updateCollection(); }
      else if (query || e.target.id==='vmSearch') { search(''); $('#vmSearch').blur(); }
      else if (folder) navigate(null);
    } else if (e.key==='Enter' && e.target.id==='vmSearch') e.target.blur();
    else if ((e.metaKey || e.ctrlKey) && e.key==='f' && $('#vmSearch') && !modal) {
      e.preventDefault(); $('#vmSearch').focus();
    } else if (e.target.closest('.vm-handle') && ['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const id = e.target.dataset.folder, pos = folders.findIndex(f => f.id === id);
      reorder(id,folders[pos+(e.key==='ArrowUp'?-1:1)]?.id);
      [...root.querySelectorAll('.vm-handle')].find(b => b.dataset.folder === id)?.focus();
    }
  });
  root.addEventListener('pointerdown',e => {
    if (!e.isPrimary || e.button !== 0 || modal) return;
    const handle = e.target.closest('.vm-handle');
    if (handle) {
      handle.setPointerCapture(e.pointerId);
      dragFolder = {id:handle.dataset.folder, pointer:e.pointerId, start:e.clientY, row:handle.parentNode};
      dragFolder.row.classList.add('vm-drag');
    } else if (folder && !selected && !e.target.closest('input,.vm-zoom') && e.clientX-root.getBoundingClientRect().left < 28) {
      edge = {x:e.clientX,y:e.clientY,id:e.pointerId};
    }
  });
  root.addEventListener('pointermove',e => {
    if (dragFolder?.pointer === e.pointerId) dragFolder.row.style.transform = 'translateY('+(e.clientY-dragFolder.start)+'px)';
  });
  function releaseGesture(e) {
    if (dragFolder?.pointer === e.pointerId) {
      const {id,row} = dragFolder;
      row.classList.remove('vm-drag');
      row.style.transform = '';
      dragFolder = null;
      if (e.type==='pointerup') {
        const rows = [...root.querySelectorAll('.vm-custom .vm-folder')];
        const near = rows.find(item => item.getBoundingClientRect().bottom >= e.clientY) || rows.at(-1);
        reorder(id,near?.dataset.folder);
      }
    }
    if (edge?.id === e.pointerId) {
      if (e.type==='pointerup' && e.clientX-edge.x > 68 && Math.abs(e.clientY-edge.y)<55) {
        if (detail) { detail = false; draw(); } else navigate(null);
      }
      edge = null;
    }
  }
  root.addEventListener('pointerup',releaseGesture);
  root.addEventListener('pointercancel',releaseGesture);
  function viewport() {
    if (signal.aborted) return;
    const v = window.visualViewport, rect = app.getBoundingClientRect();
    const typing = root.contains(document.activeElement) && document.activeElement.matches('input:not([type=range])');
    const inset = typing && v && v.scale<1.06 ? Math.max(0,rect.bottom-v.height-v.offsetTop) : 0;
    const top = typing && v && v.scale<1.06 ? Math.max(0,v.offsetTop-rect.top) : 0;
    const open = inset+top>105;
    app.classList.toggle('vm-keyboard',open);
    root.style.marginBottom = open ? inset+'px' : '';
    root.style.marginTop = open ? top+'px' : '';
    const cancel = $('.vm-cancel');
    if (cancel) cancel.hidden = !query && document.activeElement!==$('#vmSearch');
  }
  root.addEventListener('focusin',() => requestAnimationFrame(viewport));
  root.addEventListener('focusout',() => requestAnimationFrame(viewport));
  for (const event of ['resize','scroll']) window.visualViewport?.addEventListener(event,viewport,{signal,passive:true});
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  function appearance() {
    document.getElementById('status')?.classList.toggle('dark',!scheme.matches);
    resetWave();
  }
  scheme.addEventListener('change',appearance,{signal});
  appearance();
  const resize = new ResizeObserver(resetWave);
  resize.observe(root);
  const replaced = new MutationObserver(() => {
    if (!app.contains(root) || !app.classList.contains('visible')) stop();
  });
  replaced.observe(app,{childList:true,attributes:true,attributeFilter:['class']});
  window.addEventListener('pagehide',player.pause,{signal});
  dispose = () => {
    replaced.disconnect();
    resize.disconnect();
    clearTimeout(timer);
    life.abort();
    if (root.contains(document.activeElement)) document.activeElement.blur();
    screen?.classList.remove('voice-memos-active');
    app.classList.remove('voice-memos-window','vm-grouped','vm-keyboard','vm-sheet-up');
    root.remove();
  };
  load();
}
window.VoiceMemoApp = {render,stop};
