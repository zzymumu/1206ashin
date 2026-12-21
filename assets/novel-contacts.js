// A projection of this playthrough only. Never read a manuscript, another
// viewpoint, a pending chapter or a phone database to discover people.
(() => {
  "use strict";
  const {fields,memory:{fold}}=window.NovelBooks;
  const trim=value=>typeof value==="string"?value.trim():"";
  const band=[["陳信宏","阿信","Ashin"],["溫尚翊","怪獸","Monster"],["蔡昇晏","瑪莎","Masa"],
    ["石錦航","石頭","Stone"],["劉冠佑","冠佑","Ming"]];
  function roster(school){
    const aliases=new Map(),names=[];
    for(const [full,nick,english] of school?[band[1],band[0],band[2],band[3]]:band){
      const name=school&&full!=="溫尚翊"?nick:full;
      names.push(name);
      for(const label of [full,nick,english,full+"("+english+")",full+"("+nick+")"]){
        aliases.set(fold(label),name);
      }
    }
    if(school){
      names.push("錢佑達");
      aliases.set("錢佑達","錢佑達");
    }
    return {names,aliases};
  }
  const artists=roster(false),campus=fields("school").length?roster(true):null;
  const cast=book=>book==="stage"||book==="yellow"?artists:book==="school"?campus:null;
  function canonical(value,run){
    const name=trim(value);
    return cast(run?.book)?.aliases.get(fold(name).replace(/ +\(/g,"("))||name;
  }

  const omit=/^(?:我|你|妳|自己|本人|她|他|玩家|主控|[男女]?主角?|對方|妻子|旁白|系統|作者|未知|待定|無|隨機|交給\s*DM|DM|GM|NPC|player|me|self)$/iu;
  const privateLabel=/秘密|祕密|隱藏|真兇|兇手|劇透|結局|幕後|主持人|匿名帳號|視角|未公開|隨機生成|\b(?:dm|gm|secret|hidden|private|spoiler)\b/u;
  function nameOf(value){
    const name=trim(value);
    if(!name||name.length>40||!/^\p{L}[\p{L}\p{M}\p{N} .·・'’-]*(?:[（(][\p{L}\p{N} .·・'’-]+[）)])?$/u.test(name))return "";
    return omit.test(fold(name))||privateLabel.test(fold(name))?"":name;
  }
  function cards(run){
    const book=run.book,c=run.cards||{},people=new Map(),self=new Set();
    let player="";
    function mine(value){
      const name=nameOf(value);
      if(name){player||=name;self.add(fold(canonical(name,run)))}
    }
    function add(value,relation=""){
      const name=canonical(nameOf(value),run);
      if(name&&!people.has(name))people.set(name,relation);
    }
    if(book==="marriage"){
      // g0f9 mixes contract conditions and character notes. Never copy it.
      mine(c.g0f7);
      const start=["婚前","婚後"].includes(c.g0f8)?"，故事從"+c.g0f8+"開始":"";
      add(nameOf(c.g0f2)||c.g0f6,"與玩家約定結婚的男方"+start);
    }else if(book){
      mine(c.g0f0);
      if(book==="years"){
        add(c.g1f0,"玩家原本關注的藝人");
        add(c.g2f0,"同團隊友");
      }else if(book==="priest"){
        add(c.g1f0,"教堂的神父，初次接觸時彼此陌生");
      }else if(cast(book)){
        const names=cast(book).names;
        if(book==="school"){
          const start=fields(book).find(f=>f.key==="g1f0").options.includes(c.g1f0)?"，起初"+c.g1f0:"";
          add("溫尚翊","附中吉他社學長"+start);
          for(const name of names)add(name,"附中時期一起練團的同學");
        }else{
          const lead=canonical(c.g1f0,run);
          if(names.includes(lead))add(lead,book==="yellow"?"五月天成員，起初因玩家曾越界而保持距離":"五月天成員，起初與玩家剛認識");
          for(const name of names)add(name,"五月天成員，起初與玩家並不熟識");
        }
      }
    }else{
      // Keep original positional keys even in an older, partly invalid sheet.
      const groups=run.roleSheet?.groups;
      if(Array.isArray(groups))groups.slice(0,10).forEach((group,i)=>{
        const role=fold(trim(group?.role));
        if(!role||privateLabel.test(role)||group.hidden||group.fixed||!Array.isArray(group.fields))return;
        const own=(i===0||/玩家|主控|player/u.test(role))&&!/配角|同伴|隊友|朋友|對手|npc/u.test(role)&&
          (!/男主/u.test(role)||/玩家|主控/u.test(role));
        group.fields.slice(0,64).forEach((field,j)=>{
          if(!field||field.hidden||field.fixed||field.editable===false)return;
          const label=fold(trim(field.name));
          const match=label.match(/^(玩家|我的?|[妳你]的?|男主角?|女主角?|隊友|配角|好友|朋友|同伴|對手|npc)?(?:姓名|名字|角色名|暱稱|綽號|稱呼|稱號|名字或稱號|name)$/u);
          if(!match)return;
          const value=run.roleValues?.["r"+i+"f"+j];
          if(match[1]?/^(玩家|我|你|妳)/u.test(match[1]):own)mine(value);
          else add(value);
        });
      });
      // This optional field can contain paragraphs of private direction.
      if(nameOf(run.player))self.add(fold(run.player.trim()));
    }
    return {people,self,player};
  }

  function visible(chapter,book){
    if(!chapter||chapter.hidden||chapter.deleted||chapter.view&&!["woman","scene"].includes(chapter.view))return "";
    if(Array.isArray(chapter.views)){
      const view=chapter.views.find(v=>v?.key==="woman"&&!v.hidden&&!v.deleted);
      return trim(view?.text);
    }
    // Old dual-view scene strings concatenate future and present. The daily
    // narrator in yellow can also cut to a different person's private life.
    if(book==="years"||book==="yellow"&&chapter.progress?.mode!=="dialog")return "";
    return trim(chapter.scene);
  }
  function* appearances(run){
    const history=run.history;
    if(!Array.isArray(history))return;
    for(let i=history.length-1;i>=0;i--){
      const chapter=history[i],state=chapter?.castState;
      if(!state&&i<history.length-12)continue;
      const scene=visible(chapter,run.book);
      if(!scene)continue;
      const view=Array.isArray(chapter.views)?"woman":"scene";
      // The rolling ledger also contains intentions and private assessments.
      // Require an exact quotation from the actor's original visible scene.
      if(state?.through===i+1&&Array.isArray(state.people))for(const row of state.people.slice(0,6)){
        if(row?.n!==i+1||row.view!==view||row.hidden||row.closed)continue;
        const who=nameOf(row.who),basis=trim(row.basis);
        if(!who||basis.length>56||!basis.startsWith(who)||basis.length<=who.length||!scene.includes(basis))continue;
        const action=basis.split(/[，,。！？!?；;：:\n「」“”]/u)[0];
        const safe=!/私訊|訊息|簡訊|來信|手機|LINE|Instagram|內心|心想|暗自|悄悄|偷偷|其實/iu.test(fold(action))&&!privateLabel.test(fold(action));
        yield {who:canonical(who,run),action:safe&&action.length>who.length?action:"",n:i+1};
      }
      // Older uploads may have dialogue but no cast ledger. Only explicit
      // spoken lines qualify, never a word found by scanning the raw script.
      if(i>=history.length-12){
        for(const m of scene.matchAll(/^(\p{Script=Han}{2,4}|[A-Z][a-z]{1,18})(?:說|問|喊|答)[：:]\s*[「“]/gmu)){
          const who=nameOf(m[1]);
          if(who&&!/^[我你妳她他它誰]|[又才再也都還便聲著地]$/u.test(who))yield {who:canonical(who,run),action:"",n:i+1};
        }
      }
    }
  }
  function suggest(run={}){
    const {people,self}=cards(run);
    for(const {who} of appearances(run)){
      if(!people.has(who))people.set(who,"");
      if(people.size>=40)break;
    }
    return [...people.keys()].filter(who=>!self.has(fold(who)));
  }
  function context(run={},peer){
    const {player,people,self}=cards(run),name=canonical(peer,run);
    // Only the spouse card supplies a pet name instead of a public name.
    const result={scene:"",relation:"",player:run.book==="yellow"||run.book==="marriage"&&!people.has(name)?"":player};
    if(!name||self.has(fold(name)))return result;
    result.relation=people.get(name)||"";
    for(const {who,action,n} of appearances(run)){
      if(who===name&&action){result.scene="第"+n+"章　"+action;break}
    }
    return result;
  }
  window.NovelContacts={suggest,context,canonical};
})();
