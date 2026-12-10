(function () {
  "use strict";

  const state = {
    root: null,
    records: [],
    loading: true,
    error: "",
    search: "",
    category: "全部",
    selectedId: "",
    currentId: "",
    speed: 1
  };

  const audio = new Audio();
  audio.preload = "metadata";

  const $ = (selector) => state.root && state.root.querySelector(selector);
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  const formatTime = (value) => {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  };

  const formatDate = (value) => {
    const date = new Date(value || Date.now());
    if (!Number.isFinite(date.getTime())) return "日期未設定";
    return new Intl.DateTimeFormat("zh-TW", {
      year: "numeric", month: "numeric", day: "numeric"
    }).format(date);
  };

  const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.8c0-.8.9-1.3 1.6-.8l9.1 6.1a1.1 1.1 0 0 1 0 1.8l-9.1 6.1c-.7.5-1.6 0-1.6-.8V5.8Z" fill="currentColor"/></svg>';
  const pauseIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5c0-.8.6-1.3 1.3-1.3h1.4c.8 0 1.3.5 1.3 1.3v13c0 .8-.5 1.3-1.3 1.3H8.3c-.7 0-1.3-.5-1.3-1.3v-13Zm8 0c0-.8.6-1.3 1.3-1.3h1.4c.8 0 1.3.5 1.3 1.3v13c0 .8-.5 1.3-1.3 1.3h-1.4c-.7 0-1.3-.5-1.3-1.3v-13Z" fill="currentColor"/></svg>';

  function waveform(seedValue, playing) {
    let seed = 0;
    const seedText = String(seedValue || "memo");
    for (let i = 0; i < seedText.length; i++) seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
    let bars = "";
    for (let i = 0; i < 44; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      bars += '<i style="height:' + (7 + seed % 25) + 'px"></i>';
    }
    return '<span class="vm-wave' + (playing ? " is-playing" : "") + '">' + bars + "</span>";
  }

  function currentRecord() {
    return state.records.find((item) => item.id === state.currentId)
      || state.records.find((item) => item.id === state.selectedId)
      || null;
  }

  function filteredRecords() {
    const query = state.search.trim().toLocaleLowerCase();
    return state.records.filter((item) => {
      const category = String(item.category || "一般");
      const matchesCategory = state.category === "全部" || category === state.category;
      const haystack = (String(item.title || "") + " " + category + " " + formatDate(item.recordedAt)).toLocaleLowerCase();
      return matchesCategory && (!query || haystack.includes(query));
    });
  }

  function renderCategories() {
    const target = $("#vmCategories");
    if (!target) return;
    const categories = ["全部"].concat(Array.from(new Set(state.records.map((item) => String(item.category || "一般")))).sort());
    target.innerHTML = categories.map((category) =>
      '<button type="button" class="vm-category' + (state.category === category ? " active" : "")
      + '" data-vm-category="' + esc(category) + '">' + esc(category) + "</button>"
    ).join("");
  }

  function renderList() {
    const target = $("#vmRecordList");
    if (!target) return;

    if (state.loading) {
      target.innerHTML = '<div class="vm-empty"><span class="vm-empty-symbol">◌</span><strong>正在載入錄音</strong><p>請稍等一下</p></div>';
      return;
    }

    if (state.error && !state.records.length) {
      target.innerHTML = '<div class="vm-empty"><span class="vm-empty-symbol">!</span><strong>暫時無法載入錄音</strong><p>'
        + esc(state.error) + '</p><button type="button" class="vm-text-button" data-vm-action="reload">重新整理</button></div>';
      return;
    }

    const records = filteredRecords();
    if (!records.length) {
      target.innerHTML = '<div class="vm-empty"><span class="vm-empty-symbol">♫</span><strong>'
        + (state.records.length ? "找不到符合的錄音" : "目前還沒有錄音")
        + '</strong><p>' + (state.records.length ? "試試其他搜尋字詞或分類" : "之後新增的語音會收藏在這裡")
        + "</p></div>";
      return;
    }

    target.innerHTML = records.map((item) => {
      const active = state.currentId === item.id;
      const playing = active && !audio.paused;
      const selected = state.selectedId === item.id;
      return '<article class="vm-record' + (selected ? " is-selected" : "") + '" data-vm-row="' + esc(item.id) + '">'
        + '<button type="button" class="vm-record-play" data-vm-play="' + esc(item.id) + '" aria-label="' + (playing ? "暫停" : "播放") + '">'
        + (playing ? pauseIcon : playIcon) + "</button>"
        + '<button type="button" class="vm-record-main" data-vm-select="' + esc(item.id) + '">'
        + '<span class="vm-record-title">' + esc(item.title || "未命名錄音") + "</span>"
        + '<span class="vm-record-meta">' + esc(formatDate(item.recordedAt)) + " <b>·</b> "
        + esc(item.category || "一般") + " <b>·</b> " + esc(formatTime(item.duration)) + "</span>"
        + waveform(item.id, playing)
        + "</button><span class=\"vm-record-duration\">" + esc(formatTime(item.duration)) + "</span></article>";
    }).join("");
  }

  function renderPlayer() {
    const target = $("#vmPlayer");
    if (!target) return;
    const item = currentRecord();
    if (!item) {
      target.innerHTML = "";
      target.hidden = true;
      return;
    }

    target.hidden = false;
    const duration = Math.max(0, Number(audio.duration) || Number(item.duration) || 0);
    const current = state.currentId === item.id ? Math.max(0, audio.currentTime || 0) : 0;
    const playing = state.currentId === item.id && !audio.paused;

    target.innerHTML = '<div class="vm-player-top"><div><span class="vm-player-eyebrow">NOW PLAYING</span><strong>'
      + esc(item.title || "未命名錄音") + "</strong><small>" + esc(formatDate(item.recordedAt))
      + '</small></div><button type="button" class="vm-player-close" data-vm-action="close-player" aria-label="收起播放器">⌄</button></div>'
      + '<div class="vm-player-wave">' + waveform(item.id, playing) + "</div>"
      + '<div class="vm-progress-wrap"><input id="vmSeek" type="range" min="0" max="' + Math.max(1, duration)
      + '" step="0.1" value="' + Math.min(current, duration) + '" aria-label="播放進度"><div class="vm-time-row"><span id="vmCurrentTime">'
      + formatTime(current) + '</span><span id="vmDuration">' + formatTime(duration) + "</span></div></div>"
      + '<div class="vm-player-controls"><button type="button" data-vm-action="back" aria-label="倒退十五秒"><span class="vm-skip">15</span><small>↶</small></button>'
      + '<button type="button" class="vm-main-play" data-vm-action="toggle-play" aria-label="' + (playing ? "暫停" : "播放") + '">'
      + (playing ? pauseIcon : playIcon) + '</button><button type="button" data-vm-action="forward" aria-label="快轉十五秒"><span class="vm-skip">15</span><small>↷</small></button>'
      + '<button type="button" class="vm-speed" data-vm-action="speed">' + state.speed.toFixed(2).replace(/0+$/, "").replace(/\.$/, "") + "×</button></div>";
  }

  function render() {
    if (!state.root) return;
    const categories = ["全部"].concat(Array.from(new Set(state.records.map((record) => String(record.category || "一般")))).sort());

    state.root.innerHTML = '<div class="app-status-spacer"></div><main class="vm-root">'
      + '<header class="vm-header"><div class="vm-header-top"><span class="vm-eyebrow">VOICE MEMOS</span></div>'
      + '<h1>語音備忘錄</h1><p>把想留下的聲音，好好收藏起來</p></header>'
      + '<label class="vm-search"><span>⌕</span><input id="vmSearch" type="search" placeholder="搜尋錄音" value="' + esc(state.search)
      + '"><kbd>⌕</kbd></label><div class="vm-section-heading"><strong>所有錄音</strong><span>' + state.records.length
      + " 段</span></div><div class=\"vm-categories\" id=\"vmCategories\">"
      + categories.map((category) => '<button type="button" class="vm-category' + (state.category === category ? " active" : "")
        + '" data-vm-category="' + esc(category) + '">' + esc(category) + "</button>").join("")
      + '</div><section class="vm-record-list" id="vmRecordList"></section>'
      + '<p class="vm-privacy-note"><span>●</span> 僅供播放 · 語音由管理者提供</p>'
      + '<section class="vm-player-panel" id="vmPlayer" hidden></section></main><div class="app-homebar"></div>';

    renderList();
    renderCategories();
    renderPlayer();
    state.root.onclick = handleClick;
    state.root.oninput = handleInput;
  }

  async function loadRecords() {
    state.loading = true;
    state.error = "";
    renderList();
    try {
      const response = await fetch("assets/voice-memos/manifest.json?v=1", { cache: "no-store" });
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
      if (state.selectedId && !state.records.some((item) => item.id === state.selectedId)) state.selectedId = "";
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
    render();
  }

  async function playRecord(id) {
    const item = state.records.find((record) => record.id === id);
    if (!item) return;
    state.selectedId = id;

    if (state.currentId === id && !audio.paused) {
      audio.pause();
      updatePlayback();
      return;
    }

    if (state.currentId !== id) {
      audio.pause();
      state.currentId = id;
      audio.src = new URL(item.src, document.baseURI).href;
      audio.load();
    }

    renderPlayer();
    try {
      await audio.play();
    } catch (_) {
      const target = $("#vmPlayer");
      if (target) {
        const note = document.createElement("p");
        note.className = "vm-playback-error";
        note.textContent = "這段錄音目前無法播放，請稍後再試";
        target.appendChild(note);
      }
    }
    updatePlayback();
    renderList();
  }

  function updatePlayback() {
    if (!state.root) return;
    const item = currentRecord();
    if (!item) return;
    const duration = Math.max(0, Number(audio.duration) || Number(item.duration) || 0);
    const current = state.currentId === item.id ? Math.max(0, audio.currentTime || 0) : 0;
    const seek = $("#vmSeek");
    if (seek) {
      seek.max = String(Math.max(1, duration));
      seek.value = String(Math.min(current, duration));
    }
    const elapsed = $("#vmCurrentTime");
    if (elapsed) elapsed.textContent = formatTime(current);
    const total = $("#vmDuration");
    if (total) total.textContent = formatTime(duration);

    const rows = Array.from(state.root.querySelectorAll("[data-vm-row]"));
    const row = rows.find((element) => element.dataset.vmRow === item.id);
    if (row) {
      const button = row.querySelector(".vm-record-play");
      if (button) button.innerHTML = audio.paused ? playIcon : pauseIcon;
      const wave = row.querySelector(".vm-wave");
      if (wave) wave.classList.toggle("is-playing", !audio.paused);
    }
    const wave = $("#vmPlayer .vm-wave");
    if (wave) wave.classList.toggle("is-playing", !audio.paused);
    const main = $("#vmPlayer .vm-main-play");
    if (main) {
      main.innerHTML = audio.paused ? playIcon : pauseIcon;
      main.setAttribute("aria-label", audio.paused ? "播放" : "暫停");
    }
  }

  async function handleClick(event) {
    const play = event.target.closest("[data-vm-play]");
    if (play) {
      event.preventDefault();
      await playRecord(play.dataset.vmPlay);
      return;
    }

    const select = event.target.closest("[data-vm-select]");
    if (select) {
      state.selectedId = select.dataset.vmSelect;
      renderPlayer();
      return;
    }

    const category = event.target.closest("[data-vm-category]");
    if (category) {
      state.category = category.dataset.vmCategory;
      renderCategories();
      renderList();
      return;
    }

    const action = event.target.closest("[data-vm-action]");
    if (!action) return;
    const name = action.dataset.vmAction;

    if (name === "reload") {
      await loadRecords();
    } else if (name === "close-player") {
      state.selectedId = "";
      if (state.currentId && audio.paused) {
        state.currentId = "";
        audio.removeAttribute("src");
      }
      renderPlayer();
    } else if (name === "toggle-play") {
      if (state.currentId) await playRecord(state.currentId);
      else if (state.selectedId) await playRecord(state.selectedId);
    } else if (name === "back") {
      audio.currentTime = Math.max(0, (audio.currentTime || 0) - 15);
      updatePlayback();
    } else if (name === "forward") {
      audio.currentTime = Math.min(audio.duration || 0, (audio.currentTime || 0) + 15);
      updatePlayback();
    } else if (name === "speed") {
      const speeds = [0.75, 1, 1.25, 1.5, 2];
      const index = speeds.indexOf(state.speed);
      state.speed = speeds[(index + 1) % speeds.length];
      audio.playbackRate = state.speed;
      renderPlayer();
      updatePlayback();
    }
  }

  function handleInput(event) {
    if (event.target.id === "vmSearch") {
      state.search = event.target.value;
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
    render();
    loadRecords();
  }

  function stop() {
    if (!audio.paused) audio.pause();
  }

  audio.addEventListener("timeupdate", updatePlayback);
  audio.addEventListener("loadedmetadata", updatePlayback);
  audio.addEventListener("play", updatePlayback);
  audio.addEventListener("pause", updatePlayback);
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    updatePlayback();
    renderList();
    renderPlayer();
  });

  window.VoiceMemoApp = { render: render, stop: stop };
})();