// The retired reader stored progress in runs and uploaded manuscripts in
// originals. The shelf only indexed those rows. Never read a manuscript.
(() => {
  "use strict";

  function counts(factory, name, listed) {
    return new Promise((resolve, reject) => {
      // No version request. Abort creation if an old browser cannot list
      // databases, or a listed database disappeared during this check.
      const req = factory.open(name);
      let absent = false, blocked = false;
      req.onupgradeneeded = () => {
        absent = true;
        req.transaction.abort();
      };
      req.onblocked = () => { blocked = true; reject(Error("blocked")); };
      req.onerror = () => {
        if (absent && !listed && req.error?.name === "AbortError") resolve(null);
        else reject(req.error);
      };
      req.onsuccess = () => {
        const db = req.result;
        try {
          if (blocked) return;
          const stores = ["runs", "originals"].filter(key => db.objectStoreNames.contains(key));
          if (!stores.length || db.version > 2) throw Error("unexpected schema");
          const tx = db.transaction(stores, "readonly");
          const runs = stores.includes("runs") ? tx.objectStore("runs").count() : null;
          const originals = stores.includes("originals") ? tx.objectStore("originals").count() : null;
          tx.onabort = () => reject(tx.error);
          tx.oncomplete = () => resolve({
            runs: runs?.result ?? 0,
            originals: originals?.result ?? 0,
            partial: !runs || (db.version === 2 && !originals)
          });
        } catch (error) { reject(error); }
        finally { db.close(); }
      };
    });
  }

  async function inspect() {
    const app = ({"1128":"1128hbd", "1206":"1206ashin"})[document.documentElement.dataset.phone];
    const phone = window.StoryPhone, factory = window.indexedDB;
    if (!app || !factory || !phone) throw Error("unavailable");
    phone.assertCurrent();
    const root = "phone-v1/" + app + "/", library = app + "-novel-simulator-v1";
    const owner = phone.accountAtLaunch();
    const partition = owner ? root + "@account/" + encodeURIComponent(owner) + "/" : "";
    const namePattern = new RegExp("^(?:" + root + "[\\w-]{1,80}/)?" + library + "$");
    // Original libraries were device-wide. Explicit account partitions
    // are eligible only for the active account, never other users.
    const eligible = name => typeof name === "string" && namePattern.test(
      partition && name.startsWith(partition) ? name.slice(partition.length) : name
    );
    const listed = typeof factory.databases === "function";
    const names = new Set();
    if (listed) {
      for (const {name} of await factory.databases()) if (eligible(name)) names.add(name);
    } else {
      for (const scope of new Set(["",partition])) {
        for (const prefix of new Set(["",phone.prefix || ""])) {
          const name = scope + prefix + library;
          if (eligible(name)) names.add(name);
        }
      }
    }
    let runs = 0, originals = 0, partial = false;
    for (const name of names) {
      phone.assertCurrent();
      try {
        const row = await counts(factory, name, listed);
        if (!row) continue;
        runs += row.runs;
        originals += row.originals;
        partial ||= row.partial;
      } catch { partial = true; }
    }
    phone.assertCurrent();
    if (phone.accountAtLaunch() !== owner || (partial && !runs && !originals)) throw Error("incomplete");
    return {runs, originals, partial, listed};
  }

  window.checkLegacySaves = async function(button, status) {
    if (button.disabled) return;
    button.disabled = true;
    status.setAttribute("aria-busy","true");
    status.textContent = "正在檢查這台裝置…";
    let timer;
    try {
      const limit = new Promise((_,reject) => {
        timer = setTimeout(() => reject(Error("timeout")), 10000);
      });
      const {runs,originals,partial,listed} = await Promise.race([inspect(), limit]);
      if (!status.isConnected) return;
      const heading = document.createElement("strong");
      const totals = document.createElement("span");
      const note = document.createElement("small");
      heading.textContent = runs ? "找到舊存檔" : originals ? "找到上傳原稿" : "這裡沒有找到舊存檔";
      const count = n => partial && !n ? "未確認" : n + " 筆";
      totals.textContent = "舊存檔 " + count(runs) + "　上傳原稿 " + count(originals);
      const notes = [];
      if (!listed) notes.push("瀏覽器只能檢查原始和目前的故事線");
      if (partial) notes.push("部分資料無法讀取，只列出已確認的筆數");
      if (!runs && !partial) notes.push("請用當初遊玩的裝置和開啟方式再查一次，桌面版和瀏覽器可能分開儲存");
      if (!notes.length) notes.push("已合計各故事線，舊版存檔無法區分同一裝置上的不同玩家");
      note.textContent = notes.join("。");
      status.replaceChildren(heading, totals, note);
    } catch {
      if (status.isConnected) status.textContent = "這次無法確認存檔，請稍後再試。請勿清除網站資料";
    } finally {
      clearTimeout(timer);
      status.removeAttribute("aria-busy");
      button.disabled = false;
      button.textContent = "重新檢查";
    }
  };
})();
