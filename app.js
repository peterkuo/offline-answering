'use strict';

const el = id => document.getElementById(id);
const PREFS_KEY = 'offline-answering.prefs';
const PREFS_VERSION = 1;
const MAX_DIGITS = 16;

const shell = document.querySelector('.shell');
const language = el('language');
const dialog = document.querySelector('dialog');
const reelLeft = el('reelLeft');
const reelRight = el('reelRight');
const waveformCanvas = el('waveformCanvas');
const waveformCtx = waveformCanvas.getContext('2d');
const dialDisplay = el('dialDisplay');
const elapsedDisplay = el('elapsedDisplay');
const backspaceBtn = el('backspaceBtn');
const statusText = el('statusText');
const modeTypeBtn = el('modeType');
const modeMicBtn = el('modeMic');
const idlePanel = el('idlePanel');
const activePanel = el('activePanel');
const hungupPanel = el('hungupPanel');
const tapeWrap = el('tapeWrap');
const micWrap = el('micWrap');
const micResumeBtn = el('micResumeBtn');
const callBtn = el('callBtn');
const hangupBtn = el('hangupBtn');
const resetBtn = el('resetBtn');
const shareBtn = el('shareBtn');
const shareUrlBox = el('shareUrlBox');
const soundToggle = el('soundToggle');
const soundState = el('soundState');
const toastEl = el('toast');
const errorBanner = el('errorBanner');
const errorRecover = el('errorRecover');
const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

let tapeInput = el('tapeInput');
let appState = 'idle'; // 'idle' | 'connecting' | 'connected' | 'hungup'
let activeMode = 'typing'; // 'typing' | 'mic'
let dialedNumber = '';
let statusOverride = '';
let statusSticky = false;
let micPaused = false;
let callStartedAt = 0;
let connectTimer = null;
let beepTimer = null;
let toastTimer = null;
let audioCloseTimer = null;
let elapsedTimer = null;
let rafId = 0;
let reelAngle = 0;
let lastFrameTs = 0;
let typingBoostUntil = 0;

let audioCtx = null;
let micStream = null;
let micSource = null;
let analyser = null;
let waveData = null;
let waveCssWidth = 320;
let waveCssHeight = 88;
let smoothedWaveGain = 3.2;

function readPrefs() {
  const fallback = { schemaVersion: PREFS_VERSION, lang: null, sound: true };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    return {
      schemaVersion: PREFS_VERSION,
      lang: matchLanguage(parsed.lang) || null,
      sound: parsed.sound !== false
    };
  } catch {
    return fallback;
  }
}

function writePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      schemaVersion: PREFS_VERSION,
      lang: choice || null,
      sound: soundEnabled
    }));
  } catch {}
}

const initialPrefs = readPrefs();
let choice = matchLanguage(new URLSearchParams(location.search).get('lang')) || initialPrefs.lang;
let soundEnabled = initialPrefs.sound;

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function dict() {
  return messages[currentLang()] || messages.en;
}

function renderRichText(node, text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  const frag = document.createDocumentFragment();
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      frag.append(strong);
    } else if (part) {
      frag.append(document.createTextNode(part));
    }
  }
  node.replaceChildren(frag);
}

function formatElapsed(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return String(mins).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
}

function showToast(text) {
  clearTimeout(toastTimer);
  toastEl.textContent = text;
  toastEl.hidden = false;
  if (typeof toastEl.showPopover === 'function') {
    try { toastEl.showPopover(); } catch {}
  }
  toastTimer = setTimeout(() => {
    if (typeof toastEl.hidePopover === 'function') {
      try { toastEl.hidePopover(); } catch {}
    }
    toastEl.hidden = true;
    toastEl.textContent = '';
  }, 1800);
}

function showErrorEscape() {
  if (errorBanner) errorBanner.hidden = false;
}

