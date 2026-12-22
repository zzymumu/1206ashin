import {relayEndpoints, validRelayKey} from "./relay-url.js";

const eye = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M1.8 12Q5.5 5.5 12 5.5T22.2 12Q18.5 18.5 12 18.5T1.8 12Z"/><circle cx="12" cy="12" r="3.25"/><path class="relay-slash" d="M3.3 3.4 20.7 20.6" stroke-width="2"/></svg>';
const field = id => '<input class="line-story-input" id="'+id+'" autocapitalize="none" autocomplete="off" spellcheck="false" ';
function layout(edition) {
  const group = edition==="1206" ? '<div class="ai-row"><label for="playerTtsGroupId">Group ID</label>'+field("playerTtsGroupId")+'placeholder="選填"></div>' : '';
  return `<div class="line-story-page ai-page">
    <div class="ai-scopes" role="group" aria-label="選擇要設定的 API">
      <button type="button" data-api-scope="novel">劇本殺</button>
      <button type="button" data-api-scope="other">LINE,IG及其他</button>
    </div>
    <section class="ai-summary">
      <div class="ai-profile">
        <span class="ai-logo" aria-hidden="true">
          <svg width="38" height="38" viewBox="0 0 38 38" fill="currentColor">
            <path d="M16.1 7.8c.3-1.5 2.2-1.5 2.5 0 1.8 9 2.9 10 11.3 11.8 1.5.3 1.5 2.1 0 2.4-8.4 1.7-9.5 2.9-11.3 11.3-.3 1.5-2.2 1.5-2.5 0C14.4 25 13.3 23.7 4.8 22c-1.5-.3-1.5-2.1 0-2.4 8.5-1.8 9.6-2.9 11.3-11.8Z"/>
            <path d="M29.7 2.7c.2-.9 1.2-.9 1.4 0 1 4.5 1.5 5 5.5 6 .9.2.9 1.1 0 1.3-4 .9-4.5 1.3-5.5 5.7-.2.9-1.2.9-1.4 0-.9-4.4-1.4-4.8-5.5-5.7-.9-.2-.9-1.1 0-1.3 4.1-1 4.6-1.5 5.5-6Z"/>
          </svg>
        </span>
        <div><strong data-ai-provider></strong><span data-active-model></span></div>
      </div>
    </section>
    <p class="ai-scope-note" role="status" data-scope-note></p>
    <form id="playerApiForm">
      <div data-model-service></div>
      <section data-voice-service hidden>
        <h3>語音服務<span>選填</span></h3>
        <div class="ai-group">
          <div class="ai-row ai-select"><label for="playerTtsProvider">服務商</label>
            <select id="playerTtsProvider"><option value="gulugulu">GuluGulu／FuwaFuwa</option><option value="minimax">MiniMax</option></select>
          </div>
          <div class="ai-row"><label for="playerTtsApiKey">語音 API Key</label>${field("playerTtsApiKey")}type="password" placeholder="輸入金鑰">
            <button class="ai-eye" type="button" data-voice-key aria-label="顯示語音金鑰">${eye}</button>
          </div>
          <div class="ai-row"><label for="playerTtsVoiceId">音色 ID</label>${field("playerTtsVoiceId")}placeholder="Voice ID"></div>
          <div data-minimax>
            ${group}
            <div class="ai-row ai-select"><label for="playerTtsBaseUrl">服務區域</label>
              <select id="playerTtsBaseUrl"><option value="https://api.minimax.io">海外站</option><option value="https://api.minimaxi.com">中國站</option><option value="https://api-uw.minimax.io">美國西部</option></select>
            </div>
            <div class="ai-row"><label for="playerTtsModel">語音模型</label>${field("playerTtsModel")}placeholder="speech-2.8-turbo"></div>
            <div class="ai-row"><label for="playerTtsSpeed">語速</label>${field("playerTtsSpeed")}type="number" inputmode="decimal" min="0.5" max="2" step="0.05" placeholder="0.5–2.0"></div>
          </div>
        </div>
        <p class="ai-foot" data-voice-hint></p>
      </section>
      <section><div class="ai-group">
        <button type="button" class="ai-action" data-ai-api-action="test">檢查連線</button>
        <button type="button" class="ai-action" data-ai-api-action="clear">清除本機 API 設定</button>
      </div>
      <p class="ai-foot">設定儲存在此裝置的瀏覽器。${edition} 會透過專用伺服器將請求轉送給妳選擇的服務商。建議使用可限額、可撤銷的專用金鑰。檢查連線會傳送簡短訊息，可能產生費用。</p></section>
    </form>
  </div>`;
}

