// Mirror the device preference only while an everyday app is in the foreground.
// Change colors in place so chat drafts, scroll positions and media survive.
(() => {
  "use strict";
  const device = window.matchMedia("(prefers-color-scheme: dark)");
  const games = new Set(["encore","flight","seaside-kitchen","drawguess","pixel-town","pet-house"]);
  const root = document.documentElement;
  let active = null;

  function sync() {
    if (!active) return;
    const color = device.matches ? "dark" : "light";
    if (root.dataset.appearance !== color) root.dataset.appearance = color;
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

  if (device.addEventListener) device.addEventListener("change", sync);
  else device.addListener(sync);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pageshow", sync);
  window.addEventListener("focus", sync);
  window.AppAppearance = {enter};
})();
