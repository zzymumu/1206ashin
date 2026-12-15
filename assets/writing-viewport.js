// Keep the simulated phone at its normal size. Position only the active
// editor inside the part of its own frame visible above the keyboard.
(() => {
  "use strict";
  const editable=el=>el?.matches?.("textarea,input[type=text]");
  function clear(panel){
    panel.classList.toggle("writing-typing",false);
    for(const name of ["top","height","bottom"])panel.style.removeProperty("--writing-"+name);
  }
  function fit(panel,pane,{inline=false,preparing=false}={}) {
    const field=document.activeElement;
    const editing=panel.contains(field)&&editable(field);
    const frame=(inline?panel:panel.parentElement).getBoundingClientRect();
    const viewport=window.visualViewport;
    // An installed iPhone can report a keyboard-sized offsetTop while its
    // shell is still at y=0. A Safari tab can genuinely pan over the frame.
    const installed=document.documentElement.classList.contains("ios-home-launch");
    const origin=installed?0:Math.max(0,viewport?.offsetTop||0);
    const top=Math.max(frame.top,origin);
    const visible=viewport?.height>0?viewport.height:window.innerHeight;
    let bottom=Math.min(frame.bottom,origin+visible);
    const measured=frame.bottom-bottom+top-frame.top>70;
    // WebKit can open the keyboard before dispatching its first resize.
    // Place the field up front, then replace the estimate with the real height.
    const waiting=preparing&&editing&&!measured;
    if(waiting)bottom=Math.min(bottom,top+(frame.bottom-frame.top)*.44);
    if(!(editing||panel.classList.contains("writing-typing"))||(!measured&&!waiting)||bottom<=top){
      clear(panel);
      return false;
    }
    panel.classList.toggle("writing-typing",true);
    panel.style.setProperty("--writing-top",top-frame.top+"px");
    panel.style.setProperty("--writing-height",bottom-top+"px");
    panel.style.setProperty("--writing-bottom",frame.bottom-bottom+"px");
    // A reader's reply field belongs to its dock, not the story scroller.
    if(editing&&pane&&(!pane.contains||pane.contains(field))){
      const box=pane.getBoundingClientRect(),rect=field.getBoundingClientRect();
      if(rect.top<box.top+8||rect.bottom>box.bottom-8){
        const above=Math.min(42,Math.max(0,(box.height-rect.height)/2));
        pane.scrollTop+=rect.top-box.top-above;
      }
    }
    return measured;
  }
  // A single listener set per open app. Remeasure after the keyboard and
  // Chinese candidate bar settle, even if iOS missed the last resize event.
  function watch(root,render,signal){
    let tick=0,timers=[],preparing=false;
    function update(){
      if(signal.aborted||!root.isConnected)return;
      if(render(preparing))preparing=false;
    }
    function schedule(){
      cancelAnimationFrame(tick);
      tick=requestAnimationFrame(update);
    }
    function settle(){
      timers.forEach(clearTimeout);
      timers=[90,320,650].map(ms=>setTimeout(schedule,ms));
    }
    function focus(e){
      const ios=document.documentElement.classList;
      preparing=e.type==="focusin"&&editable(e.target)&&
        (ios.contains("ios-home-launch")||ios.contains("ios-browser"))&&window.innerWidth<=540&&
        window.innerWidth<window.innerHeight;
      if(preparing)update();
      schedule();
      settle();
    }
    for(const type of ["focusin","focusout"])root.addEventListener(type,focus,{signal});
    for(const type of ["scroll","resize"])window.visualViewport?.addEventListener(type,schedule,{passive:true,signal});
    for(const type of ["resize","orientationchange","pageshow"])window.addEventListener(type,schedule,{passive:true,signal});
    signal.addEventListener("abort",()=>{
      cancelAnimationFrame(tick);
      timers.forEach(clearTimeout);
      if(root.contains(document.activeElement))document.activeElement.blur();
      clear(root);
    },{once:true});
  }
  window.fitWritingViewport=fit;
  window.watchWritingViewport=watch;
  window.clearWritingViewport=clear;
})();
