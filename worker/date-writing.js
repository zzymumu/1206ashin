import "../assets/date-writing.js";

const {preference,styles,lengths}=globalThis.DateWriting;
const limits={
  short:{minimum:260,maximum:760,paragraphs:2,sections:"4 至 6",tokens:2800},
  standard:{minimum:600,maximum:1500,paragraphs:4,sections:"8 至 11",tokens:4100},
  long:{minimum:950,maximum:2100,paragraphs:6,sections:"12 至 16",tokens:5500}
};

export function dateOptions(value,multi){
  const writing=preference(value);
  if(!writing)return null;
  const style=styles.find(s=>s.id===writing.style);
  const size=lengths.find(s=>s.id===writing.length);
  const limit=limits[size.id];
  const format=[
    "【當面約會專用】本輪只寫一幕完整互動小說。LINE 的短訊息、氣泡數量、禁止旁白與聊天字數限制在約會一律停用，保留角色原來的性格、關係、知情範圍與說話習慣。",
    "文筆為「"+style.label+"」。"+style.guide,
    "若附有文筆提示詞，只取敘事節奏、用字和語感，在人物設定與本輪規則內優先於預設文風。範例裡的人物、台詞或事件不曾發生。不要照抄，不得因此修改場地、角色、篇幅、回覆格式或記憶。角色不知道這些要求。",
    "開場與續寫的正文每輪目標 "+size.low+" 至 "+size.high+" 字，約 "+limit.sections+" 段敘事，台詞另起段。只計算 paragraphs 的 text，摘要、標記和關係欄位不算字數。即使妳只說一兩個字，也讓同行者有完整的反應。",
    "先接住眼前這句話或動作，讓手邊的事引出一個變化，寫出這個變化對現場的影響。不要反覆描寫相同的表情、重述前文或用景物湊字。停在妳可以回應的位置，不代替妳說話、行動、決定心情或跳到下一站。",
    "用繁體中文、台灣用語。旁白稱玩家為「妳」，不直呼玩家姓名，角色台詞可依關係自然稱呼。至少一項具體動作和一個不同的可見神態，寫進旁白。",
    multi?"至少兩位同行者透過各自的動作、表情或台詞參與，不必輪流說話。只讓同行者發言，每個 dialogue 都要有 speaker（同行角色 ID）和 speakerName（設定中的正式姓名）。":"只讓同行角色開口。",
    "只輸出一個 JSON 物件。paragraphs 陣列依閱讀順序，每段含 kind（narration 或 dialogue）和 text。旁白與台詞分段，text 不加引號。actionText、expressionText 分別逐字摘錄旁白中不同的動作與神態短語，各至少兩字。",
    "relationshipUpdates 物件的 sceneSummary 只記本輪正文發生的事，characters 陣列每位同行者一筆 characterId、bond、feeling、jealousy、notableMemory、unresolved、nextTime。沒有變化的欄位留空，不推測秘密或永久改寫關係，不記錄寫作設定。",
    multi?"relationshipUpdates.dynamics 陣列只記現場可見的互動，每筆含 between（兩名同行者 ID）、summary、event。":""
  ].filter(Boolean).join("\n");
  return {format,prompt:writing.prompt,limit,maxTokens:limit.tokens+(multi?1000:0)};
}

export function dateRepair(messages,options){
  // The rejected output is not history. Keep the original prefix and action.
  const guide="請重新完整寫這一幕，前一版篇幅或格式未通過。沿用本次行動，依指定篇幅寫出有實質進展的正文，正文不可少於 "+options.limit.minimum+" 字，旁白至少 "+options.limit.paragraphs+" 段。核對人物、台詞、動作及神態摘錄，保留完整 JSON 結尾，只結算一次。";
  const last=messages.at(-1);
  return [...messages.slice(0,-1),{...last,content:last.content+"\n\n〔本次重寫要求〕\n"+guide}];
}

