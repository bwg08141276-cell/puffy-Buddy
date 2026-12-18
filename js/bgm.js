// ===== BGM 플레이어: 파일 없이 직접 연주하는 8비트 노래 (모두 새로 지은 곡) =====
// 한 칸 = 8분음표. '-' 는 쉼표. bass 는 마디마다 근음 하나.
const TRACKS = [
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
let timer = null;
let step = 0;
let nextTime = 0;
let index = 0;
let startedAt = 0;
let ui = null;

function voice(f, t, dur, type, vol) {
  if (!f) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function schedule() {
  const tr = TRACKS[index];
  const eighth = 60 / tr.bpm / 2;
  const notes = tr.lead.join(' ').split(' ');
  while (nextTime < ctx.currentTime + 0.15) {
    const i = step % notes.length;
    const bar = Math.floor(i / 8);
    voice(freq(notes[i]), nextTime, eighth * 0.9, tr.wave, tr.wave === 'square' ? 0.03 : 0.07);
    if (i % 8 === 0) voice(freq(tr.bass[bar]), nextTime, eighth * 3.6, 'triangle', 0.07);
    if (i % 8 === 4) voice(freq(tr.bass[bar]) * 1.5, nextTime, eighth * 3.6, 'triangle', 0.05);
    nextTime += eighth;
    step += 1;
  }
  const sec = Math.floor(ctx.currentTime - startedAt);
  ui.time.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export const bgm = {
  get playing() { return !!timer; },
  init(els) {
    ui = els;
    ui.name.textContent = `${index + 1}. ${TRACKS[index].title}`;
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
    index = (index + d + TRACKS.length) % TRACKS.length;
    ui.name.textContent = `${index + 1}. ${TRACKS[index].title}`;
    ui.time.textContent = '00:00';
    if (was) this.play();
  },
};
