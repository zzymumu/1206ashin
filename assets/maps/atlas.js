import {L,VectorTile,Pbf} from './engine.js';
import {kinds,category,clean,unique} from './geo.mjs';
import {paths} from './icons.js';

// OpenMapTiles data is decoded once per source tile. Leaflet supplies touch
// gestures, tile lifetimes and projection. All painting uses local Canvas 2D.
const homeTiles={'14/13724/7014':'xinyi.pbf','13/6862/3507':'taipei.pbf'};
const ratio=Math.min(2,window.devicePixelRatio||1);
const colors={park:'#b5e5b3',wood:'#a4dba6',grass:'#c3e8b6',pitch:'#a4d9a4',playground:'#b9e3ad',cemetery:'#c7e4bf',
  hospital:'#ffdcd9',school:'#f5e3c8',university:'#f8e8cc',kindergarten:'#f9eacf',industrial:'#dfdfe6',retail:'#f6e9dc',
  commercial:'#f4eae0',water:'#9bd5fc',waterway:'#9bd5fc',stadium:'#cde2c4',farmland:'#e1ecd1',building:'#e6e2de'};
const darkAtlas=()=>document.documentElement.dataset.appearance==='dark';
const nightColors={park:'#254638',wood:'#1d3f32',grass:'#274637',pitch:'#214230',playground:'#264534',cemetery:'#324539',
  hospital:'#422c35',school:'#40392d',university:'#413a2d',kindergarten:'#463e30',industrial:'#2c2d39',retail:'#372f2d',
  commercial:'#352f2f',water:'#153957',waterway:'#153957',stadium:'#254232',farmland:'#2d4032',building:'#303339'};
const streets={motorway:11,trunk:10,primary:9,secondary:8,tertiary:7,minor:5,service:3,path:1.7,track:1.5,busway:3,rail:2,transit:2};
const glyphs={};

