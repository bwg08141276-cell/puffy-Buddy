// ===== BGM 플레이어: 파일 없이 직접 연주하는 8비트 노래 (모두 새로 지은 곡) =====
// 한 칸 = 8분음표. '-' 는 쉼표. bass 는 마디마다 근음 하나.
export const TRACKS = [
  {
    title: '구름 위 산책',
    bpm: 100,
    wave: 'square',
    lead: [
      'E5 G5 C6 G5 E5 - G5 -', 'A5 G5 E5 C5 D5 - E5 -', 'F5 A5 C6 A5 G5 F5 E5 D5', 'D5 - G5 - B4 - D5 -',
      'E5 G5 C6 D6 E6 - D6 C6', 'A5 - C6 - E5 - G5 -', 'F5 E5 F5 A5 G5 - E5 D5', 'C5 - D5 E5 C5 - - -',
    ],
    bass: ['C3', 'A2', 'F2', 'G2', 'C3', 'A2', 'F2', 'G2'],
  },
  {
    title: '새벽 2시 쪽지',
    bpm: 78,
    wave: 'triangle',
    lead: [
      'A4 - C5 E5 - - D5 C5', 'C5 - A4 - F4 - A4 -', 'G4 - C5 - E5 - G5 F5', 'E5 - D5 - B4 - - -',
      'A4 C5 E5 A5 G5 - E5 -', 'F5 - E5 C5 A4 - C5 -', 'E5 D5 C5 - G4 - C5 D5', 'E5 - - - A4 - - -',
    ],
    bass: ['A2', 'F2', 'C3', 'G2', 'A2', 'F2', 'C3', 'A2'],
  },
  {
    title: '민트 사탕',
    bpm: 132,
    wave: 'square',
    lead: [
      'F5 A5 C6 A5 F5 A5 C6 -', 'D5 F5 A5 F5 D5 - A5 -', 'Bb5 A5 G5 F5 D5 - F5 G5', 'A5 - G5 - E5 - C5 -',
      'F5 - A5 C6 F6 - C6 A5', 'D6 C6 A5 F5 D5 F5 A5 -', 'G5 A5 Bb5 - A5 G5 F5 E5', 'F5 - C5 - F5 - - -',
    ],
    bass: ['F2', 'D2', 'Bb1', 'C2', 'F2', 'D2', 'Bb1', 'C2'],
  },
  {
    // 겨울·연말 느낌: 오르골 종소리 + 썰매 방울
    title: '빌려온 고양이처럼',
    bpm: 88,
    wave: 'square',
    leadVol: 0.022,
    leadLen: 1.6,
    leadBell: 0.012,
    lead: [
      'B4 - D5 - F#5 - E5 D5', 'E5 - - D5 B4 - G4 -', 'A4 - C5 E5 G5 - F#5 E5', 'F#5 - - - D5 - - -',
      'D5 - F#5 - A5 - G5 F#5', 'G5 - E5 - B4 - E5 -', 'C5 - E5 G5 - F#5 E5 D5', 'E5 - - - F#5 - A5 -',
      'B5 - A5 G5 D5 - G5 -', 'F5 - E5 D5 B4 - D5 -', 'E5 - G5 - C6 - B5 A5', 'G5 - Eb5 - C5 - Eb5 -',
      'D5 - G5 - B5 - A5 G5', 'G#5 - - E5 B4 - D5 -', 'C5 - B4 A4 C5 - F#5 -', 'G5 - - - - - - -',
    ],
    chords: [
      'G3 B3 D4 F#4', 'E3 G3 B3 D4', 'C3 E3 G3 B3', 'D3 F#3 A3 C4',
      'B2 D3 F#3 A3', 'E3 G3 B3 D4', 'A2 C3 E3 G3', 'D3 F#3 A3 C4',
      'G3 B3 D4 F#4', 'G3 B3 D4 F4', 'C3 E3 G3 B3', 'C3 Eb3 G3 A3',
      'B2 D3 G3 B3', 'E3 G#3 B3 D4', 'A2 C3 E3 G3', 'G3 B3 D4 G4',
    ],
    bells: 'odd',
    jingle: true,
    bass: ['G2', 'E2', 'C2', 'D2', 'B1', 'E2', 'A1', 'D2', 'G2', 'G2', 'C2', 'C2', 'B1', 'E2', 'A1', 'G2'],
  },
{
    // 천사·몽글·아련: 하프 종소리 + 메아리
    title: '구름 계단을 오르면',
    bpm: 66,
    wave: 'sine',
    leadVol: 0.06,
    leadLen: 1.9,
    leadAttack: 0.06,
    vibrato: 0.006,
    echo: true,
    leadBell: 0.006,
    padWave: 'sine',
    padVol: 0.024,
    bells: 'harp',
    bassVol: 0.05,
    lead: [
      'F#5 - - - A5 - E5 -', 'E5 - - C#5 - - A4 -', 'D5 - F#5 - B5 - A5 F#5', 'A5 - - - - - G5 F#5',
      'G5 - - B4 E5 - G5 -', 'F#5 - E5 - C#5 - A4 -', 'B4 - D5 - F#5 - B5 A5', 'A5 - - - - - - -',
      'B5 - - A5 F#5 - D5 -', 'C#6 - - B5 A5 - E5 -', 'A5 - G5 F#5 E5 - C#5 -', 'D5 - - - F#5 - A5 -',
      'B5 - - - A5 G5 F#5 E5', 'F#5 - E5 - C#5 - A4 -', 'D5 - F#5 - A5 - D6 -', 'D6 - - - - - - -',
    ],
    chords: [
      'D3 F#3 A3 C#4', 'A2 C#3 E3 A3', 'B2 D3 F#3 A3', 'G2 B2 D3 F#3',
      'E3 G3 B3 D4', 'F#3 A3 C#4 E4', 'G2 B2 D3 F#3', 'A2 D3 E3 A3',
      'G2 B2 D3 F#3', 'A2 C#3 E3 A3', 'F#3 A3 C#4 E4', 'B2 D3 F#3 A3',
      'E3 G3 B3 D4', 'A2 C#3 E3 G3', 'D3 F#3 A3 D4', 'D3 F#3 A3 D4',
    ],
    bass: ['D2', 'A1', 'B1', 'G1', 'E2', 'F#2', 'G1', 'A1', 'G1', 'A1', 'F#2', 'B1', 'E2', 'A1', 'D2', 'D2'],
  },
];

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(note) {
  const m = /^([A-G])(b|#)?(\d)$/.exec(note);
  if (!m) return 0;
  const n = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((n - 69) / 12);
}

let ctx = null;
let master = null;
let echo = null;
let noise = null;
let timer = null;
let step = 0;
let nextTime = 0;
let index = 0;
let startedAt = 0;
let ui = null;
let list = TRACKS;

function voice(f, t, dur, type, vol, attack = 0.01, out = master, vib = 0) {
  if (!f) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (vib) {
    const l = ctx.createOscillator();
    const lg = ctx.createGain();
    l.frequency.value = 5;
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * vib, t + Math.min(0.4, dur * 0.5));
    l.connect(lg).connect(o.frequency);
    l.start(t);
    l.stop(t + dur + 0.05);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}
// 오르골 종소리
function bell(f, t, vol, len = 1.6) {
  const out = echo || master;
  voice(f, t, len, 'sine', vol, 0.005, out);
  voice(f * 3, t, len * 0.25, 'sine', vol * 0.25, 0.005, out);
}
// 썰매 방울
function jingle(t, vol) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  src.connect(hp).connect(g).connect(master);
  src.start(t);
  src.stop(t + 0.1);
}

