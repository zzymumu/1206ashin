/* Local wallpaper gallery and paired screen editor. */
(()=>{
'use strict';
const wpGlyphs=(()=>{
  const ink=' fill="currentColor" stroke="none"';
  const p=(d,attr='')=>'<path d="'+d+'"'+attr+'/>';
  const dot=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+ink+'/>';
  const box=(x,y,w,h,r=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"/>';
  const ring='<circle cx="12" cy="12" r="9.8"/>';
  const photo=box(1.8,4,20.4,16,3)+dot(7.1,9,1.65)+p('M2.3 17.5 7.8 13l3.4 2.8 5.6-6.1 5.4 5.8');
  const rays=Array.from({length:8},(_,i)=>p('M12 1v2.8',' transform="rotate('+i*45+' 12 12)"')).join('');
  const flower=['ffb31b','f1d51a','76ca37','1bcf9a','2998fb','6554dd','ef48a3','ff5537'].map((color,i)=>
    '<ellipse cx="12" cy="6.15" rx="3.2" ry="5.55" transform="rotate('+i*45+' 12 12)" fill="#'+color+'" fill-opacity=".81" stroke="none"/>').join('');
  const gradient=Array.from({length:17},(_,i)=>{
    const w=Math.sqrt(9.1**2-(i-8)**2);
    return p('M'+(12-w)+' '+(4+i)+'H'+(12+w),' stroke-width="1.15" opacity="'+(i+1)/18+'"');
  }).join('');
  return {
    back:p('M15.8 3.5 7.2 12l8.6 8.5',' stroke-width="2.4"'),
    close:p('M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4',' stroke-width="2"'),
    plus:p('M12 3v18M3 12h18',' stroke-width="2"'),
    more:dot(4.6,12,1.8)+dot(12,12,1.8)+dot(19.4,12,1.8),
    trash:p('M3 5.6h18M9 5.5V4q0-1.8 1.8-1.8h2.4Q15 2.2 15 4v1.5M5 6l.9 13q.2 2.7 2.5 2.7h7.2q2.3 0 2.5-2.7L19 6M10 9.5l.2 8.2M14 9.5l-.2 8.2'),
    check:p('M3.8 12.2 9.5 18 20.5 5.7',' stroke-width="2.35"'),
    lock:box(4.8,10,14.4,11.8,2.5)+p('M7.6 10V6.8a4.4 4.4 0 1 1 8.8 0V10'),
    home:p('M1.7 11.4 12 2.9l10.3 8.5M4.3 9.5v10q0 1.6 1.6 1.6h3.6V15q0-1 1-1h3q1 0 1 1v6.1h3.6q1.6 0 1.6-1.6v-10'),
    photos:flower,
    library:p('M2 13V5.5q0-2.6 2.6-2.6h10.2Q17 2.9 17 5')+box(5.8,7,16.4,14,2.5)+dot(10.1,11.1,1.4)+p('M6.3 18.9 11 14.6l2.4 2 4.4-4.8 4.4 4.8'),
    photo,image:photo,
    palette:p('M12 2a10 10 0 1 0 0 20c1.6 0 2.5-1 2-2.4l-.7-1.8c-.6-1.8.2-2.9 2.1-2.9H18c3 0 4.5-2 3.9-5C21 5.5 17 2 12 2Z')+
      dot(6,12.3,1.4)+dot(8,7.6,1.4)+dot(13,6.4,1.4)+dot(17.4,9.5,1.4),
    gradient:ring+gradient,
    blur:p('M12 1.6c-1.7 2.6-7.4 8.1-7.4 13a7.4 7.4 0 1 0 14.8 0c0-4.9-5.7-10.4-7.4-13Z')+p('M12 2.3v19a6.9 6.9 0 0 0 7-6.7c0-4-4.6-9.4-7-12.3Z',ink+' opacity=".56"'),
    reset:p('M3 4v6h6M3 10a9.2 9.2 0 1 1 1 6.7'),
    pair:box(1.3,3,9,18,2.5)+box(13.7,3,9,18,2.5)+p('M5 5.8h1.6M17.4 5.8H19'),
    type:p('M1.3 19.2 5.5 8.6l4.2 10.6M2.7 16h5.6M11.1 19.2 16.7 4l5.7 15.2M13.1 14.3h7.3'),
    crop:p('M5.5 1.7v14.8q0 2 2 2h14.8M1.7 5.5h14.8q2 0 2 2v14.8'),
    minus:p('M3 12h18',' stroke-width="2"'),
    zoom:'<circle cx="10.2" cy="10.2" r="7.8"/>'+p('M16 16l5.8 5.8M6.7 10.2h7M10.2 6.7v7'),
    grid:box(2.5,2.5,7.4,7.4)+box(14.1,2.5,7.4,7.4)+box(2.5,14.1,7.4,7.4)+box(14.1,14.1,7.4,7.4),
    arrow:p('M3 12h18m-8-8 8 8-8 8'),
    swatch:box(2.2,2,7.1,19.6,2.2)+dot(5.8,18,1.05)+p('M2.2 8h7.1m-7.1 5h7.1M9.3 9l4.4-4.4q1.3-1.3 2.6 0l2.6 2.6q1.3 1.3 0 2.6L9 20M15 14.5h4.7q2.1 0 2.1 2.1v3q0 2-2.1 2H7'),
    eye:p('M1.3 12C6 2 18 2 22.7 12 18 22 6 22 1.3 12Z')+'<circle cx="12" cy="12" r="3.65"/>',
    hidden:p('M3 2.5 21 21.5M5.9 6.2Q3.2 8.1 1.4 12q5.5 10.3 15.3 7M9.3 4.9q8.4-2 13.3 7.1-1.2 2.7-3.4 4.5M9.4 9.3a3.8 3.8 0 0 0 5.2 5.4'),
    chevron:p('M8.2 3.5 16.8 12l-8.6 8.5',' stroke-width="2.35"'),
    sun:'<circle cx="12" cy="12" r="5.5"/>'+rays
  };
})();
function wpIcon(name,size=23){
  const px=Number.isFinite(+size)&&+size>0?+size:23;
  const body=Object.prototype.hasOwnProperty.call(wpGlyphs,name)?wpGlyphs[name]:wpGlyphs.photo;
  return '<svg width="'+px+'" height="'+px+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
}

// Local, scalable wallpaper collection. Each scene owns its gradients and
// generates the same image for the picker, customization screen and export.
const wpArt=(()=>{
  const result=[];
  let defs,serial;
  const color=c=>c.startsWith('url(')?c:'#'+c;
  const paint=(id)=>'url(#'+id+')';
  function add(id,name,group,build){
    defs='';serial=0;
    const image=build();
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1170" height="2532" viewBox="0 0 1170 2532"><defs>'+defs+'</defs>'+image+'</svg>';
    result.push({id,name,group,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
  }
  function gradient(kind,attrs,stops){
    const id='c'+(++serial);
    defs+='<'+kind+'Gradient id="'+id+'" gradientUnits="userSpaceOnUse" '+attrs+'>'+
      stops.map((s,i)=>{
        const [t,c,a=1]=Array.isArray(s)?s:[i/(stops.length-1),s];
        return '<stop offset="'+t+'" stop-color="#'+c+'" stop-opacity="'+a+'"/>';
      }).join('')+'</'+kind+'Gradient>';
    return paint(id);
  }
  const line=(x,y,u,v,s)=>gradient('linear','x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"',s);
  const light=(x,y,w,h,s,angle=0)=>gradient('radial','cx="0" cy="0" r="1" gradientTransform="translate('+x+' '+y+') rotate('+angle+') scale('+w+' '+h+')"',s);
  const rect=(x,y,w,h,c,a=1,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color(c)+'" opacity="'+a+'"/>';
  const path=(d,c,a=1)=>'<path d="'+d+'" fill="'+color(c)+'" opacity="'+a+'"/>';
  const edge=(d,c,w,a=1)=>'<path d="'+d+'" fill="none" stroke="'+color(c)+'" stroke-width="'+w+'" stroke-opacity="'+a+'" stroke-linecap="round"/>';
  const disk=(x,y,r,c,a=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color(c)+'" opacity="'+a+'"/>';
  const wash=(c,a)=>rect(0,0,1170,2532,c,a);
  const sky=stops=>wash(line(0,0,0,2532,stops));
  const bloom=(x,y,w,h,c,a=1,r=0)=>wash(light(x,y,w,h,[[0,c,a],[.5,c,a*.38],[1,c,0]],r));

  // A fold is bounded by two cubic splines. Internal reflection, coloured
  // refraction and narrow white glints follow those same smooth contours.
  function fold(outer,inner,base,lit,deep,rim='ffffff',strength=1){
    const curve=pts=>'M'+pts.slice(0,2).join(' ')+'C'+pts.slice(2).join(' ');
    const reverse=pts=>{
      let s='L'+pts.slice(-2).join(' ')+'C';
      for(let i=pts.length-4;i>=0;i-=2)s+=pts[i]+' '+pts[i+1]+' ';
      return s+'Z';
    };
    const at=t=>outer.map((v,i)=>Math.round(v+(inner[i]-v)*t));
    const face=(a,b)=>curve(at(a))+reverse(at(b));
    const a=curve(outer),b=curve(inner);
    const id='f'+(++serial);
    defs+='<clipPath id="'+id+'"><path d="'+face(0,1)+'"/></clipPath>';
    let out=path(face(0,1),base,strength)+'<g clip-path="url(#'+id+')">';
    out+=path(face(0,1),lit)+path(face(0,1),deep);
    // Graduated rims with an inner dark edge, as in a polished glass surface.
    for(const [size,alpha] of [[124,.026],[86,.036],[54,.046],[34,.059],[21,.064],[12,.09],[7,.17]]){
      out+=edge(a,rim,size,alpha)+edge(b,'130933',size,.68*alpha);
    }
    out+=edge(a,'ffffff',4.2,.73)+edge(b,rim,6,.55);
    out+='</g>'+edge(a,rim,1.4,.82)+edge(b,'ffffff',1.7,.38);
    return out;
  }
  const glint=(x,y,w,h,c,a,r=0)=>light(x,y,w,h,[[0,c,a],[.46,c,a*.35],[1,c,0]],r);

  add('tide','潮汐藍','流光',()=>
    sky(['06102c','102267','1642dd','050d4c','030524'])+
    bloom(1150,1030,1270,1000,'22eaff',.94,-26)+
    bloom(40,1030,900,550,'7472ff',.78,-40)+
    fold([-140,1310,440,1200,753,524,1430,138],
         [-180,2060,440,2080,870,1090,1420,870],
         line(154,1520,983,630,['070746','2e23da','166df1','25defc']),
         glint(804,633,1040,272,'a8ffff',.84,-43),
         glint(617,1440,810,498,'010322',1,-38),'c9ffff',.9)+
    fold([-120,1186,365,1360,867,414,1194,990,1430,1390,960,1910,120,2790],
         [-200,1872,393,2042,805,942,1030,1360,1200,1690,520,2100,-182,2304],
         line(0,1560,1170,1170,['031371','0058ff','46d8ff','397aff','0a128b']),
         glint(822,890,675,245,'cbffff',.93,-18),
         glint(1155,1510,527,600,'020331',.95,38),'95fbff',.92)+
    fold([-120,2124,452,1894,542,1283,1320,1098],
         [-100,2750,443,2490,1120,2166,1380,1711],
         line(445,1550,871,2320,['14d1f2','426dff','2022b3','050940']),
         glint(710,1483,720,175,'7cfbff',.94,-34),
         glint(101,2247,755,350,'01052c',.95,-47),'b5ffff',.9)+
    bloom(120,2470,1320,420,'010424',.64,-11)
  );
  add('peony','薔薇霧','流光',()=>
    sky(['fff3ec','ffdada','ffb0b9','ed699b','c02f72'])+
    bloom(0,1230,1014,660,'fffbd7',1,-42)+
    fold([-170,1780,468,1433,590,622,1380,762],
         [-180,2680,485,1912,902,1504,1350,1731],
         line(33,1569,1180,1074,['ffaea9','ffebe1','ff89ac','fa2e75']),
         glint(540,1160,730,183,'ffffef',.97,-40),
         glint(1180,1440,515,648,'aa0a59',.95,26),'fff8ec',.87)+
    fold([-130,2488,520,2366,117,986,796,964,1125,951,1269,1205,1390,1652],
         [-160,2778,946,2716,505,1270,877,1290,1042,1301,1204,1820,1430,2260],
         line(200,1402,928,1760,['ffb686','ffead1','ff8197','e21869','9b0e53']),
         glint(608,1141,431,319,'fffbe0',.83,-35),
         glint(855,1695,371,756,'a5095a',.76,13),'fff4cb',.9)+
    fold([-100,1751,463,1354,927,2505,1402,1365],
         [-150,2388,429,1977,935,2980,1398,2064],
         line(0,1880,920,2290,['ffb4a4','fb5379','ffdfbe','ff969b','ff5b8b']),
         glint(637,1917,911,225,'fffedd',.88,23),
         glint(70,2130,614,346,'c30e4d',.77,22),'ffffe8',.88)+
    bloom(809,2355,785,313,'ffced6',.68,18)
  );
  add('amber','琥珀','流光',()=>
    sky(['230c23','4d1128','f95217','66122f','220627'])+
    bloom(42,1340,940,860,'ffb529',.94)+
    fold([-180,1334,341,1357,611,524,1395,681],
         [-180,1749,470,1874,984,1112,1385,1354],
         line(310,841,740,1633,['ffdf63','ff9922','f7521c','a30936','40042b']),
         glint(698,963,889,172,'ffec97',.96,-34),
         glint(1023,1222,474,282,'850429',.84,-4),'ffe183',.87)+
    fold([1370,713,706,816,124,1313,187,1772,266,2317,860,2450,1475,2051],
         [1365,1094,838,1075,374,1614,516,1964,637,2260,1006,2206,1443,1792],
         line(130,1578,1104,1497,['ff7026','ffbc28','f54a10','8f111f','4a1130']),
         glint(291,1331,748,207,'fff3ad',.93,-52),
         glint(651,2241,515,294,'730b29',.89),'ffec8b',.95)+
    fold([-77,1120,215,1410,472,1451,947,1307,1233,1215,1350,1388,1428,1492],
         [-115,1844,271,2240,631,2014,911,1739,1141,1514,1234,1691,1386,1827],
         line(-10,1520,1130,1506,['ef3423','ff8818','ffc944','fd5112','be1939']),
         glint(405,1424,709,225,'fff4be',.8,4),
         glint(148,1931,723,365,'63092d',.97,12),'fff4b8',.9)+
    bloom(940,2320,1214,515,'25042b',.78,-18)
  );
  add('iris','鳶尾紫','流光',()=>
    sky(['e3deff','ccd9ff','a982ff','4e39b9','221755'])+
    bloom(770,853,995,791,'fae5ff',.93,-5)+
    fold([-180,660,270,814,662,807,846,1412,983,1841,747,2211,188,2766],
         [-140,1187,55,1163,325,1062,488,1523,610,1868,469,2057,-180,2294],
         line(162,945,711,1720,['a794ff','8a37fd','c584ff','706eff','251a82']),
         glint(461,940,780,174,'fff8ff',.87,27),
         glint(730,1889,433,620,'2c1089',1,16),'fff1ff',.91)+
    fold([1470,732,752,762,248,1082,94,1571,-11,1898,-34,2226,-81,2629],
         [1450,1300,766,1188,565,1435,389,1814,209,2209,468,2407,602,2741],
         line(76,1669,1164,1096,['302fc0','6f5aff','85c7ff','9a7cff','7136f7']),
         glint(644,999,730,199,'e8fffe',.99,-27),
         glint(315,1836,529,506,'201881',.9,10),'ccfaff',.87)+
    fold([1430,1140,844,1233,812,1594,706,1773,557,2022,135,2015,-110,1900],
         [1430,1900,1056,1912,1060,2012,897,2267,683,2597,121,2517,-145,2393],
         line(91,1951,973,1831,['342696','7368ff','b781ff','e2a6fa','9838de']),
         glint(860,1518,431,139,'ffdffb',1,-57),
         glint(276,2474,583,329,'270f76',.96,24),'f5d9ff',.94)
  );

  // Deterministic terrain and reflections. Vary the scale of the ridges in
  // each layer to imply atmospheric perspective without bitmap dependencies.
  const seeded=seed=>()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  function ridge(points,surface,seed,roughness=13,base=2534){
    const random=seeded(seed);
    let d='M'+points[0].join(' ');
    function segment([x,y],[u,v],amount){
      if(u-x<21){d+='L'+u+' '+v;return}
      const m=[Math.round((x+u)/2),Math.round((y+v)/2+(random()-.5)*amount)];
      segment([x,y],m,amount*.62);segment(m,[u,v],amount*.62);
    }
    for(let i=1;i<points.length;i++)segment(points[i-1],points[i],roughness);
    return path(d+'V'+base+'H'+points[0][0]+'Z',surface);
  }
  function ripples(x,y,reach,h,seed,tint){
    const rand=seeded(seed);
    let out='';
    for(let i=0;i<90;i++){
      const n=rand(),dx=(rand()-.5)*(reach*(1+n*1.8)),top=Math.round(y+n*h);
      const len=Math.round((.07+rand()*.53)*reach*(1-.5*n));
      out+=rect(Math.round(x+dx-len/2),top,len,1+Math.round(4*n),tint,Math.round((.14+rand()*.58)*(1-n)*100)/100,3);
    }
    return out;
  }
  add('moonrise','月影湖','風景',()=>{
    const rand=seeded(32);
    let stars='';
    for(let i=0;i<61;i++)stars+=disk(Math.round(rand()*1170),Math.round(rand()*1160),1+Math.round(rand()*1.5),'e1faff',.18+.12*(i%5));
    return sky([[0,'060e2f'],[.33,'243477'],[.54,'5982c5'],[.692,'ffafa0'],[1,'101b4c']])+
      stars+bloom(747,1174,640,575,'c8f4ff',.58)+bloom(747,1174,216,216,'d2fdff',.68)+
      disk(747,1174,116,line(750,1058,759,1290,['ffffff','fffadd']))+
      ridge([[-1,1305],[154,1376],[243,1332],[461,1496],[601,1434],[705,1484],[971,1283],[1171,1358]],
        line(0,1300,0,1720,['5266a0','db9aaf']),760,39)+
      ridge([[-1,1131],[84,1196],[193,1371],[231,1361],[390,1497],[571,1520],[866,1716],[1171,1725]],
        line(0,1180,0,1760,['263778','7772ac']),31,34)+
      ridge([[-1,1781],[395,1679],[612,1617],[857,1528],[895,1542],[1057,1374],[1171,1302]],
        line(0,1370,0,1716,['21285b','505c9b']),46,30)+
      rect(0,1706,1170,826,line(0,1706,0,2520,['adacf1','476bb4','183a85','081332']))+
      rect(0,1706,1170,826,glint(740,1749,153,700,'fff6e0',.65))+ripples(745,1706,155,602,96,'fffffa')+
      ridge([[-1,1500],[134,1619],[246,1654],[342,1713],[471,1731],[530,1746],[660,1754]],
        line(0,1520,0,1780,['101b4b','283671']),407,12,1756)+
      ridge([[427,1990],[695,1973],[835,1952],[952,1890],[1134,1823],[1171,1780]],
        line(0,1795,0,2000,['0f1d52','1a3164']),76,14,1990)+
      path('M0 2122Q151 2160 264 2204T591 2310Q251 2326 0 2251Z','081136',.62)+
      ridge([[-1,2087],[151,2130],[210,2175],[460,2212],[683,2326],[817,2300],[1171,2343]],
        line(0,2060,0,2500,['0a1940','03071d']),11,21);
  });
  add('afterglow','暮色山嵐','風景',()=>
    sky([[0,'9479b6'],[.26,'f49a9d'],[.51,'ffc486'],[.65,'ffe8bb'],[1,'cc5b55']])+
    bloom(258,1220,881,705,'ffdb94',1)+bloom(311,1239,375,381,'fffdbd',.85)+
    disk(311,1239,173,line(311,1066,311,1412,['fffef2','fff9c7']))+
    ridge([[-1,1379],[122,1305],[211,1361],[454,1264],[526,1299],[698,1227],[759,1256],[1082,1099],[1171,1139]],
      line(0,1124,0,1570,['dd7c76','ffbe8f']),318,29)+
    bloom(316,1348,557,171,'fff0bd',.73)+
    ridge([[-1,1247],[108,1318],[340,1491],[424,1478],[628,1581],[703,1563],[956,1663],[1171,1712]],
      line(0,1260,0,1700,['cf6369','ff9080','ffa978']),640,22)+
    ridge([[-1,1721],[193,1653],[261,1660],[472,1534],[695,1476],[871,1382],[993,1422],[1171,1254]],
      line(0,1285,0,1828,['983561','e46e6b','ffba86']),42,36)+
    bloom(508,1753,1150,133,'ffd698',.65,-13)+
    ridge([[-1,1460],[92,1544],[173,1570],[322,1681],[437,1690],[602,1756],[766,1905],[1171,1961]],
      line(0,1492,0,2012,['762b53','b65061','f7946b']),321,24)+
    ridge([[-1,2154],[282,2035],[594,1875],[684,1862],[891,1713],[1055,1678],[1171,1596]],
      line(0,1580,0,2225,['52214e','9d3455','cc6562']),178,32)+
    ridge([[-1,1806],[94,1892],[275,1947],[484,2107],[545,2128],[802,2328],[953,2356],[1171,2493]],
      line(0,1840,0,2440,['47183e','752249','a74059']),928,17)+
    ridge([[-1,2421],[223,2398],[501,2284],[691,2217],[741,2176],[990,2089],[1171,1964]],
      line(0,1918,0,2477,['46163c','251329']),91,23)
  );
  add('azure','海風','風景',()=>
    sky([[0,'09559d'],[.27,'3aade3'],[.45,'aae1ec'],[.62,'fff5de'],[1,'72cdb7']])+
    bloom(875,1307,806,675,'fffedd',.8)+
    path('M-5 1006Q170 997 229 1012Q380 1007 562 1020L-5 1025Z','fffdf0',.4)+
    path('M624 1080Q727 1063 787 1066Q870 1037 969 1052Q1069 1020 1175 1026V1073Z','ffffed',.52)+
    path('M316 1093Q473 1082 761 1096Q461 1102 316 1093Z','ffffff',.43)+
    disk(814,1307,87,'fffef4')+
    rect(0,1486,1170,1046,line(0,1486,34,2518,['097da8','19bccc','64d8bf','c6eee0']))+
    bloom(815,1518,360,435,'ffffe4',.71)+ripples(814,1488,269,578,734,'fffbe6')+
    ridge([[-1,1295],[128,1357],[181,1350],[326,1436],[495,1483],[564,1500]],
      line(0,1308,130,1502,['327c9b','7fbfbf']),77,11,1502)+
    path('M-5 1374Q166 1386 281 1510L389 1551L462 1557L413 1571H-5Z','1d819a')+
    path('M1174 1692L1036 1729L968 1774L806 1814L784 1823H1174Z','318992')+
    path('M-8 1724Q200 1765 390 1935T917 2190Q1060 2238 1175 2225V2545H-8Z','ecfaf0',.93)+
    path('M-8 1766Q185 1800 382 1964T867 2215Q1030 2272 1175 2259V2545H-8Z',
      line(660,1950,467,2400,['f4ca9c','ffeaca','ffeed8']))+
    path('M-5 1663Q148 1687 276 1776T539 1940Q706 2017 790 2037Q537 1996 290 1811Q148 1711 -5 1675Z','edffff',.61)+
    path('M-2 1489Q77 1556 221 1576L315 1707L504 1800L468 1826L308 1790L-2 1912Z','075660')+
    path('M-1 1470Q74 1528 168 1531L212 1572L291 1607L309 1706L442 1757L503 1800L385 1782L183 1682L-1 1628Z',
      line(0,1505,415,1789,['0f4d46','128367','51ae71']))+
    path('M-5 1862Q136 1854 318 2142L404 2242Q476 2393 838 2538H-5Z',
      line(0,1900,477,2495,['0e7662','05495a','073c4c']))
  );

  add('orbit','日環','幾何',()=>{
    const rings=[
      ['fff5a0','ffb13b','f85917'],['ffdd79','ff6517','dd121f'],
      ['ffaf6e','ff3144','9f0551'],['ff779b','df1556','620a67'],
      ['fe71c2','9822a1','32116b'],['be6cfc','5037bd','160e55'],
      ['7c7dff','2232ac','0f1239'],['454ae8','0c1553','07091e']
    ];
    let out=sky(['080723','171146','411a63','270437'])+bloom(983,1260,1396,762,'ff3e23',.53,34);
    rings.forEach(([a,b,c],i)=>{
      const x=910-i*57,y=1811+i*7,r=1090-i*136;
      out+=disk(x,y,r,line(x-.45*r,y-.92*r,x+.61*r,y+.82*r,[a,b,c]));
      out+=disk(x,y,r,light(x,y,r,r,[[0,c,.26],[.908,c,.05],[.981,a,.01],[1,a,.37]]));
    });
    return out+bloom(73,2432,1056,455,'130736',.55,11);
  });
  add('form','暖調','幾何',()=>
    sky(['fff1d8','ffe8c8','ffcea2','ff9964'])+
    disk(721,1083,307,line(513,853,944,1275,['ff7545','f83230','c52155']))+
    path('M-2 947H51A332 332 0 0 1 383 1279V2120H-2Z',line(27,951,332,1834,['ffaf22','ff7430','f13535']))+
    path('M-2 1702Q236 1702 383 1445L383 1857H-2Z','cd282b',.46)+
    path('M1172 1170H971A684 684 0 0 0 287 1854V2534H1172Z',line(439,1407,1079,1990,['00498a','002855','061b42']))+
    path('M1172 1224H971A630 630 0 0 0 341 1854V2534H1172Z',line(483,1292,937,2049,['04969b','006e82','003c5a']))+
    path('M1172 1408H971A446 446 0 0 0 525 1854V2534H1172Z',line(527,1521,1154,2088,['fef1c3','ffcf68','ff9832']))+
    path('M1172 1617H971A237 237 0 0 0 734 1854V2534H1172Z',line(801,1647,900,2234,['ff6830','e92d35','bb1640']))+
    path('M-2 1594H104A575 575 0 0 1 679 2169V2534H-2Z',line(34,1597,498,2290,['ffefe1','ff94a1','f55061']))+
    path('M-2 1865H103A305 305 0 0 1 408 2170V2534H-2Z',line(14,1882,401,2382,['084574','003453','0b173e']))
  );
  add('prism','青稜','幾何',()=>
    sky(['041721','003634','015659','001929'])+
    bloom(953,1219,1495,524,'008577',.77,-32)+
    path('M-2 671L1172 1380V2235L-2 1538Z',line(826,1164,418,1854,['00d5ad','01867e','032236']))+
    path('M-2 671L1172 1380L773 1532L-2 1066Z',line(71,823,1009,1295,['0e8465','61f9ab','adf84b']))+
    path('M1172 692L365 1180L711 1390L1172 1111Z',line(571,968,964,1219,['003348','029c79','ccff70']))+
    path('M1172 1111L365 1599V2025L1172 1538Z',line(657,1382,815,1692,['b3ff98','18d6ae','016468']))+
    path('M365 1599L-2 1377V1801L365 2025Z',line(0,1480,326,1788,['035966','00293e']))+
    path('M-2 1800L1172 2510V2534H-2Z',line(0,2095,140,2470,['1dbb87','047465','013945']))+
    path('M1172 1538L365 2025L712 2235L1172 1958Z',line(689,1904,829,2139,['004456','007475','21ce86']))+
    path('M1172 1958L225 2534H1172Z',line(685,2235,867,2504,['0b564d','0a233a','07152f']))+
    edge('M0 672L600 1038M365 1600L1172 1111M365 2025L712 2235L1172 1958','c2ffcd',1.8,.5)
  );
  return result;
})();

// The wallpaper crop is expressed as fractions of the overflow after cover.
// No phone or export pixel dimensions are stored in the user's settings.
async function wpImage(blob,frame,gestureLayer,state,onChange,onSwipe){
  const img=new Image(),url=URL.createObjectURL(blob);
  img.alt='';img.draggable=false;img.decoding='async';
  try{
    await new Promise((resolve,reject)=>{
      img.onload=resolve;
      img.onerror=()=>reject(Error('無法讀取這張照片，請改選其他照片。'));
      img.src=url;
    });
  }catch(error){URL.revokeObjectURL(url);throw error}
  finally{img.onload=img.onerror=null}
  const iw=img.naturalWidth,ih=img.naturalHeight;
  if(!iw||!ih){URL.revokeObjectURL(url);throw Error('無法取得照片尺寸。')}
  const views={
    natural:{contrast:1},mono:{mono:true,contrast:1},
    warm:{contrast:1.08,tint:[255,161,40]},cool:{contrast:1.08,tint:[34,159,255]},
    noir:{mono:true,contrast:1.52}
  };
  const el=tag=>document.createElement(tag);
  const surface=el('div'),crop=el('div'),soft=el('canvas');
  const fill='position:absolute;inset:0;width:100%;height:100%;display:block;overflow:hidden;pointer-events:none;';
  surface.style.cssText=fill+'background:#000;isolation:isolate;';
  crop.style.cssText=fill;
  soft.style.cssText=fill+'display:none;';
  img.style.cssText='position:absolute;display:block;max-width:none;max-height:none;object-fit:fill;background:#000;pointer-events:none;';
  crop.append(img);surface.append(crop,soft);frame.append(surface);
  let dead=false,paint=0,base=null,lastTap=null;
  const pointers=new Map(),off=[];
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  function geometry(w,h){
    w=frame.clientWidth||w||1;
    h=frame.clientHeight||h||1;
    const scale=Math.max(w/iw,h/ih)*state.zoom;
    const dx=Math.max(0,scale*iw-w),dy=Math.max(0,scale*ih-h);
    return {w,h,dx,dy,scale,left:state.x*dx,top:state.y*dy,zoom:state.zoom};
  }
  function look(){return Object.hasOwn(views,state.style)?views[state.style]:views.natural}
  // Crop directly in source coordinates even on large panoramas. The RGB
  // calculation mirrors the CSS grayscale, contrast and tinted underlay.
  function draw(canvas,g,w,h,v){
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    if(!ctx)throw Error('照片尺寸過大，請縮小後再試。');
    ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,g.left/g.scale,g.top/g.scale,g.w/g.scale,g.h/g.scale,0,0,w,h);
    if(v===views.natural)return;
    const rows=Math.max(1,Math.floor(524288/w));
    for(let y=0;y<h;y+=rows){
      const px=ctx.getImageData(0,y,w,Math.min(rows,h-y)),d=px.data;
      for(let i=0;i<d.length;i+=4){
        if(v.mono){
          const gray=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
          d[i]=d[i+1]=d[i+2]=(gray-127.5)*v.contrast+127.5;
        }else for(let k=0;k<3;k++){
          const channel=clamp((d[i+k]-127.5)*v.contrast+127.5,0,255);
          d[i+k]=channel*.86+v.tint[k]*.14;
        }
      }
      ctx.putImageData(px,0,y);
    }
  }
  // Three separable box passes approximate a Gaussian. Clamp edge samples so
  // blurring never adds black margins. Use the same raster for preview and
  // export on Safari, including versions with no Canvas2D filter support.
  function blur(g,v){
    const scale=384/Math.max(g.w,g.h);
    const w=Math.max(1,Math.round(g.w*scale)),h=Math.max(1,Math.round(g.h*scale));
    draw(soft,g,w,h,v);
    const ctx=soft.getContext('2d'),px=ctx.getImageData(0,0,w,h);
    const tmp=new Uint8ClampedArray(px.data.length);
    const radius=Math.max(1,Math.round(Math.min(w,h)*.043)),size=radius*2+1;
    function pass(src,dst,n,lines,step,stride){
      for(let j=0;j<lines;j++){
        const start=j*stride;
        for(let k=0;k<3;k++){
          const origin=start+k;
          let sum=0;
          for(let i=-radius;i<=radius;i++)sum+=src[origin+clamp(i,0,n-1)*step];
          for(let i=0;i<n;i++){
            dst[origin+i*step]=sum/size;
            sum+=src[origin+Math.min(n-1,i+radius+1)*step]-src[origin+Math.max(0,i-radius)*step];
          }
        }
      }
    }
    for(let i=0;i<3;i++){
      pass(px.data,tmp,w,h,4,w*4);pass(tmp,px.data,h,w,w*4,4);
    }
    ctx.putImageData(px,0,0);
  }
  function render(){
    if(dead)return;
    state.zoom=clamp(Number(state.zoom)||1,1,6);
    state.x=Number.isFinite(state.x)?clamp(state.x,0,1):.5;
    state.y=Number.isFinite(state.y)?clamp(state.y,0,1):.5;
    if(!frame.clientWidth||!frame.clientHeight)return;
    const g=geometry(),v=look();
    Object.assign(img.style,{width:g.w+g.dx+'px',height:g.h+g.dy+'px',left:-g.left+'px',top:-g.top+'px'});
    const filter=v===views.natural?'none':(v.mono?'grayscale(1) ':'')+'contrast('+v.contrast+')';
    crop.style.filter=filter;crop.style.webkitFilter=filter;
    crop.style.opacity=v.tint?'.86':'1';
    surface.style.backgroundColor=v.tint?'rgb('+v.tint.join(',')+')':'#000';
    if(state.blur)blur(g,v);
    soft.style.display=state.blur?'block':'none';
  }
  async function exportPhoto(width,height){
    if(dead)throw Error('已離開背景設定。');
    const w=Math.round(width),h=Math.round(height);
    if(!(w>0&&h>0)||w*h>16777216||Math.max(w,h)>8192)throw Error('不支援這個背景尺寸。');
    const g=geometry(w,h),v=look(),out=el('canvas');
    try{
      if(state.blur){
        blur(g,v);
        out.width=w;out.height=h;
        const ctx=out.getContext('2d',{alpha:false});
        if(!ctx)throw Error('儲存背景時記憶體不足。');
        ctx.drawImage(soft,0,0,w,h);
      }else draw(out,g,w,h,v);
      const result=await new Promise(resolve=>out.toBlob(resolve,'image/jpeg',.95));
      if(!result?.size)throw Error('無法儲存背景，請再試一次。');
      return result;
    }finally{out.width=out.height=1}
  }
  function listen(target,type,fn,opts){
    target.addEventListener(type,fn,opts);
    off.push(()=>target.removeEventListener(type,fn,opts));
  }
  function point(e){
    const rect=frame.getBoundingClientRect();
    return {x:(e.clientX-rect.left)*frame.clientWidth/(rect.width||1),
      y:(e.clientY-rect.top)*frame.clientHeight/(rect.height||1)};
  }
  function midpoint(){
    const [a,b]=pointers.values();
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:a;
  }
  function begin(single){
    base=pointers.size?{...midpoint(),g:geometry(),time:performance.now(),single,moved:0}:null;
  }
  function anchor(g,start,now,zoom){
    zoom=clamp(zoom,1,6);
    const factor=zoom/g.zoom;
    const dx=(g.w+g.dx)*factor-g.w,dy=(g.h+g.dy)*factor-g.h;
    const x=dx>.001?clamp(((g.left+start.x)*factor-now.x)/dx,0,1):state.x;
    const y=dy>.001?clamp(((g.top+start.y)*factor-now.y)/dy,0,1):state.y;
    if(x===state.x&&y===state.y&&zoom===state.zoom)return;
    Object.assign(state,{x,y,zoom});
    if(!paint)paint=requestAnimationFrame(()=>{paint=0;render()});
    onChange?.(state);
  }
  // The clock, widgets and the dimmer behind the zoom slider are siblings
  // of the photo. Track touches across them, while leaving their taps intact.
  const surfaceAt=node=>node.closest?.('.wp-stage,.wp-clock-ring,.wp-widget-ring,.wp-zoom-shade');
  let suppressClick=false,stageTap=false;
  function start(id,contact){
    const target=surfaceAt(contact.target);
    if(!target||pointers.size>=2||pointers.has(id)||!frame.clientWidth)return;
    if(!pointers.size){
      suppressClick=false;
      stageTap=target.classList.contains('wp-stage');
    }else{
      suppressClick=true;
      lastTap=null;
    }
    pointers.set(id,point(contact));
    begin(pointers.size===1);
    return true;
  }
  function move(){
    const mid=midpoint(),dx=mid.x-base.x,dy=mid.y-base.y;
    base.moved=Math.max(base.moved,Math.hypot(dx,dy));
    if(base.single&&base.moved<5)return;
    suppressClick=true;
    if(base.single&&base.g.zoom===1&&base.g.dx<.5&&Math.abs(dx)>1.5*Math.abs(dy))return;
    anchor(base.g,base,mid,base.d?base.g.zoom*mid.d/base.d:base.g.zoom);
  }
  function end(id,completed){
    const b=base,p=pointers.get(id),time=performance.now();
    pointers.delete(id);
    // Commit the final frame even when WebKit throttles animation frames.
    if(!pointers.size&&paint){
      cancelAnimationFrame(paint);paint=0;render();
    }
    // Continue from the current crop under the remaining finger, without
    // treating the end of a pinch as a tap or a swipe to another filter.
    begin(false);
    if(!completed||!b.single||!stageTap){lastTap=null;return}
    const dx=p.x-b.x,dy=p.y-b.y;
    if(!suppressClick&&time-b.time<300){
      if(lastTap&&time-lastTap.time<330&&Math.hypot(lastTap.x-p.x,lastTap.y-p.y)<30){
        lastTap=null;anchor(geometry(),p,p,state.zoom>1.01?1:2);
      }else lastTap={...p,time};
    }else{
      lastTap=null;
      if(b.g.zoom===1&&b.g.dx<.5&&time-b.time<450&&Math.abs(dx)>Math.max(44,Math.abs(dy)*1.8)){
        onSwipe?.(dx<0?1:-1);
      }
    }
  }
  function touch(e){
    const changed=Array.from(e.changedTouches);
    if(e.type==='touchstart'){
      for(const t of changed)start(t.identifier,t);
      if(pointers.size>1&&e.cancelable)e.preventDefault();
      return;
    }
    const tracked=changed.filter(t=>pointers.has(t.identifier));
    if(!tracked.length)return;
    if(e.type!=='touchcancel'){
      // Sample both fingers in one frame. WebKit can coalesce movements or
      // cancel a pointer stream when the second finger starts pinching.
      for(const t of e.touches)if(pointers.has(t.identifier))pointers.set(t.identifier,point(t));
      for(const t of tracked)pointers.set(t.identifier,point(t));
      move();
    }
    if(suppressClick&&e.cancelable)e.preventDefault();
    if(e.type!=='touchmove')for(const t of tracked)end(t.identifier,e.type==='touchend');
  }
  function pointer(e){
    // Use just one event stream per contact. Mouse, pen and browsers without
    // Touch Events retain pointer capture on the original button or photo.
    if(e.pointerType==='touch'&&'ontouchstart' in window)return;
    if(e.type==='pointerdown'){
      if(e.button===0&&start(e.pointerId,e)){
        try{e.target.setPointerCapture(e.pointerId)}catch{}
      }
      return;
    }
    if(!pointers.has(e.pointerId))return;
    if(e.type==='pointermove'||e.type==='pointerup'){
      pointers.set(e.pointerId,point(e));
      move();
    }
    if(e.type!=='pointermove')end(e.pointerId,e.type==='pointerup');
  }
  function wheel(e){
    if(!surfaceAt(e.target))return;
    if(e.cancelable)e.preventDefault();
    if(pointers.size||!e.deltaY)return;
    const p=point(e),step=e.deltaMode===1?16:e.deltaMode===2?frame.clientHeight:1;
    anchor(geometry(),p,p,state.zoom*Math.exp(-e.deltaY*step*(e.ctrlKey?.01:.0025)));
  }
  if(gestureLayer){
    for(const type of ['touchstart','touchmove','touchend','touchcancel']){
      listen(gestureLayer,type,touch,{capture:true,passive:false});
    }
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
      listen(gestureLayer,type,pointer,true);
    }
    listen(gestureLayer,'click',e=>{
      if(suppressClick&&e.detail&&surfaceAt(e.target)){
        e.stopPropagation();e.preventDefault();
      }
    },true);
    listen(gestureLayer,'wheel',wheel,{passive:false});
    for(const type of ['gesturestart','gesturechange','gestureend','contextmenu']){
      listen(gestureLayer,type,e=>{
        if(e.cancelable&&(pointers.size||surfaceAt(e.target)))e.preventDefault();
      },{passive:false});
    }
  }
  const resize=new ResizeObserver(()=>{render();if(pointers.size)begin(false)});
  resize.observe(frame);
  render();
  function destroy(){
    if(dead)return;
    dead=true;cancelAnimationFrame(paint);resize.disconnect();
    for(const unbind of off)unbind();
    pointers.clear();
    surface.remove();soft.width=soft.height=1;img.removeAttribute('src');URL.revokeObjectURL(url);
  }
  return {render,destroy,exportPhoto};
}

const wpShelf='@wallpaper:gallery',sides=['lock','home'];
const key=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const copy=x=>JSON.parse(JSON.stringify(x));
const baseClock=()=>({family:'system',color:'#ffffff',weight:600,widgets:true,length:0,finish:'glass',edge:'top'});
const picture=(src='default')=>({src,zoom:1,x:.5,y:.5,style:'natural',blur:false});
const blank=()=>({id:key(),lock:picture(),home:picture(),clock:baseClock()});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const custom=src=>src.startsWith('file-');
const recordBlob=r=>r?.blob||(r?.data?new Blob([r.data],{type:r.type||'image/jpeg'}):null);
function wpFetch(db,id){
  return new Promise((ok,no)=>{
    const r=db.transaction('wallpapers').objectStore('wallpapers').get(id);
    r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
  });
}
function setClock(node,c){
  if(!node)return;
  node.dataset.wpFace=c.family;
  node.classList.toggle('wp-no-widgets',!c.widgets);
  node.style.setProperty('--wp-clock',c.color);
  node.style.setProperty('--wp-weight',c.weight);
  node.dataset.clockLength=String(c.length||0);
  node.dataset.clockFinish=c.finish==='solid'?'solid':'glass';
  node.dataset.widgetEdge=c.edge==='bottom'?'bottom':'top';
  const time=node.querySelector('#lockTime');
  if(time)displayLockTime(time,time.textContent);
}
async function restore(open){
  try{
    const book=await wpFetch(await open(),wpShelf);
    const selected=book?.rows.find(row=>row.id===book.active);
    if(selected)setClock(document.getElementById('lockScreen'),selected.clock);
  }catch{}
}
function wpStore(api,host){
  const pending=new Map();
  let db,book,committed=new Set();
  function add(blob){
    if(!blob?.size||blob.type&&!blob.type.startsWith('image/'))throw Error('請選擇照片');
    if(blob.size>20*1024*1024)throw Error('請選擇 20 MB 以下的照片');
    const id='file-'+key();pending.set(id,blob);return picture(id);
  }
  function refs(rows){return new Set(rows.flatMap(r=>sides.map(k=>r[k].src)).filter(custom))}
  async function read(){
    db=await api.openWallpaperDB();
    book=await wpFetch(db,wpShelf);
    if(book){
      if(!book.rows?.some(r=>r.id===book.active))throw Error('無法讀取背景圖片組合');
      committed=refs(book.rows);
      return book;
    }
    const row=blank();
    for(const k of sides){
      const existing=recordBlob(await api.readWallpaperRecord(k));
      const old=existing|| (api.wallpaperObjectUrls[k]?await fetch(api.wallpaperObjectUrls[k]).then(r=>r.blob()):null);
      if(old?.size){
        const id='file-'+key();pending.set(id,old);row[k]=picture(id);
      }
    }
    book={active:row.id,rev:0,rows:[row]};return book;
  }
  async function source(p){
    if(custom(p.src)){
      const f=pending.get(p.src)||recordBlob(await wpFetch(db,wpShelf+':'+p.src));
      if(!f)throw Error('找不到原始照片，請重新選取');
      return f;
    }
    if(p.src==='solid'||p.src==='gradient'){
      const c=document.createElement('canvas');c.width=520;c.height=1128;
      const ctx=c.getContext('2d');
      if(p.src==='solid')ctx.fillStyle=p.color;
      else{
        const g=ctx.createLinearGradient(0,0,480,1128);g.addColorStop(0,p.color);g.addColorStop(1,p.end);ctx.fillStyle=g;
      }
      ctx.fillRect(0,0,520,1128);
      return new Promise((ok,no)=>c.toBlob(blob=>blob?ok(blob):no(Error('無法產生背景圖片'))));
    }
    if(p.src==='default'){
      const r=await fetch(api.original,{cache:'force-cache'});
      if(!r.ok)throw Error('暫時無法載入預設背景圖片');
      return r.blob();
    }
    const asset=wpArt.find(a=>a.id===p.src);
    if(!asset)throw Error('找不到背景圖片');
    const uri=asset.src;
    return new Blob([decodeURIComponent(uri.slice(uri.indexOf(',')+1))],{type:'image/svg+xml'});
  }
  async function raster(p){
    if(same(p,picture()))return null;
    const blob=await source(p);
    if(p.zoom===1&&p.style==='natural'&&!p.blur&&custom(p.src)&&!committed.has(p.src)&&blob.size>20*1024*1024)return blob;
    const box=document.createElement('div');box.className='wp-scratch';host.append(box);
    const scale=Math.min(3,2700/Math.max(host.clientHeight,host.clientWidth));
    const w=Math.round(host.clientWidth*scale),h=Math.round(host.clientHeight*scale);
    let view;
    try{
      view=await wpImage(blob,box,null,copy(p));
      return await view.exportPhoto(w,h);
    }finally{view?.destroy();box.remove()}
  }
  // Write the pair and its sources in a single transaction. A quota failure
  // must never leave one screen updated or drop the previously active pair.
  async function save(draft,remove){
    const rows=book.rows.slice();
    const previous=rows.find(r=>r.id===book.active);
    const i=rows.findIndex(r=>r.id===(remove||draft.id));
    const changes={},images={};
    if(remove){
      if(remove===book.active||i<0)throw Error('請先切換到另一組背景圖片');
      rows.splice(i,1);
    }else{
      if(i<0)rows.push(draft);else rows[i]=draft;
      for(const k of sides){
        if(same(draft[k],previous[k]))continue;
        const blob=images[k]=k==='home'&&same(draft.lock,draft.home)&&'lock' in images?images.lock:await raster(draft[k]);
        changes[k]=blob?{data:await blob.arrayBuffer(),type:blob.type,name:'wallpaper',updatedAt:Date.now()}:null;
      }
    }
    const next={rows,active:remove?book.active:draft.id,rev:book.rev+1};
    const keep=refs(rows),added=[];
    for(const id of keep){
      if(committed.has(id))continue;
      const blob=pending.get(id);
      added.push([id,{data:await blob.arrayBuffer(),type:blob.type}]);
    }
    if(!host.isConnected)throw Error('已取消');
    await new Promise((ok,no)=>{
      const tx=db.transaction('wallpapers','readwrite'),store=tx.objectStore('wallpapers');
      const request=store.get(wpShelf);
      let problem;
      request.onsuccess=()=>{
        try{
          if((request.result?.rev||0)!==book.rev)throw Error('背景圖片已在其他分頁變更，請關閉後再開啟');
          for(const id of committed)if(!keep.has(id))store.delete(wpShelf+':'+id);
          for(const [id,r] of added)store.put(r,wpShelf+':'+id);
          for(const [k,r] of Object.entries(changes))if(r)store.put(r,k);else store.delete(k);
          store.put(next,wpShelf);
        }catch(e){problem=e;tx.abort()}
      };
      tx.oncomplete=()=>ok();tx.onabort=()=>no(problem||tx.error||Error('無法儲存背景圖片'));
    });
    book=next;committed=keep;pending.clear();
    if(!remove){
      const game=api.scope.replace('-phone-wallpapers','');
      for(const [k,b] of Object.entries(images)){
        for(const local of [game+'-wallpaper-'+k,game+'_wallpaper_'+k,game+'_wallpaper_'+k+'_v1']){
          try{localStorage.removeItem(local)}catch{}
        }
        if(b)api.applyWallpaperBlob(k,b);else api.restoreWallpaperDefault(k);
      }
      setClock(document.getElementById('lockScreen'),draft.clock);
      api.refresh();
    }
    return book;
  }
  return {read,source,save,add};
}

// Mirror the game's own widgets, clock, icon artwork and dock at full device
// size. The shadow boundary keeps the copied IDs out of game event handlers.
let wpMirrorCss,wpSheet;
function mirrorSheet(){
  if(wpMirrorCss)return;
  let css=':host{display:block;overflow:hidden;pointer-events:none}*{box-sizing:border-box;-webkit-touch-callout:none}button{font:inherit;padding:0;border:0;background:none;color:inherit}';
  for(const style of Array.from(document.styleSheets)){
    let rules;
    try{rules=style.cssRules}catch{continue}
    for(const rule of rules){
      const sel=rule.selectorText;
      if(!sel||!/(#(home|lock|appGrid|appPages|dock|screen|calendar|weather)|\.(app-|dock|lock-|round-control|time-divider|face-padlock|widget|home-|dial-|date-icon|clock-icon|icon-|page-dots|weather-|calendar-))/.test(sel))continue;
      if(/#appWindow|\.wp-root|\.line-/.test(sel))continue;
      css+='\n'+rule.cssText;
    }
  }
  // The mirrored screen lives inside a preview, not the device viewport.
  wpMirrorCss=css;
  wpMirrorCss+=
    '*{animation:none!important;transition:none!important;pointer-events:none!important}'+
    'html{position:absolute;inset:0;display:block;background:none!important}'+
    'html #screen.screen{position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;container-type:size}'+
    'html #screen.screen #homeScreen,html #screen.screen #lockScreen{position:absolute!important;display:block!important;inset:0!important;opacity:1!important;transform:none!important;visibility:visible!important}'+
    '#screen #homeScreen{background:none!important}#homeScreen #appPages,#homeScreen #homePager{transform:none!important;left:0!important;scroll-behavior:auto!important}'+
    '#screen .home-wallpaper,.home-wallpaper,#screen #lockScreen .unlock-hint{display:none!important}'+
    ':host([editing]) #screen #lockScreen{--clock-top:max(calc(var(--phone-top) + 49px),9.3cqh)}:host([editing]) #screen #lockScreen .lock-bottom{display:none!important}'+
    ':host([editing]) #screen #homeScreen :is(#dock,.page-dots,.phone-find){display:none!important}'+
    ':host([editing]) #screen #homeScreen{--widget-top:max(calc(var(--phone-top) + 54px),9.82cqh)!important;mask-image:linear-gradient(black 70%,transparent 87%);-webkit-mask-image:linear-gradient(black 70%,transparent 87%)}';
  if(typeof CSSStyleSheet!=='undefined'&&CSSStyleSheet.prototype.replaceSync){
    try{wpSheet=new CSSStyleSheet();wpSheet.replaceSync(wpMirrorCss)}catch{wpSheet=null}
  }
}
function wpMirror(screen,host,k,clock,editing=false){
  mirrorSheet();
  const el=document.createElement('div');
  el.className='wp-mirror';el.inert=true;el.setAttribute('aria-hidden','true');
  if(editing)el.setAttribute('editing','');
  host.append(el);
  const root=el.attachShadow({mode:'open'});
  if(wpSheet&&'adoptedStyleSheets'in root)root.adoptedStyleSheets=[wpSheet];
  else {const st=document.createElement('style');st.textContent=wpMirrorCss;root.append(st)}
  const html=document.createElement('html'),wrap=document.createElement('div');
  html.dataset.phone=document.documentElement.dataset.phone;html.className=document.documentElement.className;
  wrap.className='screen';wrap.id='screen';
  const node=document.getElementById(k==='lock'?'lockScreen':'homeScreen').cloneNode(true);
  node.removeAttribute('style');node.removeAttribute('inert');
  node.classList.remove('lock-exit','lock-return','unlocking','entering','closing');
  for(const n of node.querySelectorAll('.home-wallpaper,.home-page:not(:first-child),.app-page:not(:first-child),[data-notification],script,iframe'))n.remove();
  if(k==='lock'){node.classList.remove('screen-light');node.querySelector('#flashlight')?.setAttribute('aria-pressed','false');setClock(node,clock)}
  else node.classList.add('visible');
  wrap.append(node);html.append(wrap);root.append(html);
  function resize(){
    const w=screen.clientWidth,h=screen.clientHeight;
    if(!w||!h)return;
    el.style.width=w+'px';el.style.height=h+'px';
    el.style.transform='scale('+(host.clientWidth/w)+','+(host.clientHeight/h)+')';
    const time=node.querySelector('#lockTime');
    if(time?.offsetWidth){
      if(editing){
        const top=host.getBoundingClientRect().top,box=time.getBoundingClientRect();
        const widgets=node.querySelector('.lock-widgets')?.getBoundingClientRect();
        const ring=host.querySelector('.wp-clock-ring'),group=host.querySelector('.wp-widget-ring');
        const handle=host.querySelector('.wp-stretch');
        const slope=parseFloat(node.dataset.clockLength)||0;
        ring.style.top=(box.top-top-5)+'px';
        ring.style.height=(box.height+10)+'px';
        handle.style.top=(box.bottom-top-17)+'px';
        handle.value=Math.round(100*slope);
        const low=node.dataset.widgetEdge==='bottom';
        const y=widgets?.height?widgets.top-top-4:low?h*.73:box.bottom-top+10;
        group.style.top=y+'px';
        host.classList.toggle('wp-compact-tools',low||y+(widgets?.height||44)>h-165);
        group.style.height=Math.max(44,(widgets?.height||h*.05)+8)+'px';
      }

    }
  }
  const watcher=new ResizeObserver(resize);watcher.observe(host);resize();
  return {update(c){setClock(node,c);resize()},destroy(){watcher.disconnect();el.remove()}};
}

const looks={natural:'自然',mono:'黑白',warm:'暖色',cool:'冷色',noir:'黑白強烈'};
const tones=[['#8aa4d8','#192949'],['#9ae5d3','#0a6173'],['#d7caff','#5d367a'],['#ffcac3','#af4864'],['#ffc777','#c85037'],['#e9eae8','#474c58'],['#57655f','#06191d'],['#53525f','#030308']];
const icon=wpIcon,escape=t=>String(t??'').replace(/[&<>"]/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[v]));
const btn=(k,inner,label='',id='',cls='')=>'<button type="button" data-wp="'+k+'" data-id="'+escape(id)+'" class="'+cls+'"'+(label?' aria-label="'+escape(label)+'"':'')+'>'+inner+'</button>';
const circle=(k,name,label,cls='')=>btn(k,icon(name),label,'','wp-circle '+cls);
const nameFor=p=>custom(p.src)?'照片':p.src==='default'?'預設':p.src==='gradient'?'漸層':p.src==='solid'?'顏色':wpArt.find(a=>a.id===p.src)?.name||'背景圖片';
const displayError=e=>e?.name==='QuotaExceededError'?'儲存空間不足，請選擇較小的照片。':e?.name==='SecurityError'?'請允許網站儲存資料後再試。':e?.message||'暫時無法完成，請稍後再試。';
let instance;
function dismiss(){instance?.()}
async function open(api){
  if(instance)return;
  const {screen,from}=api;
  const host=document.createElement('section'),before=document.activeElement;
  const block=[...screen.children].filter(n=>!n.inert);
  host.className='wp-root';host.setAttribute('role','dialog');host.setAttribute('aria-label','背景圖片');host.setAttribute('aria-modal','true');host.tabIndex=-1;
  host.innerHTML='<div class="wp-main"></div><div class="wp-pop" hidden></div><input class="wp-file" hidden type="file" accept="image/*"><div class="wp-toast" role="status" hidden></div>';
  screen.append(host);block.forEach(n=>n.inert=true);
  host.focus({preventScroll:true});
  const q=s=>host.querySelector(s),main=q('.wp-main'),pop=q('.wp-pop'),file=q('.wp-file'),tip=q('.wp-toast');
  const store=wpStore(api,host),clean=[],onscreen=new AbortController();
  let book,index=0,mode='',draft,side='lock',editor,mirror,creating=false,changing=false,homeFromLock=false;
  let closed=false,busy=false,seq=0,timer,popKind='',drag,held=false;
  const gallery=from==='gallery',direct=from==='photos';
  const current=()=>book.rows[index],selected=()=>book.rows.find(r=>r.id===book.active);
  const active=()=>!closed&&host.isConnected;
  function resize(){host.style.setProperty('--wp-ratio',screen.clientWidth/screen.clientHeight)}
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  function clear(){
    ++seq;for(const f of clean.splice(0))f();
    mirror=editor=null;clearTimeout(timer);tip.hidden=true;drag=null;
    pop.hidden=true;pop.replaceChildren();popKind='';main.inert=false;
  }
  function close(){
    if(closed)return;
    closed=true;clear();observer.disconnect();onscreen.abort();instance=null;host.remove();
    for(const n of block)n.inert=false;
    if(before?.isConnected)before.focus({preventScroll:true});
  }
  instance=close;
  function notice(message,ms=2550){
    clearTimeout(timer);tip.textContent=message;tip.hidden=false;timer=setTimeout(()=>tip.hidden=true,ms)
  }
  function url(blob){
    const u=URL.createObjectURL(blob);clean.push(()=>URL.revokeObjectURL(u));return u;
  }
  function page(name,html){
    clear();mode=name;host.dataset.view=name;main.innerHTML=html;main.scrollTop=0;
  }
  function hideSheet(){
    pop.hidden=true;pop.replaceChildren();main.inert=false;popKind='';
  }
  function sheet(kind,title,inner){
    popKind=kind;main.inert=true;
    pop.innerHTML='<button type="button" class="wp-shade" data-wp="hide" aria-label="關閉"></button><div class="wp-sheet" role="dialog" aria-label="'+title+'"><div class="wp-grip"></div><div class="wp-sheet-title">'+title+'</div>'+inner+'</div>';
    pop.hidden=false;
  }
  const row=(k,name,label,id='',cls='')=>btn(k,(name?icon(name,21):'')+'<span>'+label+'</span>','',id,'wp-option '+cls);
  function attach(node,k,c,edit=false){
    const view=wpMirror(screen,node,k,c,edit);clean.push(view.destroy);return view;
  }
  function card(k){
    const lock=k==='lock',action=gallery?'choose':'custom-'+k;
    return '<div class="wp-card" data-screen="'+k+'"><div class="wp-canvas"></div>'+
      btn(action,gallery?'':'<span>自訂</span>',gallery?'使用這組背景圖片':lock?'自訂鎖定畫面':'自訂主畫面','','wp-card-action')+'</div>';
  }
  async function preview(node,p){
    const frame=node.querySelector('.wp-canvas'),n=seq;
    try{
      const blob=await store.source(p);
      if(n!==seq||!node.isConnected)return;
      if(gallery)q('.wp-frost').style.backgroundImage='url("'+url(blob)+'")';
      const v=await wpImage(blob,frame,null,copy(p));
      if(n!==seq||!node.isConnected){v.destroy();return}
      clean.push(v.destroy);
    }catch(e){if(n===seq)notice(displayError(e))}
  }
  function carousel(step){
    const n=index+step;
    if(n<0||n>=book.rows.length)return;
    index=n;api.haptic(5);overview(step);
  }
  function dots(n,at,k,labels){
    return '<div class="wp-dots">'+Array.from({length:n},(_,i)=>btn(k,'<i></i>',labels?.[i]||('第 '+(i+1)+' 組'),i,i===at?'wp-on':'')).join('')+'</div>';
  }
  function overview(step=0){
    draft=null;creating=changing=homeFromLock=false;
    const r=current(),active=r.id===book.active;
    const prev=index?circle('prev','back','上一組'):'<span></span>';
    const next=index+1<book.rows.length?circle('next','chevron','下一組'):'<span></span>';
    const title=gallery?nameFor(r.lock):'背景圖片';
    const status=active?'<span class="wp-active">'+icon('check',13)+' 目前使用中</span>':'<span>'+escape(nameFor(r.lock))+'</span>';
    page(gallery?'gallery':'settings',
      (gallery?'<div class="wp-frost"></div>':'')+
      '<div class="wp-page"><header class="wp-nav">'+circle('exit',gallery?'close':'back',gallery?'返回鎖定畫面':'返回設定')+'<strong>'+escape(title)+'</strong>'+circle('more','more','更多選項')+'</header>'+
      '<div class="wp-overview">'+(!gallery?'<div class="wp-label">'+prev+status+next+'</div>':'')+
      '<div class="wp-spread">'+(gallery?prev:'')+card('lock')+(!gallery?card('home'):next)+'</div>'+
      dots(book.rows.length,index,'jump')+
      (gallery?'<div class="wp-row">'+btn('customize','自訂','','','wp-pill')+circle('add','plus','加入新的背景圖片','wp-blue')+'</div>':
        '<div class="wp-command">'+(active?'':btn('choose','設為目前背景圖片','','','wp-primary'))+
        btn('add',icon('plus',18)+'加入新的背景圖片','','','wp-primary '+(active?'':'wp-muted'))+'</div>')+
      '</div></div>');
    main.querySelectorAll('[data-screen]').forEach(el=>{
      const k=el.dataset.screen;attach(el,k,r.clock);preview(el,r[k]);
    });
    if(step&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      q('.wp-spread').animate([{opacity:.4,transform:'translateX('+Math.sign(step)*21+'%)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
    }
    q('.wp-dots .wp-on')?.scrollIntoView({block:'nearest',inline:'center'});
  }
  function options(){
    sheet('options','背景圖片',
      row('custom-lock','lock','自訂鎖定畫面')+row('custom-home','home','自訂主畫面')+
      row('reset-menu','reset','回復預設背景圖片')+
      (current().id!==book.active?row('delete','trash','刪除這組背景圖片','','wp-danger'):'')+
      row('hide','','取消','','wp-cancel'));
  }
  const palette=(colors,k,pos)=>'<div class="wp-swatches">'+colors.map((v,i)=>btn(k,'<i style="background:'+v+'"></i>',k==='ink'?'時鐘顏色 '+(i+1):'色彩 '+(i+1),i,i===pos?'wp-on':'')).join('')+'</div>';
  function chooseSource(){
    const cat=(id,name,glyph,color)=>btn(id,'<i style="background:'+color+'">'+icon(glyph,30)+'</i><span>'+name+'</span>');
    const tile=a=>btn('art','<img src="'+escape(a.src)+'" alt="'+escape(a.name)+'" draggable="false">',a.name,a.id,'wp-art');
    const featured=[{src:api.original,id:'default',name:'預設'},...['流光','風景','幾何'].map(category=>wpArt.find(a=>a.group===category)).filter(Boolean)];
    const groups=[...new Set(wpArt.map(a=>a.group))].map(group=>'<h3>'+group+'</h3><div class="wp-strip">'+wpArt.filter(a=>a.group===group).map(tile).join('')+'</div>').join('');
    const colors=tones.map(([a,b],i)=>btn('tone','<i style="background:linear-gradient(160deg,'+a+','+b+')"></i>','漸層 '+(i+1),i,'wp-paint')).join('');
    page('picker','<div class="wp-page"><header class="wp-nav">'+circle('picker-back','close','取消')+
      '<strong>'+(changing?'選擇背景圖片':'加入新的背景圖片')+'</strong><span></span></header>'+
      '<div class="wp-scroll"><div class="wp-categories">'+cat('local','照片','photos','white')+
      cat('library','遊戲圖庫','library','linear-gradient(#69c9ff,#2461ed)')+
      cat('start-solid','顏色','palette','linear-gradient(140deg,#ffbc45,#ff4273 60%,#9755ff)')+
      cat('start-gradient','漸層','gradient','linear-gradient(135deg,#95ecda,#6d81f8 66%,#b687fa)')+
      '</div><h3>精選</h3><div class="wp-strip wp-featured">'+featured.map(tile).join('')+'</div>'+
      groups+'<h3>顏色</h3><div class="wp-strip wp-tones">'+colors+'</div></div></div>');
  }
  let library=[];
  async function showLibrary(){
    page('library','<div class="wp-page"><header class="wp-nav">'+circle('picker','back','返回')+'<strong>遊戲圖庫</strong>'+circle('local','plus','從裝置選擇')+'</header><div class="wp-scroll"><div class="wp-grid"></div></div></div>');
    const n=seq;notice('正在載入照片…',10000);
    try{
      const rows=await api.photos();
      if(seq!==n)return;
      clearTimeout(timer);tip.hidden=true;library=rows.filter(r=>r.blob?.size);
      if(!library.length){notice('圖庫中沒有照片，請點右上角加入。');return}
      q('.wp-grid').innerHTML=library.map((r,i)=>btn('pick','<img loading="lazy" alt="" src="'+url(r.blob)+'">',r.name||'照片 '+(i+1),i)).join('');
      clean.push(()=>library=[]);
    }catch(e){if(seq===n)notice(displayError(e))}
  }
  function start(k,add=false){
    draft=add?blank():copy(current());creating=add;changing=homeFromLock=false;side=k;
    if(add)chooseSource();else edit();
  }
  function colored(kind,i){
    const [color,end]=tones[i];return {...picture(kind),color,end};
  }
  function pick(p){
    draft[side]=p;changing=false;edit();
  }
  const styles=Object.keys(looks),inks=['#ffffff','#25242a','#ffe39b','#ffd0d7','#f3b3fe','#c3c2ff','#b3e9ff','#bafee0'];
  const isFill=p=>['gradient','solid'].includes(p.src);
  function styleBar(){
    const p=draft[side],bar=q('.wp-styles');if(!bar)return;
    bar.innerHTML=btn('style-list',escape(looks[p.style]))+dots(styles.length,styles.indexOf(p.style),'style',Object.values(looks));
  }
  function style(step){
    if(!draft||mode!=='editor'||isFill(draft[side]))return;
    const p=draft[side];p.style=styles[(styles.indexOf(p.style)+step+styles.length)%styles.length];
    editor?.render();styleBar();api.haptic(4);
  }
  function zoomInfo(){
    const p=draft[side],label=q('.wp-zoom-label');
    const caption=p.zoom>1.01?p.zoom.toFixed(1)+'×':'雙指縮放與拖移';
    if(label&&label.textContent!==caption)label.textContent=caption;
    const slider=pop.querySelector('[data-zoom]');
    if(slider)slider.value=p.zoom;
  }
  function stageReady(){
    const done=q('[data-wp=done]');if(done)done.disabled=!editor;
  }
  async function render(){
    const n=seq,p=draft[side],frame=q('.wp-canvas');
    try{
      const source=await store.source(p);
      if(n!==seq)return;
      const helper=await wpImage(source,frame,isFill(p)?null:host,p,zoomInfo,style);
      if(seq!==n){helper.destroy();return}
      editor=helper;clean.push(helper.destroy);stageReady();
    }catch(e){if(n===seq)notice(displayError(e))}
  }
  function edit(){
    const lock=side==='lock',p=draft[side],color=isFill(p);
    const tool=(id,name,label,on)=>btn(id,'<i>'+icon(name,24)+'</i><span>'+label+'</span>',label,'',on?'wp-on':'');
    const opts=lock?
      circle('replace','photo','選擇照片')+(color?btn('palette','選擇顏色','','','wp-pill'):btn('zoom',icon('crop',16)+'<span class="wp-zoom-label"></span>','','','wp-zoom'))+
        circle('adjust','more','更多選項'):
      tool('linked','pair','配對',same({...p,blur:false},draft.lock))+
      tool('solid','swatch','顏色',p.src==='solid')+tool('gradient','gradient','漸層',p.src==='gradient')+
      tool('replace','photo','照片',!color&&!same({...p,blur:false},draft.lock))+
      tool('blur','blur','模糊',p.blur);
    page('editor','<div class="wp-canvas"></div><div class="wp-stage"></div><div class="wp-edge"></div>'+
      '<header class="wp-toolbar">'+btn('cancel',homeFromLock?'返回':'取消','','','wp-pill')+
      (!lock?'<strong>主畫面</strong>':'')+btn('done',lock&&creating?'加入':'完成','','','wp-pill wp-blue')+'</header>'+
      (lock?btn('clock','','自訂時鐘字體和顏色','','wp-clock-ring')+'<input type="range" class="wp-stretch" min="0" max="100" step="1" value="'+Math.round((draft.clock.length||0)*100)+'" aria-label="拖移調整時鐘高度">'+btn('widgets',draft.clock.widgets?'':icon('plus',17)+'加入小工具','顯示或隱藏小工具','','wp-widget-ring'):
        (!color?btn('zoom',icon('crop',16)+'<span class="wp-zoom-label"></span>','','','wp-zoom wp-home-zoom'):'')+
        btn('toggle-preview',icon('eye',19),'顯示或隱藏桌面預覽','','wp-eye'))+
      (!color&&lock?'<div class="wp-styles"></div>':'')+
      '<div class="wp-tools '+(lock?'wp-tools-lock':'wp-tools-home')+'">'+opts+'</div>');
    mirror=attach(main,side,draft.clock,true);
    if(lock)bindClockSize();
    styleBar();zoomInfo();stageReady();render();
  }
  function bindClockSize(){
    const handle=q('.wp-stretch');
    let anchor=null;
    function stretch(value){
      draft.clock.length=Math.round(Math.min(1,Math.max(0,value))*100)/100;
      mirror.update(draft.clock);
    }
    handle.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0)return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      anchor={id:event.pointerId,y:event.clientY,start:draft.clock.length||0,
        span:Math.min(screen.clientWidth*.22,screen.clientHeight*.125)*2.48};
    });
    handle.addEventListener('pointermove',event=>{
      if(anchor?.id!==event.pointerId)return;
      stretch(anchor.start+(event.clientY-anchor.y)/anchor.span);
    });
    handle.addEventListener('lostpointercapture',()=>{anchor=null});
    handle.addEventListener('input',()=>{if(!anchor)stretch(+handle.value/100)});
  }

  function enterClock(){
    const c=draft.clock;
    sheet('clock','字體與顏色',
      '<div class="wp-fonts">'+['system','round','serif','mono'].map((t,i)=>btn('font','12','字體 '+(i+1),t,c.family===t?'wp-on':'')).join('')+'</div>'+
      '<label class="wp-range">A<input aria-label="字體粗細" data-weight type="range" min="300" max="850" step="50" value="'+c.weight+'"><b>A</b></label>'+
      '<label class="wp-range wp-height">高度<input aria-label="時鐘高度" data-height type="range" min="0" max="100" value="'+Math.round((c.length||0)*100)+'"></label>'+
      '<div class="wp-material">'+btn('finish','玻璃','','glass',c.finish!=='solid'?'wp-on':'')+
      btn('finish','純色','','solid',c.finish==='solid'?'wp-on':'')+'</div>'+
      palette(inks,'ink',inks.indexOf(c.color))+
      '<div class="wp-sheet-end">'+btn('default-clock','預設')+'<label class="wp-custom">自訂顏色<input type="color" aria-label="自訂時鐘顏色" data-ink value="'+c.color+'"></label>'+btn('hide','完成')+'</div>');
  }
  function colors(kind){
    const p=draft[side],idx=tones.findIndex(v=>v[0]===p.color);
    const stops=kind==='gradient';
    const well=(k,label)=>'<label class="wp-custom">'+label+'<input aria-label="'+label+'" type="color" data-tone="'+k+'" value="'+(p[k]||tones[0][k==='end'?1:0])+'"></label>';
    sheet('colors',stops?'漸層':'顏色',palette(tones.map(([a,b])=>stops?'linear-gradient(150deg,'+a+','+b+')':a),'color',idx)+
      '<div class="wp-sheet-end">'+well('color',stops?'起始顏色':'自訂顏色')+(stops?well('end','結束顏色'):'')+btn('hide','完成')+'</div>');
    pop.dataset.paint=kind;
  }
  function adjust(){
    sheet('adjust','鎖定畫面',row('clock','type','字體與顏色')+
      (draft.clock.widgets?row('edge','grid',draft.clock.edge==='bottom'?'將小工具移到時鐘下方':'將小工具移到底部',draft.clock.edge==='bottom'?'top':'bottom'):'')+row('widgets','grid',(draft.clock.widgets?'隱藏':'顯示')+'小工具')+row('reset-crop','crop','重設裁切')+row('hide','','取消','','wp-cancel'));
  }
  function zoom(){
    sheet('zoom','雙指縮放，拖移照片','<label class="wp-range">'+icon('minus',19)+'<input aria-label="縮放比例" data-zoom type="range" min="1" max="6" step=".01" value="'+draft[side].zoom+'">'+icon('plus',18)+'</label>'+
      '<div class="wp-sheet-end">'+btn('reset-crop','重設裁切')+btn('hide','完成')+'</div>');
    pop.querySelector('.wp-shade').classList.add('wp-zoom-shade');
  }
  function confirmPair(){
    sheet('confirm','背景圖片',btn('pair',icon('pair',20)+'設為背景圖片組合','','','wp-primary')+
      row('home','home','自訂主畫面')+row('only','lock','只更換鎖定畫面')+row('hide','','取消','','wp-cancel'));
  }
  function cancel(){
    if(homeFromLock){homeFromLock=false;side='lock';edit()}
    else if(direct)close();
    else if(creating){changing=false;chooseSource()}
    else overview();
  }
  async function save(row,remove){
    if(busy||closed)return;
    busy=true;host.classList.add('wp-busy');host.setAttribute('aria-busy','true');
    const t=setTimeout(()=>notice('正在儲存…',15000),360);
    try{
      book=await store.save(copy(row),remove);
      if(!active())return;
      index=book.rows.findIndex(r=>r.id===book.active);
      if(!remove&&(gallery||direct)){
        close();if(direct)api.toast('已設定背景圖片');
      }else{overview();notice(remove?'已刪除背景圖片組合':'已設定背景圖片',1400)}
    }catch(e){if(active()){hideSheet();notice(displayError(e),4000)}}
    finally{
      clearTimeout(t);busy=false;host.classList.remove('wp-busy');host.removeAttribute('aria-busy');
    }
  }
  function choose(){
    if(current()===selected()){if(gallery)close();return}
    save(current());
  }
  function onAction(k,id){
    if(busy||closed)return;
    switch(k){
      case 'exit':close();break;
      case 'prev':carousel(-1);break;
      case 'next':carousel(1);break;
      case 'jump':carousel(+id-index);break;
      case 'more':case 'customize':options();break;
      case 'add':start('lock',true);break;
      case 'custom-lock':case 'custom-home':start(k.slice(7));break;
      case 'choose':choose();break;
      case 'picker-back':if(changing){changing=false;edit()}else overview();break;
      case 'picker':chooseSource();break;
      case 'local':file.value='';file.click();break;
      case 'library':showLibrary();break;
      case 'pick':pick(store.add(library[+id].blob));break;
      case 'art':pick(picture(id));break;
      case 'tone':pick(colored('gradient',+id));colors('gradient');break;
      case 'start-solid':case 'start-gradient':pick(colored(k.slice(6),0));colors(k.slice(6));break;
      case 'replace':changing=true;chooseSource();break;
      case 'cancel':cancel();break;
      case 'clock':enterClock();break;
      case 'finish':draft.clock.finish=id;mirror.update(draft.clock);enterClock();break;
      case 'edge':draft.clock.edge=id;mirror.update(draft.clock);hideSheet();break;
      case 'widgets':draft.clock.widgets=!draft.clock.widgets;mirror.update(draft.clock);
        q('.wp-widget-ring').innerHTML=draft.clock.widgets?'':icon('plus',17)+'加入小工具';hideSheet();break;
      case 'font':draft.clock.family=id;mirror.update(draft.clock);enterClock();break;
      case 'ink':draft.clock.color=inks[+id];mirror.update(draft.clock);enterClock();break;
      case 'default-clock':draft.clock=baseClock();mirror.update(draft.clock);q('.wp-widget-ring').innerHTML='';enterClock();break;
      case 'style':style(+id-styles.indexOf(draft[side].style));break;
      case 'style-list':style(1);break;
      case 'adjust':adjust();break;
      case 'zoom':zoom();break;
      case 'reset-crop':Object.assign(draft[side],{zoom:1,x:.5,y:.5});editor?.render();zoomInfo();hideSheet();break;
      case 'done':if(!editor)return;
        if(side==='home'||direct&&api.target==='lock')save(draft);else confirmPair();break;
      case 'pair':draft.home=copy(draft.lock);save(draft);break;
      case 'only':draft.home=copy(current().home);save(draft);break;
      case 'home':side='home';homeFromLock=true;draft.home=copy(draft.lock);edit();break;
      case 'linked':draft.home=copy(draft.lock);edit();break;
      case 'blur':draft.home.blur=!draft.home.blur;editor?.render();q('[data-wp=blur]').classList.toggle('wp-on',draft.home.blur);break;
      case 'toggle-preview':{
        const hide=main.classList.toggle('wp-bare');
        q('.wp-eye').innerHTML=icon(hide?'hidden':'eye',19);break;
      }
      case 'solid':case 'gradient':if(draft[side].src!==k){draft[side]=colored(k,0);edit()}colors(k);break;
      case 'palette':colors(draft[side].src);break;
      case 'color':{const kind=pop.dataset.paint;draft[side]=colored(kind,+id);edit();colors(kind);break}
      case 'hide':hideSheet();break;
      case 'reset-menu':sheet('reset','回復預設背景圖片',
        row('reset','lock','只回復鎖定畫面','lock')+row('reset','home','只回復主畫面','home')+row('reset','pair','兩個畫面','both')+row('hide','','取消','','wp-cancel'));break;
      case 'reset':{
        const next=copy(current());next.id=key();
        if(id!=='lock')next.home=picture();
        if(id!=='home'){next.lock=picture();next.clock=baseClock()}
        save(next);break;
      }
      case 'delete':sheet('delete','刪除這組背景圖片？','<p>圖庫中的原始照片會保留。</p>'+
        row('remove','trash','刪除','','wp-danger')+row('hide','','取消','','wp-cancel'));break;
      case 'remove':save(selected(),current().id);break;
    }
  }
  function back(){
    if(!pop.hidden)hideSheet();
    else if(mode==='editor')cancel();
    else if(mode==='library')chooseSource();
    else if(mode==='picker')onAction('picker-back');
    else close();
  }
  host.addEventListener('click',e=>{
    e.stopPropagation();
    const b=e.target.closest('[data-wp]');if(!b||b.disabled)return;
    if(held&&e.detail){held=false;return}
    try{onAction(b.dataset.wp,b.dataset.id)}catch(err){notice(displayError(err))}
  });
  host.addEventListener('pointerdown',e=>{
    held=false;
    if(!e.isPrimary||!pop.hidden||busy)return;
    const card=e.target.closest('.wp-spread'),styles=e.target.closest('.wp-styles');
    if(!card&&!styles)return;
    drag={x:e.clientX,y:e.clientY,styles,id:e.pointerId};
  });
  host.addEventListener('pointercancel',()=>drag=null);
  host.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {x,y,styles}=drag;drag=null;
    const dx=e.clientX-x,dy=e.clientY-y;
    if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)){
      held=true;const dir=dx<0?1:-1;
      if(styles)style(dir);
      else if(dir>0&&index===book.rows.length-1)start('lock',true);else carousel(dir);
    }else if(!styles&&dy< -66&&current()!==selected()){
      held=true;onAction('delete');
    }
  });
  file.addEventListener('change',()=>{
    const f=file.files[0];file.value='';
    if(!f||busy)return;
    try{pick(store.add(f))}catch(e){notice(displayError(e))}
  });
  host.addEventListener('input',e=>{
    const b=e.target;
    if(b.matches('[data-height]')){draft.clock.length=Number(b.value)/100;mirror.update(draft.clock)}
    if(b.matches('[data-weight]')){draft.clock.weight=+b.value;mirror.update(draft.clock)}
    if(b.matches('[data-ink]')){draft.clock.color=b.value;mirror.update(draft.clock);pop.querySelector('.wp-on[data-wp=ink]')?.classList.remove('wp-on')}
    if(b.matches('[data-zoom]')){draft[side].zoom=+b.value;editor?.render();zoomInfo()}
  });
  host.addEventListener('change',e=>{
    const b=e.target;
    if(b.matches('[data-tone]')){
      const p=draft[side];p[b.dataset.tone]=b.value;edit();colors(p.src);
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      e.stopImmediatePropagation();e.preventDefault();if(!busy)back();
    }else if(!busy&&pop.hidden&&['gallery','settings'].includes(mode)&&['ArrowLeft','ArrowRight'].includes(e.key)){
      carousel(e.key==='ArrowLeft'?-1:1);
    }
  },{signal:onscreen.signal,capture:true});
  try{
    book=await store.read();
    if(!active())return;
    index=book.rows.findIndex(r=>r.id===book.active);
    if(!direct)overview();
    else{
      draft=copy(current());draft.id=key();creating=true;
      side=api.target==='home'?'home':'lock';pick(store.add(api.file));
    }
  }catch(e){
    if(active())page('error','<div class="wp-page"><header class="wp-nav">'+circle('exit','close','關閉')+'<strong>背景圖片</strong></header><p>無法讀取背景圖片。請檢查此瀏覽器的儲存空間並再試一次。</p></div>');
  }
}
window.PhoneWallpaper={open,dismiss,restore};

})();
