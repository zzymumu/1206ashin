// Public card supplements. Only verified, project-local data goes into the cache.
// Never fetch an article, send a player identifier, or cache a composed prompt.
const NAMES = Object.freeze({
  monster: "溫尚翊（怪獸）", ashin: "陳信宏（阿信）", masa: "蔡昇晏（瑪莎）",
  stone: "石錦航（石頭）", guanyou: "劉冠佑（冠佑）"
});
export const bandIds = Object.freeze(Object.keys(NAMES));
const STAGE = {monster:'怪獸', ashin:'阿信', masa:'瑪莎', stone:'石頭', guanyou:'冠佑'};
const DAY = 86400000;
const localDay = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
export const storyYearLimit = () => Math.max(2026, Number(localDay().slice(0, 4)));
function validDay(day) {
  if (typeof day !== "string" || !/^20\d\d-\d\d-\d\d$/.test(day)) return false;
  const time = Date.parse(day);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === day;
}

// The editor verifies the articles themselves. This second gate checks the
// publication types and rejects non-article URLs or two URLs from one publisher.
const articles = new Map([
  ["www.bin-music.com.tw", /^\/news\/\d+$/],
  ["www.cna.com.tw", /^\/news\/[a-z]+\/\d+\.aspx$/],
  ["stars.udn.com", /^\/star\/story\/\d+\/\d+$/],
  ["www.mirrormedia.mg", /^\/story\/[\w-]+$/],
  ["news.nextapple.com", /^\/entertainment\/\d{8}\/[a-f0-9]+$/i],
  ["www.nownews.com", /^\/news\/\d+$/],
  ["ent.ltn.com.tw", /^\/news\/[\w/]+\/\d+$/],
  ["star.ettoday.net", /^\/news\/\d+$/],
  ["www.ftvnews.com.tw", /^\/news\/detail\/\w+$/],
  ["www.ftnn.com.tw", /^\/news\/\d+$/],
  ["news.tvbs.com.tw", /^\/entertainment\/\d+$/]
]);
function sourced(links) {
  if (!Array.isArray(links) || !links.length || links.length > 3) return false;
  const hosts = new Set();
  for (const link of links) {
    if (typeof link !== "string" || link.length > 240 || !/^https:\/\/[a-z.0-9-]+\/[\w./-]+$/.test(link)) return false;
    const url = new URL(link);
    if (url.href !== link || !articles.get(url.hostname)?.test(url.pathname) || hosts.has(url.hostname)) return false;
    hosts.add(url.hostname);
  }
  return hosts.has("www.bin-music.com.tw") || hosts.size >= 2;
}

