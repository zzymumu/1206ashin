/* Both phone games share one local camera. */
(()=>{
'use strict';
// Each request owns its stream. An uncancellable permission dialog may finish
// after the user switches cameras, leaves Camera, or puts the phone to sleep.
function createLens({video,onState=()=>{},onNotice=()=>{}}){
  let current=null,disposed=false,side='environment';
  const idle=()=>({side,zoom:1,minZoom:1,maxZoom:1,canZoom:false,torch:false,torchOn:false,
    canFocus:false,canLock:false,locked:false,width:0,height:0});
  const active=s=>!!s&&!disposed&&current===s;
  const snapshot=()=>current?{...current.info}:idle();
  const settings=track=>{try{return track.getSettings?.()||{}}catch{return {}}};
  const modes=value=>Array.isArray(value)?value:[value];
  const finite=Number.isFinite;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  function stopTracks(stream){
    for(const track of stream?.getTracks()||[]){
      try{track.stop()}catch{}
    }
  }
  function release(s){
    if(current!==s)return;
    current=null;
    s.cancel(false);
    for(const fn of s.cleanups)fn();
    clearTimeout(s.muteTimeout);
    stopTracks(s.stream);
    if(s.stream&&video.srcObject===s.stream){
      try{video.pause()}catch{}
      video.srcObject=null;
    }
    s.track=null;s.stream=null;
  }
  function stop(){
    if(!current)return;
    release(current);
    if(!disposed)onState('stopped',idle());
  }
  function dispose(){disposed=true;stop()}
  function listen(s,target,type,fn){
    target.addEventListener(type,fn);
    s.cleanups.push(()=>target.removeEventListener(type,fn));
  }
  function lost(s){
    if(!active(s))return;
    release(s);onState('lost',idle());
  }
  function inspect(s){
    const track=s.track,st=settings(track);
    let caps={},supported={};
    try{caps=track.getCapabilities?.()||{}}catch{}
    try{supported=navigator.mediaDevices.getSupportedConstraints?.()||{}}catch{}
    const apply=typeof track.applyConstraints==='function';
    const face=st.facingMode||modes(caps.facingMode).find(f=>f===s.requested);
    if(face==='user'||face==='environment')side=face;
    else if(/front|facetime|前置|前鏡|前镜/i.test(track.label||''))side='user';
    else if(/rear|back|後置|后置|背面/i.test(track.label||''))side='environment';
    const z=caps.zoom,canZoom=!!(apply&&z&&finite(z.min)&&finite(z.max)&&z.min>0&&z.max>z.min);
    const focus=modes(caps.focusMode),exposure=modes(caps.exposureMode);
    s.point=!!(caps.pointsOfInterest||st.pointsOfInterest||supported.pointsOfInterest);
    s.focus=focus.includes('continuous')?'continuous':(focus.includes('single-shot')?'single-shot':null);
    s.expose=exposure.includes('continuous')?'continuous':null;
    // Only show a lock when both automatic systems can be held AND released.
    s.holdFocus=focus.includes('single-shot')?'single-shot':
      (focus.includes('manual')&&finite(st.focusDistance)?'manual':null);
    s.holdExposure=exposure.includes('single-shot')?'single-shot':
      (exposure.includes('manual')&&finite(st.exposureTime)?'manual':null);
    s.step=canZoom&&z.step>0?z.step:0;
    Object.assign(s.info,{
      side,canZoom,minZoom:canZoom?z.min:1,maxZoom:canZoom?z.max:1,
      zoom:canZoom?clamp(st.zoom>0?st.zoom:1,z.min,z.max):1,
      torch:apply&&modes(caps.torch).includes(true),torchOn:st.torch===true,
      canFocus:apply&&(s.point||focus.includes('single-shot')),
      canLock:!!(apply&&s.holdFocus&&s.holdExposure&&s.focus==='continuous'&&s.expose),
      width:st.width||0,height:st.height||0
    });
  }
  async function acquire(s){
    try{
      const devices=navigator.mediaDevices;
      if(globalThis.isSecureContext===false||!devices?.getUserMedia){
        release(s);onState('unavailable',idle());return false;
      }
      const request=mode=>devices.getUserMedia({audio:false,video:{
        facingMode:{[mode]:s.requested},width:{ideal:1920},height:{ideal:1440},aspectRatio:{ideal:4/3}
      }});
      let stream;
      try{stream=await request('exact')}
      catch(error){
        if(!active(s))return false;
        // A laptop or an older iPhone may expose only a single, unlabelled lens.
        // Never reprompt after a permission denial or a busy-device failure.
        if(!['OverconstrainedError','ConstraintNotSatisfiedError','NotFoundError','DevicesNotFoundError','TypeError'].includes(error?.name))throw error;
        stream=await request('ideal');
      }
      if(!active(s)){stopTracks(stream);return false}
      s.stream=stream;
      const track=s.track=stream.getVideoTracks()[0];
      if(!track||track.readyState==='ended')throw Error('No live video');
      inspect(s);
      listen(s,track,'ended',()=>lost(s));
      listen(s,stream,'inactive',()=>lost(s));
      listen(s,video,'error',()=>lost(s));
      // A short mute during device initialization is normal on WebKit.
      function muted(){
        clearTimeout(s.muteTimeout);
        s.muteTimeout=setTimeout(()=>{if(track.muted)lost(s)},3500);
      }
      listen(s,track,'mute',muted);
      listen(s,track,'unmute',()=>clearTimeout(s.muteTimeout));
      if(track.muted)muted();
      video.autoplay=true;video.muted=true;video.defaultMuted=true;video.playsInline=true;
      video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
      const firstFrame=new Promise(resolve=>{
        const check=()=>{
          if(!active(s)||video.srcObject!==stream||!video.videoWidth||!video.videoHeight)return;
          s.info.width=video.videoWidth;s.info.height=video.videoHeight;
          if(video.readyState>=2)resolve(true);
        };
        for(const name of ['resize','loadeddata','canplay','playing'])listen(s,video,name,check);
        video.srcObject=stream;
        check();
      });
      const timeout=setTimeout(()=>lost(s),10000);
      s.cleanups.push(()=>clearTimeout(timeout));
      const ready=await Promise.race([Promise.all([firstFrame,video.play()]),s.cancelled]);
      clearTimeout(timeout);
      if(!ready||!active(s))return false;
      if(track.readyState==='ended'||video.srcObject!==stream){lost(s);return false}
      s.ready=true;
      onState('ready',snapshot());
      if(active(s)&&side!==s.requested)onNotice(side==='user'?'目前只能使用前置相機':'目前只能使用後置相機');
      return active(s);
    }catch(error){
      if(!active(s))return false;
      const denied=!s.stream&&['NotAllowedError','PermissionDeniedError','SecurityError'].includes(error?.name);
      release(s);onState(denied?'denied':'unavailable',idle());
      return false;
    }
  }
  function open(facing='environment'){
    if(disposed)return Promise.resolve(false);
    const requested=facing==='user'?'user':'environment';
    if(current?.requested===requested&&current.opening&&!current.ready)return current.opening;
    if(current)release(current);
    side=requested;
    const s=current={requested,info:idle(),cleanups:[],queue:Promise.resolve(),applied:{},ready:false};
    s.cancelled=new Promise(resolve=>{s.cancel=resolve});
    onState('loading',snapshot());
    // Resolve immediately on cancellation even if a browser permission prompt
    // remains open. acquire() still owns and closes any late MediaStream.
    s.opening=active(s)?Promise.race([acquire(s),s.cancelled]):Promise.resolve(false);
    return s.opening;
  }
  function enqueue(s,operation){
    if(!active(s)||!s.ready)return Promise.resolve(false);
    // applyConstraints replaces earlier constraints. Serialize changes and
    // keep focus, zoom and torch together when the user changes just one.
    const next=s.queue.then(async()=>{
      if(!active(s))return false;
      try{return await operation()}
      catch{
        if(active(s)&&s.track.readyState==='ended')lost(s);
        return false;
      }
    });
    s.queue=Promise.race([next,s.cancelled]);
    return s.queue;
  }
  async function apply(s,patch,resetFocus=false){
    const next={...s.applied};
    if(resetFocus)for(const k of ['focusMode','focusDistance','exposureMode','exposureTime','iso','pointsOfInterest'])delete next[k];
    Object.assign(next,patch);
    await s.track.applyConstraints({advanced:[next]});
    if(!active(s))return false;
    const st=settings(s.track);
    if(s.info.canZoom&&st.zoom>0)s.info.zoom=st.zoom;
    if(typeof st.torch==='boolean')s.info.torchOn=st.torch;
    for(const k of ['torch','focusMode','exposureMode']){
      if(k in patch&&k in st&&st[k]!==patch[k])return false;
    }
    s.applied=next;
    return true;
  }
  async function zoom(factor){
    const s=current;
    if(!s?.ready||!s.info.canZoom||!finite(factor))return s?.info.zoom||1;
    const {minZoom:min,maxZoom:max}=s.info;
    const level=clamp(s.step?min+Math.round((factor-min)/s.step)*s.step:factor,min,max);
    const request=s.lastZoom={level};
    await enqueue(s,async()=>{
      if(request!==s.lastZoom||level===s.info.zoom)return false;
      if(!await apply(s,{zoom:level}))return false;
      const actual=settings(s.track).zoom;
      s.info.zoom=actual>0?actual:level;
      s.applied.zoom=s.info.zoom;
      return true;
    });
    return active(s)?s.info.zoom:1;
  }
  async function torch(enabled){
    const s=current;
    if(!s?.ready||!s.info.torch)return false;
    const ok=await enqueue(s,async()=>{
      if(!await apply(s,{torch:!!enabled}))return false;
      s.info.torchOn=!!enabled;
      return true;
    });
    if(active(s)&&!ok)onNotice('無法切換補光燈');
    return !!ok&&active(s);
  }
  async function focus(x,y,lock=false){
    const s=current;
    if(!s?.ready||!finite(x)||!finite(y))return false;
    if(lock?!s.info.canLock:!s.info.canFocus&&!s.info.locked)return false;
    const ok=await enqueue(s,async()=>{
      const patch={};
      if(s.point)patch.pointsOfInterest=[{x:clamp(x,0,1),y:clamp(y,0,1)}];
      if(s.focus)patch.focusMode=s.focus;
      if(s.expose)patch.exposureMode=s.expose;
      if(lock){
        const st=settings(s.track);
        patch.focusMode=s.holdFocus;patch.exposureMode=s.holdExposure;
        if(s.holdFocus==='manual')patch.focusDistance=st.focusDistance;
        if(s.holdExposure==='manual'){
          patch.exposureTime=st.exposureTime;
          if(finite(st.iso))patch.iso=st.iso;
        }
      }
      if(!await apply(s,patch,true))return false;
      s.info.locked=!!lock;
      return true;
    });
    if(active(s)&&!ok)onNotice(lock?'無法鎖定對焦與曝光':'無法調整對焦');
    return !!ok&&active(s);
  }
  return {open,stop,dispose,focus,torch,zoom,get stream(){return current?.stream||null},get info(){return snapshot()}};
}

// The preview's camera track is borrowed. Only microphone and canvas tracks
// belong to the recorder, including while a permission request is outstanding.
function createRecorder({onTick, onSave, onError, onState}) {
  const supported = typeof MediaRecorder === 'function' && typeof MediaStream === 'function';
  const maxBytes = 64 * 1024 * 1024, maxSeconds = 300;
  const unavailable = '這個瀏覽器目前無法錄影。';
  const empty = '未錄到有效的影片，請再試一次。';
  let state = 'idle', session = null, disposed = false;

  function details(s) {
    const {mic, muted, direct, width, height, fps, mimeType, limit} = s;
    return {mic, muted, direct, width, height, fps, mimeType, limit};
  }
  function update(next, s) {
    state = next;
    if (!disposed) onState?.(next, details(s));
  }
  const elapsed = s => s.elapsed + (s.began == null ? 0 : (performance.now() - s.began) / 1000);
  function freeze(s) {
    s.elapsed = elapsed(s);
    s.began = null;
    cancelAnimationFrame(s.frame);
  }
  function release(stream) {
    for (const track of stream?.getTracks() || []) track.stop();
  }
  function cleanup(s) {
    s.events.abort();
    clearInterval(s.timer);
    cancelAnimationFrame(s.frame);
    release(s.microphone);
    release(s.capture);
    s.paint = s.capture = s.microphone = null;
  }
  function settle(s, ok) {
    if (session !== s) return;
    session = null;
    s.resolve(ok);
    update('idle', s);
  }
  function tick(s) {
    if (s.stopping || s !== session) return;
    if (document.hidden || s.source.readyState === 'ended') return stop();
    if (state !== 'recording') return;
    const count = Math.floor(elapsed(s));
    if (count !== s.tick) {
      s.tick = count;
      onTick?.(count);
    }
    if (count >= maxSeconds) {s.limit = 'duration'; stop()}
  }
  function frames(s) {
    if (!s.paint || s.stopping || state !== 'recording') return;
    const period = 1000 / s.fps;
    let next = performance.now();
    const frame = now => {
      if (s.stopping || s !== session || state !== 'recording') return;
      if (now >= next - 1) {
        try {s.paint()} catch {s.problem = '無法讀取相機畫面，錄影已停止。'; stop(); return}
        next = Math.max(next + period, now);
      }
      s.frame = requestAnimationFrame(frame);
    };
    s.frame = requestAnimationFrame(frame);
  }
  // Reject header-only clips without requiring playback from a hidden page.
  async function valid(blob) {
    if (blob.size < 32) return false;
    const bytes = new DataView(await blob.slice(0, 65536).arrayBuffer());
    const mp4 = blob.type === 'video/mp4';
    if (mp4 ? bytes.getUint32(4) !== 0x66747970 :
      blob.type !== 'video/webm' || bytes.getUint32(0) !== 0x1a45dfa3) return false;
    if (blob.size > bytes.byteLength) return true;
    const dataTag = mp4 ? 0x6d646174 : 0x1f43b675; // mdat or WebM Cluster
    for (let i = 8; i + 4 < bytes.byteLength; i++) {
      if (bytes.getUint32(i) === dataTag && (!mp4 || bytes.getUint32(i - 4) !== 8)) return true;
    }
    return false;
  }
  async function finish(s) {
    if (s.finalized || session !== s) return;
    if (!s.stopping) stop();
    s.finalized = true;
    clearTimeout(s.watchdog);
    const recorder = s.recorder;
    recorder.onstop = recorder.onerror = recorder.ondataavailable = null;
    let ok = false;
    try {
      if (s.problem) throw Error(s.problem);
      const blob = new Blob(s.parts, {type:s.mimeType});
      s.parts.length = 0;
      if (s.elapsed <= 0 || !(await valid(blob))) throw Error(empty);
      await onSave(blob, s.elapsed, details(s));
      ok = true;
    } catch (err) {
      onError?.(err?.name === 'QuotaExceededError' ? '儲存空間不足，無法儲存影片。' :
        s.problem || (err?.message === empty ? empty : '影片儲存失敗，請檢查可用空間。'));
    } finally {
      settle(s, ok);
    }
  }
  function stop() {
    const s = session;
    if (!s) return Promise.resolve(false);
    if (s.stopping) return s.done;
    s.stopping = true;
    freeze(s);
    if (!s.recorder) {
      cleanup(s);
      settle(s, false);
      return s.done;
    }
    // stop() queues one last dataavailable before stop. Keep these handlers
    // alive even if the user immediately locks the phone or exits Camera.
    try {
      if (s.recorder.state !== 'inactive') s.recorder.stop();
    } catch {s.problem = '錄影結束時發生錯誤，請再試一次。'}
    cleanup(s);
    update('saving', s);
    s.watchdog = setTimeout(() => finish(s), 8000);
    return s.done;
  }
  function encode(s, track) {
    const audio = s.microphone?.getAudioTracks().find(t => t.readyState === 'live');
    let stream;
    try {stream = new MediaStream(audio ? [track, audio] : [track])} catch {return false}
    const formats = [
      ...(audio ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus'] : ['video/mp4;codecs=avc1']),
      'video/mp4',
      'video/webm;codecs=vp8' + (audio ? ',opus' : ''), 'video/webm', ''
    ];
    const bitrate = Math.max(1500000, Math.min(10000000, s.width * s.height * s.fps * .1));
    for (const mimeType of formats) {
      let rec;
      try {
        if (mimeType && MediaRecorder.isTypeSupported && !MediaRecorder.isTypeSupported(mimeType)) continue;
        rec = new MediaRecorder(stream, mimeType ? {mimeType, videoBitsPerSecond:Math.round(bitrate)} : {});
        rec.ondataavailable = e => {
          if (!e.data?.size || s.finalized) return;
          if (!s.parts.length && e.data.type) s.mimeType = e.data.type.split(';')[0].toLowerCase();
          s.parts.push(e.data);
          s.bytes += e.data.size;
          if (s.bytes >= maxBytes && !s.stopping) {s.limit = 'size'; stop()}
        };
        rec.onerror = () => {s.problem = '錄影中斷，請檢查相機權限後再試。'; stop()};
        rec.onstop = () => finish(s);
        rec.start(1000);
        s.recorder = rec;
        s.mimeType = (rec.mimeType || mimeType).split(';')[0].toLowerCase();
        return true;
      } catch {
        if (rec) rec.ondataavailable = rec.onstop = rec.onerror = null;
      }
    }
    return false;
  }
  function canvasInput(s, draw) {
    if (typeof draw !== 'function') return false;
    try {
      const canvas = document.createElement('canvas');
      if (!canvas.captureStream) return false;
      canvas.width = s.width; canvas.height = s.height;
      const ctx = canvas.getContext('2d', {alpha:false});
      s.paint = () => {
        ctx.save();
        try {draw(ctx, s.width, s.height)} finally {ctx.restore()}
      };
      s.paint();
      s.capture = canvas.captureStream(s.fps);
      const track = s.capture.getVideoTracks()[0];
      if (track?.readyState === 'live' && encode(s, track)) return true;
    } catch { /* Some WebKit builds can record only the camera track. */ }
    release(s.capture);
    s.paint = s.capture = null;
    return false;
  }
  async function start({stream, draw, width, height, audio = false, fps = 30}) {
    if (disposed || session || document.hidden) return false;
    if (!supported) {onError?.(unavailable); return false}
    const source = stream?.getVideoTracks().find(t => t.readyState === 'live');
    if (!source) {onError?.('請先開啟相機再錄影。'); return false}
    const raw = source.getSettings?.() || {};
    const s = session = {
      source, events:new AbortController(), elapsed:0, tick:-1, bytes:0, parts:[],
      width:width || raw.width || 640, height:height || raw.height || 480,
      fps:Math.max(1, Math.min(60, Number(fps) || 30)),
      muted:true, mic:audio ? 'requesting' : 'off', direct:false, limit:'', mimeType:''
    };
    s.done = new Promise(resolve => {s.resolve = resolve});
    const options = {signal:s.events.signal};
    document.addEventListener('visibilitychange', () => {if (document.hidden) stop()}, options);
    window.addEventListener('pagehide', stop, options);
    source.addEventListener('ended', stop, options);
    update('starting', s);
    if (s.stopping) return false;
    if (audio) {
      // A system prompt cannot be dismissed from JS. A late grant is closed
      // immediately and can never restart a canceled or superseded session.
      const request = async () => {
        try {
          const mic = await navigator.mediaDevices.getUserMedia({audio:true, video:false});
          const track = mic.getAudioTracks().find(t => t.readyState === 'live');
          if (s.stopping || !track) {release(mic); s.mic = 'unavailable'; return}
          s.microphone = mic;
          s.mic = 'granted'; s.muted = false;
          track.addEventListener('ended', () => {
            s.mic = 'unavailable'; s.muted = true;
            update(state, s);
          }, options);
        } catch (e) {
          s.mic = e?.name === 'NotAllowedError' ? 'denied' : 'unavailable';
        }
      };
      await Promise.race([request(), s.done]);
    }
    if (s.stopping) return false;
    if (document.hidden || source.readyState === 'ended') {stop(); return false}
    if (!canvasInput(s, draw)) {
      s.direct = true;
      s.width = raw.width || s.width; s.height = raw.height || s.height;
      s.fps = raw.frameRate || s.fps;
      if (!encode(s, source)) {stop(); onError?.(unavailable); return false}
    }
    s.began = performance.now();
    s.timer = setInterval(() => tick(s), 200);
    update('recording', s);
    tick(s);
    frames(s);
    return true;
  }
  function pause() {
    const s = session;
    if (state !== 'recording' || !s || s.stopping) return false;
    try {s.recorder.pause()} catch {onError?.('目前無法暫停錄影。'); return false}
    freeze(s);
    for (const track of s.microphone?.getAudioTracks() || []) track.enabled = false;
    update('paused', s);
    return true;
  }
  function resume() {
    const s = session;
    if (state !== 'paused' || !s || s.stopping || document.hidden) return false;
    if (s.source.readyState === 'ended') {stop(); return false}
    try {s.recorder.resume()} catch {onError?.('無法繼續錄影，正在儲存影片。'); stop(); return false}
    for (const track of s.microphone?.getAudioTracks() || []) track.enabled = true;
    s.began = performance.now();
    update('recording', s);
    frames(s);
    return true;
  }
  function dispose() {
    disposed = true;
    return stop();
  }
  return {start, stop, pause, resume, dispose, supported, get state() {return state}};
}

// Capture only the composited frames supplied by the camera. No audio track.
function motionFormats(){
  if(typeof MediaRecorder!=='function'||typeof HTMLCanvasElement==='undefined'||
     typeof HTMLCanvasElement.prototype.captureStream!=='function')return [];
  return ['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp8','video/webm'].filter(type=>{
    try{return MediaRecorder.isTypeSupported(type)}catch{return false}
  });
}
function supportsMotion(){return motionFormats().length>0}
function recordMotion({draw,width,height,signal}={}){
  const formats=motionFormats();
  if(!formats.length||signal?.aborted||typeof draw!=='function'||
     ![width,height].every(v=>Number.isFinite(v)&&v>0))return Promise.resolve(null);
  return new Promise(resolve=>{
    const chunks=[],fps=18,ratio=Math.min(1,800/Math.max(width,height));
    const even=n=>Math.max(2,Math.round(n*ratio/2)*2);
    let canvas,stream,recorder,frames,end,watchdog,done=false;
    function finish(result){
      if(done)return;
      done=true;clearInterval(frames);clearTimeout(end);clearTimeout(watchdog);
      signal?.removeEventListener('abort',cancel);
      document.removeEventListener('visibilitychange',onVisibility);
      if(recorder){
        recorder.ondataavailable=recorder.onstop=recorder.onerror=null;
        if(recorder.state!=='inactive')try{recorder.stop()}catch{}
      }
      stream?.getTracks().forEach(t=>t.stop());
      if(canvas)canvas.width=canvas.height=0;
      chunks.length=0;
      resolve(result);
    }
    function cancel(){finish(null)}
    function onVisibility(){if(document.hidden)cancel()}
    try{
      if(document.hidden)return cancel();
      document.addEventListener('visibilitychange',onVisibility);
      canvas=document.createElement('canvas');
      const w=canvas.width=even(width),h=canvas.height=even(height);
      const ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)return cancel();
      stream=canvas.captureStream(fps);
      const track=stream.getVideoTracks()[0];
      if(!track)return cancel();
      signal?.addEventListener('abort',cancel,{once:true});
      for(const mimeType of formats){
        try{
          recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:2000000});
          recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
          recorder.onerror=cancel;
          recorder.onstop=()=>{
            if(!chunks.length||signal?.aborted)return cancel();
            try{
              const type=(chunks[0].type||recorder.mimeType||mimeType).split(';')[0];
              finish(new Blob(chunks,{type}));
            }
            catch{cancel()}
          };
          recorder.start();
          break;
        }catch{recorder=null}
      }
      if(!recorder)return cancel();
      function frame(){
        if(done)return;
        try{
          ctx.save();
          const ok=draw(ctx,w,h);
          ctx.restore();
          if(ok===false||signal?.aborted)return cancel();
          track.requestFrame?.();
        }catch{cancel()}
      }
      frame();
      if(done)return;
      frames=setInterval(frame,1000/fps);
      end=setTimeout(()=>{
        clearInterval(frames);
        try{recorder.stop()}catch{cancel()}
      },2000);
      // A suspended encoder may never deliver its final data or stop event.
      watchdog=setTimeout(cancel,5000);
    }catch{cancel()}
  });
}

