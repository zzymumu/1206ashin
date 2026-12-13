/* Local, touch-first photo framing for LINE. The caller owns storage and sync. */
(()=>{
  'use strict';
  let current;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const dismiss=()=>current?.();
  const zoomIcon=plus=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="8"/><path d="M16.5 16.5l5 5M7 10.5h7'+(plus?'M10.5 7v7':'')+'"/></svg>';

  async function exportCrop(image,kind,x,y,span){
    const canvas=document.createElement('canvas');
    // Social avatars still go through the game's size-limited JPEG encoder.
    const size=kind==='social'?256:kind==='local'?320:Math.min(900,Math.max(1,Math.round(span)));
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    if(!ctx)throw Error('無法處理這張照片');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,x,y,span,span,0,0,size,size);
    try{
      if(kind==='local'){
        const data=canvas.toDataURL('image/webp',.82);
        return data.startsWith('data:image/webp')?data:canvas.toDataURL('image/jpeg',.82);
      }
      const encode=type=>new Promise(ok=>canvas.toBlob(ok,type,.82));
      let blob=await encode(kind==='social'?'image/png':'image/webp');
      if(kind==='photo'&&blob?.type!=='image/webp')blob=await encode('image/jpeg');
      if(!blob?.size)throw Error('無法儲存照片，請再試一次');
      return blob;
    }finally{canvas.width=canvas.height=1}
  }

  async function open(screen,file,kind){
    if(!file?.type?.startsWith('image/'))throw Error('請選擇一張圖片');
    if(file.size>12*1024*1024)throw Error('請選擇 12 MB 以下的照片');
    if(current)return null;
    const root=document.createElement('section'),url=URL.createObjectURL(file);
    root.className='lc-root';
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','調整頭像');
    const gif=file.type==='image/gif'&&kind==='photo';
    const help=gif?'裁切後會儲存為靜態照片':'拖移照片或用雙指縮放';
    root.innerHTML='<header><button type="button" data-lc="cancel">取消</button><strong>調整頭像</strong><button type="button" data-lc="done" disabled>完成</button></header>'+
      '<div class="lc-stage" tabindex="0" role="group" aria-label="拖移照片，或使用方向鍵移動">'+
        '<img class="lc-photo" draggable="false" hidden alt=""><div class="lc-window"></div></div>'+
      '<footer><div class="lc-hint" role="status">正在載入照片…</div>'+
      '<div class="lc-zoom">'+zoomIcon(false)+'<input type="range" aria-label="縮放照片" min="1" max="6" step="0.01" value="1" disabled>'+zoomIcon(true)+
        '<button type="button" data-lc="reset" disabled>重設</button></div>'+
      (gif?'<button type="button" class="lc-gif" data-lc="gif">使用原始動圖（不裁切）</button>':'')+
      '<div class="lc-error" role="alert" hidden></div></footer>';
    const q=s=>root.querySelector(s),stage=q('.lc-stage'),mask=q('.lc-window'),image=q('.lc-photo');
    const slider=q('input'),reset=q('[data-lc=reset]'),done=q('[data-lc=done]');
    let width,height,unit,zoom=1,cx=0,cy=0,base,lastTap,closed=false,saving=false,diameter=0;
    const points=new Map(),previous=document.activeElement;
    const blocked=Array.from(screen.children).filter(n=>!n.inert);
    const events=new AbortController();
    const on=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal:events.signal});
    // The crop lives in original photo pixels. Reflow changes only the scale
    // used for display. The saved square uses the exact same center and span.
    function paint(){
      if(!unit||closed)return;
      const span=unit/zoom,r=span/2;
      cx=clamp(cx,r,width-r);cy=clamp(cy,r,height-r);
      const d=parseFloat(getComputedStyle(mask).width);
      if(!d)return;
      const scale=d/span;
      if(d!==diameter){
        diameter=d;
        image.style.width=width*d/unit+'px';image.style.height=height*d/unit+'px';
      }
      image.style.transform='translate3d('+(-cx*scale)+'px,'+(-cy*scale)+'px,0) scale('+zoom+')';
      slider.value=zoom;
      slider.style.setProperty('--lc-fill',(zoom-1)*20+'%');
      if(zoom>1&&q('.lc-hint').textContent!==help)q('.lc-hint').textContent=help;
      reset.disabled=zoom===1&&cx===width/2&&cy===height/2;
    }
    function center(){
      zoom=1;cx=width/2;cy=height/2;lastTap=null;q('.lc-hint').textContent=help;paint();
    }
    function position(t){
      const box=mask.getBoundingClientRect();
      return {x:(t.clientX-box.left)/box.width-.5,y:(t.clientY-box.top)/box.height-.5};
    }
    function midpoint(){
      const [a,b]=points.values();
      return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(.001,Math.hypot(a.x-b.x,a.y-b.y))}:a;
    }
    function begin(tap){
      base=points.size?{...midpoint(),cx,cy,zoom,tap,time:performance.now()}:null;
      root.classList.toggle('lc-moving',!!base);
    }
    function place(from,to,next){
      zoom=clamp(next,1,6);
      cx=from.cx+unit*(from.x/from.zoom-to.x/zoom);
      cy=from.cy+unit*(from.y/from.zoom-to.y/zoom);
      paint();
    }
    function zoomAt(p,next){place({cx,cy,zoom,...p},p,next)}
    function start(id,t){
      if(!unit||saving||points.size>=2||points.has(id))return;
      points.set(id,position(t));
      if(points.size>1)lastTap=null;
      begin(points.size===1);
    }
    function move(){
      if(!base)return;
      const p=midpoint();
      if(base.tap&&Math.hypot(p.x-base.x,p.y-base.y)<.009)return;
      base.tap=false;
      place(base,p,base.d?base.zoom*p.d/base.d:base.zoom);
      if(!gif&&!base.d&&zoom===1&&Math.hypot(cx-base.cx,cy-base.cy)<1&&Math.hypot(p.x-base.x,p.y-base.y)>.045){
        q('.lc-hint').textContent='已到照片邊緣，點兩下放大後可繼續拖移';
      }
    }
    function end(id,completed){
      if(!points.has(id))return;
      const p=points.get(id),time=performance.now();
      if(completed&&base.tap&&time-base.time<300){
        if(lastTap&&time-lastTap.time<330&&Math.hypot(lastTap.x-p.x,lastTap.y-p.y)<.085){
          lastTap=null;zoomAt(p,zoom>1.01?1:2);
        }else lastTap={...p,time};
      }else lastTap=null;
      points.delete(id);
      begin(false);
    }
    // Read both touches together. Safari may cancel pointer events mid-pinch.
    function touch(e){
      if(e.cancelable)e.preventDefault();
      if(!unit||saving)return;
      const changed=Array.from(e.changedTouches);
      if(e.type==='touchstart'){
        for(const t of changed)start(t.identifier,t);
        return;
      }
      if(e.type!=='touchcancel'){
        for(const t of e.touches)if(points.has(t.identifier))points.set(t.identifier,position(t));
        for(const t of changed)if(points.has(t.identifier))points.set(t.identifier,position(t));
        move();
      }
      if(e.type!=='touchmove')for(const t of changed)end(t.identifier,e.type==='touchend');
    }
    function pointer(e){
      if(saving||!unit||e.pointerType==='touch'&&'ontouchstart' in window)return;
      if(e.type==='pointerdown'){
        if(e.button!==0)return;
        start(e.pointerId,e);
        try{stage.setPointerCapture(e.pointerId)}catch{}
        return;
      }
      if(!points.has(e.pointerId))return;
      if(e.type==='pointermove'||e.type==='pointerup'){
        points.set(e.pointerId,position(e));move();
      }
      if(e.type!=='pointermove')end(e.pointerId,e.type==='pointerup');
    }
    const resize=new ResizeObserver(()=>{paint();if(points.size)begin(false)});
    return new Promise((resolve,reject)=>{
      function finish(value,error){
        if(closed)return;
        closed=true;current=null;
        resize.disconnect();events.abort();points.clear();
        image.removeAttribute('src');URL.revokeObjectURL(url);root.remove();
        for(const el of blocked)el.inert=false;
        if(previous?.isConnected&&!previous.matches('input,textarea'))previous.focus({preventScroll:true});
        if(error)reject(error);else resolve(value);
      }
      current=()=>finish(null);
      on(q('[data-lc=cancel]'),'click',dismiss);
      if(gif)on(q('[data-lc=gif]'),'click',()=>finish(file));
      on(done,'click',async()=>{
        if(!unit||saving)return;
        saving=done.disabled=slider.disabled=reset.disabled=true;
        const span=unit/zoom;
        try{finish(await exportCrop(image,kind,cx-span/2,cy-span/2,span))}
        catch(e){
          if(closed)return;
          saving=done.disabled=slider.disabled=false;paint();
          q('.lc-error').textContent=e.message||'無法裁切照片，請再試一次';
          q('.lc-error').hidden=false;
        }
      });
      on(reset,'click',center);
      on(slider,'input',()=>{zoom=Number(slider.value);paint()});
      for(const type of ['touchstart','touchmove','touchend','touchcancel'])on(stage,type,touch,{passive:false});
      for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])on(stage,type,pointer);
      for(const type of ['gesturestart','gesturechange','gestureend','contextmenu'])on(stage,type,e=>e.preventDefault(),{passive:false});
      on(stage,'wheel',e=>{
        e.preventDefault();
        if(unit&&!saving&&!points.size)zoomAt(position(e),zoom*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0025)));
      },{passive:false});
      on(root,'keydown',e=>{
        e.stopPropagation();
        if(e.key==='Escape'){e.preventDefault();dismiss();return}
        if(e.target!==stage||!unit||saving)return;
        const step=unit/zoom*(e.shiftKey?.075:.015);
        if(e.key==='ArrowLeft')cx+=step;
        else if(e.key==='ArrowRight')cx-=step;
        else if(e.key==='ArrowUp')cy+=step;
        else if(e.key==='ArrowDown')cy-=step;
        else return;
        e.preventDefault();paint();
      });
      on(image,'load',()=>{
        width=image.naturalWidth;height=image.naturalHeight;unit=Math.min(width,height);
        if(!unit){finish(null,Error('無法取得照片尺寸'));return}
        center();image.hidden=false;done.disabled=slider.disabled=false;
      });
      on(image,'error',()=>finish(null,Error('無法讀取這張照片，請改用其他圖片')));
      screen.append(root);blocked.forEach(el=>el.inert=true);
      resize.observe(mask);stage.focus({preventScroll:true});image.src=url;
    });
  }
  window.LineAvatarCrop={open,dismiss};
})();
