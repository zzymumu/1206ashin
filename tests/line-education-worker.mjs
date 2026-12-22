// Inspect the model input from /chat. Never call a live provider or use real player data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../worker/index.js";

const chen = readFileSync(new URL("../index.html", import.meta.url), "utf8").includes('data-phone="1206"');
const ashin = chen ? "chen" : "ashin";
const lead = chen ? "chen" : "monster";

function story(month, year = 1997, mode = "line") {
  const scene = month ? year + "年" + month + "月28日" : "";
  return {
    storyPeriod: String(year), currentStoryYear: year,
    ...(chen ? {interactionMode: mode, currentScene: {event: scene}}
      : {outputMode: mode, storyWorld: "modern", currentPlot: scene})
  };
}

function capture(t) {
  let sent, answer;
  t.mock.method(console, "info", () => {});
  t.mock.method(globalThis, "fetch", async (_, init) => {
    if (!init?.body) return Response.json({}, {status: 404});
    sent = JSON.parse(init.body).messages;
    return Response.json({choices: [{message: {content: answer}, finish_reason: "stop"}]});
  });
  return async (characterId, text, storySettings, extra = {}) => {
    const groupMode = characterId === "group";
    sent = undefined;
    answer = groupMode ? JSON.stringify({messages: [{speaker: "stone", text: "我在這裡"}]}) : "等一下喔";
    const body = {
      apiConfig: {provider: "deepseek", model: "deepseek-v4-pro", apiKey: "offline-only"},
      characterId, groupMode, storySettings, messages: [{role: "user", content: text}],
      currentTime: {date: "2026-12-22", time: "08:20", timeZone: "Asia/Taipei"},
      ...extra
    };
    const result = await worker.fetch(new Request("https://example.test/chat", {
      method: "POST", headers: {Origin: "https://zzymumu.github.io", "Content-Type": "application/json"},
      body: JSON.stringify(body)
    }), {});
    assert.equal(result.status, 200, (await result.json()).error);
    assert.ok(sent?.length, "missing completion request");
    return sent.filter(m => m.role === "system").map(m => m.content).join("\n");
  };
}

// Require the school and grade to be attributed to the same person in the same entry.
const education = {
  monster: ["溫尚翊", /[臺台](?:灣)?大.*社會/],
  ashin: ["陳信宏", /實踐.*室內(?:空間)?設計/],
  masa: ["蔡昇晏", /輔(?:仁)?大.*社會/],
  stone: ["石錦航", /淡江.*(?:水資源|環工|環境工程)/]
};
function check(prompt, id, grade) {
  const [name, school] = education[id];
  const found = prompt.split("\n").some(line => line.includes(name) && school.test(line) &&
    (!grade || line.includes(grade)));
  assert.ok(found, name + " missing " + school + " " + (grade || ""));
}

test("asking Monster about Ashin retrieves education without importing Ashin's custom voice or book", async t => {
  const send = capture(t);
  for (const q of ["阿信讀哪間大學，他比你高一屆嗎？", "阿信是哪个大学的，比你高一级吗？"]) {
    const prompt = await send("monster", q, story(3), {
      linePersonas: {monster: {style: "團長專用語氣"}, ashin: {style: "主唱專用語氣", worldbook: "主唱專用世界書"}}
    });
    assert.ok(prompt.includes("團長專用語氣"));
    assert.ok(!prompt.includes("主唱專用語氣") && !prompt.includes("主唱專用世界書"));
    check(prompt, "ashin", "大二");
    check(prompt, "monster", "大三");
  }
});

test("Ashin's own DM follows the story semester independently of the device clock", async t => {
  const send = capture(t);
  for (const [month, grade] of [[3, "大二"], [10, "大三"]]) {
    check(await send(ashin, "你念哪間大學，現在大幾？", story(month)), "ashin", grade);
  }
});

test("a story year without a month preserves both possibilities instead of using the device month", async t => {
  const prompt = await capture(t)("monster", "阿信現在大幾？", story(null));
  check(prompt, "ashin", "大二");
  check(prompt, "ashin", "大三");
});

test("the immersive lead chat uses the spring grades too", async t => {
  const prompt = await capture(t)(lead, "你跟" + (chen ? "怪獸" : "阿信") + "分別讀哪間大學、大幾？", story(3, 1997, "story"));
  check(prompt, "monster", "大三");
  check(prompt, "ashin", "大二");
});

test("a single group speaker can discuss other members' schools without seeing their private recall", async t => {
  const send = capture(t);
  for (const [month, grades] of [[3, ["大三","大二","大一","大一"]], [10, ["大四","大三","大二","大二"]]]) {
    const prompt = await send("group", "怪獸、阿信、瑪莎跟石頭分別念哪裡，現在大幾？", story(month), {
      groupRecallSpeakers: ["stone"], groupPrivateRecall: {id: "ashin", text: "私人對話識別字"},
      linePersonas: {stone: {style: "石頭專用語氣"}, masa: {style: "瑪莎專用語氣"}}
    });
    assert.ok(prompt.includes("石頭專用語氣"));
    assert.ok(!prompt.includes("私人對話識別字") && !prompt.includes("瑪莎專用語氣"));
    Object.keys(education).forEach((id, i) => check(prompt, id, grades[i]));
  }
});

