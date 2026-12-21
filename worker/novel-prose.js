// The reader renders a heading and choices separately. Only strip framing at
// the edges, before counting prose or remembering the next stopping point.
const chapter=/^第\s*[零〇一二三四五六七八九十百千兩0-9]+\s*章(?:$|[\s:、—-]+(.*)$)/u;
const option=/^(?:\(([A-E1-5])\)|([A-E1-5])[.、:)])\s*(.+)$/iu;
const prompt=/^(?:【?(?:行動)?選項】?:?|請選擇(?:接下來的行動)?[:?]?|(?:接下來,?)?[你妳]想怎麼做[?？])$/u;
const footer=/^(?:【?(?:本章完|本章結束|未完待續)】?|(?:\(|【)?(?:本章(?:正文)?|正文)(?:字數:?)?(?:共|約)?[\d,]+字(?:[,。]已符合(?:chapterGuide|字數要求))?。?[)】]?)$/iu;
const compact=s=>s.replace(/\s+/gu,"");
const label=s=>s.normalize("NFKC").trim().replace(/^#{1,6}\s*|^\*\*|\*\*$/gu,"").trim();
const action=s=>compact(s).replace(/[。!?.]+$/u,"");

export function cleanProse(text,heading="",choices=[]){
  const original=text.trim();
  const lines=original.split(/\r?\n/u);
  const labels=lines.map(label);
  const first=labels[0].match(chapter);
  // The chapter validator must still see both markers in a multi-chapter draft.
  if(first&&labels.slice(1).some(s=>chapter.test(s)))return original;
  const title=label(heading);
  const numbered=first&&(!first[1]||first[1]===title||labels[0]===title);
  const decorated=title&&labels[0]===title&&/^(?:#|\*\*)/u.test(original);
  const start=numbered||decorated?1:0;
  let end=lines.length;
  const trimEnd=()=>{
    while(end>start&&(!labels[end-1]||footer.test(compact(labels[end-1]))))end--;
  };
  trimEnd();
  // Match a contiguous A/B/C or 1/2/3 list at the very end. A list of clues
  // in a letter or a spoken question alone isn't a second choice panel.
  const options=[];
  let pos=end;
  while(pos>start&&options.length<5){
    if(!labels[pos-1]){pos--;continue}
    const match=labels[pos-1].match(option);
    if(!match)break;
    options.unshift({tag:(match[1]||match[2]).toUpperCase(),value:match[3]});
    pos--;
  }
  if(options.length>=2&&["ABCDE","12345"].some(order=>options.every((o,i)=>o.tag===order[i]))){
    const expected=new Set(choices.map(s=>action(label(s).replace(option,"$3"))));
    const matched=options.filter(o=>expected.has(action(o.value))).length;
    const instruction=pos>start&&prompt.test(compact(labels[pos-1]));
    const actions=options.length>=3&&options.every(o=>/^我(?!們)/u.test(o.value))&&
      !(pos>start&&/[:「『“]$/u.test(labels[pos-1]));
    if(matched>=2||instruction||actions){
      end=pos;
      while(end>start&&(!labels[end-1]||prompt.test(compact(labels[end-1]))||/^[-*]{3,}$/u.test(labels[end-1])))end--;
      trimEnd();
    }
  }
  return start||end!==lines.length?lines.slice(start,end).join("\n").trim():original;
}
