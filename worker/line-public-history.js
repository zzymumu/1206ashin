// Shared public facts only. Never take a second speaker's persona, book or private memories.
const members = [
  {id:"monster", name:"溫尚翊（怪獸）", aliases:/溫尚翊|温尚翊|怪[獸兽]|monster/iu, entry:1994, school:"國立臺灣大學社會學系（台大社會系）", high:"師大附中，吉他社副社長"},
  {id:"ashin", name:"陳信宏（阿信）", aliases:/[陳陈]信宏|阿信|ashin/iu, entry:1995, school:"實踐大學室內空間設計系", high:"師大附中美術班，吉他社社長"},
  {id:"masa", name:"蔡昇晏（瑪莎）", aliases:/蔡[昇升]晏|[瑪玛]莎|masa/iu, entry:1996, school:"輔仁大學社會學系", high:"師大附中，吉他社"},
  {id:"stone", name:"石錦航（石頭）", aliases:/石[錦锦]航|石[頭头]|stone/iu, entry:1996, school:"淡江大學水資源及環境工程學系", high:"師大附中，吉他社"},
  {id:"guanyou", name:"劉冠佑（冠佑）", aliases:/[劉刘][諺谚]明|冠[佑祐]|guanyou/iu, high:"國光藝校，沒有可確認的大學學籍，不替他安排大學或年級"}
];
const canonical = id => id === "chen" ? "ashin" : id;
const schoolTopic = /求[學学]|[學学]校|校[園园]|校友|哪(?:一)?[間间所]|大[學学幾几]|大[一二三四五六](?![點点步半杯])|高中|附中|吉他社|年[級级]|[學学][歷历籍長长弟妹姐期分院系]|同[校班系屆届學学]|[高低大小]一[屆届級级]|科系|[讀读念唸]哪|[讀读念唸]什|[畢毕]業|毕业|實踐|实践|[台臺]大|[輔辅]大|淡江|研究所|室[內内](?:空間|空间)?[設设][計计]|在[哪那].{0,3}(?:上[學学]|[讀读念唸])/u;
const schoolDates = /(?:19|20)\d{2}(?=\s*(?:年|[./-]))/gu;
const highSchoolTopic = /高中|附中|吉他社|美術班|社長|社團/u;
const grades = ["","大一","大二","大三","大四"];

// Resolve only a single scene date. A plan with several dates must not turn the
// last one into "today". The real phone clock is intentionally not an input.
function monthIn(text, year) {
  const months = new Set();
  const pattern = /(?<![\d./-])(?:(\d{4})\s*(年|[./-])\s*)?(0?[1-9]|1[0-2]|十[一二]?|[一二三四五六七八九])\s*(月|[./-](?=\d{1,2}(?!\d))|(?=\D|$))/gu;
  for (const [,dateYear,separator,value,unit] of text.matchAll(pattern)) {
    if (dateYear && Number(dateYear) !== year) continue;
    if (!unit && (!dateYear || separator === "年")) continue;
    months.add(Number(value) || ["","一","二","三","四","五","六","七","八","九","十","十一","十二"].indexOf(value));
  }
  return months.size === 1 ? [...months][0] : 0;
}

// Only a date attached to the school question can override the current
// scene. A concert date or a second question is not a scene change.
function schoolTime(year, text, scene, background) {
  const clauses = text.split(/[？?！!。\n，,；;]/u);
  const questions = clauses.filter(part=>schoolTopic.test(part));
  const now = questions.find(part=>/現在|现在|目前|當下|当下/u.test(part));
  let subject = now || questions.join(" ");
  if (questions.length === 1 || now) {
    const before = clauses[clauses.indexOf(subject)-1] || "";
    if (/^\s*(?:回到|那|在)?\s*(?:\d{4}\s*[年./-])?[\d一二三四五六七八九十年月日號号. /-]+\s*$/u.test(before)) subject = before + subject;
  }
  const years = [...new Set(subject.match(schoolDates) || [])];
  const about = years.length === 1 && +years[0] >= 1992 && +years[0] <= year ? +years[0] : year;
  const sceneMonth = monthIn(String(scene || "").slice(0,1600),year) || monthIn(String(background || "").slice(0,1600),year);
  const month = monthIn(subject,about) || (about === year ? sceneMonth : 0);
  return {about,month};
}

function education(member, year, month) {
  const {id,name,entry,high} = member;
  if (!entry) return name + "｜" + high;
  if (year === 1992 && month && month < 9 && entry === 1996) return name + "｜尚未入師大附中，該年 9 月入學";
  if (year < entry || (year === entry && month && month < 9)) {
    return name + "｜" + high + (year === entry ? "，6 月畢業，9 月前尚未入大學" : "，尚未入大學");
  }
  let school = member.school;
  if (id === "ashin") {
    if (year < 1997 || (year === 1997 && month && month < 8)) school = "實踐設計管理學院室內空間設計系";
    else if (year === 1997 && !month) school = "實踐設計管理學院（8 月更名實踐大學）室內空間設計系";
  }
  const base = name + "｜" + school + "，" + entry + " 年 9 月入學";
  // The archive supports this progression through the 1997–98 school year.
  // Do not guess later reenrolments, leaves of absence or graduation.
  if (year > 1998 || (year === 1998 && month >= 9)) return base + "（求學經歷，不推定目前在學）";
  const spring = grades[year-entry] || "尚未入大學";
  const fall = year === 1998 ? "其後學籍另依記載" : grades[year-entry+1];
  if (!month) return base + "，9 月開學前" + spring + "，9 月起" + fall;
  return base + "，" + (month >= 9 ? fall : spring);
}