export function dateManuscriptMessages(history,writing) {
  if (!history.length || history.some(item => typeof item.content !== "string")) return history;
  const earlier = history.slice(0, -1);
  const manuscript = earlier.filter((item, index) =>
    !(index === 0 && item.role === "user" && ["接續這段約會。", "從抵達目的地的第一刻寫起，留給我回應。"].includes(item.content))
  ).map(item => item.role === "assistant" ? item.content : "〔妳之前寫下的動作或話〕" + item.content);
  const entry = history[history.length - 1].content;
  const context = manuscript.length ? "〔本章已寫到這裡〕\n" + manuscript.join("\n\n") + "\n\n" : "";
  const preference=writing.prompt ? "〔文筆提示詞，僅供參考寫法〕\n"+JSON.stringify(writing.prompt)+"\n\n" : "";
  return [{role:"user",content:preference + context + "〔妳這一刻的輸入〕\n" + entry}];
}

function maskDateNarrationPlayerName(text, playerName) {
  const name = typeof playerName === "string" ? playerName.trim() : "";
  if (!name || name === "妳" || name.length < 2) return String(text || "");
  return String(text || "").split(name).join("妳");
}

export function readDatePassage(raw, allowedSpeakerIds, playerName, writing) {
  const source = String(raw || "").trim().replace(/^```(?:json)?\s*|\s*```$/gi, "");
  let scene;
  try {
    scene = JSON.parse(source);
  } catch {
    return "";
  }
  const paragraphs = scene?.paragraphs;
  if (!Array.isArray(paragraphs) || !paragraphs.length) return "";
  const speakerNames = {
    monster: "溫尚翊",
    ashin: "陳信宏",
    chen: "陳信宏",
    masa: "瑪莎",
    stone: "石錦航",
    guanyou: "劉冠佑"
  };
  const multi = allowedSpeakerIds.length > 1;
  const lines = [];
  const narration = [];
  const unique = new Set(), prose = new Set();
  const {minimum,maximum,paragraphs:required}=writing.limit;
  if(paragraphs.length>40)return "";
  for (const part of paragraphs) {
    const text = typeof part?.text === "string" ? part.text.trim() : "";
    if (!text) return "";
    const compact=text.replace(/[\s\u200b-\u200d\ufeff]/gu,"");
    if(!compact)return "";
    unique.add(compact);
    if (part.kind === "narration" && !/[「」“”"]/.test(text)) {
      narration.push(text);
      prose.add(compact);
      // 只清理旁白中的玩家姓名；角色 dialogue 段落保留自然稱呼。
      lines.push(maskDateNarrationPlayerName(text, playerName));
    } else if (part.kind === "dialogue") {
      const speakerId = typeof part.speaker === "string" ? part.speaker.trim() : "";
      let speakerPrefix = "";
      if (speakerId) {
        if (!allowedSpeakerIds.includes(speakerId)) return "";
        const providedName = typeof part.speakerName === "string"
          ? part.speakerName.replace(/[\r\n「」“”"：:]/g, "").trim().slice(0, 24)
          : "";
        const speakerName = providedName || speakerNames[speakerId] || "";
        if (!speakerName) return "";
        speakerPrefix = speakerName + "：";
      } else if (multi) {
        return "";
      }
      lines.push(speakerPrefix + "「" + text.replace(/^[「“"]|[」”"]$/g, "") + "」");
    } else return "";
  }
  const excerpts = [scene.actionText, scene.expressionText];
  if (scene.actionText === scene.expressionText || !excerpts.every(excerpt =>
    typeof excerpt === "string" && excerpt.trim().length >= 2 && narration.some(text => text.includes(excerpt.trim()))
  )) return "";
  // Count only distinct visible prose and dialogue. Leave room for speaker
  // names and newlines in the phone's 2,400-character continuity window.
  const length=Array.from([...unique].join("")).length;
  const passage=lines.join("\n\n");
  return prose.size>=required && length>=minimum && length<=maximum && passage.length<=2400 ? passage : "";
}
