// Rendered inside the current LINE room. The host owns all state and actions.
(()=>{
  "use strict";
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const labels={summary:"對話摘要",fact:"重要資訊",preference:"喜好與習慣",promise:"約定",event:"共同經歷",open:"待續",closed:"完成或變更"};
  const paths={
    book:'<path d="M6 20.5a2.5 2.5 0 0 1 0-5h13V4a1 1 0 0 0-1-1H6a2.5 2.5 0 0 0-2.5 2.5V18m2.5 2.5h13m-1-5v5"/><path d="M9 3v8l2.5-1.8L14 11V3"/>',
    sparkle:'<path d="M10 4c.7 5.6 2.3 7.3 7.5 8-5.2.7-6.8 2.4-7.5 8-.7-5.6-2.3-7.3-7.5-8C7.7 11.3 9.3 9.6 10 4ZM19 2v5m-2.5-2.5h5M19.5 17v4m-2-2h4"/>',
    remove:'<path d="M3.5 6h17M9 6V3h6v3m-9.5 0 .8 13.3A1.8 1.8 0 0 0 8.1 21h7.8a1.8 1.8 0 0 0 1.8-1.7L18.5 6M10 10v7m4-7v7"/>'
  };
  const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>';
  const date=(stamp,clock)=>{
    const d=new Date(Number(stamp));
    if(!(stamp>0)||!Number.isFinite(d.getTime()))return "";
    const year=d.getFullYear()===new Date().getFullYear()?"":d.getFullYear()+"/";
    return "<time>"+year+(d.getMonth()+1)+"/"+d.getDate()+(clock?" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"):"")+"</time>";
  };
  function item(m,busy){
    const label=m.kind==="summary"?"":Object.hasOwn(labels,m.kind)?labels[m.kind]:labels.fact;
    const who=m.speaker?'<bdi>'+esc(m.speaker)+'</bdi>':"";
    const remove=m.ai?'<button type="button" data-recall="forget" data-key="'+esc(m.id)+'" aria-label="刪除這則記憶"'+(busy?' disabled':'')+'>'+icon("remove")+'</button>':"";
    return '<li><div class="lm-meta">'+(label?'<strong>'+label+'</strong>':"")+who+date(m.at,!label)+'</div><p dir="auto">'+esc(m.text)+'</p>'+remove+'</li>';
  }
  // Only numeric counts reported by the provider, scoped to this page and save.
  const counts=new Map();
  function record(scope,value){
    if(!scope||!value)return;
    const {hit,miss}=value,total=hit+miss;
    if(![hit,miss,total].every(n=>Number.isSafeInteger(n)&&n>=0)||!total)return;
    const rows=(counts.get(scope)||[]).slice(-19);
    rows.push({hit,miss});
    counts.delete(scope);
    counts.set(scope,rows);
    if(counts.size>128)counts.delete(counts.keys().next().value);
  }
  function usage(scope){
    const rows=counts.get(scope);
    if(!rows?.length)return "";
    const hits=rows.reduce((sum,r)=>sum+r.hit,0),misses=rows.reduce((sum,r)=>sum+r.miss,0);
    if(!Number.isSafeInteger(hits+misses))return "";
    const last=rows.at(-1);
    const latest=rows.length>1?" · 上次未命中 "+(100*last.miss/(last.hit+last.miss)).toFixed(1)+"%":"";
    return "DeepSeek 輸入快取 · 本頁最近 "+rows.length+" 次用量回報，命中 "+(100*hits/(hits+misses)).toFixed(1)+"%，未命中 "+(100*misses/(hits+misses)).toFixed(1)+"%（"+misses.toLocaleString("zh-TW")+" tokens）"+latest;
  }
  // Each list grows on demand without resetting the scroll position or
  // closing the recap disclosure. Rendering never truncates stored entries.
  function page(items,busy,start=0){
    const rows=items.slice(start,start+50);
    if(!rows.length)return "";
    const next=start+rows.length;
    return "<ul>"+rows.map(m=>item(m,busy)).join("")+"</ul>"+
      (next<items.length?'<button type="button" class="lr-row" data-recall="older" data-list="'+
        (rows[0].kind==="summary"?"summary":"facts")+'" data-start="'+next+'">顯示較早的記憶（還有 '+(items.length-next)+' 則）</button>':"");
  }
  function older({memories,busy},button){
    const summaries=button.dataset.list==="summary";
    const rows=memories.filter(m=>m.ai&&(m.kind==="summary")===summaries);
    button.outerHTML=page(rows,busy,Number(button.dataset.start));
  }
  function render({title,kind,auto,busy,error,eligible,memories=[]},scope){
    const meter=usage(scope);
    const saved=memories.filter(m=>m.ai),local=memories.filter(m=>!m.ai).slice(0,4);
    const summaries=saved.filter(m=>m.kind==="summary");
    const facts=saved.filter(m=>m.kind!=="summary");
    const count=Math.max(0,Math.floor(Number(eligible)||0));
    const action=busy?"正在整理…":count?"用 AI 整理 "+count+" 則訊息":"目前沒有新訊息可整理";
    const intro=kind==="story"?"按段整理劇情，接續上次的行動與結果。":"分段整理對話，記住重要的約定和變化。";
    return '<div class="lr-body lm-room">'+
      '<section class="lm-main"><div class="lm-title"><span>'+icon("book")+'</span><div><h3 dir="auto">'+esc(title||"這間聊天室")+'</h3><p>'+intro+'</p></div></div>'+
      '<button type="button" data-recall="digest" aria-busy="'+!!busy+'"'+(busy||!count?' disabled':'')+'>'+icon("sparkle")+action+'</button>'+
      (error?'<p class="lm-error" role="alert">'+esc(error)+'</p>':'')+
      '<button type="button" data-recall="toggle" role="switch" aria-checked="'+!!auto+'"><span>自動整理<small>每累積 20 則新訊息整理一次</small></span><i aria-hidden="true"></i></button>'+
      '<p>每次手動或自動整理都會呼叫你設定的 AI 模型一次，可能產生費用。只傳送這間聊天室的文字，記憶保存在本機。</p>'+
      (meter?'<p>'+esc(meter)+'</p>':'')+'</section>'+
      '<section><div class="lm-heading"><h3>AI 記憶<span>'+saved.length+'</span></h3>'+
      (saved.length?'<button type="button" data-recall="clear"'+(busy?' disabled':'')+'>全部清除</button>':'')+'</div>'+
      (saved.length?(summaries.length?'<details class="lm-recaps"'+(summaries.length<=3||!facts.length?' open':'')+'><summary>'+
          (kind==="story"?"劇情摘要":"對話摘要")+' · '+summaries.length+'</summary>'+page(summaries,busy)+'</details>':"")+
          page(facts,busy)+'<p>刪除記憶會保留原本的聊天訊息。</p>':
        '<p>還沒有儲存的記憶。整理後，重要的約定和經歷會出現在這裡。</p>')+'</section>'+
      (local.length?'<section><div class="lm-heading"><h3>即時摘錄</h3></div><p>從本機聊天紀錄選出的片段，不會額外呼叫 AI。</p><ul>'+
        local.map(m=>item(m,false)).join("")+'</ul></section>':'')+'</div>';
  }
  window.LineMemoryView=Object.freeze({render,older,record,usage,clearUsage:()=>counts.clear()});
})();