function schedule() {
  const tr = list[index];
  const eighth = 60 / tr.bpm / 2;
  const notes = tr.lead.join(' ').split(' ');
  while (nextTime < ctx.currentTime + 0.15) {
    const i = step % notes.length;
    const bar = Math.floor(i / 8);
    const beat = i % 8;
    const f = freq(notes[i]);
    const leadOut = tr.echo ? echo : master;
    voice(f, nextTime, eighth * (tr.leadLen || 0.9), tr.wave, tr.leadVol || (tr.wave === 'square' ? 0.03 : 0.07), tr.leadAttack || 0.01, leadOut, tr.vibrato || 0);
    if (f && tr.leadBell) bell(f * 2, nextTime, tr.leadBell);
    if (tr.chords) {
      const chord = tr.chords[bar].split(' ').map(freq);
      if (beat === 0) chord.forEach((c) => voice(c, nextTime, eighth * 8.5, tr.padWave || 'triangle', tr.padVol || 0.018, 0.25));
      if (tr.bells === 'odd' && beat % 2 === 1) bell(chord[(beat >> 1) % chord.length] * 4, nextTime, 0.016);
      if (tr.bells === 'harp') bell(chord[beat % chord.length] * (beat < 4 ? 2 : 4), nextTime, 0.012, 2.2);
    }
    if (beat === 0) voice(freq(tr.bass[bar]), nextTime, eighth * 3.6, 'triangle', tr.bassVol || 0.07);
    if (beat === 4) voice(freq(tr.bass[bar]) * 1.5, nextTime, eighth * 3.6, 'triangle', (tr.bassVol || 0.07) * 0.7);
    if (tr.jingle) jingle(nextTime, beat % 2 ? 0.05 : 0.025);
    nextTime += eighth;
    step += 1;
  }
  const sec = Math.floor(ctx.currentTime - startedAt);
  ui.time.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export const bgm = {
  get playing() { return !!timer; },
  init(els, tracks) {
    ui = els;
    if (tracks) list = tracks;
    ui.name.textContent = `${index + 1}. ${list[index].title}`;
  },
  play() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    } catch { return; }
    if (ctx.state === 'suspended') ctx.resume();
    if (timer) return;
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    // 은은한 메아리(되울림)
    echo = ctx.createGain();
    const dl = ctx.createDelay(1);
    dl.delayTime.value = 0.32;
    const fb = ctx.createGain();
    fb.gain.value = 0.35;
    echo.connect(master);
    echo.connect(dl);
    dl.connect(fb).connect(dl);
    dl.connect(master);
    step = 0;
    nextTime = ctx.currentTime + 0.05;
    startedAt = ctx.currentTime;
    timer = setInterval(schedule, 25);
    ui.root.classList.add('is-playing');
    ui.play.textContent = '❚❚';
    ui.play.setAttribute('aria-label', '일시정지');
  },
  stop() {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    ui.root.classList.remove('is-playing');
    ui.play.textContent = '▶';
    ui.play.setAttribute('aria-label', '재생');
  },
  change(d) {
    const was = this.playing;
    this.stop();
    index = (index + d + list.length) % list.length;
    ui.name.textContent = `${index + 1}. ${list[index].title}`;
    ui.time.textContent = '00:00';
    if (was) this.play();
  },
};