export function publicSchoolContext({year,scene,background,turn,cast}, messages = []) {
  let text = String(turn || "").split("【玩家最新訊息】").at(-1).slice(-1400);
  // A short recheck often has no subject. Look only at the player's
  // preceding question in this chat, never at the model's previous answer.
  if (text.length <= 60 && /確定|确定|真的嗎|真的吗|再想|再問|再问|答錯|答错|說錯|说错|不對|不对|你記錯|你记错|那他呢|你呢/u.test(text)
      && !schoolTopic.test(text) && !highSchoolTopic.test(text) && Array.isArray(messages)) {
    const prior = messages.slice(-5,-1).reverse().find(m=>m?.role==="user" && typeof m.content==="string");
    if (prior) text = prior.content.split("【玩家最新訊息】").at(-1).slice(-600);
  }
  if (year > 2000 && !schoolTopic.test(text) && !highSchoolTopic.test(text)) return "";
  const roster = cast ? members.filter(m=>cast.some(id=>canonical(id)===m.id)) : members;
  const {about,month} = schoolTime(year,text,scene,background);
  const showHigh = highSchoolTopic.test(text);
  const lines = [
    "【團員求學資料｜" + about + " 年" + (month ? " "+month+" 月" : "") + (about !== year ? "的往事，故事年份不變" : "") + "】",
    ...roster.map(m=>education(m,about,month) + (showHigh && about > m.entry ? "，高中經歷為"+m.high : ""))
  ];
  if ((about > 1995 || (about === 1995 && month >= 9)) && roster.some(m=>m.id==="ashin") && roster.some(m=>m.id==="monster")) {
    lines.push("阿信比怪獸早出生，卻晚一年進大學。兩人不同校，正常就讀時阿信比怪獸低一個年級。不要用年齡推算年級。");
  }
  if (!month && about >= 1994 && about <= 1998) lines.push("以劇情已確認的學期為準。月份不明就說相差幾屆或分開說開學前後，不猜月份、不用手機日期。");
  lines.push("只在有關時自然使用。按姓名分清就讀、到訪與社團代班。年級以對應學期為準，不能套用其他學期的訪問或舊對話中的錯答。當前故事及啟用的世界書明訂的改編優先。");
  return lines.join("\n");
}

// Search only the project's dated public archive. Explicitly label another
// member's evidence and keep it outside the stable speaker/cache prefix.
export function mentionedHistory(archive, year, speaker, turn, termsFor, score) {
  if (speaker === "group") return "";
  let text = String(turn || "").slice(-600);
  const subjects = members.filter(m=>m.id !== canonical(speaker) && m.aliases.test(text));
  if (!subjects.length || (schoolTopic.test(text) && !highSchoolTopic.test(text))) return "";
  for (const m of members) text = text.replace(new RegExp(m.aliases.source,"giu")," ");
  const terms = termsFor(text.replace(/(?:19|20)\d{2}\s*年?/gu," ")).filter(t=>!t.startsWith("num:"));
  const years = [...new Set(text.match(schoolDates) || [])];
  const requestedYear = years.length === 1 ? +years[0] : 0;
  const before = /(?:19|20)\d{2}\s*年(?:以前|之前|前)/u.test(text);
  const topic = /^(?:吉他|鼓手|貝斯|樂團|留級|專輯|附中|入伍|退伍|社長|演唱會|作詞|作曲|設計|畫畫|鋼琴|入團|加入|練團|野台|重考)$/u;
  const keywords = terms.filter(t=>topic.test(t));
  if (!terms.length) return "";
  const facts = [];
  for (const m of subjects) {
    let best = 0, evidence = "";
    for (const [since,owner,detail] of archive) {
      if (owner !== m.id || since > year) continue;
      if (requestedYear && (before ? since >= requestedYear : since !== requestedYear)) continue;
      const safe = detail.split(/(?<=。)/u).filter(s=>![...s.matchAll(/(?:19|20)\d{2}/gu)].some(x=>+x[0]>year)).join("");
      const relevance = score(safe,terms);
      if (relevance > best && (keywords.length ? keywords.some(t=>safe.includes(t)) : relevance >= 2)) {
        best = relevance;
        evidence = m.name + "｜" + since + " 年資料｜" + safe;
      }
    }
    if (evidence) facts.push(evidence);
  }
  return facts.length ? ["【本輪問到的團員公開經歷】只作第三人稱背景。須依故事時間、相識與知情範圍，不能當作自己的經歷或玩家參與的回憶。",...facts].join("\n") : "";
}