window.addEventListener('error', showErrorEscape);
window.addEventListener('unhandledrejection', showErrorEscape);
errorRecover.onclick = () => {
  try { localStorage.removeItem(PREFS_KEY); } catch {}
  clearCallTimers();
  stopAnimationLoop();
  stopMicStream();
  choice = null;
  soundEnabled = true;
  dialedNumber = '';
  statusOverride = '';
  statusSticky = false;
  micPaused = false;
  replaceTapeInputClean();
  appState = 'idle';
  errorBanner.hidden = true;
  translate();
};

// Web Audio synthesizer — created lazily on user gesture, zero silent keep-alive audio.
const DTMF = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477]
};

function getAudioContext() {
  clearTimeout(audioCloseTimer);
  audioCloseTimer = null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    try { audioCtx.resume().catch(() => {}); } catch {}
  }
  return audioCtx;
}

function closeAudioLater(delayMs = 260) {
  clearTimeout(audioCloseTimer);
  if (micStream) return;
  audioCloseTimer = setTimeout(() => {
    if (!audioCtx || micStream) return;
    const ctx = audioCtx;
    audioCtx = null;
    try { ctx.close().catch(() => {}); } catch {}
  }, delayMs);
}

function playTone(freqs, durationSec, gainPeak, startOffset = 0, type = 'sine') {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
  master.gain.setValueAtTime(gainPeak, Math.max(now + 0.01, now + durationSec - 0.02));
  master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  master.connect(ctx.destination);

  for (const freq of freqs) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.connect(master);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }
}

function playDtmf(digit) {
  const pair = DTMF[digit];
  if (!pair) return;
  playTone(pair, 0.095, 0.045, 0, 'sine');
}

function playSoftClick() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const len = Math.floor(ctx.sampleRate * 0.025);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.09;
    noiseSource.connect(filter).connect(gain).connect(ctx.destination);
    noiseSource.start();
  } catch {}
}

function playRing() {
  if (!soundEnabled) return;
  playTone([440, 480], 0.52, 0.032, 0, 'sine');
}

function playBeep() {
  if (!soundEnabled) return;
  playTone([880], 0.42, 0.055, 0, 'sine');
}

function playHangupClack() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Crisp high mechanical latch snap
    const len = Math.floor(ctx.sampleRate * 0.065);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const snap1 = Math.exp(-t / 0.0055);
      const snap2 = t > 0.026 ? 0.72 * Math.exp(-(t - 0.026) / 0.007) : 0;
      data[i] = (Math.random() * 2 - 1) * (snap1 + snap2);
    }
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2350, now);
    bp.Q.value = 1.4;
    const gNoise = ctx.createGain();
    gNoise.gain.setValueAtTime(0.24, now);
    noiseSource.connect(bp).connect(gNoise).connect(ctx.destination);
    noiseSource.start(now);

    // Subtle low cassette-body thud
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, now);
    body.frequency.exponentialRampToValueAtTime(72, now + 0.06);
    const gBody = ctx.createGain();
    gBody.gain.setValueAtTime(0.11, now);
    gBody.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    body.connect(gBody).connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.08);
  } catch {}
}

function stopMicStream() {
  if (micSource) {
    try { micSource.disconnect(); } catch {}
    micSource = null;
  }
  if (analyser) {
    try { analyser.disconnect(); } catch {}
    analyser = null;
  }
  if (micStream) {
    for (const track of micStream.getTracks()) {
      try { track.stop(); } catch {}
    }
    micStream = null;
  }
  waveData = null;
  clearCanvas();
}

