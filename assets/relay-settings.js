import {relayEndpoints, validRelayKey} from "./relay-url.js";

// Live choices and unsubmitted drafts belong to this instance of Settings.
function mount(form, saved, normalize, requestList) {
  const host = form.querySelector("[data-model-service]");
  host.innerHTML = `
    <label class="line-story-label" for="playerApiProvider">API 服務商</label>
    <select class="line-story-select" id="playerApiProvider">
      <option value="deepseek">DeepSeek</option>
      <option value="openai">OpenAI</option>
      <option value="custom">中轉站（OpenAI 相容）</option>
    </select>
    <label class="line-story-label" for="playerApiBaseUrl">API 網址（Base URL）</label>
    <input class="line-story-input" id="playerApiBaseUrl" placeholder="https://api.example.com/v1" inputmode="url"
      autocomplete="off" autocapitalize="none" spellcheck="false">
    <p class="relay-note" data-relay>只填 HTTPS 網域會補上 /v1，也能貼完整的 /chat/completions 網址</p>
    <label class="line-story-label" for="playerApiKey">API Key</label>
    <div class="relay-row">
      <input class="line-story-input" id="playerApiKey" type="password" autocomplete="off" autocapitalize="none"
        spellcheck="false" required>
      <button type="button" data-ai-api-action="toggle-key">顯示</button>
    </div>
    <p class="relay-note" data-relay>請使用信任的中轉站和專用 Key。儲存後，聊天內容和傳給角色的圖片會送到該站</p>
    <button type="button" id="relayLoad">讀取可用模型</button>
    <p class="relay-note" id="relayStatus" role="status" aria-live="polite"></p>
    <label class="line-story-label" for="playerApiModel">聊天模型</label>
    <div class="relay-row">
      <input class="line-story-input" id="playerApiModel" maxlength="120" autocapitalize="none" autocomplete="off"
        spellcheck="false" placeholder="請讀取模型清單後選擇" readonly required>
      <button type="button" data-pick="playerApiModel" aria-label="選擇聊天模型" aria-haspopup="dialog">選擇</button>
    </div>
    <label class="line-story-label" for="playerApiVisionModel">圖片理解模型（選填）</label>
    <div class="relay-row">
      <input class="line-story-input" id="playerApiVisionModel" maxlength="120" autocapitalize="none" autocomplete="off"
        spellcheck="false" placeholder="留空沿用聊天模型" readonly>
      <button type="button" data-pick="playerApiVisionModel" aria-label="選擇圖片理解模型" aria-haspopup="dialog">選擇</button>
    </div>
    <p class="relay-note">模型清單依妳的 API Key 即時讀取；圖片模型可留空沿用聊天模型</p>
    <label class="line-story-label" for="playerApiTemperature">Temperature（創意程度） <span id="playerApiTemperatureValue"></span></label>
    <input class="line-story-input" id="playerApiTemperature" type="range" min="0" max="2" step="0.05" value="0.9">
    <p class="relay-note">0 較穩定，數值越高變化越多；不支援此參數的模型會自動省略</p>
    <dialog id="relayPicker" aria-labelledby="relayTitle">
      <div class="relay-header">
        <strong id="relayTitle"></strong>
        <button type="button" data-close autofocus>取消</button>
      </div>
      <input id="relaySearch" type="search" placeholder="搜尋模型" aria-label="搜尋模型" class="line-story-input"
        autocomplete="off" autocapitalize="none" spellcheck="false">
      <p class="relay-note" id="relayCount" role="status"></p>
      <div id="relayResults"></div>
    </dialog>`;

  const get = id => host.querySelector("#" + id);
  const provider = get("playerApiProvider"), base = get("playerApiBaseUrl"), key = get("playerApiKey");
  const chat = get("playerApiModel"), vision = get("playerApiVisionModel"), temperature = get("playerApiTemperature"), temperatureValue = get("playerApiTemperatureValue");
  temperature.value = String(saved.temperature ?? 0.9);
  const updateTemperatureLabel = () => temperatureValue.textContent = Number(temperature.value).toFixed(2).replace(/0+$/,"").replace(/\.$/,"");
  updateTemperatureLabel(); temperature.addEventListener("input",updateTemperatureLabel);
  const load = get("relayLoad"), status = get("relayStatus"), picker = get("relayPicker");
  const search = get("relaySearch"), results = get("relayResults");
  const choices = host.querySelectorAll("[data-pick]");
  const page = form.closest(".line-story-page");
  const cache = page.querySelector("[data-ds-cache]");
  const name = {deepseek:"DeepSeek", openai:"OpenAI", custom:"中轉站"}[saved.provider];
  page.querySelector("[data-active-model]").textContent = saved.apiKey && saved.model
    ? "使用中　" + name + " · " + saved.model : "尚未設定 API";
  // Keep the original behavior of legacy custom URLs that had no /v1.
  const initial = {...saved};
  if (saved.provider === "custom") initial.baseUrl = relayEndpoints(saved.baseUrl)?.base || saved.baseUrl;
  const drafts = new Map([[saved.provider, initial]]);
  let active, target, pending, boundOrigin;
  let models = [];
  choices.forEach(button => button.disabled = true);

  function notice(text, error = false) {
    status.textContent = text;
    status.classList.toggle("relay-error", error);
  }
  function resetList() {
    pending?.abort();
    pending = null;
    if (picker.open) picker.close();
    results.replaceChildren();
    choices.forEach(button => button.disabled = true);
    models = [];
    load.disabled = false;
    load.textContent = "讀取可用模型";
    notice("");
  }
  function origin() {
    try { return new URL(base.value).origin; } catch { return ""; }
  }
  function hideKey() {
    key.type = "password";
    host.querySelector('[data-ai-api-action="toggle-key"]').textContent = "顯示";
  }
  function switchProvider(value) {
    if (active) drafts.set(active, {apiKey:key.value, baseUrl:base.value, model:chat.value, visionModel:vision.value, temperature:temperature.value});
    resetList();
    const draft = drafts.get(value) || normalize({provider:value});
    provider.value = active = value;
    const custom = value === "custom";
    base.readOnly = !custom;
    host.querySelectorAll("[data-relay]").forEach(el => el.hidden = !custom);
    host.querySelector('label[for="playerApiBaseUrl"]').textContent = custom ? "中轉站網址（Base URL）" : "API 網址（Base URL）";
    if (cache) cache.hidden = value !== "deepseek";
    base.value = draft.baseUrl;
    key.value = draft.apiKey;
    boundOrigin = key.value ? origin() : "";
    key.placeholder = custom ? "貼上中轉站專用 Key" : "貼上自己的 API Key";
    hideKey();
    chat.value = draft.model;
    vision.value = draft.visionModel;
    temperature.value = String(draft.temperature ?? saved.temperature ?? 0.85);
    updateTemperatureLabel();
  }
  switchProvider(saved.provider);
  provider.addEventListener("change", () => switchProvider(provider.value));
  base.addEventListener("input", () => {
    resetList();
    if (boundOrigin && boundOrigin !== origin()) {
      key.value = chat.value = vision.value = "";
      boundOrigin = "";
      hideKey();
      notice("已更換網址，請重新填入這個中轉站的 Key");
    }
  });
  base.addEventListener("change", () => {
    if (key.value && !boundOrigin) boundOrigin = origin();
  });
  key.addEventListener("input", () => {
    resetList();
    boundOrigin = key.value ? origin() : "";
  });

  // Run the same validation before listing, testing and saving. No networking on input.
  function prepare(report) {
    if (active !== "custom") return true;
    const urls = relayEndpoints(base.value, true);
    if (!urls) { report("請填入公開的 HTTPS 網址，不含帳密、查詢參數或片段"); return false; }
    if (boundOrigin && boundOrigin !== origin()) { report("網址已更換，請重新填入中轉站的 Key"); return false; }
    if (!validRelayKey(key.value.trim())) { report("請確認中轉站的 API Key，請勿加上 Bearer"); return false; }
    base.value = urls.base;
    key.value = key.value.trim();
    boundOrigin = origin();
    return true;
  }

  function row(id) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = id || "沿用聊天模型";
    button.setAttribute("aria-pressed", String(target.value === id));
    button.addEventListener("click", () => {
      target.value = id;
      target.dispatchEvent(new Event("input", {bubbles:true}));
      picker.close();
      target.scrollIntoView({block:"center"});
    });
    return button;
  }
  function filter() {
    const query = search.value.trim().toLowerCase();
    const matches = models.filter(id => id.toLowerCase().includes(query));
    get("relayCount").textContent = matches.length ? "共 " + matches.length + " 個模型" : "找不到符合的模型，試試其他關鍵字";
    results.replaceChildren();
    results.scrollTop = 0;
    if (target === vision && !query) results.append(row(""));
    let start = 0;
    function more() {
      const rows = matches.slice(start, start + 60);
      start += rows.length;
      results.append(...rows.map(row));
      if (start < matches.length) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "顯示更多模型";
        button.addEventListener("click", () => { button.remove(); more(); });
        results.append(button);
      }
    }
    more();
  }
  function choose(input) {
    target = input;
    get("relayTitle").textContent = input === chat ? "選擇聊天模型" : "選擇圖片理解模型";
    search.value = "";
    filter();
    picker.showModal();
  }
  choices.forEach(button => button.addEventListener("click", () => choose(get(button.dataset.pick))));
  host.querySelector("[data-close]").addEventListener("click", () => picker.close());
  picker.addEventListener("click", event => {
    if (event.target !== picker) return;
    const rect = picker.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) picker.close();
  });
  picker.addEventListener("close", () => { if (!picker.open) results.replaceChildren(); });
  search.addEventListener("input", filter);
  search.addEventListener("keydown", event => { if (event.key === "Enter") event.preventDefault(); });

  load.addEventListener("click", async () => {
    if (pending || !prepare(msg => notice(msg, true))) return;
    if (!key.value.trim()) { notice("請先填入 API Key", true); return; }
    if (active === "custom" && !base.value.trim()) { notice("請先填入中轉站網址", true); return; }
    const controller = pending = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const apiConfig = {provider:active, baseUrl:base.value, apiKey:key.value};
    load.disabled = true;
    load.textContent = "讀取中…";
    notice("");
    try {
      const response = await requestList(apiConfig, controller.signal);
      const data = await response.json().catch(() => null);
      if (controller !== pending || !form.isConnected) return;
      if (!response.ok || !Array.isArray(data?.models) || !data.models.length) {
        notice(data?.error || "目前無法取得模型清單，請確認 API Key 與服務商支援情況", true);
        return;
      }
      models = data.models;
      choices.forEach(button => button.disabled = false);
      notice((data.truncated ? "顯示前 " : "已讀取 ") + models.length + " 個模型，點「選擇」可搜尋");
      if (form.getClientRects().length && form.closest("#appWindow")?.classList.contains("visible")) choose(chat);
    } catch {
      if (controller === pending) notice("無法讀取模型清單，請稍後再試", true);
    } finally {
      clearTimeout(timer);
      if (controller === pending) {
        pending = null;
        load.disabled = false;
        load.textContent = models.length ? "更新模型清單" : "讀取可用模型";
      }
    }
  });
  return prepare;
}

window.RelaySettings = {mount};
