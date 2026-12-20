// The clock lives after the cached persona and conversation history.
export function lineLocalMinute(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const valid=typeof raw.time==="string" && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(raw.time);
  return {...raw,time:valid?raw.time.slice(0,5):""};
}

// Only catch standalone, present-tense bedtime nudges. Do not edit quoted
// dialogue, narration, past-tense questions, or an explicit sleep discussion.
const nudge=/^(?:(?:欸|咦|啊|嗯|喂)[，、 ]*)?(?:(?:這麼晚了?|都幾點了|都這個時間了)[，、 ]*)?[妳你]?(?:怎麼|怎麼會|為什麼)?(?:還不(?:去)?睡(?:覺)?|還沒(?:去)?睡(?:覺)?|還醒著|快(?:點)?去睡(?:覺)?|該睡覺了)[啊呀啦喔哦嗎呢欸耶吧齁餒？！?!。…～~\s\p{Extended_Pictographic}\uFE0F]*$/u;
export function daylightReply(body, text, story=false, recent=body.messages?.at(-1)?.content) {
  if (story || body.gameMode || (body.channelMode && body.channelMode!=="line") || !text) return text;
  const hour=Number(lineLocalMinute(body.currentTime).time?.slice(0,2) || NaN);
  if (!(hour>=5 && hour<18) || typeof recent!=="string") return text;
  if (/夜班|大夜|熬夜|通宵|失眠|補眠|补眠|午休|午睡|睡不著|睡不着|沒睡|没睡|要睡|去睡|晚安|凌晨|半夜|時差|时差|不睡|睡覺|睡觉|還醒|还醒/.test(recent)) return text;
  const s=body.storySettings;
  if (/深夜|夜裡|夜晚|晚上|半夜|凌晨|夜班|午夜/.test([s?.currentPlot,s?.currentScene?.event,s?.currentScene?.location].join(" "))) return text;
  const lines=text.split(/\r?\n/);
  const keep=lines.filter(line=>!nudge.test(line.trim()));
  if (keep.length===lines.length) return text;
  return keep.join("\n").trim() || (hour<12?"早啊":"我在啊，怎麼啦？");
}