function syncWaveformCanvasSize() {
  const rect = waveformCanvas.getBoundingClientRect();
  const cssW = Math.max(1, Math.round(rect.width || waveformCanvas.clientWidth || 320));
  const cssH = Math.max(1, Math.round(rect.height || waveformCanvas.clientHeight || 88));
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const pixelW = Math.max(1, Math.round(cssW * dpr));
  const pixelH = Math.max(1, Math.round(cssH * dpr));
  if (waveformCanvas.width !== pixelW || waveformCanvas.height !== pixelH) {
    waveformCanvas.width = pixelW;
    waveformCanvas.height = pixelH;
  }
  waveCssWidth = cssW;
  waveCssHeight = cssH;
  waveformCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function clearCanvas() {
  waveformCtx.clearRect(0, 0, waveCssWidth, waveCssHeight);
}

function drawIdleLine() {
  syncWaveformCanvasSize();
  clearCanvas();
  const w = waveCssWidth;
  const h = waveCssHeight;
  waveformCtx.strokeStyle = 'rgba(212, 154, 96, 0.35)';
  waveformCtx.lineWidth = 1.5;
  waveformCtx.beginPath();
  waveformCtx.moveTo(0, h / 2);
  waveformCtx.lineTo(w, h / 2);
  waveformCtx.stroke();
}

function setReelRotation(deg) {
  reelLeft.setAttribute('transform', `translate(96 58) rotate(${deg.toFixed(2)})`);
  reelRight.setAttribute('transform', `translate(224 58) rotate(${deg.toFixed(2)})`);
}

function stopAnimationLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  lastFrameTs = 0;
}

function shouldRunAnimation() {
  if (document.hidden) return false;
  if (appState !== 'connected' && appState !== 'connecting') return false;
  return true;
}

function stepAnimation() {
  rafId = 0;
  if (!shouldRunAnimation()) return;

  const now = performance.now();
  const dt = lastFrameTs ? Math.min(0.08, (now - lastFrameTs) / 1000) : 0.016;
  lastFrameTs = now;

  const allowSpin = !reducedMotion.matches;
  if (allowSpin) {
    if (appState === 'connecting') {
      reelAngle = (reelAngle + dt * 22) % 360;
      setReelRotation(reelAngle);
    } else if (activeMode === 'typing') {
      const remaining = typingBoostUntil - now;
      if (remaining > 0) {
        const ease = Math.min(1, remaining / 450);
        reelAngle = (reelAngle + dt * 42 * ease) % 360;
        setReelRotation(reelAngle);
      }
    } else if (activeMode === 'mic' && micStream && !micPaused) {
      reelAngle = (reelAngle + dt * 32) % 360;
      setReelRotation(reelAngle);
    }
  }

  if (appState === 'connected' && activeMode === 'mic') {
    waveformCanvas.hidden = false;
    if (analyser && waveData && micStream && !micPaused) {
      syncWaveformCanvasSize();
      analyser.getByteTimeDomainData(waveData);
      const w = waveCssWidth;
      const h = waveCssHeight;
      let peak = 0;
      for (let i = 0; i < waveData.length; i++) {
        const amp = Math.abs((waveData[i] - 128) / 128);
        if (amp > peak) peak = amp;
      }
      // Dynamic soft gain lifts quiet midnight whispers without clipping loud speech.
      const targetGain = peak > 0.005 ? Math.min(8, Math.max(2.6, 0.45 / peak)) : 2.6;
      smoothedWaveGain = smoothedWaveGain * 0.8 + targetGain * 0.2;
      clearCanvas();
      waveformCtx.strokeStyle = 'rgba(212, 154, 96, 0.94)';
      waveformCtx.lineWidth = 1.85;
      waveformCtx.lineJoin = 'round';
      waveformCtx.lineCap = 'round';
      waveformCtx.beginPath();
      const slice = w / (waveData.length - 1);
      for (let i = 0; i < waveData.length; i++) {
        const raw = (waveData[i] - 128) / 128;
        const shaped = Math.tanh(raw * smoothedWaveGain);
        const y = h / 2 + shaped * (h * 0.42);
        const x = i * slice;
        if (i === 0) waveformCtx.moveTo(x, y);
        else waveformCtx.lineTo(x, y);
      }
      waveformCtx.stroke();
    } else {
      drawIdleLine();
    }
  } else {
    waveformCanvas.hidden = true;
  }

  const stillTyping = appState === 'connected' && activeMode === 'typing' && typingBoostUntil > now;
  const stillMic = appState === 'connected' && activeMode === 'mic' && micStream && !micPaused;
  if (appState === 'connecting' || stillTyping || stillMic) {
    rafId = requestAnimationFrame(stepAnimation);
  }
}

