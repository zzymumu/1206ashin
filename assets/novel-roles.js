// The browser and the isolated novel Worker accept the same blank role sheet.
// A sheet is reusable. Answers and narrative progress belong only to one run.
(() => {
  "use strict";
  const sizes={roles:10,fields:64,answer:800};
  const flat=(v,n)=>typeof v==="string"?v.trim().replace(/\s+/g," ").slice(0,n).replace(/[\uD800-\uDBFF]$/,""):"";
  const privateText=/劇透|剧透|謎底|谜底|真[兇凶]|[兇凶]手[為为是：:]|[隱隐]藏(?:設定|设定|身[分份]|[劇剧]情|路[線线]|數值|数值)|幕後黑手|幕后黑手|(?:主持人|上帝|DM|GM)(?:[專专][用屬属]|手[冊册]|[視视]角|可[見见])|[結结]局|[訊信]息保密|不可[讓让]玩家|[謎谜]底|系[統统]提示|<[^>]*>|https?:\/\//iu;
  const locked=/不可(?:更改|修改|自[訂订定])|[鎖锁]定|已[固綁绑]定|固定(?:值|資料|资料|設定|设定|角色)|禁止修改|不可[編编][輯辑]|[無无]需填[寫写]/;
  const publicText=(v,n,convert)=>{
    if(typeof v!=="string"||privateText.test(v))return "";
    const out=flat(convert(v.trim().slice(0,n+20)),n);
    return privateText.test(out)?"":out;
  };
  const identity=s=>s;
  function sheet(row,convert=identity){
    if(!row||!Array.isArray(row.groups)||row.scene||row.chapter||row.choices||row.groups.length>sizes.roles)return null;
    const synopsis=publicText(row.synopsis,260,convert);
    const groups=[],seen=new Set();
    for(const g of row.groups){
      const role=publicText(g?.role,42,convert);
      if(!role||!Array.isArray(g.fields)||locked.test(role)||g.hidden===true||g.fixed===true)continue;
      const fields=[];
      for(const field of g.fields.slice(0,sizes.fields)){
        const name=publicText(field?.name,48,convert);
        const key=role+"\n"+name;
        if(!name||seen.has(key)||locked.test(name+" "+flat(field.hint,200))||field.editable===false||field.fixed===true||field.hidden===true)continue;
        if(seen.size===sizes.fields)return null;
        const hint=publicText(field.hint,96,convert);
        const options=Array.isArray(field.options)?
          [...new Set(field.options.slice(0,30).map(o=>publicText(o,80,convert)).filter(Boolean))]:[];
        // A fixed value is not a choice. Never turn an invalid menu into free input.
        if(Array.isArray(field.options)&&field.options.length&&options.length<2)continue;
        seen.add(key);
        fields.push({name,hint,required:field.required===true,options});
      }
      if(fields.length)groups.push({role,fields});
    }
    if(row.groups.length&&!groups.length)return null;
    return {synopsis,groups};
  }

  // Only show a designated introductory paragraph. Arbitrary first lines
  // often contain the host's instructions or the answer to a mystery.
  const summaryKeys=["無雷簡介","无雷简介","劇情簡介","剧情简介","故事簡介","故事简介","劇本簡介","剧本简介","內容簡介","内容简介","簡介","简介","故事梗概","劇情概要","剧情概要","故事背景","故事前提","開場背景","开场背景","synopsis","intro","description","summary"];
  const heading=new RegExp("^(?:"+summaryKeys.join("|")+")(?=$|[：:】\\]\\s])","i");
  const cleanLine=v=>v.replace(/^[\s#*•>【［\[\-]+/u,"").replace(/\*\*/g,"").trim();
  function preface(script){
    if(/^\s*\{/.test(script)){
      try{
        const doc=JSON.parse(script);
        for(const key of summaryKeys){
          const text=publicText(doc?.[key],260,identity);
          if(text)return text;
        }
      }catch{}
    }
    const lines=script.split(/[\r\n]+/).map(cleanLine).filter(Boolean);
    for(let i=0;i<lines.length;i++){
      const m=lines[i].match(heading);
      if(!m)continue;
      const first=lines[i].slice(m[0].length).replace(/^[\s:：】］\]]+/,"")||lines[i+1]||"";
      const text=publicText(first,260,identity);
      if(text&&!/^(?:角色|人物|玩法|[規规][則则]|[第章][一二兩三四五六七八九十0-9]+章|[\[{])/.test(text))return text;
    }
    return "";
  }

  // No model installed, or an explicit local fallback. Only use blanks,
  // declared menus, and fields the author actually asks the player to fill.
  const optional=/[選选]填|[可得]留白/;
  const markers=/自[訂订定]|自[填選选]|待填|[請请]填|[選选]填|必填|玩家填|[由供]玩家|可填|[選选]一|[擇择]一|留空|留白|_{2,}|\{\{.*?\}\}/;
  function local(script){
    const groups=[];
    let role="玩家",section=false,restricted=false;
    const add=(raw,tail="",forced=false)=>{
      if(groups.length>=sizes.roles&&!groups.some(g=>g.role===role))return;
      const label=raw.trim().replace(/^(\d+[.、)）]\s*|[請请]填[寫写]?|[可自]填|[可請请]?自[訂订定][義义]?)/,"");
      const line=label+tail;
      if(!label||privateText.test(line)||locked.test(line)||/固定|不能改|僅供|仅供/.test(line))return;
      const opts=tail.replace(/[（(]?(必填|[選选]填|[擇择選选]一)[）)]?/g,"").split(/[、／/|｜]/).map(t=>t.trim()).filter(Boolean);
      const menu=opts.length>1&&opts.length<=30&&opts.every(t=>t.length<=36);
      if(!forced&&!markers.test(line)&&!(section&&(!tail||menu)))return;
      if(tail&&!menu&&!markers.test(tail)&&!/[選选]填|必填/.test(label))return;
      const name=label.replace(/[（(【\[][^（）()】\]]{0,32}[）)】\]]/g,"").replace(/(?:[為为]|由玩家)?(?:自[訂订定填選选]|待填|必填|[選选]填|_{2,})$/,"").trim();
      if(!name||name.length>24||/[。！？?!：:]/.test(name))return;
      let group=groups.find(g=>g.role===role);
      if(!group){group={role,fields:[]};groups.push(group)}
      group.fields.push({name,required:/必填/.test(line)&&!optional.test(line),options:menu?opts:[]});
    };
    for(const raw of script.split(/[\r\n]+/)){
      const line=cleanLine(raw);
      if(!line||line.length>240)continue;
      if(privateText.test(line)||/^(?:DM|GM|主持人|[祕秘]密|真相|[數数]值|遊戲規則|游戏规则|玩法|第.+章|[結结]局|[線线]索)/i.test(line)){
        restricted=true;section=false;role="";continue;
      }
      if(heading.test(line)||/^(?:[劇剧]情|故事)/.test(line)){
        section=false;role="";continue;
      }
      const head=line.match(/^(.{0,14}?(?:角色卡|人物卡|人物設定|人物设定|玩家設定|玩家设定|玩家資料|玩家资料|女主設定|女主设定|男主設定|男主设定|主角設定|主角设定|角色設定|角色设定|角色資料|角色资料|玩家|女主角?|男主角?|配角|主角))(?:[】］\]:：]|$|[（(])/);
      if(head){
        role=head[1];section=true;restricted=false;
        if(!line.includes("：")&&!line.includes(":"))continue;
      }else if(/^[#【\[]/.test(raw.trim())&&!/[：:]/.test(line)){section=false;role="";continue}
      if(!role&&(/^(?:玩家|妳|你|可自[訂订定填]|[請请]填)/.test(line)||(!restricted&&markers.test(line)&&/^[^：:]{1,24}[：:]/.test(line))))role="玩家";
      if(!role)continue;
      const list=line.match(/(?:可自[訂订定填選选][義义]?|[請请]填[寫写]|自[訂订定][義义]?欄位|自定义字段|可填[寫写]?)[：:\s]*(.+)/);
      if(list&&/[、，,]/.test(list[1])){
        for(const name of list[1].replace(/[。！]$/,"").split(/[、，,]/))add(name,"",true);
        continue;
      }
      const parts=line.match(/^(.{1,40}?)[：:]\s*(.*)$/);
      if(parts){
        const row=line.split(/(?:[,，、；;]|\s+[／/]\s+|\s{2,})\s*(?=[^：:，,、；;／/]{1,24}[：:])/);
        for(const cell of row){
          const pair=cell.match(/^(.{1,40}?)[：:]\s*(.*)$/);
          if(pair)add(pair[1],pair[2]);
        }
      }
      else if(markers.test(line))add(line);
    }
    const synopsis=preface(script);
    return sheet({synopsis,groups})||{synopsis,groups:[]};
  }
  // Store keys generated from position only. User or model text never names
  // an object property, and only nonempty, confirmed answers leave the phone.
  function entries(form){
    return (form?.groups||[]).flatMap(({role,fields},i)=>fields.map((f,j)=>({...f,role,key:"r"+i+"f"+j})));
  }
  function answers(form,values={}){
    return entries(form).flatMap(({role,name,key})=>{
      const value=values[key]?.trim();
      return value?[{role,name,value}]:[];
    });
  }
  function confirmed(rows){
    if(!Array.isArray(rows)||rows.length>sizes.fields)return null;
    const result=[];
    for(const row of rows){
      const role=flat(row?.role,43),name=flat(row?.name,49);
      const value=typeof row?.value==="string"?row.value.trim():"";
      if(!role||role.length>42||!name||name.length>48||!value||value.length>sizes.answer)return null;
      result.push({role,name,value});
    }
    return result;
  }
  globalThis.NovelBooks.roles={sheet,preface,local,entries,answers,confirmed,sizes};
})();