test("a present-day question about Ashin's university can recall his school", async t => {
  const send = capture(t);
  for (const q of ["阿信以前讀哪間大學？", "阿信以前在哪个大学上学？"]) {
    check(await send("monster", q, story(null, 2026)), "ashin");
  }
});

test("an uploaded original story does not inherit the default university roster", async t => {
  const prompt = await capture(t)(lead, "阿信念哪間大學？", story(3), {
    uploadedSimulatorMode: true, uploadedDocuments: [{name: "設定", text: "阿信在虛構的紙鳶大學念書"}]
  });
  assert.ok(prompt.includes("紙鳶大學"));
  assert.ok(!prompt.includes("實踐設計管理學院"));
});

if (chen) {
  test("the entire world, premise and timeline fit at the editor limits", async t => {
    const send = capture(t);
    const fields = {worldline: "甲".repeat(696) + "世界末尾", premise: "乙".repeat(896) + "開端末尾", timeline: "丙".repeat(896) + "時序末尾"};
    for (const id of ["chen", "monster", "group"]) {
      const prompt = await send(id, "你記得嗎？", {...story(3), ...fields});
      for (const [key, value] of Object.entries(fields)) assert.ok(prompt.includes(value), id + " truncated " + key);
    }
  });
} else {
  test("Ashin and Masa receive shared context without Monster's private persona or a different DM", async t => {
    const send = capture(t);
    const settings = {...story(3), storyBackground: "全團在香草廣場排練", currentPlot: "1997年3月28日大家要佈置小舞台",
      monsterPersona: "團長私人設定識別字", relationshipHistory: "團長關係歷史識別字"};
    for (const id of ["ashin", "masa"]) {
      const prompt = await send(id, "大家約在哪裡？", settings, {
        linePersonas: {monster: {style: "團長專用語氣"}}, groupPrivateRecall: {id: "monster", text: "團長私訊識別字"}
      });
      assert.ok(prompt.includes(settings.storyBackground) && prompt.includes(settings.currentPlot), id);
      assert.ok(!prompt.includes(settings.monsterPersona) && !prompt.includes("團長專用語氣") && !prompt.includes("團長私訊識別字"));
      // Masa is already explicitly aware of the lead's relationship history. Ashin is independent.
      if (id === "ashin") assert.ok(!prompt.includes(settings.relationshipHistory));
    }
  });
}

test("a second date does not promote Ashin early or override the story month", async t => {
  const send = capture(t);
  for (const date of ["1997/03", "1997-03-28", "1997年三月二十八日"]) {
    const settings = {...story(null), ...(chen ? {currentScene:{event:date}} : {currentPlot:date})};
    for (const text of ["阿信現在大幾？10月演出有空嗎？","阿信現在大幾？1995年9月才入學嗎？"]) {
      const prompt = await send("monster", text, settings);
      check(prompt, "ashin", "大二");
      assert.doesNotMatch(prompt, /陳信宏（阿信）｜實踐.*大三|阿信實踐室內設計三/);
    }
  }
  const earlier = await send("monster", "1997 年 3 月，阿信是大幾？", story(null,2026));
  check(earlier, "ashin", "大二");
  assert.ok(earlier.includes("目前故事年份 2026"));
});

test("the August name change and September promotion are separate", async t => {
  const send = capture(t);
  for (const [month,school,grade] of [[7,"實踐設計管理學院","大二"],[8,"實踐大學","大二"],[9,"實踐大學","大三"]]) {
    const prompt = await send("monster", "阿信在哪念書？", story(month));
    const line = prompt.split("\n").find(row=>row.startsWith("陳信宏（阿信）｜實踐"));
    assert.ok(line?.includes(school) && line.includes(grade));
  }
});

test("named public history is attributed, date-bounded and kept out of uploads", async t => {
  const send = capture(t);
  const question = "冠佑之前在 Why Not 那個樂團是鼓手嗎？";
  const found = await send("monster", question, story(3));
  assert.match(found,/劉冠佑（冠佑）｜1995 年資料｜.*Why Not/);
  const early = await send("monster", question, story(3,1993));
  assert.doesNotMatch(early,/劉冠佑（冠佑）｜1995 年資料/);
  const custom = await send("monster", question, story(3), {
    uploadedSimulatorMode:true, uploadedDocuments:[{name:"角色",text:"平行故事試驗"}]
  });
  assert.doesNotMatch(custom,/【本輪問到的團員公開經歷】|【團員求學資料/);
});

test("non-cached provider and a previous wrong reply still receive this semester's facts", async t => {
  const send = capture(t);
  const prompt = await send("monster","",story(3),{
    apiConfig:{provider:"openai",model:"gpt-4o-mini",apiKey:"offline-only"},
    messages:[{role:"user",content:"阿信在哪上學？"},{role:"assistant",content:"台北大學，比我高一屆"},{role:"user",content:"你確定嗎？"}]
  });
  check(prompt, "ashin", "大二");
  check(prompt, "monster", "大三");
  assert.match(prompt,/阿信比怪獸低一個年級/);
});

test("a present-day follow-up recalls the original question without trusting the wrong answer", async t => {
  const prompt = await capture(t)("monster","",story(null,2026),{
    messages:[{role:"user",content:"阿信1997年3月大幾？"},{role:"assistant",content:"台北大學大四"},{role:"user",content:"你再想想，確定嗎？"}]
  });
  check(prompt, "ashin", "大二");
  assert.match(prompt,/【團員求學資料｜1997 年 3 月的往事/);
});