function kickAnimation() {
  if (!rafId && shouldRunAnimation()) {
    lastFrameTs = 0;
    rafId = requestAnimationFrame(stepAnimation);
  }
}

async function startMicWaveform() {
  const t = dict();
  if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    switchMode('typing', t.micInsecure);
    return false;
  }
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    switchMode('typing', t.micUnavailable);
    return false;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    });
    if (appState === 'hungup' || appState === 'idle' || activeMode !== 'mic') {
      for (const track of stream.getTracks()) track.stop();
      return false;
    }
    micStream = stream;
    const ctx = getAudioContext();
    if (!ctx) {
      stopMicStream();
      switchMode('typing', t.micUnavailable);
      return false;
    }
    micSource = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    waveData = new Uint8Array(analyser.fftSize);
    micSource.connect(analyser);
    // Intentionally NOT connected to ctx.destination or any recording API.
    micPaused = false;
    statusOverride = '';
    updateUI();
    kickAnimation();
    return true;
  } catch (err) {
    const name = err?.name || '';
    const msg = (name === 'NotAllowedError' || name === 'PermissionDeniedError')
      ? t.micDenied : t.micUnavailable;
    switchMode('typing', msg);
    return false;
  }
}

function clearCallTimers() {
  clearTimeout(connectTimer);
  clearTimeout(beepTimer);
  clearInterval(elapsedTimer);
  connectTimer = null;
  beepTimer = null;
  elapsedTimer = null;
}

function replaceTapeInputClean() {
  // Replacing the textarea node clears browser undo history so Ctrl+Z cannot restore erased words.
  const fresh = tapeInput.cloneNode(false);
  fresh.value = '';
  fresh.placeholder = dict().tapePlaceholder;
  tapeInput.value = '';
  tapeInput.replaceWith(fresh);
  tapeInput = fresh;
  tapeInput.addEventListener('input', handleTapeInput);
}

function handleTapeInput() {
  if (appState !== 'connected' || activeMode !== 'typing') return;
  if (statusSticky) {
    statusSticky = false;
    statusOverride = '';
    updateUI();
  }
  typingBoostUntil = performance.now() + 1300;
  kickAnimation();
}

function updateReadout() {
  const t = dict();
  if (appState === 'idle') {
    dialDisplay.hidden = false;
    dialDisplay.textContent = dialedNumber || t.dialPlaceholder;
    dialDisplay.classList.toggle('is-empty', !dialedNumber);
    elapsedDisplay.hidden = true;
    backspaceBtn.hidden = false;
    backspaceBtn.disabled = dialedNumber.length === 0;
  } else if (appState === 'connecting' || appState === 'connected') {
    dialDisplay.hidden = false;
    dialDisplay.textContent = dialedNumber || t.dialPlaceholder;
    dialDisplay.classList.toggle('is-empty', !dialedNumber);
    elapsedDisplay.hidden = false;
    elapsedDisplay.textContent = appState === 'connected' ? formatElapsed(Date.now() - callStartedAt) : '00:00';
    backspaceBtn.hidden = true;
  } else {
    dialDisplay.hidden = false;
    dialDisplay.textContent = t.dialPlaceholder;
    dialDisplay.classList.add('is-empty');
    elapsedDisplay.hidden = true;
    backspaceBtn.hidden = true;
  }
}

