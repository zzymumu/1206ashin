(() => {
'use strict';
const {ok,esc,clamp,clock,dayLabel,baseHour,num,phase,airLabel,desc,windDir}=window.PhoneWeatherData;
const {icon,symbol}=window.PhoneWeatherSky;
function open(host,{rec,metric,idx,hour,u,haptic,btn,circle}){
  const {d,a}=rec,r=d.daily,h=d.hourly;
  const fields={
    temp:['氣溫','temperature_2m',u.deg,'#ffcb68'],
    feel:['體感溫度','apparent_temperature',u.deg,'#f8b06e'],
    rain:['降雨機率','precipitation_probability',v=>num(v)+'%','#61ccff'],
    amount:['降雨量','precipitation',v=>u.mm(v)+' '+u.u.rain,'#48aaff'],
    wind:['風速','wind_speed_10m',v=>u.speed(v)+' '+u.u.wind,'#6aecd2'],
    gust:['陣風','wind_gusts_10m',v=>u.speed(v)+' '+u.u.wind,'#65ddb5'],
    uv:['紫外線指數','uv_index',v=>num(v,1),'#c592ff'],
    humid:['濕度','relative_humidity_2m',v=>num(v)+'%','#7ddfed'],
    look:['能見度','visibility',v=>u.distance(v)+' '+u.u.dist,'#9ce2ff'],
    pressure:['氣壓','pressure_msl',v=>u.pressure(v)+' '+u.u.pres,'#bcbaff'],
    cloud:['雲量','cloud_cover',v=>num(v)+'%','#dce9ff']
  };
  const current=baseHour(d);
  let focus=hour??(idx?0:current),selecting=false;
  const special=['air','moon','sunset'].includes(metric);
  const bar=t=>'<header><span></span><b>'+t+'</b>'+circle('dismiss','關閉','close')+'</header>';
  const part=(k,v)=>'<div class="wa-part"><span>'+k+'</span><b>'+esc(v)+'</b></div>';
  const name=i=>{const dt=new Date(r.time[i]+'T12:00Z');return (dt.getUTCMonth()+1)+' 月 '+dt.getUTCDate()+' 日　'+dayLabel(r.time[i],i)};
  const graphKeys=Object.keys(fields);
  function paint(){
    const days=r.time.slice(0,10).map((date,i)=>btn('pickDate',name(i),'<small>'+dayLabel(date,i).replace('週','')+'</small><b>'+Number(date.slice(-2))+'</b>',i,i===idx?'wa-active':'')).join('');
    if(metric==='air'){
      host.innerHTML=bar('空氣品質')+'<div class="wa-chart-body"><h2>'+num(a.us_aqi)+' · '+airLabel(a.us_aqi)+'</h2><p>美國空氣品質指標（AQI）</p><div class="wa-band wa-airscale"><i style="left:'+clamp(a.us_aqi/3,1,99)+'%"></i></div>'+
        '<section>'+[['PM₂.₅','pm2_5'],['PM₁₀','pm10'],['臭氧','ozone'],['二氧化氮','nitrogen_dioxide']].filter(([,k])=>ok(a[k])).map(([v,k])=>part(v,num(a[k],1)+' µg/m³')).join('')+'</section><p>資料來源　CAMS · Open-Meteo</p></div>';
      return;
    }
    if(metric==='moon'){
      const p=phase();
      host.innerHTML=bar('月相')+'<div class="wa-chart-body"><h2>'+p.name+'</h2><p>照明度約 '+p.lit+'%</p><div class="wa-phase-list">'+r.time.map((_,j)=>{
        const m=phase(Date.now()+j*86400000);
        return part(name(j),m.name+'　'+m.lit+'%');
      }).join('')+'</div><p>依平均月相週期估算</p></div>';
      return;
    }
    if(metric==='sunset'){
      host.innerHTML=bar('日出與日落')+'<div class="wa-chart-body"><h2>'+clock(r.sunrise?.[0])+' – '+clock(r.sunset?.[0])+'</h2><p>當地時間</p><section>'+r.time.map((t,i)=>part(name(i),clock(r.sunrise?.[i])+'　'+clock(r.sunset?.[i]))).join('')+'</section></div>';
      return;
    }
    const [title,key,fmt,color]=fields[metric];
    host.innerHTML=bar('天氣狀況')+'<div class="wa-dates">'+days+'</div><div class="wa-chart-body"><p class="wa-chart-date">'+name(idx)+'</p>'+
      '<div class="wa-metric-head"><div><strong></strong><small></small></div><label>'+icon('graph',19)+'<span>'+title+'</span>'+icon('down',13)+'<select aria-label="預報項目">'+graphKeys.map(k=>'<option value="'+k+'"'+(k===metric?' selected':'')+'>'+fields[k][0]+'</option>').join('')+'</select></label></div><div class="wa-graph"></div><section class="wa-graph-summary"></section></div>';
    const one=q=>host.querySelector(q);
    const dates=one('.wa-dates'),active=one('.wa-active');
    dates.scrollLeft=active.offsetLeft+active.clientWidth/2-dates.clientWidth/2;
    one('select').onchange=e=>{metric=e.target.value;paint()};
    const indices=h.time.map((t,j)=>t.startsWith(r.time[idx])?j:-1).filter(j=>j>=0);
    const valid=indices.filter(j=>ok(h[key]?.[j])),nums=valid.map(j=>h[key][j]);
    const graph=one('.wa-graph');
    if(!valid.length){graph.textContent='這一天暫無此項預報';return}
    const min=Math.min(...nums),max=Math.max(...nums),percent=['rain','humid','cloud'].includes(metric),zero=percent||['uv','wind','gust','amount','look'].includes(metric);
    const from=zero?0:Math.floor(min-1),to=percent?100:Math.max(from+1,Math.ceil(max+(zero?0:1)));
    const x=i=>8+304*i/Math.max(1,indices.length-1),y=v=>191-158*(v-from)/(to-from);
    const dots=indices.map((j,i)=>ok(h[key]?.[j])?[x(i),y(h[key][j])]:null);
    let grid='',marks='',line='',fill='',block=[];
    function finish(){
      if(!block.length)return;
      const path='M'+block.map(([a,b])=>a.toFixed(2)+' '+b.toFixed(2)).join('L');
      line+=path;fill+=path+'L'+block.at(-1)[0]+' 191H'+block[0][0]+'Z';block=[];
    }
    dots.forEach((point,i)=>{
      if(!point){finish();return}
      block.push(point);
      if(i%3===0){
        const j=indices[i];marks+='<text x="'+point[0]+'" y="210">'+h.time[j].slice(11,13)+'</text>';
        grid+='<path d="M'+point[0]+' 33V191"/>';
      }
    });finish();
    for(let j=0;j<=4;j++)grid+='<path d="M8 '+(33+j*39.5)+'H312"/>';
    graph.style.setProperty('--plot',color);
    graph.innerHTML='<div class="wa-graph-icons">'+indices.filter((_,i)=>i%3===0).map(j=>symbol(h.weather_code?.[j],h.is_day?.[j],22)).join('')+'</div>'+
      '<svg viewBox="0 0 320 220" preserveAspectRatio="none"><defs><linearGradient id="waPlotFill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".43"/><stop offset="1" stop-color="'+color+'" stop-opacity=".03"/></linearGradient></defs><g stroke="white" stroke-width=".7" opacity=".2" stroke-dasharray="3 3">'+grid+'</g>'+
      '<path d="'+fill+'" fill="url(#waPlotFill)"/><path d="'+line+'" fill="none" stroke="'+color+'" stroke-width="2.65" stroke-linejoin="round" stroke-linecap="round"/><g fill="white" opacity=".77" text-anchor="middle" font-size="11.5">'+marks+'</g>'+
      '<path class="wa-cursor" stroke="#fff" stroke-opacity=".76" stroke-width="1"/><circle class="wa-point" r="5.4" fill="'+color+'" stroke="white" stroke-width="2"/></svg>';
    graph.tabIndex=0;graph.setAttribute('role','slider');graph.setAttribute('aria-label',title);
    graph.setAttribute('aria-valuemin','0');graph.setAttribute('aria-valuemax',String(indices.length-1));
    const currentIndex=indices.findIndex(j=>j===focus);
    function pick(i){
      const near=valid.reduce((a,b)=>Math.abs(b-indices[0]-i)<Math.abs(a-indices[0]-i)?b:a);
      focus=near;
      const ix=indices.indexOf(near),[cx,cy]=dots[ix],value=fmt(h[key][near]),tm=clock(h.time[near]);
      one('.wa-point').setAttribute('cx',cx);one('.wa-point').setAttribute('cy',cy);
      one('.wa-cursor').setAttribute('d','M'+cx+' 31V191');
      one('.wa-metric-head strong').textContent=value;
      one('.wa-metric-head small').textContent=tm+' · '+desc(h.weather_code?.[near]);
      graph.setAttribute('aria-valuenow',String(ix));graph.setAttribute('aria-valuetext',tm+' '+value);
      const wind=h.wind_speed_10m?.[near],wdir=h.wind_direction_10m?.[near],wet=h.precipitation_probability?.[near];
      one('.wa-graph-summary').innerHTML=part('最高'+title,fmt(max))+part('最低'+title,fmt(min))+
        (metric!=='temp'&&ok(h.temperature_2m?.[near])?part('氣溫',u.deg(h.temperature_2m[near])):'')+
        (ok(wet)&&metric!=='rain'?part('降雨機率',wet+'%'):'')+
        (ok(wind)?part('風',windDir(wdir)+'風 '+u.speed(wind)+' '+u.u.wind):'');
    }
    pick(currentIndex<0?12:currentIndex);
    const choose=e=>{
      const rect=graph.getBoundingClientRect(),i=clamp(Math.round(((e.clientX-rect.left)/rect.width*320-8)/304*(indices.length-1)),0,indices.length-1);
      if(focus!==indices[i]){pick(i);haptic(2)}
    };
    graph.onpointerdown=e=>{if(e.isPrimary){selecting=true;graph.setPointerCapture(e.pointerId);choose(e)}};
    graph.onpointermove=e=>{if(selecting&&e.isPrimary)choose(e)};
    graph.onpointerup=graph.onpointercancel=()=>{selecting=false};
    graph.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();pick(indices.indexOf(focus)+(e.key==='ArrowRight'?1:-1))}};
  }
  host.onclick=e=>{
    const b=e.target.closest('[data-wa=pickDate]');if(!b||special)return;
    idx=Number(b.dataset.id);focus=idx===0?current:-1;paint();haptic(4);
  };
  paint();
  return ()=>{host.onclick=null};
}
window.PhoneWeatherChart={open};
})();
