(() => {
const $ = id => document.getElementById(id);
const SONGS = window.SONGS || [];
const NAMES = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi = p => { const m = /^([A-G])([#b]*)(-?\d+)$/.exec(p); let s = NAMES[m[1]];
  for (const c of m[2]) s += c === '#' ? 1 : -1; return s + (+m[3] + 1) * 12; };
const isBlack = m => [1,3,6,8,10].includes(m % 12);
const LOOK = 6;               // visible beats above keyboard
let song, notes, chords = [], barStart, barLen, firstBar, lastBar, total, bpm;
let pos = 0, playing = false, anchorT = 0, anchorPos = 0, schedIdx = 0, schedUpTo = 0;
let ac, master;

// ---- song loading
const sel = $('song');
if (!SONGS.length) sel.innerHTML = '<option>No songs - run build.py</option>';
const groups = {};
const GROUPS = { analog: 'Analog (generated, chord-accurate)', lick: 'Runs & licks (practice)', midi: 'PGA songs from free MIDI (unverified)' };
const groupFor = s => GROUPS[s.kind] || 'Transcribed (note for note)';
SONGS.forEach((s, i) => { const label = groupFor(s);
  if (!groups[label]) { groups[label] = document.createElement('optgroup'); groups[label].label = label; sel.appendChild(groups[label]); }
  const o = document.createElement('option'); o.value = i;
  o.textContent = s.kind === 'analog' ? s.title.replace(/^Analog /, '') : s.kind === 'lick' || s.kind === 'midi' ? s.title : `${s.title || s.img}  (${s.img})`;
  groups[label].appendChild(o); });

// "Bbmaj7" -> "B♭maj7", "F#7#9" -> "F♯7♯9"; the b of "sus"/"add" is left alone
// "Bb3" -> "B♭", "F#4" -> "F♯" (page spelling, octave dropped)
const noteName = p => String(p).replace(/-?\d+$/, '').replace('#', '♯').replace(/^([A-G])b/, '$1♭');
let showNames = true;
function prettyChord(t) { return String(t).replace(/#/g, '♯').replace(/^([A-G])b/, '$1♭').replace(/\/([A-G])b/g, '/$1♭')
  .replace(/([0-9(,])b(?=[0-9])/g, '$1♭'); }
// ---- harmony: classify each note against the chord symbol sounding when it starts
const PCN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function pcOf(name) { const m = /^([A-G])([b#]*)/.exec(name); if (!m) return null;
  return (PCN[m[1]] + (m[2].split('#').length - 1) - (m[2].split('b').length - 1) + 12) % 12; }
// returns {core: Set, tens: Set} of pitch classes; core = root, 3rd (or sus), 5th, 7th/6th; tens = 9/11/13 and alterations
function chordTones(sym) {
  sym = String(sym); const [up, bass] = sym.split('/'); const m = /^([A-G][b#]?)(.*)$/.exec(up); if (!m) return null;
  const r = pcOf(m[1]); let q = m[2]; const core = new Set([0]), tens = new Set();
  const minor = /^m(?!aj)/.test(q), sus4 = /sus4?(?!2)/.test(q) && !/sus2/.test(q), sus2 = /sus2/.test(q);
  if (sus4) core.add(5); else if (sus2) core.add(2); else core.add(minor ? 3 : 4);
  if (/b5|dim|m7b5/.test(q)) core.add(6); else if (/\+|#5|aug/.test(q)) core.add(8); else core.add(7);
  const ext = /maj(7|9|11|13)/.test(q) ? 11 : /(^|[^a-z])(7|9|11|13)/.test(q.replace(/maj\d+/, '')) || /m(7|9|11|13)/.test(q) ? 10 : null;
  if (ext !== null && /7|9|11|13/.test(q)) core.add(ext);
  if (/(^|[^0-9])6/.test(q) && !/b6/.test(q)) core.add(9);
  if (/9/.test(q.replace(/b9|#9/g, '')) || /add9|sus2/.test(q) || (/11|13/.test(q) && !/b9|#9/.test(q))) tens.add(2);
  if (/b9/.test(q)) tens.add(1); if (/#9/.test(q)) tens.add(3);
  if (/11/.test(q.replace(/#11/g, ''))) tens.add(5); if (/#11/.test(q)) tens.add(6);
  if (/13/.test(q.replace(/b13/g, ''))) tens.add(9); if (/b13/.test(q)) tens.add(8);
  const sh = x => new Set([...x].map(i => (i + r) % 12));
  const out = { core: sh(core), tens: sh(tens) };
  if (bass) { const b = pcOf(bass); if (b !== null) out.core.add(b); }
  return out; }
function roleOf(midiNum, tones) { if (!tones) return 'core'; const pc = midiNum % 12;
  return tones.core.has(pc) ? 'core' : tones.tens.has(pc) ? 'tens' : 'pass'; }
let colorBy = 'hand';
const ROLE = { core: ['#3ccf7e', '#b8f2d2'], tens: ['#f2c94c', '#fbe9b0'], pass: ['#ff5fa2', '#ffc2dc'] };
function warp(t, feel) {
  const b = Math.floor(t + 1e-9), f = t - b;
  if (feel === 'swing8') return b + (f < .5 ? f * 4/3 : 2/3 + (f - .5) * 2/3);
  if (feel === 'swing16') { const h = Math.floor(f * 2 + 1e-9) / 2, g = f - h;
    return b + h + (g < .25 ? g * 2/3 : 1/6 + (g - .25) * 4/3); }
  return t;
}
function load(i) {
  stop();
  const s = SONGS[i]; if (!s) return;
  song = s; firstBar = s.first_bar || Math.min(...s.notes.map(n => n.bar));
  lastBar = s.last_bar || Math.max(...s.notes.map(n => n.bar));
  const per = +(s.time || '4/4').split('/')[0] || 4;
  barStart = {}; barLen = {}; let t = 0;
  for (let b = firstBar; b <= lastBar + 1; b++) { barStart[b] = t; barLen[b] = (s.meters && s.meters[b]) || per; t += barLen[b]; }
  total = barStart[lastBar + 1];
  notes = s.notes.map(n => { const st = barStart[n.bar] + n.beat;
    return { s: warp(st, s.feel), e: warp(st + n.dur, s.feel), m: midi(n.pitch), h: n.hand, p: n.pitch }; })
    .sort((a, b) => a.s - b.s);
  chords = (s.chords || []).filter(c => barStart[c.bar] !== undefined && c.symbol)
    .map(c => { const st = barStart[c.bar] + (+c.beat || 0); return { s: warp(st, s.feel), sym: prettyChord(c.symbol) }; })
    .sort((a, b) => a.s - b.s);
  { const raw = (s.chords || []).filter(c => barStart[c.bar] !== undefined && c.symbol)
      .map(c => ({ s: warp(barStart[c.bar] + (+c.beat || 0), s.feel), t: chordTones(c.symbol) })).sort((a, b) => a.s - b.s);
    for (const n of notes) { let cur = null; for (const c of raw) { if (c.s <= n.s + .02) cur = c; else break; }
      n.role = cur ? roleOf(n.m, cur.t) : null; } }
  bpm = s.tempo || 90;
  $('tip').textContent = s.tip || ''; $('tip').hidden = !s.tip;
  $('from').min = $('to').min = firstBar; $('from').max = $('to').max = lastBar;
  $('from').value = firstBar; $('to').value = lastBar;
  range();
  seekBar(firstBar);
}
function range() { const mids = notes.map(n => n.m);
  let lo = 21, hi = 108;
  if ($('fit').checked && mids.length) { lo = Math.min(...mids) - 2; hi = Math.max(...mids) + 2;
    while (isBlack(lo)) lo--; while (isBlack(hi)) hi++;
    const minSpan = window.innerWidth < 700 ? 24 : 36;
    if (hi - lo < minSpan) { const c = (hi + lo) >> 1; lo = c - minSpan / 2; hi = c + minSpan / 2; while (isBlack(lo)) lo--; while (isBlack(hi)) hi++; }
    lo = Math.max(21, lo); hi = Math.min(108, hi); }
  kLo = lo; kHi = hi; }
let kLo = 21, kHi = 108;

// ---- loop range
const loopOn = () => $('loop').checked;
function loopRange() { let a = +$('from').value || firstBar, b = +$('to').value || lastBar;
  a = Math.min(Math.max(a, firstBar), lastBar); b = Math.min(Math.max(b, a), lastBar);
  return [barStart[a], barStart[b + 1]]; }
function barAt(p) { for (let b = lastBar; b >= firstBar; b--) if (p >= barStart[b]) return b; return firstBar; }

// ---- audio
function initAudio() { if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); const comp = ac.createDynamicsCompressor();
  master.connect(comp); comp.connect(ac.destination); setVol();
  ac.onstatechange = () => { if (playing && ac.state !== 'running') stop(); }; }
let bus = null;  // all notes and clicks of one playback run; replaced (and faded out) on stop/seek
function newBus() { if (!ac) return; if (bus) { const old = bus; old.gain.setTargetAtTime(0, ac.currentTime, .015);
    setTimeout(() => old.disconnect(), 400); }
  bus = ac.createGain(); bus.connect(master); }
function setVol() { if (master) master.gain.value = Math.pow($('vol').value / 100, 2) * 0.8; }
function tone(m, t0, dur, vel) {
  const f = 440 * Math.pow(2, (m - 69) / 12);
  const out = ac.createGain(), lp = ac.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = Math.min(12000, f * 7 + 800); lp.Q.value = .3;
  const peak = .22 * vel * (m < 48 ? 1 : m > 84 ? .6 : .85);
  const tau = Math.max(.35, 2.2 - (m - 21) * .02);  // lower notes ring longer
  const rel = .18, end = t0 + Math.max(dur, .08);
  out.gain.setValueAtTime(0, t0);
  out.gain.linearRampToValueAtTime(peak, t0 + .005);
  out.gain.setTargetAtTime(peak * .35, t0 + .005, tau * .25);
  out.gain.setTargetAtTime(0, end, rel / 3);
  const amps = [1, .6, .35, .22, .12, .08];
  amps.forEach((a, k) => { if (f * (k + 1) > 14000) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f * (k + 1) * (1 + .0003 * k * k);
    g.gain.value = a; g.gain.setTargetAtTime(a * .15, t0, tau / (k + 1) * .6);
    o.connect(g); g.connect(out); o.start(t0); o.stop(end + rel * 2); });
  out.connect(lp); lp.connect(bus);
}
function click(t, strong) { const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = strong ? 1500 : 1000; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .06);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + .07); }

// ---- transport
const spb = () => 60 / (bpm * $('tempo').value / 100);   // seconds per beat
let wrapFrom = null;  // end of the previous loop pass while its last notes still play
function curPos() { if (!playing) return pos;
  if (wrapFrom !== null && ac.currentTime < anchorT) return wrapFrom - (anchorT - ac.currentTime) / spb();
  return anchorPos + (ac.currentTime - anchorT) / spb(); }
function anchor(p) { wrapFrom = null; pos = p; anchorPos = p; anchorT = ac.currentTime + .05; schedUpTo = p;
  schedIdx = notes.findIndex(n => n.s >= p); if (schedIdx < 0) schedIdx = notes.length; }
function play() { if (!notes || !notes.length || playing) return; initAudio(); ac.resume(); newBus();
  let [a, b] = loopRange(); if (!loopOn()) { b = total; if (pos >= total - .01) pos = 0; }
  let p = pos; if (p < a || p >= b) p = loopOn() ? a : p;
  playing = true; const ci = $('countin').checked;
  if (ci) { const n = barLen[barAt(p)]; anchor(p - n);
    for (let i = 0; i < n; i++) click(anchorT + i * spb(), i === 0); }
  else anchor(p);
  $('play').textContent = '⏸ Pause'; }
function stop() { if (playing) { pos = Math.max(curPos(), 0); playing = false; } newBus(); $('play').textContent = '▶ Play'; }
function seek(p) { if (playing) { newBus(); anchor(p); } else pos = p; }
function seekBar(b) { b = Math.min(Math.max(b, firstBar), lastBar); seek(barStart[b]); }
function schedule() {
  const now = anchorPos + (ac.currentTime - anchorT) / spb(); let ahead = now + .25 / spb();  // linear position in the current pass
  const [a, b] = loopRange(); const end = loopOn() ? b : total;
  for (let guard = 0; guard < 8 && schedUpTo < ahead; guard++) {
    const lim = Math.min(ahead, end);
    for (; schedIdx < notes.length && notes[schedIdx].s < lim; schedIdx++) {
      const n = notes[schedIdx]; if (n.s < schedUpTo - 1e-6 || n.s < 0) continue;
      if (!$('mute' + n.h) || !$('mute' + n.h).checked) {
        const t = anchorT + (n.s - anchorPos) * spb();
        if (t >= ac.currentTime - .02) tone(n.m, Math.max(t, ac.currentTime), (n.e - n.s) * spb(), n.h === 'L' ? 1 : .9); } }
    schedUpTo = lim;
    if (lim < end) break;
    if (!loopOn()) { if (now >= end + 1) { stop(); pos = 0; } break; }
    // wrap to the loop start; carry the look-ahead window into the new pass
    anchorT += (end - anchorPos) * spb(); anchorPos = a; schedUpTo = a; wrapFrom = end;
    schedIdx = notes.findIndex(n => n.s >= a); if (schedIdx < 0) schedIdx = notes.length;
    ahead = a + (ahead - end);
  } }

// ---- drawing
const cv = $('cv'), ctx = cv.getContext('2d');
const COL = { R: ['#ff9a2e', '#ffd9a8'], L: ['#4da3ff', '#bfe0ff'] };
function fitText(t, x, y, maxW, size) { ctx.font = 'bold ' + size + 'px sans-serif';
  const w = ctx.measureText(t).width; if (w > maxW) ctx.font = 'bold ' + Math.max(8, size * maxW / w) + 'px sans-serif';
  ctx.fillText(t, x, y); }
let lay = { key: '' }, lastInfo = '', lastBpm = '';
function layout(W, H, cw) {
  const key = W + 'x' + H + ':' + kLo + ':' + kHi + ':' + cw; if (lay.key === key) return lay;
  let whites = 0; for (let m = kLo; m <= kHi; m++) if (!isBlack(m)) whites++;
  const kw = (W - cw) / whites, kh = Math.min(H * .22, 190), bw = kw * .6, xOf = new Float32Array(128); let w = 0;
  for (let m = kLo; m <= kHi; m++) if (!isBlack(m)) xOf[m] = cw + (w++) * kw;
  for (let m = kLo; m <= kHi; m++) if (isBlack(m)) xOf[m] = xOf[m - 1] + kw - bw / 2;
  lay = { key, cw, kw, kh, top: H - kh, bw, xOf, label: kw >= 14 }; return lay; }
function draw() {
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  const pw = Math.max(1, Math.round(W * dpr)), ph = Math.max(1, Math.round(H * dpr));
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  ctx.setTransform(pw / W, 0, 0, ph / H, 0, 0); ctx.clearRect(0, 0, W, H);
  if (!notes) return;
  if (playing) { schedule(); pos = curPos(); }
  const showC = chords.length > 0 && $('showChords').checked;
  const cwid = showC ? Math.round(Math.min(Math.max(W * .2, 70), 140)) : 0;
  const p = pos, { kw, kh, top, bw, xOf, label } = layout(W, H, cwid);
  const showH = { R: $('showR').checked, L: $('showL').checked };
  ctx.fillStyle = '#171a22'; ctx.fillRect(0, 0, W, top);
  if (showC) { ctx.fillStyle = '#1b2030'; ctx.fillRect(0, 0, cwid, H); }
  for (let m = kLo; m <= kHi; m++) if (!isBlack(m)) { ctx.fillStyle = (m % 12 === 0) ? '#2a3040' : '#1e222c';
    ctx.fillRect(xOf[m], 0, 1, top); }
  const ppb = top / LOOK;
  ctx.font = '14px sans-serif';
  for (let b = firstBar; b <= lastBar + 1; b++) { const y = top - (barStart[b] - p) * ppb;
    if (y < -20 || y > top + 1) continue; ctx.fillStyle = '#3a4156'; ctx.fillRect(0, y, W, 2);
    if (b <= lastBar) { ctx.fillStyle = '#7a84a0'; ctx.fillText('bar ' + b, cwid + 6, y - 4); } }
  if (showC) {
    ctx.font = 'bold 17px sans-serif'; ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < chords.length; i++) { const c = chords[i]; const y = top - (c.s - p) * ppb;
      if (y > top + 1) { if (c.s > p + LOOK) break; continue; } if (y < -4) continue;
      ctx.fillStyle = '#ffffff22'; ctx.fillRect(cwid, y, W - cwid, 1);
      ctx.fillStyle = '#e8d98a'; fitText(c.sym, 6, y - 4, cwid - 10, 17); } }
  const held = {};
  ctx.strokeStyle = '#0008'; ctx.lineWidth = 1.5;
  for (let i = 0; i < notes.length; i++) { const n = notes[i];
    if (n.s > p + LOOK) break;
    if (n.e < p - .01 || !showH[n.h]) continue;
    const y1 = top - (n.s - p) * ppb, y0 = top - (n.e - p) * ppb;
    const isHeld = n.s <= p && n.e > p; if (isHeld) held[n.m] = n.h;
    const blk = isBlack(n.m), x = xOf[n.m] + (blk ? 0 : 2), wd = (blk ? bw : kw) - 4 + (blk ? 4 : 0);
    const yt = Math.max(y0, -4), yb = Math.min(y1, top);
    ctx.fillStyle = (colorBy === 'harmony' && n.role) ? ROLE[n.role][isHeld ? 1 : 0] : COL[n.h][isHeld ? 1 : 0];
    ctx.beginPath(); ctx.roundRect(x, yt, wd, Math.max(yb - yt - 2, 4), 5); ctx.fill(); ctx.stroke();
    if (showNames) {  // note name at the bottom of the bar, where it meets the key
      const fs = Math.min(15, Math.floor(wd * .55)), h = yb - yt - 2;
      if (fs >= 8 && h >= fs + 3) {
        ctx.fillStyle = '#10131a'; ctx.font = `bold ${fs}px sans-serif`; ctx.textAlign = 'center';
        ctx.fillText(noteName(n.p), x + wd / 2, yb - 5); ctx.textAlign = 'left'; } } }
  // keyboard
  for (let m = kLo; m <= kHi; m++) if (!isBlack(m)) { const h = held[m];
    ctx.fillStyle = h ? COL[h][0] : '#f4f4f0'; ctx.fillRect(xOf[m] + 1, top, kw - 2, kh);
    if (label && m % 12 === 0) { ctx.fillStyle = '#555'; ctx.font = '13px sans-serif'; ctx.fillText('C' + (m / 12 - 1), xOf[m] + 4, H - 6); } }
  ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
  for (let m = kLo; m <= kHi; m++) if (isBlack(m)) { const h = held[m];
    ctx.fillStyle = h ? COL[h][0] : '#15171d'; ctx.fillRect(xOf[m], top, bw, kh * .62);
    ctx.strokeRect(xOf[m], top, bw, kh * .62); }
  if (showC) {  // current / next chord readout beside the keyboard
    let ci = -1; while (ci + 1 < chords.length && chords[ci + 1].s <= p + 1e-6) ci++;
    const cur = ci >= 0 ? chords[ci].sym : '–', nxt = ci + 1 < chords.length ? chords[ci + 1].sym : '';
    ctx.fillStyle = '#10131a'; ctx.fillRect(0, top, cwid, kh);
    ctx.fillStyle = '#ffe98a'; fitText(cur, 6, top + kh * .42, cwid - 10, Math.min(kh * .38, 40));
    if (nxt) { ctx.fillStyle = '#9aa3b8'; fitText('next:', 6, top + kh * .6, cwid - 10, 11);
      fitText(nxt, 6, top + kh * .6 + 17, cwid - 10, 16); } }
  ctx.fillStyle = '#c33'; ctx.fillRect(0, top - 2, W, 3);
  const bar = barAt(Math.max(p, 0)), beat = Math.floor(Math.max(p, 0) - barStart[bar]) + 1;
  const info = (p < 0 ? 'Count-in ' + Math.ceil(-p) : `Bar ${bar} / ${lastBar}  ·  beat ${beat}`);
  if (info !== lastInfo) { lastInfo = info; $('info').textContent = info; }
  const bp = Math.round(bpm * $('tempo').value / 100) + ' BPM';
  if (bp !== lastBpm) { lastBpm = bp; $('bpmV').textContent = bp; }
  if (getComputedStyleInfoHidden) { ctx.font = '600 14px sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#c9d0e4';
    ctx.fillText(info + '  ' + bp, W - 8, 18); ctx.textAlign = 'left'; }
}
let getComputedStyleInfoHidden = false;
const mqCompact = window.matchMedia('(max-width:900px),(max-height:500px)');
const updCompact = () => { getComputedStyleInfoHidden = mqCompact.matches; };
mqCompact.addEventListener ? mqCompact.addEventListener('change', updCompact) : mqCompact.addListener(updCompact); updCompact();
function frame() { try { draw(); } catch (e) { console.error(e); } requestAnimationFrame(frame); }

// ---- wiring
$('song').onchange = e => load(+e.target.value);
$('play').onclick = () => playing ? stop() : play();
$('restart').onclick = () => { const [a] = loopRange(); const was = playing; stop(); pos = loopOn() ? a : 0; if (was) play(); };
$('tempo').oninput = e => { const p = curPos(); $('tempoV').textContent = e.target.value + '%'; if (playing) { newBus(); anchor(p); anchorT = ac.currentTime; } };
$('vol').oninput = setVol;
$('fit').onchange = range;
$('allbars').onclick = () => { $('from').value = firstBar; $('to').value = lastBar; };
['from', 'to', 'loop'].forEach(id => $(id).onchange = () => { if (playing) { const [a, b] = loopRange(); if (loopOn() && (pos < a || pos >= b)) seek(a); } });
function stepBar(dir) { const b = barAt(Math.max(curPos(), 0)); const cur = curPos() > barStart[b] + .3 ? b : b - 1;
  seekBar(dir > 0 ? b + 1 : cur); }
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type === 'number') return;
  if (e.code === 'Space') { e.preventDefault(); e.target.blur && e.target.blur(); playing ? stop() : play(); }
  else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (e.target.tagName === 'INPUT' && e.target.type === 'range') return; e.preventDefault();
    stepBar(e.code === 'ArrowRight' ? 1 : -1); } });
// ---- phone support
// iOS only lets audio start inside a user gesture: create/resume the context on the first touch/click
function unlockAudio() { initAudio(); if (ac.state !== 'running') ac.resume();
  try { const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0); } catch (e) {}
  if (ac.state === 'running') ['touchend', 'pointerup', 'click', 'keydown'].forEach(t => document.removeEventListener(t, unlockAudio, true)); }
['touchend', 'pointerup', 'click', 'keydown'].forEach(t => document.addEventListener(t, unlockAudio, true));
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });
window.addEventListener('pagehide', () => { if (playing) stop(); });
// canvas gestures: tap = play/pause, horizontal swipe = previous/next bar
let g = null;
cv.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
cv.addEventListener('pointercancel', () => { g = null; });
cv.addEventListener('pointerup', e => { if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = performance.now() - g.t; g = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > 2 * Math.abs(dy)) stepBar(dx < 0 ? 1 : -1);
  else if (Math.hypot(dx, dy) < 12 && dt < 600) playing ? stop() : play(); });
cv.addEventListener('contextmenu', e => e.preventDefault());
// more panel + portrait hint
const barEl = $('bar'), moreBtn = $('moreBtn');
moreBtn.onclick = () => { const o = barEl.classList.toggle('open'); moreBtn.setAttribute('aria-expanded', o); };
const hint = $('hint'); let hintGone = false;
try { hintGone = sessionStorage.getItem('hintGone') === '1'; } catch (e) {}
$('hintX').onclick = () => { hintGone = true; hint.hidden = true; try { sessionStorage.setItem('hintGone', '1'); } catch (e) {} };
function layoutChanged() { hint.hidden = hintGone || !(window.innerHeight > window.innerWidth && window.innerWidth < 700);
  if (!CSS.supports('height', '100dvh') && window.visualViewport) document.body.style.height = window.visualViewport.height + 'px';
  if (notes) range(); }
window.addEventListener('resize', layoutChanged);
if (window.visualViewport) window.visualViewport.addEventListener('resize', layoutChanged);
layoutChanged();
$('colorBy').onchange = e => { colorBy = e.target.value; $('legend').hidden = colorBy !== 'harmony'; };
$('showNames').onchange = e => { showNames = e.target.checked; };
if (SONGS.length) load(0);
requestAnimationFrame(frame);
})();