// Four JPEG samples per second are replayed at 24 fps. MediaRecorder assigns
// wall-clock timestamps, so merely lowering the capture rate would not speed up playback.
function supportsLapse() {
  return typeof MediaRecorder === 'function' && typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function' &&
    typeof HTMLCanvasElement.prototype.toBlob === 'function' &&
    (!MediaRecorder.isTypeSupported || ['video/mp4', 'video/webm'].some(type => MediaRecorder.isTypeSupported(type)));
}

function createLapse({draw, width, height, onTick, onProgress, onSave, onError, onDone}) {
  const scale = Math.min(1, 720 / Math.max(width, height));
  const w = Math.max(2, Math.round(width * scale / 2) * 2);
  const h = Math.max(2, Math.round(height * scale / 2) * 2);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', {alpha:false});
  const events = new AbortController(), frames = [], chunks = [];
  const started = performance.now(), interval = 1000 / 24;
  const encodingError = '無法製作縮時影片，請再試一次。';
  let mode = 'capture', busy = false, bytes = 0, lastTick = -1, progress = -1;
  let captureTimer, timer, watchdog, stream, recorder, image, src, deadline, began, duration;

  function releaseImage() {
    if (image) {
      image.onload = image.onerror = null;
      image.removeAttribute('src');
      image = null;
    }
    if (src) URL.revokeObjectURL(src);
    src = '';
  }
  function release() {
    clearInterval(captureTimer);
    clearTimeout(timer);
    clearTimeout(watchdog);
    events.abort();
    if (recorder) {
      recorder.ondataavailable = recorder.onerror = recorder.onstop = null;
      if (recorder.state !== 'inactive') try {recorder.stop()} catch {}
      recorder = null;
    }
    stream?.getTracks().forEach(t => t.stop());
    stream = null;
    releaseImage();
    frames.length = chunks.length = 0;
    canvas.width = canvas.height = 0;
  }
  function finish(message) {
    if (mode === 'done') return;
    mode = 'done';
    release();
    try {if (message) onError?.(message)} finally {onDone?.()}
  }
  function dispose() {
    if (mode === 'done') return;
    mode = 'done';
    release();
  }
  function background() {
    if (mode !== 'saving') finish('已離開相機，縮時攝影已取消。');
  }
  function advance(percent) {
    if (percent !== progress) {progress = percent; onProgress?.(percent)}
  }
  function guard() {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => finish(encodingError), 8000);
  }
  async function save() {
    if (mode !== 'flushing') return;
    const type = (chunks[0]?.type || recorder.mimeType || '').split(';')[0].toLowerCase();
    if (!chunks.length || !['video/mp4', 'video/webm'].includes(type)) return finish(encodingError);
    const blob = new Blob(chunks, {type});
    mode = 'saving';
    release();
    advance(100);
    if (mode !== 'saving') return;
    try {
      await onSave(blob, duration, {width:w, height:h});
      finish();
    } catch (e) {
      finish(e?.name === 'QuotaExceededError' ? '儲存空間不足，無法儲存縮時影片。' : '縮時影片儲存失敗。');
    }
  }
  function begin() {
    stream = canvas.captureStream();
    const formats = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm', ''];
    for (const mimeType of formats) {
      try {
        if (mimeType && MediaRecorder.isTypeSupported && !MediaRecorder.isTypeSupported(mimeType)) continue;
        recorder = new MediaRecorder(stream, mimeType ? {mimeType, videoBitsPerSecond:3200000} : {});
        recorder.ondataavailable = e => {if (e.data?.size) chunks.push(e.data)};
        recorder.onerror = () => finish(encodingError);
        recorder.onstop = () => mode === 'flushing' ? save() : finish(encodingError);
        recorder.start();
        deadline = began = performance.now();
        return true;
      } catch {
        if (recorder) recorder.ondataavailable = recorder.onerror = recorder.onstop = null;
        recorder = null;
      }
    }
    return false;
  }
  function flush() {
    if (mode !== 'encoding') return;
    if (document.hidden) return background();
    mode = 'flushing';
    duration = (performance.now() - began) / 1000;
    guard();
    try {recorder.stop()} catch {finish(encodingError)}
  }
  // Decode one frame ahead. The previous JPEG and its URL can be dropped
  // as soon as that frame has been painted to the output canvas.
  function prepare(i) {
    if (mode !== 'encoding') return;
    guard();
    try {
      image = new Image();
      image.onerror = () => finish(encodingError);
      image.onload = () => {
        timer = setTimeout(() => {
          if (mode !== 'encoding') return;
          if (document.hidden) return background();
          try {
            ctx.drawImage(image, 0, 0);
            if (!i) {
              if (!begin()) return finish(encodingError);
              ctx.drawImage(image, 0, 0);
            }
          } catch {finish(encodingError); return}
          releaseImage();
          frames[i] = null;
          advance(Math.floor(99 * (i + 1) / frames.length));
          if (mode !== 'encoding') return;
          deadline = Math.max(deadline + interval, performance.now() + interval / 2);
          if (i + 1 < frames.length) prepare(i + 1);
          else timer = setTimeout(flush, Math.max(0, deadline - performance.now()));
        }, i ? Math.max(0, deadline - performance.now()) : 0);
      };
      src = URL.createObjectURL(frames[i]);
      image.src = src;
    } catch {finish(encodingError)}
  }
  function encode() {
    if (frames.length < 4) return finish('請拍攝至少一秒，再結束縮時攝影。');
    prepare(0);
  }
  function stop() {
    if (mode !== 'capture') return;
    clearInterval(captureTimer);
    mode = 'encoding';
    advance(0);
    if (!busy && mode === 'encoding') encode();
  }
  function sample() {
    if (mode !== 'capture') return;
    if (document.hidden) return background();
    const elapsed = Math.floor((performance.now() - started) / 1000);
    if (elapsed !== lastTick) {lastTick = elapsed; onTick?.(elapsed)}
    if (elapsed >= 120 || frames.length >= 480) return stop();
    if (busy || mode !== 'capture') return;
    busy = true;
    guard();
    try {
      ctx.save();
      try {draw(ctx, w, h)} finally {ctx.restore()}
      canvas.toBlob(blob => {
        if (mode === 'done') return;
        clearTimeout(watchdog);
        busy = false;
        if (!blob?.size) return finish(encodingError);
        frames.push(blob);
        bytes += blob.size;
        if (mode === 'encoding') encode();
        else if (bytes >= 24 * 1024 * 1024) stop();
      }, 'image/jpeg', .86);
    } catch {finish('無法讀取目前的相機畫面。')}
  }
  window.addEventListener('pagehide', background, {signal:events.signal});
  document.addEventListener('visibilitychange', () => {if (document.hidden) background()}, {signal:events.signal});
  queueMicrotask(() => {
    if (mode !== 'capture') return;
    if (!ctx || !supportsLapse()) return finish('此瀏覽器目前不支援縮時攝影。');
    captureTimer = setInterval(sample, 250);
    sample();
  });
  return {stop, dispose};
}