function mount(form, {novel,other,scope,drafts:scopeDrafts}, normalize, requestList) {
  const host = form.querySelector("[data-model-service]");
  host.innerHTML = `
    <div class="ai-group" data-override hidden>
      <button type="button" id="relayOverride" class="ai-action"></button>
    </div>
    <section data-connection>
      <h3>模型服務</h3>
      <div class="ai-group">
        <div class="ai-row ai-select"><label for="playerApiProvider">API 服務商</label>
          <select id="playerApiProvider"><option value="deepseek">DeepSeek</option><option value="openai">OpenAI</option><option value="custom">中轉站（OpenAI 相容）</option></select>
        </div>
        <div class="ai-row"><label for="playerApiBaseUrl">API 網址</label>${field("playerApiBaseUrl")}placeholder="https://api.example.com/v1" inputmode="url"></div>
        <div class="ai-row"><label for="playerApiKey">API Key</label>${field("playerApiKey")}type="password" required>
          <button type="button" class="ai-eye" data-ai-api-action="toggle-key" aria-label="顯示金鑰">${eye}</button>
        </div>
        <button type="button" id="relayLoad" class="ai-action">讀取可用模型</button>
      </div>
      <p class="relay-note" data-relay></p>
      <p class="ai-foot">使用自己的 API Key，費用由服務商計算。</p>
    </section>
    <section>
      <h3 data-model-heading></h3>
      <p class="relay-note" id="relayStatus" role="status" aria-live="polite"></p>
      <div class="ai-group">
        <div class="ai-row ai-pick"><label for="playerApiModel"></label>${field("playerApiModel")}maxlength="120" placeholder="選擇模型" readonly tabindex="-1" required>
          <button type="button" data-pick="playerApiModel" aria-haspopup="dialog"></button>
        </div>
        <div class="ai-row ai-pick"><label for="playerApiVisionModel">圖片理解</label>${field("playerApiVisionModel")}maxlength="120" placeholder="沿用聊天模型" readonly tabindex="-1">
          <button type="button" data-pick="playerApiVisionModel" aria-label="選擇圖片理解模型，留空則沿用聊天模型" aria-haspopup="dialog"></button>
        </div>
        <div class="ai-range">
          <label for="playerApiTemperature">創意程度（Temperature）<span id="playerApiTemperatureValue"></span></label>
          <input id="playerApiTemperature" aria-describedby="playerTemperatureHint" type="range" min="0" max="2" step="0.05" value="0.9">
          <div aria-hidden="true"><span>穩定</span><span>多變</span></div>
        </div>
      </div>
      <p class="ai-foot" id="playerTemperatureHint"></p>
    </section>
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
  function updateTemperatureLabel() {
    temperatureValue.textContent=String(+temperature.value);
    temperature.style.setProperty("--fill", (50 * temperature.value) + "%");
  }
  temperature.addEventListener("input",updateTemperatureLabel);
  const load = get("relayLoad"), status = get("relayStatus"), picker = get("relayPicker");
  const search = get("relaySearch"), results = get("relayResults");
  const choices = host.querySelectorAll("[data-pick]");
  const page = form.closest(".line-story-page");
  const cache = page.querySelector("[data-ds-cache]");
  const scopes = page.querySelectorAll("[data-api-scope]");
  const clearButton = form.querySelector('[data-ai-api-action="clear"]');
  const testButton = form.querySelector('[data-ai-api-action="test"]');
  const model = page.querySelector("[data-active-model]");
  form.sharing = !other;
  form.apiDrafts = scopeDrafts;
  const voice=form.querySelector("#playerTtsProvider"),mini=form.querySelector("[data-minimax]");
  const voiceService=form.querySelector("[data-voice-service]");
  const voiceFields=voiceService.querySelectorAll('[id^="playerTts"]');
  for(const el of voiceFields){
    const value=scopeDrafts.get("voice")?.[el.id] ?? novel[el.id.slice(6).replace(/^T/,"t")];
    if(value!=null)el.value=String(value);
  }
  const voiceKey=form.querySelector("#playerTtsApiKey"),voiceButton=form.querySelector("[data-voice-key]");
  function voiceMode(){
    mini.hidden=voice.value!=="minimax";
    for(const el of voiceFields) el.disabled=voiceService.hidden || (mini.hidden && mini.contains(el));
    form.querySelector("[data-voice-hint]").textContent=mini.hidden
      ?"不設定語音服務也能使用文字聊天。"
      :"請輸入 MiniMax 提供的音色 ID，語速範圍為 0.5 至 2.0。"+(mini.querySelector("#playerTtsGroupId")?"若有 Group ID，請一併填寫。":"");
    voiceKey.type="password";
    voiceButton.setAttribute("aria-label","顯示語音金鑰");
  }
  voice.addEventListener("change",voiceMode);
  voiceButton.addEventListener("click",()=>{
    voiceKey.type=voiceKey.type==="password"?"text":"password";
    voiceButton.setAttribute("aria-label",voiceKey.type==="password"?"顯示語音金鑰":"隱藏語音金鑰");
  });
  let active, target, pending, boundOrigin, drafts;
  let models = [];

  function notice(text, error = false) {
    status.textContent = text;
    status.classList.toggle("relay-error", error);
  }
  function resetList() {
    pending?.abort();
    pending = null;
    if (picker.open) picker.close();
    results.replaceChildren();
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
    host.querySelector('[data-ai-api-action="toggle-key"]').setAttribute("aria-label","顯示金鑰");
  }
  function switchProvider(value) {
    if (active) drafts.set(active, {apiKey:key.value, baseUrl:base.value, model:chat.value, visionModel:vision.value, temperature:temperature.value});
    resetList();
    const draft = drafts.get(value) || normalize({provider:value});
    provider.value = active = value;
    const custom = value === "custom";
    base.readOnly = !custom;
    host.querySelectorAll("[data-relay]").forEach(el => el.hidden = !custom);
    host.querySelector('label[for="playerApiBaseUrl"]').textContent = custom ? "中轉站網址" : "API 網址";
    if (cache) cache.hidden = form.apiScope !== "other" || value !== "deepseek";
    base.value = draft.baseUrl;
    key.value = draft.apiKey;
    boundOrigin = key.value ? origin() : "";
    key.placeholder = custom ? "貼上中轉站專用 Key" : "貼上自己的 API Key";
    hideKey();
    chat.value = draft.model;
    vision.value = draft.visionModel;
    temperature.value = String(draft.temperature ?? 0.85);
    updateTemperatureLabel();
  }
  // When the apps share a key, let them edit vision and speech without creating
  // an override. Only the saved provider can receive a shared model list request.
  const canShare = !other && !!(novel.apiKey && novel.model);
  if (other) {
    scopeDrafts.delete("separate");
    scopeDrafts.delete("sharedVision");
  }
  const override = get("relayOverride");
  const modelLabel = host.querySelector('label[for="playerApiModel"]');
  const modelPicker = host.querySelector('[data-pick="playerApiModel"]');
  function switchScope(next) {
    const isOther = next === "other";
    const shared = isOther && canShare && !scopeDrafts.get("separate");
    if (form.apiScope === next && form.sharedExtras === shared) return;
    if (form.apiScope === "other" && !isOther) {
      scopeDrafts.set("voice", Object.fromEntries([...voiceFields].map(el => [el.id, el.value])));
    }
    if (form.sharedExtras) {
      scopeDrafts.set("sharedVision", {provider:novel.provider, baseUrl:novel.baseUrl, value:vision.value});
    } else if (active) {
      drafts.set(active, {apiKey:key.value, baseUrl:base.value, model:chat.value, visionModel:vision.value, temperature:temperature.value});
      scopeDrafts.set(form.apiScope, {provider:active, drafts});
      active = null;
    }
    testButton.apiCheck?.abort();
    testButton.disabled = false;
    testButton.textContent = "檢查連線";
    form.apiScope = next;
    form.sharedExtras = shared;
    if (isOther) scopeDrafts.delete("voice");
    voiceService.hidden = !isOther;
    voiceMode();
    vision.closest(".ai-row").hidden = !isOther;
    vision.disabled = !isOther;
    host.querySelector("[data-override]").hidden = !isOther || !canShare;
    override.textContent = shared ? "設定獨立 API" : "返回共用設定";
    host.querySelector("[data-connection]").hidden = shared;
    key.disabled = shared;
    chat.closest(".ai-row").hidden = shared;
    temperature.closest(".ai-range").hidden = shared;
    get("playerTemperatureHint").hidden = shared;
    testButton.hidden = shared;
    host.querySelector("[data-model-heading]").textContent = shared ? "圖片設定" : isOther ? "模型與回覆" : "劇本生成";
    modelLabel.textContent = isOther ? "聊天模型" : "劇本模型";
    modelPicker.setAttribute("aria-label", "選擇" + modelLabel.textContent);
    get("playerTemperatureHint").textContent = isOther
      ? "調低時，角色對同一句話的回覆會比較一致。調高時，回覆更有變化，偶爾也會離題。模型不支援時，這項設定不會生效。"
      : "調低時，劇情發展較穩定。調高時，情節和寫法會更有變化。模型不支援時，這項設定不會生效。";
    host.querySelector("[data-relay]").textContent = "可貼上 HTTPS 網域或完整的 /chat/completions 網址。請使用信任的中轉站及專用金鑰，" +
      (isOther ? "聊天內容和傳給角色的圖片會傳送至該站。" : "劇本和遊戲內容會傳送至該站。" + (other ? "" : "共用這組 API 的 App 也會將文字和圖片傳送至該站。"));
    for (const button of scopes) button.setAttribute("aria-pressed", String(button.dataset.apiScope === next));

    // Display the current route, but never pre-fill a new override with the shared key.
    const current = isOther && other ? other : novel;
    const connected = !!(current.apiKey && current.model);
    const name = {deepseek:"DeepSeek", openai:"OpenAI", custom:"中轉站"}[current.provider];
    page.querySelector("[data-ai-provider]").textContent = connected ? name : "連接 AI 服務";
    model.textContent = connected ? current.model : "使用自己的 API Key";
    model.classList.toggle("is-active",connected);
    page.querySelector("[data-scope-note]").textContent = isOther
      ? other ? "LINE、IG、X、購物、備忘錄等 App 使用這組 API。"
              : shared ? "目前與劇本殺共用 API，可直接調整圖片和語音設定。"
              : "填好下方資料，按右上角 ✓ 就能分開使用。"
      : other ? "這組 API 只用於劇本解析、開局與續寫。"
              : "這組 API 用於劇本解析、開局與續寫。其他 App 預設共用，可在「LINE,IG及其他」分開設定。";
    clearButton.hidden = isOther && !other;
    clearButton.textContent = isOther ? "清除這組設定，改用劇本殺的 API" : "清除劇本殺的 API 設定";

    if (shared) {
      resetList();
      active = null;
      provider.value = novel.provider;
      base.value = novel.baseUrl;
      key.value = chat.value = boundOrigin = "";
      hideKey();
      const draft = scopeDrafts.get("sharedVision");
      vision.value = draft?.provider === novel.provider && draft.baseUrl === novel.baseUrl ? draft.value : novel.visionModel;
      scopeDrafts.delete("sharedVision");
      if (cache) cache.hidden = novel.provider !== "deepseek";
      return;
    }
    const profile = isOther ? other || normalize({}) : novel;
    const initial = {...profile};
    if (profile.provider === "custom") initial.baseUrl = relayEndpoints(profile.baseUrl)?.base || profile.baseUrl;
    const previous = scopeDrafts.get(next);
    scopeDrafts.delete(next);
    drafts = previous?.drafts || new Map([[profile.provider, initial]]);
    switchProvider(previous?.provider || profile.provider);
  }
  override.addEventListener("click", () => {
    scopeDrafts.set("separate", form.sharedExtras);
    switchScope("other");
  });
  scopes.forEach(button => button.addEventListener("click", () => switchScope(button.dataset.apiScope)));
  switchScope(scope);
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
    get("relayTitle").textContent = input === chat ? modelPicker.getAttribute("aria-label") : "選擇圖片理解模型";
    search.value = "";
    filter();
    picker.showModal();
  }
  choices.forEach(button => button.addEventListener("click", () => {
    const input = get(button.dataset.pick);
    if (models.length) choose(input);
    else requestModels(input);
  }));
  host.querySelector("[data-close]").addEventListener("click", () => picker.close());
  picker.addEventListener("click", event => {
    if (event.target !== picker) return;
    const rect = picker.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) picker.close();
  });
  picker.addEventListener("close", () => { if (!picker.open) results.replaceChildren(); });
  search.addEventListener("input", filter);
  search.addEventListener("keydown", event => { if (event.key === "Enter") event.preventDefault(); });

  load.addEventListener("click", () => requestModels(chat));
  async function requestModels(input) {
    if (pending || !prepare(msg => notice(msg, true))) return;
    if ((form.sharedExtras && input !== vision) || (form.apiScope === "novel" && input === vision)) return;
    if (!form.sharedExtras && !key.value.trim()) { notice("請先填入 API Key", true); return; }
    if (active === "custom" && !base.value.trim()) { notice("請先填入中轉站網址", true); return; }
    const controller = pending = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const apiConfig = form.sharedExtras
      ? {provider:novel.provider, baseUrl:novel.baseUrl, apiKey:novel.apiKey}
      : {provider:active, baseUrl:base.value, apiKey:key.value};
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
      notice((data.truncated ? "顯示前 " : "已讀取 ") + models.length + " 個模型");
      if (form.getClientRects().length && form.closest("#appWindow")?.classList.contains("visible")) choose(input);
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
  }
  return prepare;
}

window.RelaySettings = {layout,mount};
