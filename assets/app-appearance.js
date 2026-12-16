// Apply app colors in place so drafts, scroll positions and media survive.
(() => {
  "use strict";
  const device = window.matchMedia("(prefers-color-scheme: dark)");
  const games = new Set(["encore","flight","seaside-kitchen","drawguess","pixel-town","pet-house"]);
  const root = document.documentElement;
  const key = "phone-appearance-" + root.dataset.phone + "-v1";
  const storage = () => window.StoryPhone?.localStorage || window.localStorage;
  const valid = mode => mode === "light" || mode === "dark" || mode === "system";
  let active = null;
  let temporary = false;
  let preference = readPreference();

  function readPreference() {
    try {
      const value = storage().getItem(key);
      return valid(value) ? value : "system";
    } catch {
      return "system";
    }
  }

  function current() {
    return preference === "system" ? (device.matches ? "dark" : "light") : preference;
  }

  function setPreference(mode) {
    if (!valid(mode)) return false;
    preference = mode;
    try {
      storage().setItem(key, mode);
      temporary = false;
    } catch {
      // Keep the selection usable for this session in storage-restricted browsers.
      temporary = true;
    }
    sync();
    return !temporary;
  }

  function sync() {
    if (!active) return;
    const color = current();
    const changed = root.dataset.appearance !== color;
    if (changed) root.dataset.appearance = color;
    if (changed || active.dataset.app === "settings") {
      active.dispatchEvent?.(new Event("appearancechange"));
    }
    if (active.dataset.app === "instagram") {
      const child = active.querySelector('iframe[title="Instagram"]')?.contentDocument?.documentElement;
      if (child && child.dataset.appearance !== color) child.dataset.appearance = color;
    }
  }

  function enter(host, id) {
    active = id && !games.has(id) ? host : null;
    if (active) {
      host.dataset.app = id;
      sync();
    } else {
      delete host.dataset.app;
      delete root.dataset.appearance;
    }
  }

  function refresh() {
    if (!temporary) preference = readPreference();
    sync();
  }

  if (device.addEventListener) device.addEventListener("change", sync);
  else device.addListener(sync);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("focus", refresh);
  window.addEventListener("storage", event => {
    if (!event.key || event.key.endsWith(key)) refresh();
  });
  window.AppAppearance = {enter, current, setPreference, get preference() {return preference}};
})();