// Manual, left-to-right panorama. Nothing reads the live view between shutter presses.
function createPano({host,draw,width,height,icon,onSave,onCancel,notify=()=>{},onCount=()=>{}}){
  const limit=8,shift=.66;
  // Even the widest eight-frame result fits below 12 MP and 8192 pixels.
  const ratio=Math.min(1,1152/width,1536/height);
  const w=Math.round(width*ratio),h=Math.round(height*ratio);
  const frames=[];
  let busy=false,saving=false,disposed=false;
  const canvas=(width,height)=>{
    const node=document.createElement('canvas');
    node.width=width;node.height=height;
    return node;
  };
  const clear=node=>{if(node)node.width=node.height=1};
  const read=(node,alpha=false)=>{
    const ctx=node.getContext('2d',{alpha});
    if(!ctx)throw Error('無法建立全景畫布');
    return ctx;
  };
  const button=(key,label,symbol,text='')=>'<button type="button" data-pano="'+key+'" aria-label="'+label+'">'+icon(symbol,19)+text+'</button>';
  host.innerHTML='<canvas class="pn-ghost" aria-hidden="true"></canvas><div class="pn-boundary"></div>'+
    '<div class="pn-head">'+button('cancel','取消全景拍攝','close')+
    '<span class="pn-count" role="status"></span>'+button('finish','完成並儲存全景','check','完成')+'</div>'+
    '<div class="pn-horizon" aria-hidden="true"><span>'+icon('forward',34)+'</span></div>'+
    '<div class="pn-hint" aria-live="polite"></div>'+
    '<div class="pn-bottom">'+button('undo','復原上一張','undo')+
    '<div class="pn-film"><canvas aria-label="全景預覽"></canvas></div></div>';
  const get=s=>host.querySelector(s);
  const ghost=get('.pn-ghost'),film=get('.pn-film canvas');
  const undo=get('[data-pano="undo"]'),finishButton=get('[data-pano="finish"]'),cancel=get('[data-pano="cancel"]');
  const hint=get('.pn-hint'),count=get('.pn-count');

  // A grayscale pyramid keeps the broad motion search small. Only the previous
  // frame is cached, and only a narrow neighbourhood is examined at full size.
  function pyramid(image){
    const rgba=read(image).getImageData(0,0,w,h).data;
    let gray=new Uint8Array(w*h),a=w,b=h;
    for(let i=0,p=0;i<gray.length;i++,p+=4)gray[i]=(77*rgba[p]+150*rgba[p+1]+29*rgba[p+2])>>8;
    const levels=[{gray,a,b}];
    while(a>144&&b>72){
      const nw=a>>1,nh=b>>1,next=new Uint8Array(nw*nh);
      for(let j=0;j<nh;j++){
        for(let i=0,p=j*2*a;i<nw;i++,p+=2)next[j*nw+i]=(gray[p]+gray[p+1]+gray[p+a]+gray[p+a+1]+2)>>2;
      }
      gray=next;a=nw;b=nh;
      levels.push({gray,a,b});
    }
    return levels;
  }
  // Combine zero-mean intensity correlation with local edge correlation.
  // This tolerates modest auto-exposure drift without confusing uniform skies
  // or shadow gradients with strong alignment evidence.
  function similarity(prev,next,dx,dy,coarse){
    const {a,b,gray:A}=prev,B=next.gray;
    const x0=2,x1=a-dx-2,y0=2+Math.max(0,-dy),y1=b-2-Math.max(0,dy);
    const sx=Math.max(1,Math.floor((x1-x0)/(coarse?16:32))),sy=Math.max(1,Math.floor((y1-y0)/(coarse?20:34)));
    let n=0,u=0,v=0,uu=0,vv=0,uv=0,aa=0,bb=0,ab=0;
    for(let y=y0;y<y1;y+=sy){
      for(let x=x0;x<x1;x+=sx){
        const i=(y+dy)*a+x+dx,j=y*a+x;
        const p=A[i],q=B[j];
        const ea=4*p-A[i-2]-A[i+2]-A[i-2*a]-A[i+2*a];
        const eb=4*q-B[j-2]-B[j+2]-B[j-2*a]-B[j+2*a];
        n++;u+=p;v+=q;uu+=p*p;vv+=q*q;uv+=p*q;
        aa+=ea*ea;bb+=eb*eb;ab+=ea*eb;
      }
    }
    if(n<40||aa<n*16||bb<n*16)return -1;
    const variance=(uu-u*u/n)*(vv-v*v/n);
    if(variance<n*n*16)return -1;
    return .5*(uv-u*v/n)/Math.sqrt(variance)+.5*ab/Math.sqrt(aa*bb);
  }
  function register(previous,next){
    const prior=previous.levels||pyramid(previous.image);
    const fallback={dx:Math.round(w*shift),dy:0,uncertain:true};
    let dx=0,dy=0;
    for(let k=prior.length-1;k>=0;k--){
      const {a,b}=prior[k],coarse=k===prior.length-1;
      const minX=Math.round(a*.12),maxX=Math.round(a*.86),maxY=Math.round(b*.12);
      const x0=coarse?minX:Math.max(minX,dx*2-3),x1=coarse?maxX:Math.min(maxX,dx*2+3);
      const y0=coarse?-maxY:Math.max(-maxY,dy*2-3),y1=coarse?maxY:Math.min(maxY,dy*2+3);
      if(coarse&&similarity(prior[k],next[k],0,0,true)>.985)return fallback;
      let best=-Infinity;
      for(let ty=y0;ty<=y1;ty++){
        for(let tx=x0;tx<=x1;tx++){
          const rank=similarity(prior[k],next[k],tx,ty,coarse)-.06*Math.abs(tx/a-shift)-.14*Math.abs(ty/b);
          if(rank>best){dx=tx;dy=ty;best=rank}
        }
      }
      if(best<(coarse?.32:.24))return fallback;
    }
    return {dx,dy,uncertain:false};
  }
  // Trim to the common vertical field of view. Feather only the overlapping
  // portion of each pair, leaving non-overlapping pixels at full opacity.
  function compose(target,mini){
    const top=Math.max(...frames.map(f=>f.y)),bottom=h+Math.min(...frames.map(f=>f.y));
    const span=frames[frames.length-1].x+w;
    const s=mini?Math.min(1,960/span,168/(bottom-top)):1;
    target.width=Math.round(span*s);target.height=Math.round((bottom-top)*s);
    const ctx=read(target),layer=canvas(Math.ceil(w*s),Math.ceil(h*s)),mix=read(layer,true);
    try{
      for(let i=0;i<frames.length;i++){
        const f=frames[i],left=Math.round(f.x*s),off=Math.round((f.y-top)*s);
        const width=Math.round((f.x+w)*s)-left;
        if(!i){ctx.drawImage(f.image,left,off,width,layer.height);continue}
        mix.clearRect(0,0,layer.width,layer.height);
        mix.drawImage(f.image,0,0,width,layer.height);
        const overlap=(frames[i-1].x+w-f.x)*s;
        const radius=Math.min(overlap*.32,layer.width*.08),mid=overlap/2;
        const mask=mix.createLinearGradient(mid-radius,0,mid+radius,0);
        mask.addColorStop(0,'rgba(0,0,0,0)');mask.addColorStop(1,'#000');
        mix.globalCompositeOperation='destination-in';mix.fillStyle=mask;
        mix.fillRect(0,0,width,layer.height);
        mix.globalCompositeOperation='source-over';
        ctx.drawImage(layer,left,off);
      }
    }finally{clear(layer)}
  }
  function controls(){
    const n=frames.length;
    undo.disabled=busy||!n;finishButton.disabled=busy||n<2;cancel.disabled=saving;
    count.textContent='全景　'+n+' / '+limit;
    hint.textContent=saving?'正在儲存全景照片…':n===limit?'已拍攝 8 張，輕點「完成」儲存':
      n?'向右移動，對齊左側重影後按快門':'保持水平，按快門拍攝第一張';
  }
  function refresh(){
    const n=frames.length,last=frames[n-1];
    host.classList.toggle('pn-started',n>0);
    host.classList.toggle('pn-full',n===limit);
    if(last){
      const strip=Math.round(w*(1-shift));
      ghost.width=Math.min(320,strip);ghost.height=Math.round(ghost.width*h/strip);
      read(ghost).drawImage(last.image,w-strip,0,strip,h,0,0,ghost.width,ghost.height);
      compose(film,true);
    }else{clear(ghost);clear(film)}
    controls();onCount(n);
  }
  async function capture(){
    if(disposed||busy)return false;
    if(frames.length>=limit){notify('最多拍攝 8 張，請輕點「完成」');return false}
    busy=true;controls();
    const image=canvas(w,h);
    let accepted=false;
    try{
      const result=draw(read(image),w,h);
      const ready=result?.then?await result:result;
      if(disposed)return false;
      if(ready===false){notify('相機準備中，請稍後再試');return false}
      const previous=frames[frames.length-1],levels=pyramid(image);
      const {dx,dy,uncertain}=previous?register(previous,levels):{dx:0,dy:0};
      const x=(previous?.x||0)+dx,y=(previous?.y||0)+dy;
      const offsets=[y,...frames.map(f=>f.y)];
      if(Math.max(...offsets)-Math.min(...offsets)>h*.45){
        notify('上下偏移過多，請保持水平再拍一次');return false;
      }
      if(previous)previous.levels=null;
      frames.push({image,x,y,levels});
      try{refresh()}catch(error){frames.pop();throw error}
      accepted=true;
      if(uncertain)notify('接縫不明顯，請查看預覽或復原重拍');
      return true;
    }catch(_){
      if(!disposed)notify('無法拍攝這一張，請再試一次');
      return false;
    }finally{
      if(!accepted)clear(image);
      busy=false;if(!disposed)controls();
    }
  }
  async function finish(){
    if(disposed||busy)return false;
    if(frames.length<2){notify('拍攝至少兩張照片才能完成全景');return false}
    busy=true;saving=true;controls();
    const output=canvas(1,1);
    try{
      compose(output,false);
      const blob=await new Promise(resolve=>output.toBlob(resolve,'image/jpeg',.94));
      if(disposed)return false;
      if(!blob)throw Error('全景編碼失敗');
      clear(output);
      await onSave(blob);
      destroy();
      return true;
    }catch(_){
      if(!disposed)notify('全景儲存失敗，可重試或復原上一張');
      return false;
    }finally{
      clear(output);busy=false;saving=false;if(!disposed)controls();
    }
  }
  function click(e){
    const button=e.target.closest('[data-pano]');
    if(!button||button.disabled||disposed)return;
    e.preventDefault();e.stopPropagation();
    if(button===cancel){destroy();onCancel()}
    else if(button===finishButton)finish();
    else if(button===undo&&frames.length&&!busy){
      clear(frames.pop().image);
      refresh();
    }
  }
  function destroy(){
    if(disposed)return;
    disposed=true;
    host.removeEventListener('click',click);
    frames.forEach(f=>clear(f.image));frames.length=0;
    clear(ghost);clear(film);
    host.classList.remove('pn-started','pn-full');
    host.replaceChildren();
  }
  host.addEventListener('click',click);
  controls();
  return {capture,finish,destroy};
}

