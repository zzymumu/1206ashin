// Both editors are inside the simulated phone. Keep its status spacer and the
// original app at rest, and scroll only the area between the editor controls.
(() => {
  "use strict";
  function fit(panel,pane) {
    const viewport=window.visualViewport, field=document.activeElement;
    const editing=panel.contains(field)&&field.matches("textarea,input[type=text]");
    const frame=panel.parentElement.getBoundingClientRect();
    const active=(editing||panel.classList.contains("writing-typing"))&&viewport&&viewport.height>0&&frame.bottom-viewport.height>70;
    panel.classList.toggle("writing-typing",Boolean(active));
    if(!active){
      panel.style.removeProperty("--writing-top");
      panel.style.removeProperty("--writing-height");
      return;
    }
    // WebKit may report a full keyboard's worth of offsetTop on an installed
    // phone without actually moving its outer frame. Do not add it as a margin.
    const installed=document.documentElement.classList.contains("ios-home-launch");
    const origin=installed?0:Math.max(0,viewport.offsetTop||0);
    const top=Math.max(frame.top,origin);
    const height=Math.min(frame.bottom,origin+viewport.height)-top;
    panel.style.setProperty("--writing-top",Math.max(0,top-frame.top)+"px");
    panel.style.setProperty("--writing-height",Math.max(0,height)+"px");
    if(!editing)return;
    const box=pane.getBoundingClientRect(),rect=field.getBoundingClientRect();
    if(rect.top<box.top+8||rect.bottom>box.bottom-8){
      const above=Math.min(42,Math.max(0,(box.height-rect.height)/2));
      pane.scrollTop+=rect.top-box.top-above;
    }
  }
  window.fitWritingViewport=fit;
})();