function updateUI() {
  const t = dict();
  shell.dataset.state = appState;

  idlePanel.hidden = appState !== 'idle';
  activePanel.hidden = appState !== 'connecting' && appState !== 'connected';
  hungupPanel.hidden = appState !== 'hungup';

  modeTypeBtn.setAttribute('aria-checked', String(activeMode === 'typing'));
  modeMicBtn.setAttribute('aria-checked', String(activeMode === 'mic'));
  modeTypeBtn.disabled = appState !== 'idle';
  modeMicBtn.disabled = appState !== 'idle';

  tapeWrap.hidden = activeMode !== 'typing';
  micWrap.hidden = activeMode !== 'mic';
  micResumeBtn.hidden = !(appState === 'connected' && activeMode === 'mic' && micPaused);
  waveformCanvas.hidden = !(appState === 'connected' && activeMode === 'mic');

  if (appState === 'idle') {
    statusText.textContent = statusOverride || t.statusReady;
  } else if (appState === 'connecting') {
    statusText.textContent = statusOverride || t.statusConnecting;
  } else if (appState === 'connected') {
    if (statusOverride) statusText.textContent = statusOverride;
    else if (activeMode === 'mic') statusText.textContent = micPaused ? t.statusMicPaused : t.statusMic;
    else statusText.textContent = t.statusTyping;
  } else {
    statusText.textContent = t.statusHungup;
  }

  soundToggle.setAttribute('aria-pressed', String(soundEnabled));
  soundState.textContent = soundEnabled ? t.soundOn : t.soundOff;

  updateReadout();
}

function switchMode(mode, noteOverride = '') {
  if (mode !== 'typing' && mode !== 'mic') return;
  const changed = activeMode !== mode;
  activeMode = mode;
  statusOverride = noteOverride;
  statusSticky = Boolean(noteOverride);

  if (mode === 'typing') {
    stopMicStream();
    micPaused = false;
    closeAudioLater(100);
    waveformCanvas.hidden = true;
    if (appState === 'connected') {
      tapeInput.focus({ preventScroll: true });
    }
  } else if (appState === 'connected' && (changed || !micStream)) {
    startMicWaveform();
  }

  updateUI();
  if (appState === 'connected' && mode === 'mic' && !micStream) {
    drawIdleLine();
  }
}

function dialDigit(digit) {
  if (appState !== 'idle') return;
  if (dialedNumber.length >= MAX_DIGITS) return;
  dialedNumber += digit;
  statusOverride = '';
  playDtmf(digit);
  updateReadout();
}

function deleteDigit() {
  if (appState !== 'idle' || !dialedNumber) return;
  dialedNumber = dialedNumber.slice(0, -1);
  playSoftClick();
  updateReadout();
}

async function startCall() {
  if (appState !== 'idle') return;
  statusOverride = '';
  statusSticky = false;
  appState = 'connecting';
  micPaused = false;
  updateUI();
  kickAnimation();

  if (activeMode === 'mic') {
    await startMicWaveform();
    if (appState !== 'connecting') return;
  }

  playRing();

  beepTimer = setTimeout(() => {
    if (appState !== 'connecting') return;
    playBeep();
    if (!statusSticky) {
      statusOverride = dict().statusBeep;
      updateUI();
    }
  }, 880);

  connectTimer = setTimeout(() => {
    if (appState !== 'connecting') return;
    appState = 'connected';
    if (!statusSticky) statusOverride = '';
    callStartedAt = Date.now();
    elapsedTimer = setInterval(() => {
      if (appState === 'connected') elapsedDisplay.textContent = formatElapsed(Date.now() - callStartedAt);
    }, 500);
    updateUI();
    if (activeMode === 'typing') {
      closeAudioLater(600);
      tapeInput.focus({ preventScroll: true });
    } else {
      kickAnimation();
    }
  }, 1320);
}

function hangUp() {
  if (appState !== 'connecting' && appState !== 'connected') return;
  clearCallTimers();
  stopAnimationLoop();
  stopMicStream();

  // Instant thorough memory and DOM erasure.
  dialedNumber = '';
  statusOverride = '';
  statusSticky = false;
  micPaused = false;
  callStartedAt = 0;
  typingBoostUntil = 0;
  replaceTapeInputClean();
  if (document.activeElement && document.activeElement !== document.body) {
    try { document.activeElement.blur(); } catch {}
  }

  appState = 'hungup';
  updateUI();
  playHangupClack();
  closeAudioLater(240);
  resetBtn.focus({ preventScroll: true });
}

function backToStandby() {
  if (appState !== 'hungup') return;
  stopAnimationLoop();
  dialedNumber = '';
  statusOverride = '';
  reelAngle = 0;
  setReelRotation(0);
  appState = 'idle';
  updateUI();
}