const paths={
 flip:'<path d="M3.1 14a9.25 8.4 0 0 1 15.7-8l2.4 2m-5.1.1h5.2V3M21 10.2a9.25 8.4 0 0 1-15.7 7.9l-2.4-2m5.1-.1H2.7v5.1" stroke-width="2.1"/>',
 flash:'<path d="M13 1.7 4 13h6.8l-1.1 9.4L20 9.7h-7.8Z" fill="currentColor" stroke-width="1.2"/>',
 live:'<circle cx="12" cy="12" r="10.3" stroke-dasharray=".3 2.65" stroke-width="1.85"/><circle cx="12" cy="12" r="7.3"/><circle cx="12" cy="12" r="3.8"/>',
 more:[6,12,18].map(x=>[9,15].map(y=>'<circle stroke="none" fill="currentColor" cx="'+x+'" cy="'+y+'" r="1.94"/>').join('')).join(''),
 depth:'<path d="M17 5c-2.1-1.1-4-.3-4.7 2.6L9.7 17c-.6 2.3-2 3.1-4.2 2M8 10.5h8"/><path d="M14 15.1h5.8v4.7H14z" opacity="0"/>',
 exposure:'<rect x="2" y="2" width="20" height="20" rx="4"/><path d="m4 20 16-16M5 8h6M8 5v6m5 5h6"/>',
 grid:'<rect x="2" y="2" width="20" height="20" rx="3"/><path d="M8.6 2v20m6.8-20v20M2 8.6h20M2 15.4h20"/>',
 aspect:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M5 11V7h5m9 6v4h-5"/>',
 timer:'<circle cx="12" cy="13" r="8.8"/><path d="M12 13l4.4-4.4M12 1v3m-2-3h4M5 6 3.7 4.7"/><circle cx="12" cy="13" r=".6"/>',
 styles:'<path d="M4 4h16v16H4z" stroke-linejoin="round"/><path d="M4 4v16L20 4Z" fill="currentColor"/><path d="M11 20l9-9"/>',
 lock:'<rect x="5.4" y="10" width="13.2" height="11.5" rx="2.6" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke-width="2.3"/>',
 mirror:'<path d="M12 2v20M8.5 5v14H2L8.5 5Z" fill="currentColor"/><path d="M15.5 5v14H22L15.5 5Z"/>',
 mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/>',
 pause:'<rect x="5" y="4" width="5" height="16" rx="1.5" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.5" fill="currentColor"/>',
 resume:'<path d="M6 4v16l14-8z" fill="currentColor"/>',
 photo:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="7.5" fill="currentColor"/>',
 back:'<path d="m15 4-8 8 8 8" stroke-width="2.4"/>',forward:'<path d="m8 4 8 8-8 8" stroke-width="2.4"/>',
 close:'<path d="M5 5l14 14M5 19 19 5" stroke-width="2.2"/>',check:'<path d="m4 12 5 5L20 6" stroke-width="2.25"/>',
 undo:'<path d="M7 3 3 7l4 4M3 7h11a7 7 0 1 1-5.8 11"/>',
 reset:'<path d="M4 10a8.4 8.4 0 1 0 1.7-3M4.5 2.4v6H10"/>',
 empty:'<rect x="2" y="3" width="20" height="18" rx="4"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-4 3 3 5-6 6 7"/>',
 sun:'<circle cx="12" cy="12" r="4.9" fill="currentColor"/>'+Array.from({length:8},(_,i)=>'<path d="M12 1v3" transform="rotate('+45*i+' 12 12)"/>').join('')
};
function icon(name,size=22,off=false){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">'+paths[name]+(off?'<path d="M2 2 22 22" stroke="#151515" stroke-width="4"/><path d="M2 2 22 22" stroke-width="2"/>':'')+'</svg>';
}