function decode(buffer,meta){
  const {layers}=new VectorTile(new Pbf(new Uint8Array(buffer)));
  const tile={...meta,fills:new Map(),roads:new Map(),labels:[],pois:[]};
  function add(dict,key,lines,closed){
    let path=dict.get(key);
    if(!path){path=new Path2D();dict.set(key,path)}
    for(const line of lines){
      if(!line.length)continue;
      path.moveTo(line[0].x,line[0].y);
      for(let i=1;i<line.length;i++)path.lineTo(line[i].x,line[i].y);
      if(closed)path.closePath();
    }
  }
  for(const id of ['park','landcover','landuse','waterway','water','building','transportation','transportation_name','place','poi','water_name']){
    const layer=layers[id];
    if(!layer)continue;
    for(let i=0;i<layer.length;i++){
      const f=layer.feature(i), p=f.properties, c=p.class, s=p.subclass;
      const name=p['name:zh-Hant']||p['name:zh']||p.name||p['name:en'];
      const geom=()=>{
        const lines=f.loadGeometry();
        if(layer.extent!==4096)for(const line of lines)for(const a of line)a._multiplyBy(4096/layer.extent);
        return lines;
      };
      if(id==='transportation'){
        if(streets[c]&&f.type===2)add(tile.roads,(p.brunnel==='tunnel'&&c!=='transit'&&c!=='rail')?'tunnel':c,geom(),false);
      }else if(id==='transportation_name'){
        if(!name||!streets[c]||['service','track','path','transit','rail'].includes(c)||f.type!==2)continue;
        for(const line of geom()){
          let best=0,label;
          for(let j=1;j<line.length;j++){
            const a=line[j-1],b=line[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
            if(len<=best)continue;
            best=len;
            label={name,x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(dy,dx),len,size:streets[c],kind:'road'};
          }
          if(label&&best>18)tile.labels.push(label);
        }
      }else if(['place','poi','water_name'].includes(id)){
        if(!name||f.type!==1||s==='subway_entrance'||c==='entrance')continue;
        const point=geom()[0]?.[0];
        if(!point||point.x<0||point.y<0||point.x>=4096||point.y>=4096)continue;
        const {x,y}=point, kind=id==='poi'?category(c,s):'area';
        const item={x,y,name,latin:p['name:en'],kind,c,s,rank:+p.rank||20};
        if(id==='poi'){
          tile.pois.push(item);
          if(kind==='pin'||s==='bicycle_rental')continue;
        }else if(c==='hamlet'||c==='quarter')continue;
        tile.labels.push(item);
      }else{
        const shade=['landuse','landcover'].includes(id)?c:id;
        if(colors[shade])add(tile.fills,shade,geom(),f.type===3);
      }
    }
  }
  return tile;
}
function paint(canvas,tile,coords,mode){
  const ctx=canvas.getContext('2d'),zoom=coords.z;
  const dark=darkAtlas(),fills=dark?nightColors:colors;
  const asphalt=dark?'#525762':'#fff',roadEdge=dark?'#26292f':'#d7d5d0';
  const highway=dark?'#c79b56':'#ffdc84',highwayEdge=dark?'#765c3a':'#e2b264';
  const factor=2**(zoom-1-tile.z),unit=factor/8;
  const width=Math.min(2.5,Math.max(.14,2**((zoom-16)*.64)));
  ctx.save();
  ctx.scale(ratio,ratio);ctx.fillStyle=dark?'#202329':'#f2f0eb';ctx.fillRect(0,0,512,512);
  ctx.translate((tile.x*factor-coords.x)*512,(tile.y*factor-coords.y)*512);
  ctx.scale(unit,unit);
  ctx.lineCap='round';ctx.lineJoin='round';
  function stroke(path,color,w){
    if(!path)return;
    ctx.strokeStyle=color;ctx.lineWidth=w/unit;ctx.stroke(path);
  }
  for(const [key,path] of tile.fills){
    if(key==='building'&&zoom<16)continue;
    if(key==='waterway'){stroke(path,fills.waterway,2*width);continue}
    ctx.fillStyle=fills[key];ctx.fill(path,'nonzero');
    if(key==='building'&&zoom>=17)stroke(path,dark?'#43464d':'#d6d2cd',.7);
  }
  const road=tile.roads;
  stroke(road.get('tunnel'),dark?'#353944':'#e4e2df',6*width);
  if(zoom>=16)for(const key of ['path','track'])stroke(road.get(key),dark?'#777d8699':'#fffc',1.65*width);
  const order=['service','busway','minor','tertiary','secondary','primary','trunk','motorway'];
  for(const edge of [true,false])for(const key of order){
    const w=streets[key]*width;
    if(w<.85||edge&&w<3)continue;
    const major=key==='motorway'||key==='trunk'||(mode==='drive'&&key==='primary');
    stroke(road.get(key),edge?(major?highwayEdge:roadEdge):major?highway:asphalt,w+(edge?1.2:0));
  }
  for(const key of ['rail','transit']){
    if(mode==='rail'){
      stroke(road.get(key),dark?'#16191f':'#fff',7);
      stroke(road.get(key),dark?(key==='rail'?'#fa8a5b':'#509efe'):(key==='rail'?'#bd633a':'#3268bc'),4);
    }else if(key==='rail')stroke(road.get(key),dark?'#737783':'#b9b7b3',Math.max(width*2,1));
  }
  ctx.restore();
}
function labelScore(item,zoom,mode){
  const {kind,c,s,name,rank,size}=item;
  if(kind==='road')return zoom<14&&size<8?Infinity:25-size*1.85;
  if(kind==='area'){
    if(c==='country')return zoom>7?Infinity:0;
    if(c==='state')return zoom>9?Infinity:1;
    if(c==='city')return zoom>14?Infinity:2;
    if(c==='suburb')return zoom>16||zoom<12?Infinity:8;
    if(c==='village'&&zoom>=14)return Infinity;
    return zoom>=16?Infinity:12;
  }
  if(kind==='rail'&&c!=='bus')return mode==='rail'?0:4;
  if(c==='bus'&&mode!=='rail'&&zoom<18)return Infinity;
  if(zoom<15||name.length>43)return Infinity;
  if(kind==='sight'&&s==='attraction')return 3+Math.min(rank/20,3);
  if(kind==='green')return 10+Math.min(rank/32,9);
  if(s==='mall')return 12+rank/30;
  if(mode==='rail'&&kind==='rail')return 7;
  if(mode==='drive'&&kind==='park')return 9;
  if(mode!=='explore'&&zoom<17)return Infinity;
  return (kind==='sight'?18:kind==='food'||kind==='cafe'?27:32)+rank/18;
}
function symbol(ctx,kind,x,y,r){
  const [,color,key]=kinds[kind];
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle=color;ctx.strokeStyle='#fff';ctx.lineWidth=1.45;
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
  const scale=r/16;ctx.scale(scale,scale);ctx.translate(-12,-12);
  ctx.lineWidth=2.55;
  ctx.fillStyle='#fff';
  const path=glyphs[key]||(glyphs[key]=new Path2D(paths[key]));
  if(['star','leaf','cross'].includes(key))ctx.fill(path);else ctx.stroke(path);
  ctx.restore();
}
// Place all labels for the viewport together so text never splits at tile edges.
function writeLabels(ctx,items,w,h,zoom){
  const dark=darkAtlas();
  const boxes=[],names=new Set(),hits=[];
  ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineCap='round';
  const clear=(x,y,a,b)=>x-a>=0&&x+a<=w&&y-b>=0&&y+b<=h&&!boxes.some(o=>Math.abs(x-o.x)<a+o.a+4&&Math.abs(y-o.y)<b+o.b+4);
  items.sort((a,b)=>a.score-b.score||(b.len||0)-(a.len||0));
  for(const item of items){
    const {px:x,py:y,kind,name}=item;
    if(names.has(name)||kind!=='road'&&item.score>18&&zoom<=16&&hits.length>32)continue;
    const road=kind==='road',area=kind==='area',poi=!road&&!area,major=kind==='rail'||item.score<7;
    const size=road?(item.size>=8?12:10.5):area?(zoom<12?16:17):major?13:11.5;
    const radius=major?10:8.5;
    ctx.font=`${area||major?650:500} ${size}px -apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans CJK TC",sans-serif`;
    const width=ctx.measureText(name).width;
    if(width>165||road&&width>item.length+23)continue;
    let a=width/2+2,b=size/2+2,angle=0,dx=0,dy=0;
    if(road){
      angle=item.angle;
      if(angle>Math.PI/2)angle-=Math.PI;
      if(angle< -Math.PI/2)angle+=Math.PI;
      const sin=Math.abs(Math.sin(angle)),cos=Math.abs(Math.cos(angle));
      [a,b]=[a*cos+b*sin,b*cos+a*sin];
    }
    if(poi){
      const separation=zoom>=18?51:zoom===17?64:zoom===16?78:91;
      if(hits.some(o=>Math.hypot(x-o.x,(y-o.y)*1.14)<separation)||!clear(x,y,radius,radius))continue;
      const gap=radius+2;
      const options=[[0,gap+b],[gap+a,0],[-gap-a,0],[0,-gap-b]];
      const pos=options.find(([i,j])=>clear(x+i,y+j,a,b));
      if(!pos)continue;
      [dx,dy]=pos;
      symbol(ctx,kind,x,y,radius);
      boxes.push({x,y,a:radius,b:radius});
      hits.push({x,y,dx,dy,a,b,point:item.point});
    }else if(!clear(x,y,a,b))continue;
    boxes.push({x:x+dx,y:y+dy,a,b});
    names.add(name);
    ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(angle);
    ctx.textAlign='center';ctx.strokeStyle=dark?'#15181df2':'rgba(255,255,255,.94)';ctx.lineWidth=3;
    ctx.fillStyle=dark?(road?'#c8ccd4':area?'#f2f4fa':'#d8e3f6')
      :(road?'#767578':area?'#565967':kinds[kind][1]);
    ctx.strokeText(name,0,0);ctx.fillText(name,0,0);ctx.restore();
  }
  return hits;
}


const base=new URL('.',import.meta.url);
export {L};
export function createAtlas(container,mode,events){
  const map=L.map(container,{attributionControl:false,zoomControl:false,zoomAnimation:false,markerZoomAnimation:false,fadeAnimation:false,
    minZoom:3,maxZoom:19,worldCopyJump:true,boxZoom:false,tapHold:false,keyboard:true}).setView(events.center||[25.03225,121.5643],16);
  const pane=map.createPane('streetLabels');
  pane.style.zIndex='350';pane.style.pointerEvents='none';
  const canvas=L.DomUtil.create('canvas','leaflet-zoom-hide',pane);
  const cache=new Map(),requests=new Set(),buffer=65;
  let hits=[],places=[],frame=0,closed=false,catalog,offset=L.point(0,0);
  async function readURL(url,json=false){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9500);
    requests.add(controller);
    try{
      const r=await fetch(url,{signal:controller.signal,credentials:'omit'});
      if(!r.ok)throw Error('底圖暫時無法載入');
      return await (json?r.json():r.arrayBuffer());
    }finally{clearTimeout(timer);requests.delete(controller)}
  }
  async function data(z,x,y){
    const id=`${z}/${x}/${y}`;
    let entry=cache.get(id);
    if(entry){cache.delete(id);cache.set(id,entry);return entry.ready}
    entry={};
    entry.ready=(async()=>{
      let url;
      if(homeTiles[id])url=new URL(homeTiles[id],base);
      else{
        if(!catalog)catalog=readURL('https://tiles.openfreemap.org/planet',true).catch(e=>{catalog=null;throw e});
        const template=(await catalog)?.tiles?.[0];
        if(!template?.startsWith('https://tiles.openfreemap.org/'))throw Error('無法連接圖資');
        url=template.replace('{z}',z).replace('{x}',x).replace('{y}',y);
      }
      if(closed)return;
      const bytes=await readURL(url);
      if(!closed)entry.tile=decode(bytes,{z,x,y});
      return entry.tile;
    })().catch(e=>{cache.delete(id);throw e});
    cache.set(id,entry);
    while(cache.size>16)cache.delete(cache.keys().next().value);
    return entry.ready;
  }
  function project(tile,item){
    return L.point(tile.x*4096+item.x,tile.y*4096+item.y);
  }
  function pointRecord(tile,item){
    const {lat,lng}=map.unproject(project(tile,item),tile.z+4);
    return {lat,lon:lng,name:item.name,kind:item.kind,latin:item.latin};
  }
  function labels(){
    frame=0;
    if(closed)return;
    const zoom=map.getZoom();
    if(!Number.isInteger(zoom))return;
    const bounds=map.getPixelBounds(),size=map.getSize(),w=size.x+2*buffer,h=size.y+2*buffer;
    offset=map.containerPointToLayerPoint([-buffer,-buffer]);
    L.DomUtil.setPosition(canvas,offset);
    canvas.width=w*ratio;canvas.height=h*ratio;canvas.style.width=w+'px';canvas.style.height=h+'px';
    const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);
    const candidates=[];places=[];
    const seen=new Set(),world=256*2**zoom;
    for(const node of Object.values(grid._tiles)){
      const tile=node.el.source;
      if(node.coords.z!==zoom||!tile||seen.has(tile))continue;
      seen.add(tile);
      const unit=2**(zoom-tile.z-4);
      const start=project(tile,{x:0,y:0}).multiplyBy(unit).subtract(bounds.min).add([buffer,buffer]);
      start.x+=Math.round((w/2-start.x-2048*unit)/world)*world;
      for(const item of tile.pois){
        const x=start.x+item.x*unit,y=start.y+item.y*unit;
        if(x>=-300&&x<w+300&&y>=-300&&y<h+300)places.push(pointRecord(tile,item));
      }
      for(const item of tile.labels){
        const px=start.x+item.x*unit,py=start.y+item.y*unit;
        if(px<0||px>w||py<0||py>h)continue;
        const score=labelScore(item,zoom,mode);
        if(!Number.isFinite(score))continue;
        candidates.push({...item,px,py,length:item.len*unit,score,point:item.kind!=='road'&&pointRecord(tile,item)});
      }
    }
    hits=writeLabels(ctx,candidates,w,h,zoom);
    const meters=map.distance(map.containerPointToLatLng([0,0]),map.containerPointToLatLng([82,0]));
    const power=10**Math.floor(Math.log10(meters)),n=(meters/power>=5?5:meters/power>=2?2:1)*power;
    events.scale(n,82*n/meters);
    events.error(Object.values(grid._tiles).some(t=>t.current&&t.el.failed&&map.getPixelBounds().intersects(L.bounds(t.coords.scaleBy(L.point(512,512)),t.coords.scaleBy(L.point(512,512)).add([512,512])))));
  }
  const schedule=()=>{if(!closed&&!frame)frame=requestAnimationFrame(labels)};
  const Grid=L.GridLayer.extend({
    createTile(coords,done){
      const el=document.createElement('canvas');
      el.width=el.height=512*ratio;
      const z=Math.min(14,coords.z-1),factor=2**(coords.z-z-1),x=Math.floor(coords.x/factor),y=Math.floor(coords.y/factor);
      data(z,x,y).catch(e=>{
        if(closed||z!==14||!homeTiles[`13/${x>>1}/${y>>1}`])throw e;
        return data(13,x>>1,y>>1);
      }).then(tile=>{
        if(closed||el.discarded||!tile)return;
        el.source=tile;el.sourceCoords=coords;
        paint(el,tile,coords,mode);
        done(null,el);schedule();
      }).catch(error=>{
        if(closed||el.discarded)return;
        el.failed=true;
        done(error,el);schedule();
      });
      return el;
    }
  });
  const grid=new Grid({tileSize:512,updateWhenIdle:true,keepBuffer:1,maxZoom:19,minZoom:3});
  grid.on('tileunload',e=>{e.tile.discarded=true;e.tile.source=null;e.tile.width=0});
  grid.addTo(map);
  // Redraw decoded tiles in place so switching appearance needs no network.
  const appearance=new MutationObserver(()=>{
    if(closed)return;
    for(const {el} of Object.values(grid._tiles)){
      if(el.source)paint(el,el.source,el.sourceCoords,mode);
    }
    schedule();
  });
  appearance.observe(document.documentElement,{attributes:true,attributeFilter:['data-appearance']});
  map.on('moveend zoomend resize',schedule);
  map.on('zoomstart',()=>{canvas.style.visibility='hidden'});
  map.on('zoomend',()=>{canvas.style.visibility='visible'});
  map.on('dragstart',events.drag);
  let hold,touchAt=0;

  function down(e){
    cancel();
    if(e.button!==0||!e.isPrimary||e.target.closest('.leaflet-marker-icon'))return;
    const x=e.clientX,y=e.clientY;
    hold={id:setTimeout(()=>{
      const ll=map.mouseEventToLatLng(e).wrap();
      touchAt=Date.now();events.pin({lat:ll.lat,lon:ll.lng,kind:'pin',name:'已標示的位置'});
    },550),x,y};
  }
  function cancel(){if(hold){clearTimeout(hold.id);hold=null}}
  function move(e){if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>8)cancel()}
  const handlers={pointerdown:down,pointermove:move,pointerup:cancel,pointerleave:cancel,pointercancel:cancel,contextmenu:e=>e.preventDefault()};
  for(const [name,fn] of Object.entries(handlers))container.addEventListener(name,fn,true);
  map.on('dragstart zoomstart',cancel);
  map.on('click',e=>{
    if(Date.now()-touchAt<650)return;
    const p=e.layerPoint.subtract(offset);
    const hit=hits.find(o=>Math.hypot(p.x-o.x,p.y-o.y)<16||Math.abs(p.x-o.x-o.dx)<=o.a+2&&Math.abs(p.y-o.y-o.dy)<=o.b+2);
    if(hit)events.select(hit.point);
    else events.blank(e.latlng.wrap());
  });
  function find(q,kind,limit=12){
    const key=clean(q),center=map.getCenter().wrap();
    return unique(places.filter(p=>(!kind||kind===p.kind)&&(!key||clean(p.name).includes(key)||clean(p.latin).includes(key)))
      .map(p=>({...p,meters:map.distance(center,[p.lat,p.lon])}))
      .sort((a,b)=>(clean(b.name)===key)-(clean(a.name)===key)||a.meters-b.meters),limit);
  }
  return {map,find,
    repaint(newMode){mode=newMode;grid.redraw();schedule()},
    destroy(){
      closed=true;appearance.disconnect();cancel();cancelAnimationFrame(frame);
      for(const [name,fn] of Object.entries(handlers))container.removeEventListener(name,fn,true);
      requests.forEach(c=>c.abort());cache.clear();map.remove();
    }
  };
}
