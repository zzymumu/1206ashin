// The legacy reader is gone. Only retire its exact v1 namespace, including
// archived phones on this origin. Never delay LINE startup on a blocked tab.
(async () => {
  "use strict";
  const app = ({"1128":"1128hbd", "1206":"1206ashin"})[document.documentElement.dataset.phone];
  if (!app || window.PhoneBackup?.recovering) return;
  const factory = window.indexedDB, storage = window.localStorage;
  const root = "phone-v1/" + app + "/", library = app + "-novel-simulator-v1";
  const routes = app + "-push-route-v1", snapshots = app + "-story-saves-v1";
  const done = root + "@retired-chapters-20261221";
  const account = new RegExp("^" + root + "@account/[^/]+/");
  const story = new RegExp("^" + root + "([\\w-]{1,80})/");
  const logical = key => key.replace(account,"").replace(story,"");
  const obsolete = key => key === library + "-writing" || key === "chapter-receipts-v1/" + library;
  const retry = () => console.warn("劇本殺舊資料仍在使用中，關閉其他分頁後會在下次開啟時重試");
  const libraries = new Set(), saves = new Set();
  const remember = id => {
    if (typeof id === "string" && /^[\w-]{1,80}$/.test(id)) libraries.add(root + id + "/" + library);
  };

  // With no database list (older WebKit), discover inactive phones from
  // account prefixes, story aliases, the profile list and time-machine slots.
  let list;
  try { list = await factory.databases(); } catch {}
  if (list) {
    for (const {name} of list) {
      if (!name) continue;
      if (logical(name) === library) libraries.add(name);
      if (name.replace(account,"") === snapshots) saves.add(name);
    }
  } else {
    saves.add(snapshots);
    libraries.add(library);
    remember(window.StoryPhone?.id);
    remember(window.StoryPhone?.device);
    remember(app === "1128hbd" ? "main" : "default");
  }
  if (/^#novelJob=[a-f0-9]{32}$/.test(location.hash)) {
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch {}
  }
  let legacyFound = !!list && libraries.size > 0;
  for (const store of [storage, window.sessionStorage]) {
    for (let i=store.length-1; i>=0; i--) {
      const key = store.key(i);
      if (!key) continue;
      if (!list) {
        const partition = key.match(account)?.[0] || "", bare = key.slice(partition.length);
        if (partition) saves.add(partition + snapshots);
        remember(bare.match(story)?.[1]);
        if (bare.startsWith(root+"@alias/") || bare===root+"@owner" || bare.startsWith(app+"_active_story"))
          remember(store.getItem(key));
        if (bare === app+"_story_profiles_v1") {
          try { for (const item of JSON.parse(store.getItem(key)).profiles) remember(item?.id); } catch {}
        }
      }
      if (obsolete(logical(key))) {
        legacyFound = true;
        store.removeItem(key);
      }
    }
  }
  const complete = storage.getItem(done)==="1";
  if (!legacyFound && complete && list) return;
  // Avoid repeatedly decoding large time-machine snapshots on older phones.
  if (!list && complete && !legacyFound) saves.clear();

  // Abort creation on an absent database. For shared stores change only
  // the retired route and exact settings entries, in their own transactions.
  function editExisting(name, storeName, edit) {
    return new Promise((resolve,reject) => {
      const req = factory.open(name);
      let absent = false;
      req.onupgradeneeded = () => { absent=true; req.transaction.abort(); };
      req.onblocked = retry;
      req.onerror = () => absent ? resolve() : reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        try {
          if (!db.objectStoreNames.contains(storeName)) return resolve();
          const tx = db.transaction(storeName,"readwrite");
          tx.oncomplete = () => resolve();
          tx.onabort = () => reject(tx.error);
          edit(tx.objectStore(storeName));
        } catch (error) { reject(error); }
        finally { db.close(); }
      };
    });
  }
  function scrub(store) {
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const row = cursor.value;
      if (!list) {
        for (const field of ["id","branchId","branchOf","sourceStoryId"]) remember(row?.[field]);
      }
      if ((!row?.app || row.app===app) && Array.isArray(row?.localStorageEntries)) {
        const entries = row.localStorageEntries.filter(pair =>
          typeof pair?.[0] !== "string" || !obsolete(logical(pair[0])));
        if (entries.length !== row.localStorageEntries.length) cursor.update({...row, localStorageEntries:entries});
      }
      cursor.continue();
    };
  }
  const work = [...saves].map(name => editExisting(name,"saves",scrub));
  if (!list || list.some(db => db.name === routes))
    work.push(editExisting(routes,"routing",store => store.delete("novels")));
  // Without enumeration the cursor discovers additional story IDs.
  // Otherwise remove the libraries even if a save is open in another tab.
  const pending = Promise.allSettled(work);
  if (!list) await pending;
  const removed = await Promise.allSettled([...libraries].map(name => new Promise((resolve,reject) => {
    const req = factory.deleteDatabase(name);
    req.onblocked = retry;
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve();
  })));
  const results = await pending;
  if ([...results,...removed].some(item => item.status==="rejected")) return retry();
  storage.setItem(done,"1");
})().catch(() => console.warn("劇本殺舊資料清理未完成，下次開啟遊戲時會再試一次"));