// All output modes and the viewfinder use the same centre crop. The front
// viewfinder acts as a mirror, saved media follows the separate mirror option.
function makeRenderer(video,screen,s){
  const blur=document.createElement('canvas'),layer=document.createElement('canvas');
  const context=screen.getContext('2d',{alpha:false,willReadFrequently:true});
  let frame=0,last=0;
  function crop(ratio){
    const w=video.videoWidth,h=video.videoHeight;
    const sw=Math.min(w,h*ratio)/s.scale,sh=sw/ratio;
    return [(w-sw)/2,(h-sh)/2,sw,sh];
  }
  function dimensions(ratio,limit=4096){
    const [, ,w,h]=crop(ratio);
    const k=Math.min(s.scale,limit/Math.max(w,h));
    return {width:Math.max(2,2*Math.round(w*k/2)),height:Math.max(2,2*Math.round(h*k/2))};
  }
  function point(x,y){
    const [a,b,w,h]=crop(s.ratio);
    return [(a+w*(s.front?1-x:x))/video.videoWidth,(b+h*y)/video.videoHeight];
  }
  function color(ctx,w,h){
    if(!(s.ev||s.color||s.tone||s.warmth))return;
    const gain=2**s.ev,contrast=1+s.tone*.004,sat=1+s.color*.009;
    const warm=s.warmth*.33,avg=(1-contrast)*120;
    // Canvas filters are missing on some Safari versions. Process small bands
    // to keep the peak memory use low and the saved result consistent.
    for(let top=0;top<h;top+=256){
      const image=ctx.getImageData(0,top,w,Math.min(256,h-top)),pixels=image.data;
      for(let i=0;i<pixels.length;i+=4){
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2],l=(r*.2126+g*.7152+b*.0722)*(1-sat);
        pixels[i]=((r*sat+l)*contrast+avg+warm)*gain;
        pixels[i+1]=((g*sat+l)*contrast+avg)*gain;
        pixels[i+2]=((b*sat+l)*contrast+avg-warm)*gain;
      }
      ctx.putImageData(image,0,top);
    }
  }
  function depth(ctx,w,h,mirrored){
    // Manual radial depth effect. A small, smoothed background is blended
    // with the original around the point selected in the viewfinder.
    const scale=Math.round(20+s.aperture*4);
    if(blur.width!==scale){blur.width=scale;blur.height=Math.round(scale*h/w)}
    const bc=blur.getContext('2d');bc.imageSmoothingQuality='high';
    bc.drawImage(ctx.canvas,0,0,blur.width,blur.height);
    const lw=Math.min(420,w),lh=Math.round(lw*h/w);
    if(layer.width!==lw||layer.height!==lh){layer.width=lw;layer.height=lh}
    const lc=layer.getContext('2d');lc.globalCompositeOperation='source-over';
    lc.drawImage(blur,0,0,lw,lh);
    lc.save();lc.globalCompositeOperation='destination-in';
    lc.translate(lw*(s.front&&!mirrored?1-s.fx:s.fx),lh*s.fy);lc.scale(1,1.34);
    const r=lw*(.13+.016*s.aperture);
    const grad=lc.createRadialGradient(0,0,r,0,0,r+lw*.21);
    grad.addColorStop(0,'#0000');grad.addColorStop(1,'rgba(0,0,0,'+Math.max(0,1-s.aperture/17)+')');
    lc.fillStyle=grad;lc.fillRect(-lw,-lh,lw*2,lh*2);lc.restore();
    ctx.drawImage(layer,0,0,w,h);
  }
  function draw(ctx,w,h,preview=false){
    if(video.readyState<2||!video.videoWidth)return false;
    const mirrored=s.front&&(preview||s.mirror);
    ctx.save();
    if(mirrored){ctx.translate(w,0);ctx.scale(-1,1)}
    ctx.drawImage(video,...crop(w/h),0,0,w,h);
    ctx.restore();color(ctx,w,h);
    if(s.mode==='portrait')depth(ctx,w,h,mirrored);
    return true;
  }
  function preview(t){
    if(t-last>47){
      const {width,height}=dimensions(s.ratio,720);
      if(screen.width!==width||screen.height!==height){screen.width=width;screen.height=height}
      if(draw(context,width,height,true))screen.hidden=false;
      last=t;
    }
    frame=requestAnimationFrame(preview);
  }
  function sync(){
    video.style.transform='scale('+(s.front?-s.scale:s.scale)+','+s.scale+')';
    if(s.ready&&(s.mode==='portrait'||s.ev||s.tone||s.warmth||s.color)){
      if(!frame)frame=requestAnimationFrame(preview);
    }else{screen.hidden=true;cancelAnimationFrame(frame);frame=0}
  }
  function destroy(){cancelAnimationFrame(frame);blur.width=layer.width=screen.width=0}
  return {draw,dimensions,sync,point,destroy};
}

