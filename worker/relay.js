import {relayEndpoints, validRelayKey} from "../assets/relay-url.js";

// Read only bounded JSON. A relay can return a large, uncompressed catalog.
async function readJson(message, limit) {
  const reader = message.body?.getReader();
  if (!reader) throw new Error("empty");
  const decoder = new TextDecoder();
  let text = "";
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      limit -= value.byteLength;
      if (limit < 0) {
        reader.cancel().catch(() => {});
        throw new Error("size");
      }
      text += decoder.decode(value, {stream:true});
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

export async function listRelayModels(request, respond) {
  const fail = (error, status = 502) => respond({ok:false, error}, status);
  let config;
  try {
    config = (await readJson(request, 8192))?.apiConfig;
  } catch {
    return fail("請確認中轉站設定", 400);
  }
  const key = typeof config?.apiKey === "string" ? config.apiKey.trim() : "";
  if (!validRelayKey(key)) return fail("請填入有效的 API Key", 400);
  let modelsUrl = "";
  if (config.provider === "custom") {
    const urls = relayEndpoints(config.baseUrl, true);
    if (!urls) return fail("請填入中轉站的公開 HTTPS 網址", 400);
    modelsUrl = urls.models;
  } else if (config.provider === "deepseek") modelsUrl = "https://api.deepseek.com/models";
  else if (config.provider === "openai") modelsUrl = "https://api.openai.com/v1/models";
  else return fail("不支援的 API 服務商", 400);

  const signal = AbortSignal.timeout(15000);
  try {
    // Never forward player history, voice settings or the owner's authorization.
    const response = await fetch(modelsUrl, {
      method: "GET", redirect: "manual", signal,
      headers: {Authorization: "Bearer " + key, Accept: "application/json", "Cache-Control":"no-store"}
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      const status = response.status;
      if (status === 401 || status === 403) return fail("中轉站拒絕讀取，請確認 API Key 和模型權限");
      if (status === 429) return fail("讀取次數過多，請稍後再試");
      if (status >= 300 && status < 400) return fail("中轉站要求重新導向，請填入最終的 API 網址");
      if (status === 404 || status === 405) return fail("服務商沒有提供模型清單接口，請確認 API 地址與 Key 權限");
      return fail("中轉站無法提供清單（HTTP " + status + "）");
    }
    const payload = await readJson(response, 4 * 1024 * 1024);
    const rows = Array.isArray(payload) ? payload : payload?.data ?? payload?.models;
    if (!Array.isArray(rows)) return fail("中轉站未提供相容的模型清單，可手動填寫模型 ID");
    const ids = new Set();
    for (const row of rows) {
      const value = typeof row === "string" ? row : row?.id;
      if (typeof value !== "string") continue;
      const id = value.trim();
      if (!id || id.length > 120 || /[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(id) ||
          id === key || (key.length >= 8 && id.includes(key))) continue;
      ids.add(id);
      if (ids.size > 3000) break;
    }
    if (!ids.size) return fail("沒有可選的模型，請確認權限或手動填寫模型 ID");
    return respond({ok:true, models:[...ids].slice(0,3000).sort(), truncated:ids.size > 3000}, 200);
  } catch {
    return fail(signal.aborted ? "讀取逾時，請稍後再試" : "無法讀取模型清單，請確認 API 網址或手動填寫模型 ID");
  }
}

// Stay within the existing retry budget and only adapt explicit parameter errors.
// Never retry a successful, potentially billable response to guess model features.
export async function adaptRelayParameters(response, payload) {
  if (![400, 422].includes(response.status)) return false;
  const body = await readJson(response.clone(), 16384).catch(() => null);
  const error = body?.error;
  const detail = String(error?.message ?? error ?? "");
  if (!/unsupported|not supported|does not support|unknown parameter|unrecognized|不支[持援]/i.test(detail)) return false;
  if ((error?.param === "max_tokens" || /\bmax_tokens\b/.test(detail)) &&
      /max_completion_tokens/.test(detail) && "max_tokens" in payload) {
    payload.max_completion_tokens = payload.max_tokens;
    delete payload.max_tokens;
    delete payload.temperature;
    return true;
  }
  if ((error?.param === "temperature" || /temperature/i.test(detail)) && "temperature" in payload) {
    delete payload.temperature;
    return true;
  }
  return false;
}

// A relay may include credentials in error text. Only show locally defined hints.
export function relayTestError(status) {
  if (status >= 300 && status < 400) return "請填入不需重新導向的中轉站 API 網址";
  if (status === 401 || status === 403) return "請確認中轉站 API Key 和模型權限";
  if (status === 402) return "請確認中轉站帳戶餘額";
  if (status === 429) return "中轉站已達使用上限，請稍後再試";
  return "中轉站連線失敗（HTTP " + status + "），請確認網址和模型是否支援 Chat Completions";
}
