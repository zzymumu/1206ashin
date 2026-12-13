(() => {
'use strict';
const {skyKind,mins,clamp,ok}=window.PhoneWeatherData;
const draw={
  map:'<path d="M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3Zm6-3v17m8-14v17"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13"/><path stroke-width="3.2" d="M3 6h.1M3 12h.1M3 18h.1"/>',
  pin:'<path fill="currentColor" d="m2.1 11 19-8.3L13 22l-2.1-8.8z"/>',
  place:'<circle cx="12" cy="12" r="7.8"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l4.2 2.5"/>',
  calendar:'<rect x="2" y="4" width="20" height="18" rx="3"/><path d="M2 9h20M7 2v4m10-4v4M7 13h.2M12 13h.2M17 13h.2M7 17h.2M12 17h.2"/>',
  more:'<path d="M5.8 12h.1M12 12h.1M18.2 12h.1" stroke-width="3.1"/>',
  check:'<path d="M4 12.8l5.2 5.5L20 5.7" stroke-width="2.6"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',back:'<path d="m15.8 3.5-8.5 8.5 8.5 8.5" stroke-width="2.6"/>',
  add:'<path d="M3 12h18M12 3v18"/>',minus:'<path d="M4 12h16"/>',up:'<path d="m5 15 7-7 7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',right:'<path d="m9 5 7 7-7 7" stroke-width="2.7"/>',
  search:'<circle cx="10.4" cy="10.4" r="7.6"/><path d="m16 16 5.7 5.7" stroke-width="2.6"/>',
  drag:'<path d="M4 7h16M4 12h16M4 17h16" stroke-width="2.6"/>',
  rain:'<path d="M12 1Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 1" fill="currentColor" stroke="none"/>',
  wind:'<path d="M3 8h8a3 3 0 1 0-3-3M1.5 12h17a3.3 3.3 0 1 0-3.3-3.3M4 16h8a3 3 0 1 1-3 3"/>',
  temp:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 17v-7"/><circle cx="12" cy="17" r="1.6" fill="currentColor"/>',
  uv:'<circle cx="12" cy="12" r="5.7" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
  sunset:'<path d="M5 16a7 7 0 0 1 14 0M1 16h22M4 20h16M2 10l1.8 1M6 5l1 2M12 2v3m6 0-1 2m5 3-1.8 1"/>',
  look:'<path d="M1 12Q12-3 23 12 12 27 1 12Z"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
  humid:'<path d="M2 8q2-3 5.2 0t5.2 0 5.2 0 5 0M2 13q2-3 5.2 0t5.2 0 5.2 0 5 0M2 18q2-3 5.2 0t5.2 0 5.2 0 5 0"/>',
  air:Array.from({length:16},(_,i)=>'<circle cx="'+(4.5+i%4*5)+'" cy="'+(4.5+Math.floor(i/4)*5)+'" r="'+(1+i%3*.36)+'" stroke="none" fill="currentColor"/>').join(''),
  moon:'<circle cx="12" cy="12" r="9.5"/><path fill="currentColor" d="M12 2.5a10 10 0 0 1 0 19Z"/>',
  pressure:'<circle cx="12" cy="12" r="9.5"/><path d="M4 12h2m12 0h2m-8-8v2m-6 0 1.5 1.5M12 13l4.8-6.3"/><circle cx="12" cy="13" r="1.5"/>',
  cloud:'<path d="M6 19a5 5 0 0 1-.5-10 7 7 0 0 1 13 1A4.5 4.5 0 0 1 18 19Z" fill="currentColor"/>',
  reload:'<path d="M20 10a8.6 8.6 0 1 0 .1 5M20 4v6h-6"/>',
  trash:'<path d="M3 6h18M6 6l1 14q0 1 2 1h6q2 0 2-1l1-14M9 6V4q0-1 2-1h2q2 0 2 1v2m-4 4v7m3-7v7"/>',
  layers:'<path d="m2 8 10-5 10 5-10 5Zm0 4 10 5 10-5M2 16l10 5 10-5"/>',
  play:'<path d="M6 3l14 9-14 9Z" fill="currentColor"/>',pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  graph:'<path d="M3 3v18h18M6 15l4-5 4 3 7-9"/>',
  arrow:'<path fill="currentColor" d="m12 2 6.5 19L12 17l-6.5 4Z"/>'
};
const icon=(k,n=18)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" fill="none" stroke-linecap="round" stroke-linejoin="round">'+draw[k]+'</svg>';
const sun='<circle r="7.2"/>'+Array.from({length:8},(_,i)=>'<path d="M0 -10v-2.7" stroke="#ffda30" stroke-width="2.6" stroke-linecap="round" transform="rotate('+i*45+')"/>').join('');
const moon='<path d="M-3.7-11.7A12.3 12.3 0 1 0 11 4.8 12.2 12.2 0 0 1-3.7-11.7"/>';
const cloud='<path d="M8.2 22.7a6.4 6.4 0 0 1-.4-12.8A9.6 9.6 0 0 1 26 12a5.4 5.4 0 0 1-1.1 10.7Z" fill="white"/>';
function symbol(code,day=1,n=30){
  const type=skyKind(code),soft=code===1||code===2;
  const orb=day?sun:moon;
  let svg='';
  if(code==='dawn'||code==='dusk'){
    svg='<g fill="#ffce3b" stroke="#ffce3b" stroke-width="2.5" stroke-linecap="round"><path d="M7 22a9 9 0 0 1 18 0Zm-4 4h26M2 18l1.6.3m24.8 0L30 18M6 11l1.6 1.5m17 0L26 11M16 2v8"/><path d="'+(code==='dawn'?'m12 6 4-4 4 4':'m12 6 4 4 4-4')+'" fill="none"/></g>';
  }else if(!ok(code))svg='<path d="M8 16h16" stroke="white" stroke-width="2.2"/>';
  else if(type==='clear')svg='<g transform="translate(16 16)" fill="'+(day?'#ffda30':'#fff')+'">'+orb+'</g>';
  else{
    const wet=['snow','storm','rain','fog'].includes(type);
    if(soft)svg='<g transform="translate(21 11) scale(.76)" fill="'+(day?'#ffda30':'#e5e9ff')+'">'+orb+'</g>';
    svg+='<g transform="'+(soft?'translate(0 6) scale(.89)':wet?'translate(0 -3)':'translate(0 2)')+'">'+cloud+'</g>';
    if(type==='rain')svg+='<path d="M10 22l-2 4m8-4-3.3 7m9.3-7-2 4" stroke="#61d8ff" stroke-width="2.7" stroke-linecap="round"/>';
    if(type==='snow')svg+='<path d="M8 24h.1M16 24h.1M24 24h.1M12 29h.1M20 29h.1" stroke="white" stroke-width="3.5" stroke-linecap="round"/>';
    if(type==='storm')svg+='<path d="m16 15-6 10h5l-1 6 8-11h-6l4-5" fill="#ffda30"/>';
    if(type==='fog')svg+='<path d="M5 23h22M2 27h20" stroke="#eee" stroke-width="2.5" stroke-linecap="round"/>';
  }
  return '<svg aria-hidden="true" viewBox="0 0 32 32" width="'+n+'" height="'+n+'">'+svg+'</svg>';
}
const schemes={
  day:['#2160ac','#5099d4','#98cbe0'],dusk:['#273d7c','#ae7c98','#ffbc75'],dawn:['#375783','#a084a5','#ffc592'],
  cloud:['#4b647e','#7d97ae','#a2b2be'],fog:['#687c93','#98a9ba','#b7c4cc'],rain:['#344961','#576f89','#8097a5'],
  snow:['#496881','#728da6','#b3c4cc'],storm:['#172b46','#46566d','#7e8791'],
  night:['#071328','#1b3052','#43567d'],nightCloud:['#101b34','#2c3d55','#52617a'],nightRain:['#0a1425','#24354b','#374759']
};
function scene(d){
  const c=d?.current,kind=skyKind(c?.weather_code),day=c?c.is_day!==0:true;
  const hr=mins(c?.time),sunrise=mins(d?.daily?.sunrise?.[0]),sunset=mins(d?.daily?.sunset?.[0]);
  const light=['clear','fair','partly'].includes(kind);
  const hue=light&&Math.abs(hr-sunrise)<36?'dawn':light&&Math.abs(hr-sunset)<38?'dusk':
    day?light?'day':kind:light?'night':['rain','storm'].includes(kind)?'nightRain':'nightCloud';
  return {hue,kind,day,colors:schemes[hue],cloud:({clear:.04,fair:.26,partly:.54,cloud:.87,rain:.99,storm:.99,snow:.9,fog:.77})[kind]};
}
const gradient=d=>'linear-gradient(168deg,'+scene(d).colors.join(',')+')';
function random(seed){
  let x=seed|0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296};
}
const rnd=random(71131);
const grain=Float32Array.from({length:65536},rnd);
function noise(x,y){
  let i=Math.floor(x),j=Math.floor(y);
  let a=x-i,b=y-j;a*=a*(3-2*a);b*=b*(3-2*b);
  const x0=i&255,x1=(i+1)&255,y0=(j&255)<<8,y1=((j+1)&255)<<8;
  return (grain[y0+x0]*(1-a)+grain[y0+x1]*a)*(1-b)+(grain[y1+x0]*(1-a)+grain[y1+x1]*a)*b;
}
// An atmospheric texture is built once per sky, then moved as a single layer.
const surfaces=new Map();
function texture(s,small=false){
  const key=s.kind+s.hue+(small?'small':'');if(surfaces.has(key))return surfaces.get(key);
  const w=small?186:286,h=small?74:412,canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const img=ctx.createImageData(w,h),buf=img.data;
  const warm=['dawn','dusk'].includes(s.hue),density=s.cloud;
  const shade=warm?[119,82,108]:s.day?[82,108,132]:[28,39,58],light=warm?[255,188,150]:s.day?[255,255,255]:[102,124,158];
  const depths=new Float32Array(w*h);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const py=y/h,px=x/w,u=px*3.8+11,v=py*(small?1.65:6.2)+93;
    let freq=1,amp=.54,f=0;
    for(let o=0;o<6;o++){
      f+=amp*noise(u*freq+o*16,v*freq);freq*=2.08;amp*=.52;
    }
    const thin=Math.sin(px*7.3+py*6)*.052;
    depths[i]=f+thin+.14*(py-.3)+.06*Math.abs(px-.5)-.8+density*.52;
  }
  for(let i=0;i<w*h;i++){
    const f=depths[i];if(f<=0)continue;
    let a=clamp(f*7,0,1),edge=(depths[Math.max(i-w*4,0)]-f);
    const brightness=clamp(.95-.54*density-.44*f-edge*2.9,0,1);
    for(let k=0;k<3;k++)buf[4*i+k]=shade[k]+(light[k]-shade[k])*brightness;
    buf[4*i+3]=a*(s.kind==='clear' ? .43 : .89)*255;
  }
  ctx.putImageData(img,0,0);
  if(surfaces.size>6)surfaces.delete(surfaces.keys().next().value);
  surfaces.set(key,canvas);return canvas;
}
// City cards share small, static sky images. Only the foreground city animates.
const cards=new Map();
function thumbnail(d){
  if(!d)return gradient(d);
  const s=scene(d),key=s.kind+s.hue;
  if(cards.has(key))return cards.get(key);
  const canvas=document.createElement('canvas'),w=360,h=132;
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');if(!ctx)return gradient(d);
  const color=ctx.createLinearGradient(0,0,64,h);
  s.colors.forEach((v,i)=>color.addColorStop(i/2,v));
  ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
  const rng=random(14133);
  if(!s.day){
    ctx.fillStyle='#f0f6ffba';
    for(let i=0;i<125;i++){
      const size=rng()**4*1.55+.33;
      ctx.fillRect(w*rng(),h*rng(),size,size);
    }
  }else if(['clear','fair','partly'].includes(s.kind)){
    const y=s.hue==='day'?17:85,light=ctx.createRadialGradient(215,y,1,215,y,100);
    light.addColorStop(0,'#fffceb');light.addColorStop(.1,'#fffde8d9');light.addColorStop(.18,'#fffddc70');light.addColorStop(1,'#fffdeb00');
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
  }
  const sheet=texture(s,true);
  if(sheet)ctx.drawImage(sheet,0,0,w,h);
  if(s.kind==='snow'){
    ctx.fillStyle='#ffffffb5';
    for(let i=0;i<96;i++){
      ctx.beginPath();ctx.arc(rng()*w,rng()*h,.55+rng()*1.5,0,2*Math.PI);ctx.fill();
    }
  }
  const result='linear-gradient(106deg,#00112b38,transparent 56%,#051d3633),url('+canvas.toDataURL('image/jpeg',.8)+') center/cover,'+gradient(d);
  cards.set(key,result);return result;
}
function background(host){
  let stop=()=>{},shown='';
  function set(d){
    const s=scene(d),key=s.kind+s.hue;if(key===shown)return;
    shown=key;stop();host.replaceChildren();host.dataset.hue=s.hue;host.style.background=gradient(d);
    const surface=(cls,w,h)=>{
      const canvas=document.createElement('canvas');canvas.className=cls;canvas.width=w;canvas.height=h;host.append(canvas);return canvas.getContext('2d');
    };
    const base=surface('wa-firmament',510,960);if(!base)return;
    const rng=random(3192),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!s.day){
      for(let i=0;i<(s.kind==='clear'?260:155);i++){
        const x=rng()*510,y=rng()*655,r=.25+rng()**4*1.4;
        base.fillStyle='rgba(233,241,255,'+(.27+rng()*.71)+')';
        base.beginPath();base.arc(x,y,r,0,Math.PI*2);base.fill();
      }
    }else if(['clear','fair','partly'].includes(s.kind)){
      const x=94,y=s.hue==='day'?126:433;
      const glow=base.createRadialGradient(x,y,2,x,y,252);
      for(const [f,a] of [[0,.97],[.075,.95],[.091,.67],[.28,.28],[.67,.095],[1,0]])glow.addColorStop(f,'rgba(255,251,230,'+a+')');
      base.fillStyle=glow;base.fillRect(0,0,510,960);
    }
    const cl=surface('wa-clouds',286,412),sheet=texture(s);
    if(sheet&&cl)cl.drawImage(sheet,0,0);
    if(!['rain','storm','snow'].includes(s.kind)){stop=()=>{};return}
    const snow=s.kind==='snow',ctx=surface('wa-precip',430,860);if(!ctx)return;
    const drops=Array.from({length:snow?139:s.kind==='storm'?176:96},()=>({x:rng()*530,y:rng()*900,z:rng(),p:rng()*6.28}));
    let frame=0,prev=0;
    function move(t){
      if(!host.isConnected||document.hidden)return;
      if(!reduced)frame=requestAnimationFrame(move);
      if(t&&t-prev<42)return;
      prev=t;ctx.clearRect(0,0,430,860);
      for(const p of drops){
        const v=p.z+1,y=(p.y+t*v*(snow ? .032 : .47))%910-30;
        const x=snow?(p.x+Math.sin(p.p+t*.001)*18)-50:((p.x-y*.126+530)%530)-55;
        ctx.beginPath();
        if(snow){
          ctx.fillStyle='rgba(255,255,255,'+(.18+.55*p.z)+')';
          ctx.arc(x,y,1.8*p.z+.5,0,Math.PI*2);ctx.fill();
        }else{
          ctx.strokeStyle='rgba(223,240,255,'+(.12+.27*p.z)+')';ctx.lineWidth=.56+p.z*.5;
          ctx.moveTo(x,y);ctx.lineTo(x-v*1.35,y+v*10.6);ctx.stroke();
        }
      }
    }
    function visibility(){cancelAnimationFrame(frame);if(!document.hidden)move(0)}
    document.addEventListener('visibilitychange',visibility);move(0);
    stop=()=>{document.removeEventListener('visibilitychange',visibility);cancelAnimationFrame(frame)};
  }
  return {set,destroy:()=>stop()};
}
window.PhoneWeatherSky={icon,symbol,scene,gradient,background,thumbnail};
})();