function mount(api){
  const win=api.appWindow;
  const events=new AbortController(),ids=api.locked?new Set():null;
  const listen=(el,name,fn,options={})=>el.addEventListener(name,fn,{...options,signal:events.signal});
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const haptic=()=>api.haptic?.(7);
  const b=(name,title,inner='',id='',cls='')=>'<button type="button" aria-label="'+title+'" class="'+cls+'" data-cm="'+name+'" data-id="'+id+'">'+(inner||title)+'</button>';
  const circle=(name,title,glyph,cls='')=>b(name,title,icon(glyph,24),'','cm-glass '+cls);
  const names={lapse:'縮時攝影',video:'錄影',photo:'拍照',portrait:'人像',pano:'全景'};
  const modes=Object.keys(names).filter(k=>k!=='lapse'||supportsLapse());
  const ratios={'4:3':3/4,'16:9':9/16,'1:1':1};
  const storeKey=api.scope+':camera';
  let prefs={};try{prefs=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
  const s={mode:'photo',ratio:3/4,aspect:'4:3',ready:false,front:false,zoom:1,scale:1,ev:0,tone:0,color:0,warmth:0,
    fx:.5,fy:.46,aperture:4.5,mirror:!!prefs.mirror,grid:!!prefs.grid,audio:prefs.audio!==false,
    timer:0,flash:false,motion:false,quality:'HD',fps:30};
  function remember(){try{localStorage.setItem(storeKey,JSON.stringify({mirror:s.mirror,grid:s.grid,audio:s.audio}))}catch{}}
  win.innerHTML='<div class="app-status-spacer"></div><main class="cm-root" aria-label="相機">'+
    '<div class="cm-body"><div class="cm-finder"><video class="cm-feed" playsinline autoplay muted disablepictureinpicture></video>'+
    '<canvas class="cm-render" hidden></canvas><div class="cm-grid" hidden></div><div class="cm-flare"></div>'+
    '<div class="cm-focus" hidden><i></i><em>'+icon('sun',17)+'</em></div><div class="cm-count" hidden></div>'+
    '<div class="cm-wait" role="status"><span>正在開啟相機…</span><div hidden>'+b('retry','再試一次')+b('native','使用手機相機')+'</div></div>'+
    '<div class="cm-pano" hidden></div></div>'+
    '<div class="cm-top">'+b('flash','閃光燈')+b('motion','動態照片')+b('quality','錄影設定')+b('mic','麥克風')+'<time hidden>00:00:00</time></div>'+
    (api.locked?circle('exit','返回鎖定畫面','close','cm-exit'):'')+
    '<div class="cm-badges"></div><div class="cm-zoom"></div><div class="cm-scale" hidden></div>'+
    '<div class="cm-actions">'+circle('depth','景深控制','depth')+circle('pause','暫停錄影','pause')+
    b('shutter','拍照','<i></i>')+circle('controls','相機控制項','more')+circle('still','拍攝照片','photo')+
    circle('secure','鎖定快錄','lock')+'</div>'+
    '<div class="cm-bottom">'+circle('thumb','查看最近項目','empty')+'<div class="cm-rail">'+
    modes.map(k=>b('mode',names[k],'',k)).join('')+'</div>'+circle('flip','切換鏡頭','flip')+'</div>'+
    '<div class="cm-panel" hidden></div><div class="cm-tip" role="status" hidden></div>'+
    '<input type="file" accept="image/*" capture="environment" hidden><div class="cm-screen-flash" hidden></div></div></main><div class="app-homebar"></div>';
  const root=win.querySelector('.cm-root'),q=k=>root.querySelector(k),ctrl=k=>q('[data-cm="'+k+'"]');
  const body=q('.cm-body'),video=q('.cm-feed'),finder=q('.cm-finder'),thumb=ctrl('thumb'),shutter=ctrl('shutter');
  const panel=q('.cm-panel'),tip=q('.cm-tip'),zoomRow=q('.cm-zoom'),dial=q('.cm-scale'),badges=q('.cm-badges'),focus=q('.cm-focus'),rail=q('.cm-rail');
  const input=q('input[type=file]'),waitView=q('.cm-wait'),count=q('.cm-count'),clock=q('time'),flashScreen=q('.cm-screen-flash');
  const renderer=makeRenderer(video,q('.cm-render'),s);
  let dead=false,review=null,suspended=false,setting='',side='environment',streamState='',thumbURL='',thumbSeq=0;
  let recState='idle',recInfo={},quick=false,burst=null,timer=null,motion=null,lapse=null,pano=null,writing=0,shooting=false;
  let tipTimeout,focusTimeout,scaleTimeout,gesture=0,shutterHold=null,lockedFocus=false,zoomId=0,epoch=0;
  const stateVideo=()=>s.mode==='video'||s.mode==='lapse';
  const recording=()=>recState!=='idle'||!!lapse;
  const busy=()=>recording()||!!(timer||motion||burst||pano||shooting);
  const lens=createLens({video,onState:lensChanged,onNotice:notify});
  const recorder=createRecorder({onState:recordChanged,onTick:tick,onError:notify,onSave:async(blob,duration,extra)=>{
    await save(blob,{duration,width:extra.width,height:extra.height},'相機影片');
    if(extra.limit)notify('影片已達單段上限，已儲存');
  }});
  function notify(text,ms=2300){
    if(dead||!text)return;
    clearTimeout(tipTimeout);tip.textContent=text;tip.hidden=false;
    tipTimeout=setTimeout(()=>tip.hidden=true,ms);
  }
  function feedback(err){notify(err?.name==='QuotaExceededError'?'儲存空間不足，無法儲存':'儲存失敗，請檢查可用空間後再試')}
  const active=()=>!dead&&!suspended&&!document.hidden&&!review;
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;
    if(!W||!H)return;
    const wide=W>H*1.3,compact=H<635;
    const size=Math.max(56,Math.min(84,W*.201,H*.121));
    const foot=wide?40:clamp(W*.12,42,52);
    const low=foot/2+1,center=low+clamp((H+48)*.111,size*.5+foot*.5+10,105);
    const movie=stateVideo()||s.ratio===9/16;
    const gap=movie?low+foot*.5+14:center+size*.5+(compact?8:17);
    const width=Math.min(W,(H-(movie?low+foot/2+3:Math.min(gap,center)+36))*s.ratio);
    const height=width/s.ratio;
    const top=movie?Math.max(0,(H-height-gap)/2):Math.max(Math.min(43,H-height),Math.floor((H-height-gap+Math.min(H*.085,65))/2));
    const tray=Math.min(H*.46,Math.max(184,Math.min(260,W*.59)));
    const shift=setting?Math.max(0,tray+size*.5+16-center):0;
    const p=(k,v)=>root.style.setProperty('--cm-'+k,Math.round(v)+'px');
    p('w',width);p('h',height);p('top',top);p('foot',foot);p('low',low);p('size',size);p('shutter',center+shift);p('tray',tray);
    p('zoom',Math.max(center+shift+size/2+32,H-top-height+Math.min(36,W*.09)));
    p('edge',clamp(W*.142,41,65));p('topbtn',clamp(top/2,22,26));
    root.classList.toggle('cm-wide',wide);
    if(wide){
      const available=Math.max(100,W-170);
      const width=Math.min(available,H*s.ratio),height=width/s.ratio;
      p('w',width);p('h',height);p('top',(H-height)/2);p('zoom',28);
    }
  }
  const resize=new ResizeObserver(layout);resize.observe(root);
  function attr(el,label){el.setAttribute('aria-label',label)}
  function pressed(el,y){el.setAttribute('aria-pressed',String(!!y));el.classList.toggle('cm-on',!!y)}
  function lensChanged(state,info){
    if(dead)return;
    streamState=state;s.ready=state==='ready';renderer.sync();
    waitView.hidden=s.ready||state==='stopped';
    if(state==='lost'){recorder.stop();cancelSequence();closePanel();hideDial();focus.hidden=true;notify('相機已中斷')}
    if(s.ready){
      if(info.side!==side)notify('這台裝置未提供另一個鏡頭');
      side=info.side;s.front=side==='user';s.zoom=info.zoom||1;s.scale=1;
      if(!s.front&&!info.torch)s.flash=false;
      renderer.sync();
    }else if(!waitView.hidden){
      waitView.querySelector('span').textContent=state==='loading'?'正在開啟相機…':state==='denied'?'相機權限未開啟':'無法開啟即時取景';
      waitView.querySelector('div').hidden=state==='loading';
    }
    ui();
  }
  function open(){
    if(!active())return;
    lockedFocus=false;s.zoom=1;s.scale=1;s.front=side==='user';s.flash=false;
    input.setAttribute('capture',side);lens.open(side);
  }
  function tick(seconds){
    clock.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,Math.floor(seconds)%60].map(v=>String(v).padStart(2,'0')).join(':');
  }
  function recordChanged(state,info){
    recState=state;recInfo=info;
    if(dead)return;
    if(state==='starting')clock.textContent='準備中';
    if(state==='saving')clock.textContent='儲存中';
    if(state==='recording'){
      if(info.mic==='denied'||info.mic==='unavailable')notify('無法使用麥克風，正在無聲錄影');
      if(info.direct)notify('此瀏覽器會錄製原始鏡頭畫面');
    }
    if(state==='idle'){quick=false;recInfo={};tick(0)}
    ui();
  }
  function ui(){
    if(dead)return;
    const movie=stateVideo(),record=recording(),ready=s.ready,disabled=busy(),isVideo=s.mode==='video';
    root.dataset.mode=s.mode;root.dataset.rec=recState;
    root.classList.toggle('cm-running',record);root.classList.toggle('cm-tray',!!setting);
    root.classList.toggle('cm-bursting',!!burst);
    root.classList.toggle('cm-movie',movie);root.classList.toggle('cm-shooting',!!motion);
    for(const el of [thumb,ctrl('flip'),rail])el.hidden=!!(record||timer||burst||setting||pano);
    ctrl('flip').disabled=streamState==='loading'||disabled;
    ctrl('depth').hidden=disabled||!!setting||movie||s.mode==='pano'||!ready;
    ctrl('controls').hidden=disabled||!ready;
    ctrl('controls').innerHTML=icon(setting?'close':'more',24);
    ctrl('pause').hidden=!['recording','paused'].includes(recState)||quick;
    ctrl('pause').innerHTML=icon(recState==='paused'?'resume':'pause',18);
    attr(ctrl('pause'),recState==='paused'?'繼續錄影':'暫停錄影');
    ctrl('still').hidden=recState!=='recording'||quick;
    ctrl('secure').hidden=!quick||!record;
    clock.hidden=!record;clock.classList.toggle('cm-paused',recState==='paused');
    ctrl('flash').hidden=disabled||!ready||s.mode==='pano'||s.mode==='lapse'||(movie&&!lens.info.torch);
    ctrl('flash').innerHTML=icon('flash',22,!s.flash);pressed(ctrl('flash'),s.flash);
    attr(ctrl('flash'),s.front?'螢幕補光':'閃光燈');
    ctrl('motion').hidden=disabled||!ready||s.mode!=='photo'||!supportsMotion();
    ctrl('motion').innerHTML=icon('live',22,!s.motion);pressed(ctrl('motion'),s.motion);
    ctrl('quality').hidden=disabled||!ready||!isVideo;
    ctrl('quality').innerHTML='<b>'+s.quality+'</b><b>'+s.fps+'</b>';
    ctrl('mic').hidden=(!isVideo||disabled||!ready)&&!(record&&recInfo.muted&&!lapse);
    ctrl('mic').disabled=record;ctrl('mic').innerHTML=icon('mic',20,record?true:!s.audio);
    shutter.disabled=streamState==='loading'||recState==='saving'||!!motion||(!record&&!burst&&shooting);
    attr(shutter,timer?'取消倒數':record?'停止錄影':movie?'開始錄影':s.mode==='pano'?'拍攝全景片段':'拍照');
    input.accept=movie?'video/*':'image/*';input.setAttribute('capture',side);
    ctrl('native').textContent=movie?'使用手機錄影':'使用手機相機';
    rail.querySelectorAll('button').forEach((el,i)=>{
      const diff=i-modes.indexOf(s.mode);
      el.style.setProperty('--n',diff);el.hidden=Math.abs(diff)>1;pressed(el,!diff);
    });
    pressed(ctrl('depth'),s.mode==='portrait');
    zoomRow.hidden=!ready||!!setting||!!timer||!!burst||!!pano||s.mode==='pano'||!!recInfo.direct;
    panel.hidden=!setting;q('.cm-grid').hidden=!s.grid||!ready;
    setBadges();zoomButtons();layout();
  }
  function setBadges(){
    const tag=text=>'<span>'+text+'</span>';
    badges.innerHTML=(api.locked?tag(icon('lock',14)):'')+(lockedFocus?tag('AE/AF 鎖定'):'')+
      (motion?tag('動態  ●'):burst?tag('連拍 '+burst.n):s.mode==='pano'&&!pano?tag('向右移動，逐張按快門'):s.mode==='portrait'?tag('手動景深  ƒ'+s.aperture):'')+
      (s.timer&&!recording()&&!stateVideo()?tag(s.timer+' 秒'):'')+(s.ev?tag('EV '+(s.ev>0?'+':'')+s.ev.toFixed(1)):'');
    badges.hidden=!badges.childElementCount||!!pano||!s.ready;
  }
  function zoomButtons(){
    const min=lowZoom(),stops=[...(min<.96?[min]:[]),1,2,...(s.front?[]:[4,8])];
    const i=stops.reduce((best,n,k)=>Math.abs(n-s.zoom)<Math.abs(stops[best]-s.zoom)?k:best,0);
    zoomRow.innerHTML=stops.map((n,k)=>{
      const label=(k===i?+s.zoom.toFixed(1):n)+'';
      return b('zoom',label+' 倍',label.replace(/^0\./,'.')+(k===i?'×':''),String(n),k===i?'cm-chosen':'')
    }).join('');
    zoomRow.style.setProperty('--cm-offset',((stops.length-1)/2-i));
  }
  function lowZoom(){return Math.max(.1,Math.min(1,lens.info.minZoom||1))}
  function zoom(value){
    if(!s.ready||pano||recInfo.direct)return;
    const request=++zoomId;
    s.zoom=clamp(value,lowZoom(),s.front?4:10);
    s.scale=Math.max(1,s.zoom/lens.info.zoom);
    renderer.sync();zoomButtons();
    lens.zoom(s.zoom).then(real=>{
      if(request!==zoomId||!active()||!s.ready)return;
      s.zoom=Math.max(real,s.zoom);s.scale=Math.max(1,s.zoom/real);renderer.sync();zoomButtons();
    });
  }
  function zoomDial(){
    clearTimeout(scaleTimeout);
    dial.hidden=false;zoomRow.hidden=true;
    dial.innerHTML='<output>'+Number(s.zoom.toFixed(1))+'×</output><input type="range" min="'+lowZoom()+'" max="'+(s.front?4:10)+'" step=".1" value="'+s.zoom+'" aria-label="變焦">';
    const slider=dial.querySelector('input');slider.oninput=()=>{zoom(+slider.value);dial.querySelector('output').textContent=Number(s.zoom.toFixed(1))+'×';hideDial(1800)};
    hideDial(2600);
  }
  function hideDial(delay=0){
    clearTimeout(scaleTimeout);
    if(delay)scaleTimeout=setTimeout(()=>hideDial(),delay);
    else if(!dial.hidden){dial.hidden=true;ui()}
  }
  function setMode(k){
    if(busy()||!modes.includes(k))return;
    if(k===s.mode){closePanel();return}
    if(s.flash)lens.torch(false);
    s.mode=k;s.flash=false;lockedFocus=false;focus.hidden=true;setting='';s.ev=0;
    s.ratio=stateVideo()?9/16:k==='photo'?ratios[s.aspect]:.75;
    s.fx=.5;s.fy=.46;
    if(k==='pano'){s.zoom=s.scale=1;lens.zoom(1)}
    hideDial();haptic();renderer.sync();ui();
    if(s.ready&&!matchMedia('(prefers-reduced-motion: reduce)').matches)finder.animate([{opacity:.45},{opacity:1}],{duration:195});
  }

  function thumbnail(r){
    if(dead)return;
    if(thumbURL)URL.revokeObjectURL(thumbURL);
    thumbURL='';thumb.replaceChildren();thumb.disabled=!r;
    if(!r){
      thumb.innerHTML=icon(api.locked?'lock':'empty',19);
      return;
    }
    const movie=r.type?.startsWith('video/');
    const el=document.createElement(movie?'video':'img');thumbURL=URL.createObjectURL(r.blob);
    if(movie){el.playsInline=true;el.muted=true;el.preload='metadata'}
    el.src=thumbURL+(movie?'#t=0.01':'');thumb.append(el);
    if(movie)thumb.insertAdjacentHTML('beforeend',icon('resume',13));
  }
  async function refreshThumbnail(){
    const seq=++thumbSeq;
    try{
      if(!ids)await api.ensureStarterPhotos();
      if(dead||seq!==thumbSeq)return;
      const r=await window.PhonePhotos.latest(api,ids);
      if(seq===thumbSeq)thumbnail(r);
    }catch(e){if(active())notify('無法讀取最近項目')}
  }
  function inspect(){
    if(dead||busy()||review||writing)return;
    closePanel();hideDial();lens.stop();body.inert=true;body.hidden=true;
    const host=document.createElement('div');
    host.className='cm-review';root.append(host);
    const dispose=window.PhonePhotos.mount({...api,appWindow:host,sessionIds:ids,review:err=>{
      if(dead)return;
      review?.();refreshThumbnail();open();if(err)notify('無法開啟最近項目');
    }});
    review=()=>{review=null;dispose();host.remove();body.inert=false;body.hidden=false};
  }
  async function save(blob,meta={},name='相機照片'){
    if(!blob?.size)throw Error('無法儲存空白檔案');
    const id=api.newPhotoId(),createdAt=Date.now(),generation=epoch;
    const ph={camera:s.front?'前置相機':'後置相機',takenAt:createdAt,...meta};
    const r={id,name,createdAt,blob,type:blob.type,ph,album:'library'};
    writing++;
    try{
      await api.putPhotoRecord(r);
      if(dead||(ids&&(suspended||generation!==epoch)))return;
      ids?.add(id);++thumbSeq;thumbnail(r);
      if(!burst){
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)thumb.animate([{transform:'scale(.8)',opacity:.4},{transform:'scale(1)',opacity:1}],{duration:220});
        if(name!=='相機照片')notify('已儲存至照片',1250);
      }
    }finally{writing--}
  }
  function blink(){
    const flare=q('.cm-flare');
    flare.classList.remove('cm-fired');void flare.offsetWidth;flare.classList.add('cm-fired');haptic();
  }
  async function take(one=false){
    if(!s.ready||shooting||motion||!active())return;
    const gen=epoch,canvas=document.createElement('canvas');
    const assist=s.flash&&!one&&!burst;
    const moving=s.motion&&!one&&!burst&&s.mode==='photo';
    const {width,height}=renderer.dimensions(s.ratio,burst?1440:4096);
    shooting=true;ui();
    try{
      if(assist){
        if(s.front)flashScreen.hidden=false;
        else await lens.torch(true);
        await wait(220);
      }
      if(!active()||epoch!==gen||!s.ready)return;
      canvas.width=width;canvas.height=height;
      if(!renderer.draw(canvas.getContext('2d',{alpha:false}),width,height))throw Error('畫面未就緒');
      blink();
      if(assist){flashScreen.hidden=true;if(!s.front)lens.torch(false)}
      const still=new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
      const meta={width,height};
      if(moving){
        motion=new AbortController();ui();
        const clip=await recordMotion({draw:renderer.draw,width,height,signal:motion.signal});
        if(clip){meta.motion=await api.readBlobAsArrayBuffer(clip);meta.motionType=clip.type}
        else if(active())notify('動態錄製中斷，僅保留靜態照片');
      }
      await save(await still,meta,s.mode==='portrait'?'人像照片':'相機照片');
      if(burst){burst.n++;setBadges()}
    }catch(e){if(burst)burst.end=true;feedback(e)}
    finally{
      canvas.width=canvas.height=0;motion=null;shooting=false;
      if(assist){flashScreen.hidden=true;if(lens.info.torchOn)lens.torch(false)}
      ui();
    }
  }
  async function startBurst(){
    if(!s.ready||busy()||s.mode!=='photo')return;
    const seq=burst={end:false,n:0};ui();
    while(burst===seq&&!seq.end&&active()&&s.ready&&seq.n<20){
      await take();await wait(135);
    }
    if(burst===seq){burst=null;ui();if(seq.n)notify('已連拍 '+seq.n+' 張')}
  }
  function endPano(){
    pano?.destroy();pano=null;q('.cm-pano').hidden=true;ui();
  }
  function snapPano(){
    if(!pano){
      const host=q('.cm-pano');host.hidden=false;closePanel();hideDial();focus.hidden=true;
      pano=createPano({host,...renderer.dimensions(.75),draw:(ctx,w,h)=>renderer.draw(ctx,w,h,true),icon,notify,
        onCancel:endPano,onCount:n=>attr(shutter,'拍攝全景第 '+(n+1)+' 張'),
        onSave:async blob=>{await save(blob,{},'全景照片');endPano()}});
      ui();
    }
    pano.capture().then(done=>{if(done&&active())blink()}).catch(feedback);
  }
  function cancelSequence(){
    if(timer){clearInterval(timer);timer=null;count.hidden=true}
    if(burst)burst.end=true;
    if(shutterHold)clearTimeout(shutterHold.timeout);
    shutterHold=null;motion?.abort();quick=false;
    if(lapse){lapse.dispose();lapse=null;tick(0)}
    if(pano)endPano();
    flashScreen.hidden=true;
  }
  function delayPhoto(){
    let n=s.timer;count.textContent=n;count.hidden=false;
    timer=setInterval(()=>{
      if(--n>0){haptic();count.textContent=n;return}
      clearInterval(timer);timer=null;count.hidden=true;take();
    },1000);ui();
  }
  async function startRecording(fast=false){
    if(busy()||!active()||!s.ready)return;
    closePanel();hideDial();quick=fast;
    const dim=renderer.dimensions(s.ratio,s.quality==='HD'?1280:1920);
    if(!recorder.supported){quick=false;if(fast)notify('此瀏覽器不支援快錄');else native();return}
    haptic();
    const ok=await recorder.start({stream:lens.stream,draw:renderer.draw,...dim,audio:s.audio,fps:s.fps});
    if(!ok){quick=false;ui()}
  }
  function startLapse(){
    if(!s.ready||busy())return;
    const dim=renderer.dimensions(s.ratio,720);tick(0);
    lapse=createLapse({draw:renderer.draw,...dim,onTick:tick,onError:notify,
      onProgress:p=>{clock.textContent='處理中 '+Math.round(p)+'%';shutter.disabled=true},
      onSave:async (blob,duration,extra)=>save(blob,{duration,...extra},'縮時攝影'),
      onDone:()=>{lapse=null;tick(0);ui()}});
    ui();notify('靜音縮時攝影 · 最長 2 分鐘');
  }
  function native(){
    if(busy()||dead)return;
    input.value='';input.click();
  }
  function press(){
    if(dead||suspended||review)return;
    if(lapse){lapse.stop();return}
    if(recording()){recorder.stop();return}
    if(timer){cancelSequence();ui();return}
    if(!s.ready){if(streamState!=='loading')native();return}
    if(motion||burst||shooting)return;
    if(setting)closePanel();
    hideDial();
    if(s.mode==='video')startRecording();
    else if(s.mode==='lapse')startLapse();
    else if(s.mode==='pano')snapPano();
    else if(s.timer)delayPhoto();
    else take();
  }
  listen(input,'change',async()=>{
    const f=input.files?.[0];input.value='';
    if(!f||dead)return;
    if(f.type&&!/^(image|video)\//.test(f.type)){notify('請選擇照片或影片');return}
    try{
      const movie=f.type.startsWith('video/')||(!f.type&&stateVideo());
      const extra=await window.PhonePhotos.metadata(f).catch(()=>({}));
      const info={width:extra.width,height:extra.height,duration:extra.duration};
      await save(f.type?f:new Blob([f],{type:movie?'video/mp4':'image/jpeg'}),info,movie?'相機影片':'相機照片');
      notify('已儲存至照片');
    }catch(e){feedback(e)}
  });
  function toggleFlash(){
    if(busy())return;
    if(!s.front&&!lens.info.torch){notify('瀏覽器未開放此鏡頭的閃光燈');return}
    const next=!s.flash;
    if(s.mode==='video'){
      lens.torch(next).then(ok=>{if(ok)s.flash=next;ui()});
    }else{
      s.flash=next;ui();
      if(s.front&&s.flash)notify('自拍時會以螢幕補光');
    }
  }
  const labels={menu:'相機控制項',timer:'計時器',ev:'曝光',aspect:'長寬比',style:'攝影風格',aperture:'手動景深',quality:'錄影設定',mirror:'鏡像前置相機',grid:'格線',mic:'錄音'};
  function closePanel(){if(!setting)return;setting='';panel.replaceChildren();ui()}
  function openPanel(k='menu'){
    if(busy()||!s.ready)return;
    hideDial();setting=k;haptic();focus.hidden=true;
    let content='';
    const option=(field,name,key,selected)=>b(field,name,'',String(key),selected?'cm-on':'');
    const slider=(key,min,max,step,label)=>'<label class="cm-setting"><span>'+label+'</span><input aria-label="'+label+'" data-value="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[key]+'"><output>'+s[key]+'</output></label>';
    if(k==='menu'){
      function item(id,glyph,value,on=false){
        return b('option',labels[id],icon(glyph,22)+'<span>'+labels[id]+'</span><small>'+value+'</small>',id,on?'cm-on':'');
      }
      content='<div class="cm-menu">'+
        (!stateVideo()&&s.mode!=='pano'?item('timer','timer',s.timer?s.timer+' 秒':'關閉',!!s.timer):'')+
        item('ev','exposure',s.ev.toFixed(1),!!s.ev)+(s.mode==='photo'?item('aspect','aspect',s.aspect):'')+
        item('style','styles',s.color||s.tone||s.warmth?'自訂':'標準',!!(s.color||s.tone||s.warmth))+
        item('grid','grid',s.grid?'開啟':'關閉',s.grid)+
        (s.mode==='portrait'?item('aperture','depth','ƒ '+s.aperture):'')+
        (s.mode==='video'?item('quality','photo',s.quality+' · '+s.fps)+item('mic','mic',s.audio?'開啟':'關閉',s.audio):'')+
        (s.mode!=='pano'?item('mirror','mirror',s.mirror?'開啟':'關閉',s.mirror):'')+'</div>';
    }else if(k==='style'){
      content='<div class="cm-pad" tabindex="0" role="group"><span></span></div>'+slider('warmth',-100,100,1,'色溫');
    }else if(k==='ev')content=slider('ev',-2,2,.1,'EV');
    else if(k==='aperture')content=slider('aperture',1.4,16,.1,'ƒ')+'<p>點一下取景畫面，選擇要保持清晰的區域。</p>';
    else if(k==='timer')content=[0,3,5,10].map(v=>option('timer',v?v+' 秒':'關閉',v,s.timer===v)).join('');
    else if(k==='aspect')content=Object.keys(ratios).map(v=>option('aspect',v,v,s.aspect===v)).join('');
    else if(k==='quality'){
      content='<div>'+['HD','FHD'].map(v=>option('res',v,v,s.quality===v)).join('')+'</div><div>'+[24,30].map(v=>option('fps',v+' fps',v,s.fps===v)).join('')+'</div><p>依鏡頭與裝置能力輸出。單段最長 5 分鐘或 64 MiB。</p>';
    }
    panel.dataset.tab=k;
    panel.innerHTML='<header>'+b('panelBack',k==='menu'?'收起':'返回',icon(k==='menu'?'close':'back',19))+'<strong>'+labels[k]+'</strong>'+
      (k==='menu'?b('done','完成'):b('reset','重設',icon('reset',19)))+'</header><div class="cm-tools">'+content+'</div>';
    ui();
    if(k==='style')stylePad();
  }
  function stylePad(){
    const pad=q('.cm-pad'),label=panel.querySelector('header strong');
    function paint(){
      label.innerHTML='色調 <b>'+s.tone+'</b>　色彩 <b>'+s.color+'</b>';
      pad.style.setProperty('--x',(s.color+100)/2+'%');
      pad.style.setProperty('--y',(100-s.tone)/2+'%');
      pad.setAttribute('aria-label','攝影風格，左右調整色彩 '+s.color+'，上下調整色調 '+s.tone);
      renderer.sync();
    }
    function tune(e){
      const box=pad.getBoundingClientRect();
      s.color=clamp(Math.round((e.clientX-box.left-12)/(box.width-24)*200-100),-100,100);
      s.tone=clamp(Math.round(100-(e.clientY-box.top-12)/(box.height-24)*200),-100,100);
      paint();
    }
    pad.onpointerdown=e=>{
      if(!e.isPrimary)return;
      pad.setPointerCapture(e.pointerId);tune(e);
    };
    pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))tune(e)};
    pad.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      s.color=clamp(s.color+(e.key==='ArrowRight'?5:e.key==='ArrowLeft'?-5:0),-100,100);
      s.tone=clamp(s.tone+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),-100,100);
      paint();
    };
    paint();
  }
  function toggle(id){
    const key=id==='mic'?'audio':id;
    s[key]=!s[key];remember();if(setting)openPanel();else ui();
  }
  listen(panel,'input',e=>{
    const key=e.target.dataset.value;if(!key)return;
    s[key]=+e.target.value;e.target.nextElementSibling.textContent=(s[key]>0&&key!=='aperture'?'+':'')+s[key];
    renderer.sync();setBadges();
  });
  function reset(){
    const k=setting;
    if(k==='style')s.color=s.tone=s.warmth=0;
    if(k==='ev')s.ev=0;
    if(k==='aperture')s.aperture=4.5;
    if(k==='timer')s.timer=0;
    if(k==='aspect'){s.aspect='4:3';s.ratio=.75}
    if(k==='quality'){s.quality='HD';s.fps=30}
    renderer.sync();openPanel(k);
  }
  function cycle(step){const k=modes[modes.indexOf(s.mode)+step];if(k)setMode(k)}
  function handle(key,value){
    switch(key){
      case 'shutter':press();break;
      case 'mode':setMode(value);break;
      case 'thumb':inspect();break;
      case 'flip':if(!busy()){side=side==='user'?'environment':'user';hideDial();focus.hidden=true;open();haptic()}break;
      case 'flash':toggleFlash();break;
      case 'motion':s.motion=!s.motion;ui();notify(s.motion?'動態照片 · 快門後錄製 2 秒，無聲':'動態照片已關閉');break;
      case 'quality':openPanel('quality');break;
      case 'mic':toggle('mic');break;
      case 'depth':if(s.mode!=='portrait')setMode('portrait');openPanel('aperture');break;
      case 'zoom':zoom(+value);break;
      case 'controls':if(setting)closePanel();else openPanel();break;
      case 'option':if(['grid','mirror','mic'].includes(value))toggle(value);else openPanel(value);break;
      case 'panelBack':if(setting==='menu')closePanel();else openPanel();break;
      case 'done':closePanel();break;
      case 'reset':reset();break;
      case 'timer':s.timer=+value;closePanel();break;
      case 'aspect':s.aspect=value;s.ratio=ratios[value];renderer.sync();closePanel();break;
      case 'res':s.quality=value;openPanel('quality');break;
      case 'fps':s.fps=+value;openPanel('quality');break;
      case 'secure':lockQuick();break;
      case 'pause':if(recState==='paused')recorder.resume();else recorder.pause();break;
      case 'still':if(!shooting)take(true);break;
      case 'retry':open();break;
      case 'native':native();break;
      case 'exit':api.exit();break;
    }
  }

  // Capture pointer drags only inside the camera surface. A completed swipe
  // must not trigger the button underneath the released finger.
  let ignoreUntil=0;
  listen(body,'click',e=>{
    e.stopPropagation();
    const el=e.target.closest('[data-cm]');
    if(!el||el.disabled||(e.detail&&performance.now()<ignoreUntil))return;
    handle(el.dataset.cm,el.dataset.id);
  });
  listen(body,'contextmenu',e=>e.preventDefault());
  const suppress=()=>{ignoreUntil=performance.now()+340};
  listen(shutter,'pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||busy()||!s.ready||s.mode!=='photo')return;
    shutter.setPointerCapture?.(e.pointerId);
    const item=shutterHold={x:e.clientX,id:e.pointerId};
    item.timeout=setTimeout(()=>{
      if(shutterHold!==item||busy()||!active()||!recorder.supported)return;
      item.kind='quick';startRecording(true);
    },370);
  });
  listen(shutter,'pointermove',e=>{
    const c=shutterHold;if(c?.id!==e.pointerId)return;
    const dx=e.clientX-c.x;
    if(!c.kind&&dx< -36){clearTimeout(c.timeout);c.kind='burst';startBurst()}
    if(dx>50)lockQuick();
  });
  function lockQuick(){
    if(shutterHold?.kind!=='quick'||!quick)return;
    shutterHold.kind='locked';quick=false;haptic();notify('快錄已鎖定',1200);ui();
  }
  function release(e){
    const c=shutterHold;if(c?.id!==e.pointerId)return;
    shutterHold=null;clearTimeout(c.timeout);
    if(c.kind){
      suppress();if(c.kind==='quick')recorder.stop();
      if(c.kind==='burst'&&burst)burst.end=true;
    }
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(shutter,event,release);
  let railStart,zoomHold;
  listen(rail,'pointerdown',e=>{railStart=e.clientX});
  listen(rail,'pointerup',e=>{
    const dx=e.clientX-railStart;if(Math.abs(dx)>24){cycle(dx<0?1:-1);suppress()}
  });
  listen(zoomRow,'pointerdown',e=>{
    if(!e.target.closest('button'))return;
    zoomHold=setTimeout(()=>{suppress();zoomDial()},320);
  });
  for(const e of ['pointerup','pointercancel','pointerleave'])listen(zoomRow,e,()=>clearTimeout(zoomHold));
  const points=new Map();
  let action=null,holdFocus=0;
  const distance=()=>{
    const [a,b]=[...points.values()];return Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
  };
  function hideFocus(){
    clearTimeout(focusTimeout);if(!lockedFocus)focusTimeout=setTimeout(()=>focus.hidden=true,2300);
  }
  async function aim(x,y,lock=false){
    const rect=finder.getBoundingClientRect();
    const u=s.fx=clamp((x-rect.left)/rect.width,0,1),v=s.fy=clamp((y-rect.top)/rect.height,0,1);
    focus.hidden=false;focus.style.left=clamp(u*100,11,89)+'%';focus.style.top=clamp(v*100,10,90)+'%';
    focus.classList.toggle('cm-left',u>.75);
    focus.animate([{opacity:.6,transform:'translate(-50%,-50%) scale(1.45)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)'}],{duration:210});
    const token=++gesture;
    const ok=await lens.focus(...renderer.point(u,v),lock);
    if(dead||token!==gesture)return;
    lockedFocus=!!lens.info.locked;
    if(lock)notify(ok&&lockedFocus?'AE/AF 已鎖定':'此鏡頭不支援對焦鎖定');
    else if(!ok&&s.mode!=='portrait')notify('上下滑動調整曝光',1300);
    hideFocus();setBadges();
  }
  listen(finder,'pointerdown',e=>{
    if(!s.ready||e.target.closest('button,.cm-pano')||pano||timer||motion||burst||e.button!==0)return;
    const start={x:e.clientX,y:e.clientY};
    finder.setPointerCapture?.(e.pointerId);points.set(e.pointerId,start);clearTimeout(holdFocus);
    if(points.size===2){action={pinch:true,base:distance(),zoom:s.zoom};return}
    if(points.size!==1)return;
    const rect=focus.getBoundingClientRect();
    const atSun=!focus.hidden&&Math.abs(e.clientX-rect.left-rect.width/2)<95;
    const g=action={...start,ev:s.ev,adjust:atSun};
    holdFocus=setTimeout(()=>{if(action===g&&!g.moved){g.long=true;aim(g.x,g.y,true)}},490);
  });
  listen(finder,'pointermove',e=>{
    if(!action||!points.has(e.pointerId))return;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(action.pinch){if(points.size===2)zoom(action.zoom*distance()/action.base);return}
    const dx=e.clientX-action.x,dy=e.clientY-action.y;
    if(Math.max(Math.abs(dx),Math.abs(dy))>9){action.moved=true;clearTimeout(holdFocus)}
    if(action.moved&&action.adjust&&Math.abs(dy)>Math.abs(dx)&&!recInfo.direct){
      action.edited=true;
      s.ev=clamp(Math.round((action.ev-dy/75)*10)/10,-2,2);
      focus.querySelector('em').style.marginTop=(-14*s.ev)+'px';renderer.sync();setBadges();hideFocus();
    }
  });
  function endGesture(e){
    points.delete(e.pointerId);clearTimeout(holdFocus);
    if(points.size||!action)return;
    const a=action;action=null;
    if(a.long||a.pinch||a.edited||e.type!=='pointerup')return;
    const dx=e.clientX-a.x,dy=e.clientY-a.y;
    if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.2){
      if(api.locked&&dx>70&&a.x-finder.getBoundingClientRect().left<33)api.exit();
      else cycle(dx<0?1:-1);
    }else if(dy< -42)openPanel();else if(dy>42)closePanel();
    else if(!a.moved)aim(e.clientX,e.clientY);
  }
  listen(finder,'pointerup',endGesture);listen(finder,'pointercancel',endGesture);
  listen(body,'keydown',e=>{
    if(e.key==='Escape'&&setting){e.stopPropagation();closePanel()}
    if(e.target.closest('input,button'))return;
    if(e.key===' '&&!e.repeat){e.preventDefault();press()}
  });
  function suspend(){
    if(dead||suspended)return;
    suspended=true;epoch++;zoomId++;gesture++;
    clearTimeout(zoomHold);clearTimeout(holdFocus);action=null;points.clear();
    if(recording())recorder.stop();
    cancelSequence();lens.stop();
    if(ids){ids.clear();thumbnail(null);review?.()}
  }
  function resume(){
    if(!suspended||dead||document.hidden)return;
    suspended=false;setting='';hideDial();focus.hidden=true;
    if(!review)open();
  }
  listen(document,'visibilitychange',()=>document.hidden?suspend():resume());
  listen(window,'pagehide',suspend);listen(window,'pageshow',resume);
  thumbnail(null);refreshThumbnail();layout();ui();open();
  return ()=>{
    dead=true;epoch++;zoomId++;gesture++;
    events.abort();resize.disconnect();
    for(const t of [focusTimeout,tipTimeout,zoomHold,scaleTimeout,holdFocus])clearTimeout(t);
    cancelSequence();review?.();recorder.dispose();lens.dispose();renderer.destroy();
    if(thumbURL)URL.revokeObjectURL(thumbURL);
    win.replaceChildren();
  };
}
window.PhoneCamera={mount};


})();