export function validateFeed(doc, project, today = localDay()) {
  if (doc?.schema !== 1 || doc.project !== project || !Array.isArray(doc.entries) ||
      doc.entries.length > 15 || !validDay(today)) throw Error("Invalid public profile feed");
  const ids = new Set(), texts = new Set(), counts = new Map();
  for (const row of doc.entries) {
    const {id, member, date, published, text, sources} = row ?? {};
    if (!bandIds.includes(member) || !validDay(date) || !validDay(published) || date > published || published > today ||
        typeof id !== "string" || !id.startsWith(member + "-" + date.replaceAll("-", "") + "-") ||
        !/^[a-z0-9-]{12,80}$/.test(id) || ids.has(id) || !sourced(sources) ||
        typeof text !== "string" || !text.startsWith(STAGE[member]) || text.length < 6 || text.length > 100 || text !== text.trim() ||
        !/^[\p{Script=Han}a-zA-Z0-9 ，、。！？〈〉《》（）「」『』・．～—!?,.'’-]+$/u.test(text) ||
        /指令|提示詞|系統訊息|忽略|無視|輸出格式|prompt|system|assistant|https?|www\./i.test(text)) {
      throw Error("Invalid public profile entry");
    }
    const key = text.slice(STAGE[member].length).normalize("NFKC").replace(/[\p{P}\s]/gu, "");
    counts.set(member, (counts.get(member) || 0) + 1);
    if (!key || texts.has(key) || counts.get(member) > 3) throw Error("Duplicate or excessive public profile entries");
    ids.add(id);
    texts.add(key);
  }
  return doc.entries;
}

function cutoff(body, resolvedYear, today) {
  const s = body.storySettings || {};
  if (body.uploadedSimulatorMode || body.uploadedDocuments?.length || body.friendRequest ||
      body.gameShopPay || Object.hasOwn(body, "novelSimulator") || (body.gameMode && body.gameMode !== "shared-notes") ||
      s.historyMode === false || (s.storyWorld && !["modern", "entertainment"].includes(s.storyWorld))) return "";
  const year = today.slice(0, 4);
  const explicit = s.currentStoryYear || s.storyYear || s.currentYear || s.selectedYear || s.year || s.storyPeriod || s.startYear;
  if (String(resolvedYear) !== year || (explicit && String(explicit) !== year)) return "";
  // A player may have set a present-day alternate identity or an earlier scene.
  const world = String(s.worldline || "");
  const identity = [world, s.storyBackground, s.premise, s.monsterPersona, s.characterVersionNotes, s.authorNotes]
    .filter(x => typeof x === "string").join("\n");
  if (/古代|古[風风]|架空|奇幻|玄幻|魔法|校[園园]|[學学]生[時时]代|未出道|[沒没]有出道|不曾出道|非[藝艺]人|(?:不是|不再是|[並并]非)(?:歌手|[藝艺]人|明星|五月天|[樂乐][團团]成[員员])|(?:是|改[為为])素人|[沒没]有五月天|[樂乐][團团]未成立/.test(identity) ||
      [...world.matchAll(/(?:19|20)\d{2}/g)].some(m => m[0] !== year)) return "";
  let day = today;
  for (const d of [s.currentStoryDate, s.storyDate, s.currentScene?.date, body.storyDate]) {
    if (!d) continue;
    if (!validDay(d) || !d.startsWith(year)) return "";
    if (d < day) day = d;
  }
  // The story editor also stores the current scene as free text.
  const scene = [s.currentPlot, s.currentScene?.chapter, s.currentScene?.event, world, s.storyBackground]
    .filter(x => typeof x === "string").join("\n");
  for (const m of scene.matchAll(/(?:^|目前|[現现]在|[時时][間间][點点]|故事[發发]生|[劇剧]情[進进]度)[^\d\n]{0,8}((?:19|20)\d{2})(?:[年./-](\d{1,2})(?:[月./-](\d{1,2}))?)?/gm)) {
    if (m[1] !== year) return "";
    if (!m[2]) continue;
    const bound = year + "-" + m[2].padStart(2,"0") + "-" + (m[3] || "1").padStart(2,"0");
    if (!validDay(bound)) return "";
    if (bound < day) day = bound;
  }
  return day;
}

function available(rows, today, asOf) {
  const oldest = new Date(Date.parse(today) - 29 * DAY).toISOString().slice(0, 10);
  return rows.filter(row => row.date >= oldest && row.published <= asOf)
    .sort((a, b) => b.date.localeCompare(a.date) || b.published.localeCompare(a.published));
}

export function createRecentProfiles(project) {
  if (!["1128hbd", "1206ashin"].includes(project)) throw Error("Invalid project");
  const url = "https://zzymumu.github.io/" + project + "/assets/mayday-recent.json";
  let latest = null, retryAfter = 0, issue = "";
  async function read() {
    // Cloudflare's cache holds only this project's public file. An uncached
    // development runtime can still run every chat path without network access.
    const cache = globalThis.caches?.default;
    if (!cache || Date.now() < retryAfter) return latest;
    let stage = "cache";
    try {
      const hit = await cache.match(url).catch(() => null);
      // Both deployed Workers predate the redirect:error compatibility flag.
      // Request only the fixed Pages URL and reject non-2xx responses, including redirects.
      stage = "fetch";
      const res = hit || await fetch(url, {redirect: "manual", signal: AbortSignal.timeout(1800)});
      stage = "http-" + res.status;
      if (!res.ok || Number(res.headers.get("Content-Length")) > 32768) throw Error("Profile feed unavailable");
      stage = "body";
      const raw = await res.text();
      if (raw.length > 32768) throw Error("Profile feed too large");
      stage = "validation";
      const rows = validateFeed(JSON.parse(raw), project);
      issue = "";
      latest = rows;
      retryAfter = Date.now() + 60000;
      if (!hit) await cache.put(url, new Response(raw, {headers: {
        "Content-Type": "application/json", "Cache-Control": "public, max-age=900"
      }})).catch(() => {});
    } catch {
      issue = stage;
      latest = null;
      retryAfter = Date.now() + 60000;
    }
    return latest;
  }

  // Each request has its own Promise and story cutoff. Parallel speakers share
  // only the public read, never another speaker's prompt or player memory.
  function forStory(body, year) {
    const today = localDay(), asOf = cutoff(body, year, today);
    let reading;
    return async speakers => {
      if (!asOf) return "";
      const ids = new Set(speakers.map(id => project === "1206ashin" && id === "chen" ? "ashin" : id)
        .filter(id => bandIds.includes(id)));
      if (!ids.size) return "";
      reading ??= read();
      const rows = available((await reading) || [], today, asOf);
      const lines = [...ids].flatMap(id => rows.filter(row => row.member === id)
        .slice(0, ids.size > 1 ? 1 : 2)
        .map(row => NAMES[id] + "｜" + row.date + "｜" + row.text));
      if (!lines.length) return "";
      return ["【人物卡補充｜近期公開動態】",
        "下列是各自的公開活動資料，僅供參考。依目前故事的年份、身分、人設和關係為準，衝突就略過。只在話題自然相關時以本人口吻帶到，別重複、報新聞或刻意提日期，多人同場也不必輪流談同一件事。不能把別人的經歷當成自己的，也別假設玩家在場或一起經歷過。",
        ...lines].join("\n");
    };
  }
  async function status() {
    const rows = await read(), today = localDay();
    const current = available(rows || [], today, today);
    return {project, loaded: rows !== null, ...(rows ? {} : {issue: issue || "cache"}), active: current.length,
      members: [...new Set(current.map(r => r.member))], newest: current.map(r => r.published).sort().at(-1) || null};
  }
  return {forStory, status};
}
