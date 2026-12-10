(function () {
  "use strict";

  const state = {
    root: null,
    records: [],
    loading: true,
    error: "",
    search: "",
    expandedId: "",
    currentId: "",
    homePointerCleanup: null
  };

  const audio = new Audio();
  audio.preload = "metadata";

  const $ = (selector) => state.root && state.root.querySelector(selector);
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  const searchIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.1 5.3c0-.8.9-1.3 1.6-.8l9.1 6.2a1.5 1.5 0 0 1 0 2.5l-9.1 6.2c-.7.5-1.6 0-1.6-.8V5.3Z" fill="currentColor"/></svg>';
  const pauseIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.2c0-.7.5-1.2 1.2-1.2h1.5c.7 0 1.2.5 1.2 1.2v13.6c0 .7-.5 1.2-1.2 1.2H8.2c-.7 0-1.2-.5-1.2-1.2V5.2Zm8.1 0c0-.7.5-1.2 1.2-1.2h1.5c.7 0 1.2.5 1.2 1.2v13.6c0 .7-.5 1.2-1.2 1.2h-1.5c-.7 0-1.2-.5-1.2-1.2V5.2Z" fill="currentColor"/></svg>';
  const back15Icon = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11.2 9.5A14.3 14.3 0 1 1 6 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M11.5 3.8v7.4H4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="20" y="23.5" text-anchor="middle" font-size="10" font-weight="650" fill="currentColor">15</text></svg>';
  const forward15Icon = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M28.8 9.5A14.3 14.3 0 1 0 34 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M28.5 3.8v7.4h7.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="20" y="23.5" text-anchor="middle" font-size="10" font-weight="650" fill="currentColor">15</text></svg>';
  const emptyWaveIcon = '<svg viewBox="0 0 64 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3"><path d="M5 22v4M13 15v18M21 8v32M29 17v14M37 4v40M45 13v22M53 18v12M61 22v4"/></g></svg>';

  function formatElapsed(value) {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }

  function formatDuration(value) {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  }

  function formatRemaining(duration, current) {
    return "-" + formatElapsed(Math.max(0, duration - current));
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const sameDay = (a, b) => a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    if (sameDay(date, today)) return "今天";
    if (sameDay(date, yesterday)) return "昨天";
    return new Intl.DateTimeFormat("zh-TW", {
      month: "numeric", day: "numeric", weekday: "short"
    }).format(date);
  }

  function makeWaveform(seedValue, progress) {
    let seed = 0;
    const seedText = String(seedValue || "memo");
    for (let i = 0; i < seedText.length; i++) seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
    const passed = Math.max(0, Math.min(72, Math.floor((Number(progress) || 0) * 72)));
    let bars = "";
    for (let i = 0; i < 72; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const height = 8 + seed % 33;
      bars += '<i' + (i < passed ? ' class="played"' : "") + ' style="height:' + height + 'px"></i>';
    }
    return '<span class="vm-wave" id="vmWave">' + bars + "</span>";
  }

  function currentRecord() {
    return state.records.find((item) => item.id === state.expandedId) || null;
  }

  function filteredRecords() {
    const query = state.search.trim().toLocaleLowerCase();
    return state.records.filter((item) => {
      const haystack = [
        String(item.title || ""),
        String(item.category || ""),
        formatDate(item.recordedAt),
        String(item.recordedAt || "")
      ].join(" ").toLocaleLowerCase();
      return !query || haystack.includes(query);
    });
  }

  function renderRecord(item) {
    const expanded = state.expandedId === item.id;
    const playing = state.currentId === item.id && !audio.paused;
    const duration = Math.max(0, Number(item.duration) || 0);
    const current = state.currentId === item.id ? Math.max(0, Number(audio.currentTime) || 0) : 0;
    const safeDuration = Math.max(duration, Number(audio.duration) || 0);
    const progress = safeDuration > 0 ? Math.min(1, current / safeDuration) : 0;

    let html = '<article class="vm-record' + (expanded ? " is-expanded" : "") + '" data-vm-row="' + esc(item.id) + '">'
      + '<button type="button" class="vm-record-head" data-vm-select="' + esc(item.id) + '" aria-expanded="' + (expanded ? "true" : "false") + '">'
      + '<span class="vm-record-copy"><strong>' + esc(item.title || "未命名錄音") + '</strong><small>' + esc(formatDate(item.recordedAt)) + '</small></span>'
      + '<span class="vm-record-duration">' + formatDuration(duration) + "</span></button>";

    if (expanded) {
      html += '<div class="vm-expanded">'
        + makeWaveform(item.id, progress)
        + '<div class="vm-seek-wrap"><input id="vmSeek" class="vm-seek" type="range" min="0" max="' + Math.max(1, safeDuration)
        + '" step="0.1" value="' + Math.min(current, safeDuration) + '" aria-label="播放進度"></div>'
        + '<div class="vm-time-row"><span id="vmElapsed">' + formatElapsed(current) + '</span><span id="vmRemaining">'
        + formatRemaining(safeDuration, current) + '</span></div>'
        + '<div class="vm-controls">'
        + '<button type="button" data-vm-action="back" aria-label="倒退十五秒">' + back15Icon + '</button>'
        + '<button type="button" class="vm-play" data-vm-action="toggle-play" aria-label="' + (playing ? "暫停" : "播放") + '">'
        + (playing ? pauseIcon : playIcon) + '</button>'
        + '<button type="button" data-vm-action="forward" aria-label="快轉十五秒">' + forward15Icon + '</button>'
        + '</div></div>';
    }
    return html + "</article>";
  }

  function renderList() {
    const target = $("#vmRecordList");
    if (!target) return;

    const count = $("#vmCount");
    if (count) count.textContent = state.records.length + " 段";

    if (state.loading) {
      target.innerHTML = '<div class="vm-state"><span class="vm-loading-mark"></span><p>正在載入錄音</p></div>';
      return;
    }

    if (state.error && !state.records.length) {
      target.innerHTML = '<div class="vm-state"><strong>無法載入錄音</strong><p>' + esc(state.error)
        + '</p><button type="button" class="vm-link-button" data-vm-action="reload">重新整理</button></div>';
      return;
    }

    const records = filteredRecords();
    if (!records.length) {
      if (state.records.length) {
        target.innerHTML = '<div class="vm-state"><strong>找不到錄音</strong><p>請嘗試其他搜尋字詞</p></div>';
      } else {
        target.innerHTML = '<div class="vm-empty-state">' + emptyWaveIcon
          + '<strong>目前沒有錄音</strong><p>新增的錄音會顯示在這裡</p></div>';
      }
      return;
    }

    target.innerHTML = records.map(renderRecord).join("");
  }

  function renderUI() {
    if (!state.root) return;
    if (state.homePointerCleanup) {
      state.homePointerCleanup();
      state.homePointerCleanup = null;
    }
    state.root.innerHTML = '<div class="app-status-spacer"></div>'
      + '<main class="vm-root">'
      + '<header class="vm-header"><h1>所有錄音</h1><span class="vm-count" id="vmCount">' + state.records.length + ' 段</span></header>'
      + '<label class="vm-search" for="vmSearch">' + searchIcon
      + '<input id="vmSearch" type="search" autocomplete="off" placeholder="搜尋錄音" value="' + esc(state.search) + '">'
      + '<button type="button" class="vm-clear-search" data-vm-action="clear-search" aria-label="清除搜尋" hidden>×</button></label>'
      + '<section class="vm-record-list" id="vmRecordList" aria-label="所有錄音"></section>'
      + '</main><button type="button" class="app-homebar" data-vm-home aria-label="返回主畫面"></button>';

    renderList();
    state.root.onclick = handleClick;
    state.root.oninput = handleInput;

    const homeButton = state.root.querySelector("[data-vm-home]");
    if (homeButton) {
      let pointer = null;
      let touch = null;
      let lastActivation = 0;
      const activateHome = (event) => {
        if (event) {
          event.preventDefault();
          event.stopPropagation();
        }
        const now = Date.now();
        if (now - lastActivation < 500) return;
        lastActivation = now;
        const goHome = window.__phoneGoHome;
        if (typeof goHome === "function") goHome();
      };
      const onPointerDown = (event) => {
        if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      };
      const onPointerUp = (event) => {
        if (!pointer || pointer.id !== event.pointerId) return;
        const dx = event.clientX - pointer.x;
        const dy = event.clientY - pointer.y;
        pointer = null;
        const tap = Math.abs(dx) <= 26 && Math.abs(dy) <= 26;
        const swipeUp = dy <= -18 && Math.abs(dx) <= 56;
        if (tap || swipeUp) activateHome(event);
      };
      const onPointerCancel = (event) => {
        if (!pointer || !event || pointer.id === event.pointerId) pointer = null;
      };
      homeButton.addEventListener("pointerdown", onPointerDown, { passive: true });
      window.addEventListener("pointerup", onPointerUp, true);
      window.addEventListener("pointercancel", onPointerCancel, true);
      homeButton.addEventListener("click", activateHome);

      let onTouchStart = null;
      let onTouchEnd = null;
      if (!("PointerEvent" in window)) {
        onTouchStart = (event) => {
          const point = event.changedTouches && event.changedTouches[0];
          if (point) touch = { x: point.clientX, y: point.clientY };
        };
        onTouchEnd = (event) => {
          if (!touch) return;
          const point = event.changedTouches && event.changedTouches[0];
          if (!point) { touch = null; return; }
          const dx = point.clientX - touch.x;
          const dy = point.clientY - touch.y;
          touch = null;
          const tap = Math.abs(dx) <= 26 && Math.abs(dy) <= 26;
          const swipeUp = dy <= -18 && Math.abs(dx) <= 56;
          if (tap || swipeUp) activateHome(event);
        };
        homeButton.addEventListener("touchstart", onTouchStart, { passive: true });
        homeButton.addEventListener("touchend", onTouchEnd, { passive: false });
      }
      state.homePointerCleanup = () => {
        homeButton.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointerup", onPointerUp, true);
        window.removeEventListener("pointercancel", onPointerCancel, true);
        homeButton.removeEventListener("click", activateHome);
        if (onTouchStart) homeButton.removeEventListener("touchstart", onTouchStart);
        if (onTouchEnd) homeButton.removeEventListener("touchend", onTouchEnd);
      };
    }
  }

  async function loadRecords() {
    state.loading = true;
    state.error = "";
    renderList();
    try {
      const response = await fetch("assets/voice-memos/manifest.json?v=3", { cache: "no-store" });
      if (!response.ok) throw new Error("錄音清單讀取失敗");
      const data = await response.json();
      const records = Array.isArray(data.recordings) ? data.recordings : [];
      state.records = records.filter((item) => item && item.id && item.src
        && String(item.src).startsWith("assets/voice-memos/audio/"))
        .map((item) => ({
          id: String(item.id),
          title: String(item.title || "未命名錄音"),
          category: String(item.category || "一般"),
          recordedAt: item.recordedAt || "",
          duration: Math.max(0, Number(item.duration) || 0),
          src: String(item.src)
        }));
      if (state.expandedId && !state.records.some((item) => item.id === state.expandedId)) state.expandedId = "";
      if (state.currentId && !state.records.some((item) => item.id === state.currentId)) {
        audio.pause();
        audio.removeAttribute("src");
        state.currentId = "";
      }
    } catch (error) {
      state.error = error && error.message ? error.message : "目前無法讀取錄音";
      state.records = [];
    }
    state.loading = false;
    renderList();
  }

  function prepareAudio(id) {
    const item = state.records.find((record) => record.id === id);
    if (!item) return null;
    if (state.currentId !== id) {
      audio.pause();
      state.currentId = id;
      audio.src = new URL(item.src, document.baseURI).href;
      audio.load();
    }
    return item;
  }

  async function playRecord(id) {
    const item = prepareAudio(id);
    if (!item) return;
    state.expandedId = id;
    renderList();

    if (!audio.paused) {
      audio.pause();
      updatePlayback();
      return;
    }

    try {
      await audio.play();
    } catch (_) {
      const row = state.root && state.root.querySelector('[data-vm-row="' + CSS.escape(id) + '"] .vm-expanded');
      if (row) {
        const note = document.createElement("p");
        note.className = "vm-playback-error";
        note.textContent = "這段錄音目前無法播放，請稍後再試";
        row.appendChild(note);
      }
    }
    updatePlayback();
  }

  function updatePlayback() {
    if (!state.root) return;
    const item = currentRecord();
    if (!item) return;
    const duration = Math.max(0, Number(audio.duration) || Number(item.duration) || 0);
    const current = state.currentId === item.id ? Math.max(0, Number(audio.currentTime) || 0) : 0;
    const seek = $("#vmSeek");
    if (seek) {
      seek.max = String(Math.max(1, duration));
      seek.value = String(Math.min(current, duration));
    }
    const elapsed = $("#vmElapsed");
    if (elapsed) elapsed.textContent = formatElapsed(current);
    const remaining = $("#vmRemaining");
    if (remaining) remaining.textContent = formatRemaining(duration, current);

    const wave = $("#vmWave");
    if (wave) {
      const passed = duration > 0 ? Math.floor(Math.min(1, current / duration) * wave.children.length) : 0;
      Array.from(wave.children).forEach((bar, index) => bar.classList.toggle("played", index < passed));
    }
    const play = $(".vm-play");
    if (play) {
      play.innerHTML = audio.paused ? playIcon : pauseIcon;
      play.setAttribute("aria-label", audio.paused ? "播放" : "暫停");
    }
  }

  function seekBy(id, offset) {
    const item = prepareAudio(id);
    if (!item) return;
    const apply = () => {
      const duration = Math.max(0, Number(audio.duration) || Number(item.duration) || 0);
      audio.currentTime = Math.max(0, Math.min(duration, (Number(audio.currentTime) || 0) + offset));
      updatePlayback();
    };
    if (audio.readyState >= 1) apply();
    else audio.addEventListener("loadedmetadata", apply, { once: true });
  }

  async function handleClick(event) {
    const playButton = event.target.closest("[data-vm-play]");
    if (playButton) {
      await playRecord(playButton.dataset.vmPlay);
      return;
    }

    const selectButton = event.target.closest("[data-vm-select]");
    if (selectButton) {
      const id = selectButton.dataset.vmSelect;
      if (state.expandedId === id) {
        state.expandedId = "";
      } else {
        if (state.currentId && state.currentId !== id) {
          audio.pause();
          audio.removeAttribute("src");
          state.currentId = "";
        }
        state.expandedId = id;
      }
      renderList();
      return;
    }

    const action = event.target.closest("[data-vm-action]");
    if (!action) return;
    const name = action.dataset.vmAction;

    if (name === "reload") {
      await loadRecords();
    } else if (name === "clear-search") {
      state.search = "";
      const input = $("#vmSearch");
      if (input) input.value = "";
      const clear = $(".vm-clear-search");
      if (clear) clear.hidden = true;
      renderList();
    } else if (name === "toggle-play") {
      const id = state.expandedId || state.currentId;
      if (id) await playRecord(id);
    } else if (name === "back") {
      const id = state.expandedId || state.currentId;
      if (id) seekBy(id, -15);
    } else if (name === "forward") {
      const id = state.expandedId || state.currentId;
      if (id) seekBy(id, 15);
    }
  }

  function handleInput(event) {
    if (event.target.id === "vmSearch") {
      state.search = event.target.value;
      const clear = $(".vm-clear-search");
      if (clear) clear.hidden = !state.search;
      renderList();
      return;
    }
    if (event.target.id === "vmSeek" && state.currentId && Number.isFinite(audio.duration)) {
      audio.currentTime = Number(event.target.value) || 0;
      updatePlayback();
    }
  }

  function render(root) {
    state.root = root;
    state.loading = true;
    state.error = "";
    root.classList.add("voice-memos-window");
    const phoneScreen = document.getElementById("screen");
    if (phoneScreen) phoneScreen.classList.add("voice-memos-active");
    renderUI();
    loadRecords();
  }

  function stop() {
    if (state.homePointerCleanup) {
      state.homePointerCleanup();
      state.homePointerCleanup = null;
    }
    if (!audio.paused) audio.pause();
    const phoneScreen = document.getElementById("screen");
    if (phoneScreen) phoneScreen.classList.remove("voice-memos-active");
    if (state.root) {
      state.root.onclick = null;
      state.root.oninput = null;
      state.root.classList.remove("voice-memos-window");
    }
    state.root = null;
  }

  audio.addEventListener("timeupdate", updatePlayback);
  audio.addEventListener("loadedmetadata", updatePlayback);
  audio.addEventListener("play", updatePlayback);
  audio.addEventListener("pause", updatePlayback);
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    updatePlayback();
  });

  window.VoiceMemoApp = { render: render, stop: stop };
})();