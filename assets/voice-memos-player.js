/* Voice Memos has a single transport. Seeking and changes to a memo never edit its file. */
export const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
const positive = n => Number.isFinite(n) && n > 0;
const AudioGraph = window.AudioContext || window.webkitAudioContext;

// The included recordings have compact 20 ms peak envelopes. New owner-supplied
// files without an envelope are analysed locally, only when opened.
export async function loadEnvelope(memo, index, signal) {
  const data = (await index)?.[memo.id];
  if (signal.aborted) return;
  if (data?.src === memo.src && data.duration === memo.duration && data.peaks) {
    return {peaks: Uint8Array.from(atob(data.peaks), c => c.charCodeAt(0)), skips: data.skips || []};
  }
  if (!window.OfflineAudioContext || memo.duration > 600) return;
  const response = await fetch(memo.src, {signal});
  if (!response.ok || Number(response.headers.get('content-length')) > 16000000) return;
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > 16000000 || signal.aborted) return;
  const ctx = new OfflineAudioContext(1, 1, 16000);
  const sound = await ctx.decodeAudioData(bytes);
  if (signal.aborted) return;
  const block = Math.round(sound.sampleRate / 50);
  const peaks = new Float32Array(Math.ceil(sound.length / block));
  for (let channel = 0; channel < sound.numberOfChannels; channel++) {
    const samples = sound.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) {
      const k = Math.floor(i / block);
      peaks[k] = Math.max(peaks[k], Math.abs(samples[i]));
    }
  }
  let start = 0, max = .02;
  const skips = [];
  for (let i = 0; i <= peaks.length; i++) {
    if (i < peaks.length) max = Math.max(max, peaks[i]);
    if (peaks[i] < .008) continue;
    if (i - start >= 30) skips.push([start / 50 + .12, i / 50 - .14]);
    start = i + 1;
  }
  return {peaks: Uint8Array.from(peaks, n => Math.round(255 * (n / max) ** .65)), skips};
}

export function createPlayer({changed, report, signal}) {
  let memo = null, audio = null, frame = 0, pending = null, drag = null, eq = null;
  let mediaEvents, stalled = false, lastFrame = 0;
  const positions = new Map();
  const time = () => drag?.value ?? pending ?? audio?.currentTime ?? 0;
  const duration = () => positive(audio?.duration) ? audio.duration : memo?.duration || 0;
  const playing = () => !!audio && !audio.paused && !audio.ended && !audio.error;
  const busy = () => playing() && stalled;

  function tick(now) {
    frame = 0;
    if (!playing() || signal.aborted) return;
    if (now - lastFrame > 30) {
      lastFrame = now;
      if (!drag && !audio.seeking && memo.skip && memo.envelope && !stalled) {
        const t = audio.currentTime;
        const gap = memo.envelope.skips.find(([a,b]) => t >= a && t < b - .045);
        if (gap) seek(gap[1]);
      }
      changed();
    }
    frame = requestAnimationFrame(tick);
  }
  function pause() {
    if (drag) drag.resume = false;
    audio?.pause();
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function release() {
    if (memo) positions.set(memo.id, time());
    mediaEvents?.abort();
    pause();
    if (audio) {
      audio.removeAttribute('src');
      audio.load();
    }
    if (eq) eq.ctx.close().catch(() => {});
    audio = memo = pending = drag = eq = null;
    stalled = false;
  }
  signal.addEventListener('abort', release, {once:true});

  function seek(value) {
    if (!audio || !Number.isFinite(value)) return;
    pending = clamp(value, 0, duration());
    if (audio.readyState >= 1 && !audio.error) {
      try {
        audio.currentTime = pending;
        pending = null;
      } catch { /* A later canplay can still apply the pending position. */ }
    }
    changed();
  }

  function select(next) {
    if (next === memo && !audio?.error) return;
    release();
    if (!next) return;
    memo = next;
    pending = positions.get(memo.id) || null;
    audio = new Audio();
    audio.preload = 'metadata';
    audio.playsInline = true;
    mediaEvents = new AbortController();
    const on = (event, fn) => audio.addEventListener(event, fn, {signal:mediaEvents.signal});
    function metadata() {
      if (pending != null) seek(pending);
      audio.playbackRate = memo.rate;
      changed();
    }
    on('loadedmetadata', metadata);
    on('canplay', metadata);
    on('durationchange', changed);
    on('seeked', changed);
    on('timeupdate', () => { if (!frame) changed(); });
    on('play', () => {
      if (!frame) frame = requestAnimationFrame(tick);
      changed();
    });
    on('playing', () => { stalled = false; changed(); });
    on('waiting', () => { stalled = true; changed(); });
    on('pause', changed);
    on('ended', () => { stalled = false; seek(0); });
    on('error', () => {
      stalled = false;
      changed();
      report('無法播放這段錄音，請點播放鍵重試');
    });
    audio.src = memo.src;
    audio.defaultPlaybackRate = audio.playbackRate = memo.rate;
    audio.preservesPitch = true;
    audio.load();
  }

  // Keep the original HTML audio path until Enhance is explicitly requested.
  // A low cut, presence boost and gentle compression work on playback only.
  function equalize() {
    const enhanced = memo.enhance;
    if (!enhanced && !eq) return;
    try {
      if (!eq) {
        const ctx = new AudioGraph();
        const low = ctx.createBiquadFilter(), presence = ctx.createBiquadFilter();
        const compressor = ctx.createDynamicsCompressor();
        low.type = 'highpass'; low.frequency.value = 100; low.Q.value = .7;
        presence.type = 'peaking'; presence.frequency.value = 2800;
        presence.Q.value = .8; presence.gain.value = 2.6;
        compressor.threshold.value = -18; compressor.knee.value = 12;
        compressor.ratio.value = 2.5; compressor.attack.value = .006;
        const wet = ctx.createGain(), dry = ctx.createGain();
        low.connect(presence).connect(compressor).connect(wet).connect(ctx.destination);
        dry.connect(ctx.destination);
        const source = ctx.createMediaElementSource(audio);
        source.connect(dry);
        source.connect(low);
        eq = {ctx, wet, dry};
      }
      eq.wet.gain.value = enhanced ? 1 : 0;
      eq.dry.gain.value = enhanced ? 0 : 1;
      if (eq.ctx.state !== 'running') eq.ctx.resume().catch(() => {
        if (!signal.aborted) report('請再點一下播放鍵以啟用聲音');
      });
    } catch {
      memo.enhance = false;
      report('此裝置無法增強錄音，將播放原音');
    }
  }
  function settings() {
    if (!audio) return;
    audio.defaultPlaybackRate = audio.playbackRate = memo.rate;
    equalize();
  }
  function play() {
    if (!memo) return;
    if (audio.error) select(memo);
    if (audio.ended || (duration() && time() >= duration())) seek(0);
    settings();
    const target = audio;
    target.play().catch(err => {
      if (audio !== target || err.name === 'AbortError') return;
      report('無法播放這段錄音，請點播放鍵重試');
      changed();
    });
  }
  function scrub(value) {
    if (!drag) {
      const resume = playing();
      pause();
      drag = {resume, value:time()};
    }
    drag.value = clamp(value, 0, duration());
    changed();
  }
  function endScrub() {
    if (!drag) return;
    const {resume, value} = drag;
    drag = null;
    seek(value);
    if (resume && value < duration()) play();
  }
  return {select, pause, time, duration, playing, busy, seek, scrub, endScrub, settings,
    toggle: () => playing() ? pause() : play(),
    canEnhance: !!AudioGraph?.prototype.createMediaElementSource};
}