function shareUrl() {
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    return location.origin + location.pathname;
  }
  return 'https://peterkuo.github.io/offline-answering/';
}

async function handleShare() {
  const t = dict();
  const url = shareUrl();
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: t.appName, url });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(url);
      shareUrlBox.hidden = true;
      showToast(t.shareCopied);
      return;
    }
  } catch {}
  shareUrlBox.value = url;
  shareUrlBox.hidden = false;
  shareUrlBox.focus();
  shareUrlBox.select();
  showToast(t.shareFallback);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appName;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';

  el('language').setAttribute('aria-label', t.language);
  el('help').setAttribute('aria-label', t.help);
  el('close').setAttribute('aria-label', t.close);
  dialDisplay.setAttribute('aria-label', t.dialAria);
  backspaceBtn.setAttribute('aria-label', t.backspaceAria);
  shareUrlBox.setAttribute('aria-label', t.shareUrlAria);
  document.querySelector('.machine')?.setAttribute('aria-label', t.machineAria);
  document.querySelector('.keypad')?.setAttribute('aria-label', t.keypadAria);
  document.querySelector('.mode-switch')?.setAttribute('aria-label', t.modeGroupAria);
  tapeInput.placeholder = t.tapePlaceholder;

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    const val = t[key];
    if (!val) continue;
    if (key.startsWith('help') && key !== 'help') renderRichText(node, val);
    else node.textContent = val;
  }

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'offline-answering', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  updateUI();
}

// Wire controls
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

language.onchange = () => {
  choice = matchLanguage(language.value) || null;
  writePrefs();
  if (location.protocol !== 'file:') {
    try {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    } catch {}
  }
  translate();
};

el('help').onclick = () => {
  shareUrlBox.hidden = true;
  dialog.showModal();
};
el('close').onclick = () => dialog.close();
shareBtn.onclick = handleShare;

soundToggle.onclick = () => {
  soundEnabled = !soundEnabled;
  writePrefs();
  updateUI();
  if (soundEnabled) playSoftClick();
};

modeTypeBtn.onclick = () => switchMode('typing');
modeMicBtn.onclick = () => switchMode('mic');
micResumeBtn.onclick = () => {
  if (appState === 'connected' && activeMode === 'mic') startMicWaveform();
};
backspaceBtn.onclick = deleteDigit;
callBtn.onclick = startCall;
hangupBtn.onclick = hangUp;
resetBtn.onclick = backToStandby;
tapeInput.addEventListener('input', handleTapeInput);

for (const btn of document.querySelectorAll('.dial-key')) {
  btn.addEventListener('click', () => dialDigit(btn.dataset.digit));
}

document.addEventListener('keydown', event => {
  if (dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
  const tag = event.target?.tagName;
  if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
  if (appState === 'idle') {
    if (Object.hasOwn(DTMF, event.key)) {
      event.preventDefault();
      dialDigit(event.key);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      deleteDigit();
    } else if (event.key === 'Enter' && (tag !== 'BUTTON' || event.target.classList.contains('dial-key') || event.target === backspaceBtn)) {
      event.preventDefault();
      startCall();
    }
  }
});

window.addEventListener('resize', () => {
  if (appState === 'connected' && activeMode === 'mic' && (!micStream || micPaused)) {
    drawIdleLine();
  }
});

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAnimationLoop();
    if (micStream) {
      stopMicStream();
      micPaused = true;
      updateUI();
    }
    closeAudioLater(50);
  } else if (appState === 'connected' || appState === 'connecting') {
    kickAnimation();
  }
});

window.addEventListener('pagehide', () => {
  clearCallTimers();
  stopAnimationLoop();
  stopMicStream();
  dialedNumber = '';
  replaceTapeInputClean();
  if (audioCtx) {
    const ctx = audioCtx;
    audioCtx = null;
    try { ctx.close().catch(() => {}); } catch {}
  }
});

translate();
