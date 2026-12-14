// Use the same destination for discovery, connection checks and saved chats.
// Only new entries infer /v1. An existing bare URL meant /chat/completions.
export function relayEndpoints(value, inferVersion = false) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw || raw.length > 500 || /[\s\\?#\u0000-\u001f\u007f]/.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (!/^https:\/\/[^/]/i.test(raw) || url.protocol !== "https:" || url.username || url.password) return null;
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (!host.includes(".") || host.includes(":") || host.includes("..") ||
        /\.(?:localhost|local|internal|lan|home|arpa|test|invalid|example|onion)$/.test(host)) return null;
    // URL canonicalizes shorthand IPv4 addresses before this check.
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      const [a, b, c] = host.split(".").map(Number);
      if (a === 0 || a === 10 || a === 127 || a >= 224 ||
          (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b < 32) || (a === 192 && [0,168].includes(b)) ||
          (a === 198 && (b === 18 || b === 19 || b === 51)) || (a === 203 && b === 0 && c === 113)) return null;
    }
    let path = url.pathname.replace(/\/+$/, "");
    if (!path && inferVersion) path = "/v1";
    path = path.replace(/\/(?:chat\/completions|models)$/i, "").replace(/\/+$/, "");
    const root = url.origin + path;
    const chat = root + "/chat/completions";
    const base = path ? root : chat;
    return base.length <= 500 ? {base, chat, models: root + "/models"} : null;
  } catch {
    return null;
  }
}

export function validRelayKey(key) {
  return typeof key === "string" && /^[\x21-\x7e]{1,512}$/.test(key);
}
