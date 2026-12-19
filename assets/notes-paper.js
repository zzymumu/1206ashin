/* Rich editing is local. Persist text and a small set of styles, never user HTML. */
(() => {
'use strict';
const formats={title:'大標題',heading:'標題',sub:'子標題',body:'內文',mono:'等寬'};
const colors=['#e5ccff','#ffcade','#ffdf9b','#a5eecc','#b8e0ff'];
const listTypes=['dot','dash','num','todo'];
const keys=new Set([...Object.keys(formats),...listTypes]);
const block=(el,root)=>{
  if(!el||el===root||!root.contains(el))return null;
  while(el.parentNode!==root)el=el.parentNode;
  return el;
};
const textOf=r=>r.media?'照片':r.cells?r.cells.map(row=>row.join('\t')).join('\n'):typeof r.runs==='string'?r.runs:(r.runs||[]).map(a=>a[0]).join('');
const asRows=text=>text.replace(/\r\n?/g,'\n').split('\n').map((runs,i)=>({kind:i?'body':'title',runs}));
function extract(line){
  if(line.dataset.media)return {media:line.dataset.media};
  if(line.dataset.grid){
    const cells=Array.from(line.querySelectorAll('tr'),tr=>Array.from(tr.cells,c=>c.innerText.replace(/\n$/,'')));
    if(cells[0]?.length)return {cells};
  }
  const kind=keys.has(line.dataset.kind)?line.dataset.kind:'body',chunks=[];
  function walk(el,flags=0,mark=0){
    if(el.nodeType===3){
      const value=el.data.replaceAll('\u200b','');if(!value)return;
      const last=chunks.at(-1);
      if(last&&last[1]===flags&&last[2]===mark)last[0]+=value;
      else chunks.push([value,flags,mark]);
      return;
    }
    if(el.nodeType!==1)return;
    if(el.tagName==='BR'&&el.nextSibling){chunks.push(['\n',0,0]);return}
    const s=el.style,tag=el.tagName;
    if(tag==='B'||tag==='STRONG'||Number(s.fontWeight)>=600||s.fontWeight==='bold')flags|=1;
    if(tag==='I'||tag==='EM'||s.fontStyle==='italic')flags|=2;
    if(tag==='U'||s.textDecoration.includes('underline'))flags|=4;
    if(tag==='S'||tag==='STRIKE'||s.textDecoration.includes('line-through'))flags|=8;
    if(s.backgroundColor&&s.backgroundColor!=='transparent'){
      const i=colors.findIndex(c=>{const n=parseInt(c.slice(1),16);return s.backgroundColor==='rgb('+(n>>16)+', '+(n>>8&255)+', '+(n&255)+')'});
      mark=i+1;
    }
    for(const child of el.childNodes)walk(child,flags,mark);
  }
  for(const el of line.childNodes)walk(el);
  const row={kind,runs:chunks.length===0?'':chunks.length===1&&!chunks[0][1]&&!chunks[0][2]?chunks[0][0]:chunks};
  if(line.dataset.done==='1'&&kind==='todo')row.done=true;
  if(+line.dataset.level>0)row.level=+line.dataset.level;
  if(line.dataset.fold==='1')row.fold=true;
  return row;
}
function paper(api){
  const {root,stage,one,esc,icon,button,round,opt,layer,dismiss,sheetHeader,ask,toast,glassTools,compose,bottom,
    n,fresh,put,photos,hydrate,saveImage,collect,dateFull,haptic,actions,share,back,remove,restore,newNote}=api;
  const lifetime=new AbortController(),{signal}=lifetime;
  const here=()=>!signal.aborted&&api.alive(),locked=!!n.trash;
  let note=n,backup=null,active=fresh,selection=null,composing=false,saving=false,unwritten=false,dirty=false;
  let commitFrame=0,previous=[],future=[],lastInput=0,lastType='',shade=0,frame,findIndex=0,findMatches=[],currentTable;
  let rows=n.rows?.length?n.rows:asRows(n.text),last=JSON.stringify(rows);
  const attached=new Set(rows.filter(r=>r.media).map(r=>r.media));
  function html(r){
    if(r.media)return '<div contenteditable="false" data-media="'+esc(r.media)+'"><img data-photo="'+esc(r.media)+'" alt="照片" role="button" tabindex="0"></div>';
    if(r.cells)return '<div contenteditable="false" data-grid="1"><table><tbody>'+r.cells.map(row=>'<tr>'+row.map(v=>'<td contenteditable="'+(locked?'false':'plaintext-only')+'" tabindex="0">'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
    const kind=keys.has(r.kind)?r.kind:'body';
    const inline=typeof r.runs==='string'?esc(r.runs):(r.runs||[]).map(([s,flags,m])=>{
      let str=esc(s);
      ['b','i','u','s'].forEach((tag,i)=>{if(flags&(1<<i))str='<'+tag+'>'+str+'</'+tag+'>'});
      return colors[m-1]?'<span style="background-color:'+colors[m-1]+'">'+str+'</span>':str;
    }).join('');
    return '<div data-kind="'+kind+'"'+(r.done?' data-done="1"':'')+(r.fold?' data-fold="1"':'')+(r.level?' data-level="'+Math.min(+r.level,5)+'"':'')+'>'+(inline||'<br>')+'</div>';
  }
  stage.innerHTML='<header class="nt-nav nt-ednav"></header><div class="nt-page nt-forward"><time class="nt-date">'+esc(dateFull(n.updated))+'</time>'+
    '<div class="nt-paperwrap"><article class="nt-paper" aria-label="備忘錄內容" role="textbox" aria-multiline="true" contenteditable="'+!locked+'" spellcheck="true" autocapitalize="sentences">'+rows.map(html).join('')+'</article><div class="nt-marks"></div></div></div>'+
    bottom('')+'<div class="nt-findbar" hidden></div>';
  const page=one('.nt-page'),body=one('.nt-paper'),tools=one('.nt-bottom'),marks=one('.nt-marks'),bar=one('.nt-nav');
  const lines=()=>Array.from(body.children);
  const snap=()=>({rows,sel:selection?{...selection}:null});
  function readPoint(el,offset){
    const line=block(el,body);
    if(!line){
      const i=Math.max(0,Math.min(offset,body.childElementCount-1));
      return {i,pos:offset>i?body.lastElementChild?.textContent.length||0:0};
    }
    const cell=(el.nodeType===3?el.parentElement:el).closest('td');
    const base=cell||line,r=new Range();r.selectNodeContents(base);r.setEnd(el,offset);
    const obj={i:lines().indexOf(line),pos:r.toString().length};
    if(cell)obj.cell=Array.from(line.querySelectorAll('td')).indexOf(cell);
    return obj;
  }
  function remember(){
    const sel=window.getSelection();if(!sel?.rangeCount)return;
    const r=sel.getRangeAt(0);
    if(body.contains(r.startContainer)&&body.contains(r.endContainer)){
      selection={a:readPoint(r.startContainer,r.startOffset),b:readPoint(r.endContainer,r.endOffset)};
    }
  }
  function point(d){
    const line=body.children[d?.i]||body.lastElementChild;
    const base=line?.querySelectorAll('td')[d?.cell]||line;
    if(!base)return [body,0];
    const w=document.createTreeWalker(base,NodeFilter.SHOW_TEXT);
    let left=d?.pos||0,el,last;
    while((el=w.nextNode())){
      if(left<=el.length)return [el,left];
      left-=el.length;last=el;
    }
    return last?[last,last.length]:[base,0];
  }
  function restoreRange(sel=selection,focus=true){
    if(!sel||!here()||locked)return;
    const r=new Range(),s=window.getSelection(),[el,off]=point(sel.a),[end,len]=point(sel.b);
    const cell=(el.nodeType===3?el.parentElement:el).closest('td');
    if(focus)(cell||body).focus({preventScroll:true});
    r.setStart(el,off);r.setEnd(end,len);s.removeAllRanges();s.addRange(r);selection=sel;
  }
  function jump(i,pos=0,cell){const a={i,pos,cell};restoreRange({a,b:a})}
  function caret(){
    if(!selection)jump(body.childElementCount-1,body.lastElementChild?.textContent.length);
    else restoreRange();
  }
  function reveal(){
    if(!here()||!active||!selection||composing)return;
    const s=getSelection();if(!s?.rangeCount||!body.contains(s.focusNode))return;
    const r=s.getRangeAt(0).cloneRange();r.collapse(false);
    const near=r.getBoundingClientRect(),cr=near.height?near:body.children[selection.b.i]?.getBoundingClientRect();
    if(!cr)return;
    const max=tools.getBoundingClientRect().top-9,min=bar.getBoundingClientRect().bottom+6;
    if(cr.bottom>max)page.scrollTop+=cr.bottom-max;
    else if(cr.top<min)page.scrollTop-=min-cr.top;
  }
  function layout(){
    // Keep the current marks while the keyboard owns a provisional DOM.
    if(!here()||composing||commitFrame)return;
    let fold=0,number=0,html='',heads=[];
    for(const [i,line] of lines().entries()){
      const k=line.dataset.kind,rank=k==='heading'?1:k==='sub'?2:0;
      if(fold&&rank&&rank<=fold)fold=0;
      line.hidden=!!fold;
      if(fold)continue;
      const numbered=k==='num';
      number=numbered?number+1:0;
      if(numbered&&line.dataset.count!==number+'.')line.dataset.count=number+'.';
      if(!locked&&(rank||k==='todo'))heads.push([i,line,k]);
      if(rank&&line.dataset.fold==='1')fold=rank;
    }
    for(const [i,line,k] of heads){
      const checked=line.dataset.done==='1',folded=line.dataset.fold==='1',box=k==='todo';
      const x=line.offsetLeft+(box?0:-20),y=line.offsetTop+(box?-3:0);
      html+='<div style="left:'+x+'px;top:'+y+'px">'+(box?button('tick',checked?'取消勾選':'勾選',checked?icon('check',13):'<i></i>',i,'nt-tick'+(checked?' nt-checked':'')):
        button('fold',folded?'展開章節':'收合章節',icon(folded?'next':'down',14),i,'nt-fold'))+'</div>';
    }
    if(marks.dataset.view!==html){marks.innerHTML=html;marks.dataset.view=html}
  }
  function schedule(){
    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(here()){layout();reveal()}});
  }
  function updateNav(){
    if(locked)return;
    const undo=one('[data-na=undo]'),redo=one('[data-na=redo]');
    if(undo)undo.disabled=!previous.length;
    if(redo)redo.disabled=!future.length;
  }
  function controls(){
    bar.innerHTML=round('back','返回','back')+(locked?'<div></div>':
      '<div class="nt-toptools">'+(active||previous.length?glassTools(button('undo','還原',icon('undo',22))+button('redo','重做',icon('redo',22))):'')+
      glassTools(button('shareNote','分享',icon('share',22))+button('noteMenu','更多',icon('more',21)))+
      (active?round('done','完成','check','','nt-gold',21):'')+'</div>');
    tools.className='nt-bottom'+(active?' nt-editing':'');
    tools.innerHTML=locked?button('restoreNote','復原','','','nt-textbtn nt-glass')+button('eraseNote','刪除','','','nt-textbtn nt-glass nt-danger'):
      glassTools((active?button('format','格式','<span class="nt-aa">Aa</span>'):'')+button('todo','檢查表',icon('todo',24))+
        button('attach','附件',icon('clip',23))+button('draw','手寫工具',icon('draw',24))+
        (active?button('table','表格',icon('table',23)):'') )+(active?'':compose());
    updateNav();
  }
  function setActive(yes){
    if(locked)return;
    if(active!==yes){active=yes;controls()}
    if(!yes){if(body.contains(document.activeElement))document.activeElement.blur();getSelection()?.removeAllRanges();save()}
  }
  // WebKit can commit a candidate as bare text or several styled siblings.
  // Moving one of these nodes collapses its native range to (article, 0).
  // Keep both ends by node identity, including backward selections and
  // article-level offsets between siblings. Leave normal input untouched.
  function normalize(target){
    const nodes=Array.from(target.childNodes);
    // WebKit can discard the paragraph itself when replacing marked text.
    // Reuse only the block formatting of the corresponding model row.
    // A multi-line deletion has no such 1:1 mapping.
    function restoreBlock(line,i){
      const row=target.childElementCount===rows.length?rows[i]:null;
      line.dataset.kind=keys.has(row?.kind)?row.kind:i?'body':'title';
      if(row?.kind==='todo'&&row.done)line.dataset.done='1';
      if(row?.level)line.dataset.level=Math.min(+row.level,5);
      if(row?.fold)line.dataset.fold='1';
    }
    if(!nodes.length||nodes.length===1&&nodes[0].nodeName==='BR'){
      target.innerHTML='<div><br></div>';
      restoreBlock(target.firstElementChild,0);
      if(target===body&&active&&body.contains(getSelection()?.focusNode))jump(0);
      return;
    }
    const sel=target===body&&getSelection();
    const keep=sel&&body.contains(sel.anchorNode)&&body.contains(sel.focusNode);
    const unformatted=el=>!el.dataset?.kind&&!el.dataset?.grid&&!el.dataset?.media;
    const endpoint=(node,offset)=>{
      if(node!==target)return ()=>[node,offset];
      const after=offset===nodes.length||offset>0&&unformatted(nodes[offset-1])&&!unformatted(nodes[offset]);
      const adjacent=nodes[after?offset-1:offset];
      return ()=>{
        const parent=adjacent.parentNode;
        if(parent===target&&adjacent.dataset.kind)return [adjacent,after?adjacent.childNodes.length:0];
        return [parent,Array.prototype.indexOf.call(parent.childNodes,adjacent)+(after?1:0)];
      };
    };
    const anchor=keep&&endpoint(sel.anchorNode,sel.anchorOffset);
    const focus=keep&&endpoint(sel.focusNode,sel.focusOffset);
    let wrap=null,index=0;
    const missing=[];
    for(const child of nodes){
      if(child.nodeName==='DIV'){
        wrap=null;
        if(unformatted(child))missing.push([child,index]);
        index++;
        continue;
      }
      if(!wrap){
        wrap=document.createElement('div');
        missing.push([wrap,index++]);
        target.insertBefore(wrap,child);
      }
      wrap.append(child);
      if(child.nodeName==='BR')wrap=null;
    }
    for(const [line,i] of missing)restoreBlock(line,i);
    if(keep&&missing.length){
      sel.setBaseAndExtent(...anchor(),...focus());
      remember();
    }
  }
  function save(){
    if(locked||saving||!here()||!dirty&&!unwritten)return true;
    // A tab switch or close may flush a partially composed note. Never
    // restructure the keyboard's live marked text while doing that.
    const source=composing||commitFrame?body.cloneNode(true):body;
    normalize(source);
    const list=Array.from(source.children,extract),serialized=JSON.stringify(list);
    if(serialized===last&&!unwritten){rows=list;dirty=false;return true}
    const text=list.map(textOf).join('\n');
    if(fresh&&!text.trim()&&!list.some(r=>r.media||r.cells)&&!unwritten&&!note.saved){rows=list;dirty=false;return true}
    const updated=Date.now(),next={...note,rows:list,updated,text,dynamic:false,saved:true};
    saving=true;
    try{
      unwritten=!put(next);backup=unwritten?next:null;
      if(!unwritten){note=next;one('.nt-date').textContent=dateFull(updated)}
      rows=list;last=serialized;dirty=false;
      return !unwritten;
    }finally{saving=false}
  }
  function before(type=''){
    remember();
    if(!type||type!==lastType||Date.now()-lastInput>650){
      previous.push(snap());if(previous.length>80)previous.shift();
    }
    lastType=type;lastInput=Date.now();future.length=0;
  }
  function changed(){
    dirty=true;remember();save();updateNav();schedule();
  }
  // A second key can arrive before Safari paints the committed candidate.
  // Finish that edit before taking an undo snapshot or splitting its line.
  function finishCommit(){
    if(!commitFrame||composing)return;
    cancelAnimationFrame(commitFrame);commitFrame=0;
    if(here())changed();
  }
  function undo(backward){
    finishCommit();
    const source=backward?previous:future;
    if(!source.length)return;
    (backward?future:previous).push(snap());
    const state=source.pop();lastType='';body.innerHTML=state.rows.map(html).join('');
    hydrate(body);selection=state.sel;
    if(active)restoreRange();
    changed();haptic(4);
  }
  function split(){
    finishCommit();
    remember();
    if(!selection||selection.a.cell!=null)return;
    before();
    const range=getSelection().getRangeAt(0);
    if(!range.collapsed)range.deleteContents();
    const line=block(range.startContainer,body);
    if(!line?.dataset?.kind){body.insertAdjacentHTML('beforeend',html({kind:'body'}));jump(body.childElementCount-1);changed();return}
    const kind=line.dataset.kind;
    if(!line.textContent&&listTypes.includes(kind)){
      line.dataset.kind='body';delete line.dataset.done;delete line.dataset.level;
    }else{
      const tail=new Range();tail.selectNodeContents(line);tail.setStart(range.startContainer,range.startOffset);
      const next=document.createElement('div');next.dataset.kind=listTypes.includes(kind)||kind==='mono'?kind:'body';
      if(line.dataset.level)next.dataset.level=line.dataset.level;
      next.append(tail.extractContents());line.after(next);
      if(!line.textContent)line.innerHTML='<br>';if(!next.textContent)next.innerHTML='<br>';
      delete line.dataset.fold;next.hidden=false;jump(lines().indexOf(next));
    }
    changed();
  }
  function handleBack(){
    finishCommit();
    remember();
    if(!selection||selection.a.pos||selection.a.cell!=null||!getSelection().isCollapsed)return false;
    const line=body.children[selection.a.i];if(!line)return false;
    if(listTypes.includes(line.dataset.kind)){
      before();line.dataset.kind='body';delete line.dataset.done;delete line.dataset.level;changed();return true;
    }
    if(line.previousElementSibling?.getAttribute('contenteditable')==='false')return true;
    return false;
  }
  function input(e){
    if(locked||composing||e.isComposing)return;
    if(commitFrame&&/Composition/i.test(e.inputType))return;
    finishCommit();
    if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();undo(e.inputType==='historyUndo');return}
    if(e.target.closest('td')&&e.inputType==='insertParagraph'){e.preventDefault();return}
    if((e.inputType==='insertParagraph'||e.inputType==='insertLineBreak')&&!e.target.closest('td')){e.preventDefault();split();return}
    if(e.inputType==='deleteContentBackward'&&handleBack()){e.preventDefault();return}
    before(e.inputType);dirty=true;
  }
  function paste(e){
    if(locked)return;
    finishCommit();
    e.preventDefault();
    const pic=Array.from(e.clipboardData.files).find(f=>f.type.startsWith('image/'));
    if(pic){insertPhotos([pic]);return}
    const value=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n');
    if(!value)return;
    if(e.target.closest('td')){document.execCommand('insertText',false,value.replace(/\n/g,' '));return}
    const checkpoint=snap();before();
    const history=previous.slice(0,-1);
    for(const [idx,s] of value.split('\n').entries()){
      if(idx)split();
      if(s)document.execCommand('insertText',false,s);
    }
    previous=history.concat(checkpoint);changed();
  }
  function apply(kind){
    caret();before();
    const picked=lines().slice(selection.a.i,selection.b.i+1).filter(el=>el.dataset.kind);
    for(const el of picked){
      if(['in','out'].includes(kind))el.dataset.level=Math.max(0,Math.min(5,(+el.dataset.level||0)+(kind==='in'?1:-1)));
      else{
        el.dataset.kind=el.dataset.kind===kind&&listTypes.includes(kind)?'body':kind;
        delete el.dataset.done;delete el.dataset.fold;
      }
    }
    changed();
  }
  function insert(blocks){
    caret();before();
    const el=body.children[selection.b.i]||body.lastElementChild;
    const empty=el.dataset.kind&&!el.textContent;
    el.insertAdjacentHTML(empty?'beforebegin':'afterend',blocks.map(html).join('')+(empty?'':html({kind:'body'})));
    if(empty)el.dataset.kind='body';
    const idx=lines().indexOf(el)+(empty?0:blocks.length+1);
    if(blocks[0].cells)jump(idx-1,0,0);else jump(idx);
    hydrate(body);changed();
  }
  function styleControls(){
    remember();
    const picked=body.children[selection?.a.i||0]?.dataset.kind;
    const selected=k=>k===picked?'nt-selected':'';
    const style=(a,v,label,markup,cls='')=>button(a,label,markup,v,cls);
    const tools=Object.entries(formats).map(([k,v])=>style('kind',k,v,esc(v),selected(k))).join('');
    const inline=[['bold','粗體','<b>B</b>'],['italic','斜體','<i>I</i>'],['underline','底線','<u>U</u>'],['strikeThrough','刪除線','<s>S</s>']];
    const styles=inline.map(([k,v,s])=>style('mark',k,v,s,document.queryCommandState(k)?'nt-selected':'')).join('');
    const lists=[['dot','項目符號',icon('list')],['dash','破折號',icon('dash')],['num','編號列表',icon('num')],['out','減少縮排',icon('out')],['in','增加縮排',icon('in')]];
    const formatPanel=layer('<div class="nt-styletop"><b>格式</b>'+round('finishStyle','關閉格式','close','','',18)+'</div>'+
      '<div class="nt-formats">'+tools+'</div><div class="nt-styleline"><div>'+styles+'</div><div class="nt-highlight">'+style('mark','hiliteColor','重點顯示',icon('high'))+
      style('shade','','重點顯示顏色','<i style="background:'+colors[shade]+'"></i>')+'</div></div><div class="nt-styleline"><div>'+
      lists.map(([k,v,s])=>style('kind',k,v,s,selected(k))).join('')+'</div></div>'+
      '<div class="nt-swatches" hidden>'+colors.map((c,i)=>button('color',['紫色','粉紅色','橙色','綠色','藍色'][i],'<i style="background:'+c+'"></i>',i)).join('')+
      button('mark','移除重點顯示',icon('close',18),'clear')+'</div>','format');
    const saved=selection;document.activeElement?.blur();selection=saved;
    const chosen=formatPanel.querySelector('.nt-formats .nt-selected');
    if(chosen)chosen.parentElement.scrollLeft=Math.max(0,chosen.offsetLeft+chosen.offsetWidth-chosen.parentElement.clientWidth+16);
  }
  function format(action,k){
    const bookmark=selection;
    if(action==='kind')apply(k);
    else{
      caret();before();
      const highlight=k==='hiliteColor'||k==='clear';
      document.execCommand(highlight?'hiliteColor':k,false,highlight?(k==='clear'?'transparent':colors[shade]):null);
      changed();
    }
    if(bookmark?.a.i===bookmark?.b.i&&bookmark?.a.pos===bookmark?.b.pos){dismiss();return}
    styleControls();
  }
  function find(value=''){
    dismiss();remember();setActive(false);
    const strip=one('.nt-findbar');strip.hidden=false;tools.hidden=true;
    strip.innerHTML='<div class="nt-search nt-glass">'+icon('search',21)+'<input type="search" enterkeyhint="search" aria-label="在備忘錄中尋找" placeholder="尋找" value="'+esc(value)+'"><small></small></div>'+
      button('prevResult','上一個',icon('up',20))+button('nextResult','下一個',icon('down',20))+round('endFind','完成搜尋','check','','nt-gold',20);
    const field=strip.querySelector('input');
    field.oninput=()=>{
      findMatches=[];findIndex=0;const term=field.value.toLocaleLowerCase();
      if(term)for(const line of lines()){
        const text=line.textContent.toLocaleLowerCase();
        for(let pos=text.indexOf(term);pos>=0;pos=text.indexOf(term,pos+term.length))findMatches.push({line,pos,len:term.length});
      }
      showMatch(0);
    };
    field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();showMatch(1)}};
    field.focus();field.oninput();
  }
  function showMatch(delta){
    const strip=one('.nt-findbar'),total=findMatches.length;
    one('.nt-found')?.classList.remove('nt-found');window.CSS?.highlights?.delete('nt-find');
    if(total){
      findIndex=(findIndex+delta+total)%total;
      const {line,pos,len}=findMatches[findIndex];
      line.hidden=false;
      const i=lines().indexOf(line);
      if(window.CSS?.highlights&&window.Highlight){
        const r=new Range();
        r.setStart(...point({i,pos}));r.setEnd(...point({i,pos:pos+len}));
        CSS.highlights.set('nt-find',new Highlight(r));
      }else line.classList.add('nt-found');
      page.scrollTop=line.offsetTop+body.parentElement.offsetTop-page.clientHeight*.36;
    }
    strip.querySelector('small').textContent=total?(findIndex+1)+'/'+total:'0';
  }
  function endFind(){
    one('.nt-found')?.classList.remove('nt-found');window.CSS?.highlights?.delete('nt-find');
    one('.nt-findbar').replaceChildren();one('.nt-findbar').hidden=true;tools.hidden=false;layout();
  }
  function tableMenu(cell){
    currentTable=cell;
    layer(opt('cell','在下方加入橫列','plus','row')+opt('cell','在右側加入直欄','plus','col')+
      opt('cell','刪除橫列','trash','delrow')+opt('cell','刪除直欄','trash','delcol')+'<hr>'+opt('cell','刪除表格','trash','drop','nt-danger'),'pop');
  }
  function cellAction(action){
    const c=currentTable,grid=c.closest('[data-grid]'),table=c.closest('table'),col=c.cellIndex,row=c.parentElement;
    dismiss();before();
    if(action==='drop'||action==='delrow'&&table.rows.length===1||action==='delcol'&&row.cells.length===1){
      const i=lines().indexOf(grid);grid.remove();jump(Math.min(i,body.childElementCount-1));
    }else{
      if(action==='row'){
        const next=row.cloneNode(true);row.after(next);for(const td of next.cells)td.textContent='';
        next.cells[col].focus();
      }
      if(action==='col'){
        for(const tr of table.rows){const cell=tr.cells[col].cloneNode(false);tr.cells[col].after(cell)}
        row.cells[col+1].focus();
      }
      if(action==='delcol')for(const tr of table.rows)tr.cells[col].remove();
      if(action==='delrow')row.remove();
    }
    changed();
  }
  function showPhoto(el){
    const box=el.closest('[data-media]');
    const panel=layer(sheetHeader('照片',locked?'':round('eraseImage','移除照片','trash','','nt-danger',20))+
      '<img alt="照片">','zoom');
    panel.querySelector('img').src=el.src;
    const drop=panel.querySelector('[data-na=eraseImage]');
    if(drop)drop.onclick=()=>ask('從這則備忘錄移除照片？','移除',()=>{
      before();box.remove();changed();
    });
  }
  function attachmentMenu(){
    remember();document.activeElement?.blur();
    layer(opt('picker','選擇照片','photo')+opt('camera','拍照','camera')+opt('import','從裝置加入照片','folder')+
      opt('draw','加入繪圖','draw'),'pop');
  }
  async function picker(){
    let sources=[],urls=[];
    const picks=new Set();
    const panel=layer(sheetHeader('照片',round('addPics','加入','check','','nt-gold'))+
      '<div class="nt-picker"><div class="nt-empty">正在載入照片</div></div>'+
      button('import','從裝置加入照片',icon('plus',19)+'從裝置加入照片','','nt-import'),'choose',()=>urls.forEach(v=>URL.revokeObjectURL(v)));
    const grid=panel.querySelector('.nt-picker'),add=panel.querySelector('[data-na=addPics]');
    add.disabled=true;
    try{
      sources=await photos();
      if(!panel.isConnected)return;
      grid.replaceChildren();
      for(const [i,file] of sources.entries()){
        const url=URL.createObjectURL(file.blob);urls.push(url);
        grid.insertAdjacentHTML('beforeend',button('pick','照片 '+(i+1),'<img alt="" loading="lazy" src="'+esc(url)+'"><span></span>',i));
      }
      if(!sources.length)grid.innerHTML='<div class="nt-empty">沒有照片</div>';
    }catch{grid.innerHTML='<div class="nt-empty">無法讀取照片</div>'}
    grid.onclick=e=>{
      const hit=e.target.closest('button');if(!hit)return;
      const id=+hit.dataset.k;
      if(picks.has(id))picks.delete(id);else picks.add(id);
      const ids=Array.from(picks);
      for(const b of grid.querySelectorAll('button')){
        const n=ids.indexOf(+b.dataset.k);b.setAttribute('aria-pressed',String(n>=0));b.lastElementChild.textContent=n<0?'':n+1;
      }
      add.disabled=!ids.length;
    };
    add.onclick=()=>insertPhotos(Array.from(picks,i=>sources[i].blob));
  }
  function useDevice(camera){
    const input=document.createElement('input');
    input.type='file';input.accept='image/*';if(camera)input.setAttribute('capture','environment');else input.multiple=true;
    input.onchange=()=>{if(here()&&input.files.length)insertPhotos([...input.files])};
    input.click();
  }
  async function jpeg(blob){
    const el=new Image(),url=URL.createObjectURL(blob);
    try{
      el.src=url;await el.decode();
      const ratio=Math.min(1,1850/Math.max(el.naturalWidth,el.naturalHeight)),board=document.createElement('canvas');
      board.width=Math.max(1,Math.floor(el.naturalWidth*ratio));board.height=Math.max(1,Math.floor(el.naturalHeight*ratio));
      const g=board.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,board.width,board.height);g.drawImage(el,0,0,board.width,board.height);
      return await new Promise((res,rej)=>board.toBlob(b=>b?res(b):rej(),'image/jpeg',.88));
    }finally{URL.revokeObjectURL(url)}
  }
  async function insertPhotos(items){
    const panel=layer('<div class="nt-question">正在加入照片</div>','alert');
    const inserts=[];
    try{
      for(const file of items){
        const blob=await jpeg(file);if(!here()||!panel.isConnected)break;
        const id=await saveImage(blob);
        if(!here()){collect([id]);return}
        attached.add(id);inserts.push({media:id});
      }
      if(here()&&panel.isConnected){dismiss();if(inserts.length)insert(inserts)}
    }catch{if(here()){dismiss();toast('無法加入照片，請檢查圖片格式和可用空間')}}
  }
  function sketch(){
    remember();document.activeElement?.blur();
    const inks=['#171719','#247dfa','#f53536','#ffbd00','#34c759','#a17cec'],strokes=[],undone=[];
    const panel=layer(sheetHeader('繪圖',round('finishInk','完成繪圖','check','','nt-gold'))+
      '<div class="nt-inkhead">'+button('inkUndo','還原',icon('undo'))+button('inkRedo','重做',icon('redo'))+
      '<input aria-label="筆畫粗細" type="range" min="1" max="16" value="3"></div><canvas></canvas><div class="nt-inks">'+
      inks.map((c,i)=>button('ink','畫筆 '+(i+1),'<i style="background:'+c+'"></i>',i)).join('')+
      button('ink','橡皮擦',icon('close',17),-1)+'</div>','sketch');
    const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d'),out=panel.querySelector('[data-na=finishInk]'),thickness=panel.querySelector('input');
    const dpr=Math.min(window.devicePixelRatio||1,3);
    canvas.width=canvas.clientWidth*dpr;canvas.height=canvas.clientHeight*dpr;g.scale(dpr,dpr);
    let idx=0,stroke=null;
    function draw(st){
      g.lineJoin='round';g.lineCap='round';g.lineWidth=st.w;g.strokeStyle=st.c;
      const [a,...rest]=st.pts;
      g.beginPath();g.moveTo(...a);g.lineTo(a[0]+.1,a[1]);for(const p of rest)g.lineTo(...p);
      g.stroke();
    }
    function render(){
      g.fillStyle='white';g.fillRect(0,0,canvas.width,canvas.height);
      for(const st of strokes)draw(st);
      out.disabled=!strokes.length;
      panel.querySelector('[data-na=inkUndo]').disabled=!strokes.length;
      panel.querySelector('[data-na=inkRedo]').disabled=!undone.length;
      for(const b of panel.querySelectorAll('[data-na=ink]'))b.classList.toggle('nt-picked',+b.dataset.k===idx);
    }
    const xy=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/dpr/r.width,(e.clientY-r.top)*canvas.height/dpr/r.height]};
    canvas.onpointerdown=e=>{
      if(!e.isPrimary)return;
      canvas.setPointerCapture(e.pointerId);undone.length=0;
      stroke={w:idx<0?23:+thickness.value,c:inks[idx]||'#fff',pts:[xy(e)]};strokes.push(stroke);draw(stroke);
    };
    canvas.onpointermove=e=>{if(!stroke||!e.isPrimary)return;const pt=xy(e);draw({...stroke,pts:[stroke.pts.at(-1),pt]});stroke.pts.push(pt)};
    canvas.onpointerup=canvas.onpointercancel=()=>{stroke=null;render()};
    panel.onclick=e=>{
      const hit=e.target.closest('button');if(!hit)return;
      const a=hit.dataset.na;
      if(a==='ink')idx=+hit.dataset.k;
      if(a==='inkUndo'&&strokes.length)undone.push(strokes.pop());
      if(a==='inkRedo'&&undone.length)strokes.push(undone.pop());
      if(a==='finishInk'){out.disabled=true;canvas.toBlob(b=>{if(here()&&panel.isConnected&&b)insertPhotos([b])});return}
      render();
    };render();
  }
  function handle(a,k){
    finishCommit();
    if(!here())return false;
    switch(a){
      case 'back':if(save())back();break;
      case 'done':remember();setActive(false);break;
      case 'new':if(save())newNote();break;
      case 'undo':case 'redo':undo(a==='undo');break;
      case 'format':styleControls();break;
      case 'finishStyle':dismiss();caret();break;
      case 'kind':case 'mark':format(a,k);break;
      case 'shade':{const sw=one('.nt-swatches');sw.hidden=!sw.hidden;break}
      case 'color':shade=+k;format('mark','hiliteColor');break;
      case 'tick':case 'fold':{
        const line=body.children[+k],key=a==='tick'?'done':'fold';if(locked||!line)break;
        before();line.dataset[key]=line.dataset[key]==='1'?'0':'1';haptic(6);changed();layout();break;
      }
      case 'todo':apply('todo');break;
      case 'table':{
        const cell=document.activeElement?.closest('td');
        if(cell&&body.contains(cell))tableMenu(cell);else insert([{cells:[['',''],['','']]}]);break;
      }
      case 'cell':cellAction(k);break;
      case 'find':find();break;
      case 'prevResult':case 'nextResult':showMatch(a==='prevResult'?-1:1);break;
      case 'endFind':endFind();break;
      case 'attach':attachmentMenu();break;
      case 'picker':picker();break;
      case 'import':case 'camera':useDevice(a==='camera');break;
      case 'draw':sketch();break;
      case 'restoreNote':restore(note);break;
      case 'eraseNote':remove(note);break;
      case 'shareNote':remember();setActive(false);share(note);break;
      case 'noteMenu':
        remember();setActive(false);
        if(!unwritten)actions(note,true);
        break;
      default:return false;
    }
    return true;
  }
  root.addEventListener('mousedown',e=>{
    if(e.target.closest('.nt-ednav button,.nt-bottom button,.nt-marks button,.nt-format button,.nt-findbar button'))e.preventDefault();
  },{signal});
  document.addEventListener('selectionchange',()=>{if(!composing&&here())remember()},{signal});
  body.addEventListener('focusin',()=>{setActive(true);schedule()});
  body.onbeforeinput=input;
  body.oninput=e=>{
    dirty=true;
    if(!composing&&!e.isComposing&&!commitFrame)changed();
  };
  body.addEventListener('compositionstart',()=>{
    finishCommit();
    before('composition');composing=true;
  });
  body.addEventListener('compositionend',()=>{
    composing=false;dirty=true;
    // iOS may send the final input event after compositionend.
    cancelAnimationFrame(commitFrame);
    commitFrame=requestAnimationFrame(finishCommit);
  });
  body.onpaste=paste;body.ondrop=e=>e.preventDefault();
  body.onkeydown=e=>{
    if(composing||e.isComposing||locked)return;
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(!e.shiftKey);return}
    if(e.key==='Tab'){
      e.preventDefault();
      const cell=e.target.closest('td');
      if(cell){
        const cells=[...cell.closest('table').querySelectorAll('td')];
        cells[cells.indexOf(cell)+(e.shiftKey?-1:1)]?.focus();
      }else apply(e.shiftKey?'out':'in');
      return;
    }
    if(e.key==='Enter'&&!e.shiftKey&&!e.target.closest('td')){e.preventDefault();split()}
    if(e.key==='Backspace'&&handleBack())e.preventDefault();
  };
  page.onclick=e=>{
    if(e.target.matches('[data-media] img')){remember();setActive(false);showPhoto(e.target);return}
    if(locked)return;
    if(e.target===page||e.target===body||e.target.classList.contains('nt-paperwrap'))jump(body.childElementCount-1,body.lastElementChild?.textContent.length);
  };
  const observer=new ResizeObserver(()=>{if(here())layout()});observer.observe(body);
  controls();layout();hydrate(body);
  if(fresh)jump(0);
  return {
    handle,save,reveal,pin:value=>{note={...note,pinned:value}},
    close(){
      save();
      if(backup)api.keepDraft(backup);
      else if(fresh&&!note.text.trim()&&!note.pinned)api.discardBlank(note.id);
      lifetime.abort();observer.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(commitFrame);
      window.CSS?.highlights?.delete('nt-find');collect([...attached]);
    }
  };
}
window.PhoneNotesPaper=paper;
})();
