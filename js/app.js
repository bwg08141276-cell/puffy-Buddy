// ===== Puffy Buddy: 친구 목록, 대화창, 쪽지 보내기 =====
import { CONFIG, EMOTES, GREETING } from './config.js';
import { pix, cloudFace } from './pixels.js';
import { bgm } from './bgm.js';
import { todayFortune, drawFortune, todayKey } from './fortune.js';
import { loadAv, attendToday, avatarOf } from './avatar-store.js';
import { countVisit, loadFootprints, addFootprint, loadQna, loadScores, watchStatus } from './live.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${DAYS[d.getDay()]}`;
const fmtTime = (d) => `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${pad(d.getMinutes())}`;
const len = (s) => [...s].length;

// ----- 이 기기에만 저장되는 것 -----
const KEY = 'puffy-buddy:v1';
const store = Object.assign({ sound: true, sent: [], lastSend: 0, day: '', dayCount: 0, visits: 0, nick: '', draft: '' }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(store));
store.visits += 1;
save();

// ===== 몽글몽글 효과음 (파일 없이 만들어요) =====
let ctx = null;
function audio() {
  if (!store.sound) return null;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}
// 뽀용: 사인파가 미끄러지듯 올라가는 동그란 소리
function bloop(f0, f1, dur = 0.12, vol = 0.12, delay = 0, type = 'sine') {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
let lastKey = 0;
const sfx = {
  tap: () => bloop(420, 760, 0.1),
  open: () => { bloop(360, 620, 0.11); bloop(560, 980, 0.12, 0.1, 0.09); },
  back: () => bloop(700, 380, 0.12),
  key: () => { const n = Date.now(); if (n - lastKey > 70) { lastKey = n; bloop(900 + Math.random() * 300, 1300, 0.04, 0.035); } },
  send: () => { bloop(380, 820, 0.12, 0.12); bloop(560, 1100, 0.12, 0.1, 0.08); bloop(760, 1500, 0.14, 0.08, 0.16); },
  done: () => { bloop(1046, 1046, 0.45, 0.06, 0, 'triangle'); bloop(1568, 1568, 0.55, 0.05, 0.1, 'triangle'); bloop(500, 900, 0.1, 0.08, 0.05); },
  error: () => { bloop(320, 220, 0.18, 0.1); bloop(260, 180, 0.2, 0.08, 0.15); },
};

// ===== 그림 넣기 =====
$('st-signal').innerHTML = pix('signal', 2);
$('st-battery').innerHTML = pix('battery', 2);
$('logo-pix').innerHTML = pix('cloud', 2);
// 내 프사 + 출석 도장
let attendFresh = false;
function drawMe() {
  const st = loadAv();
  $('me-pix').innerHTML = avatarOf(st.look, 48);
  $('me-stamp').textContent = attendFresh ? `★ 출석 도장 쾅! ${st.days.length}일째` : `★ 출석 ${st.days.length}일`;
  $('me-stamp').classList.toggle('fresh', attendFresh);
}
attendFresh = attendToday().fresh;
drawMe();
// 꾸미기 화면 BGM: 따로 된 플레이어(같은 엔진을 한 벌 더 불러와요)
let dressBgm = null;
let dressOn = true;
Promise.all([import('./bgm.js?dress'), import('./dress-track.js')]).then(([m, t]) => {
  dressBgm = m.bgm;
  const d = () => document.createElement('span');
  dressBgm.init({ root: d(), name: d(), time: d(), play: d() }, [t.DRESS]);
}).catch((err) => console.warn(err));
window.avatarMusic = {
  isOn: () => dressOn && !!store.sound,
  set(on) { dressOn = on; if (on) dressBgm?.play(); else dressBgm?.stop(); },
};
const openAvatar = () => {
  sfx.open();
  if (bgm.playing) { bgm.stop(); $('bgm-state').textContent = '잠깐 멈춤'; }
  if (dressOn && store.sound) dressBgm?.play();
  $('avatar-frame').src = 'avatar.html';
  $('avatar-page').hidden = false;
};
function closeAvatar() {
  if ($('avatar-page').hidden) return;
  dressBgm?.stop();
  sfx.back(); $('avatar-page').hidden = true; attendFresh = false; drawMe(); renderFoot(feet);
}
window.closeAvatar = closeAvatar;
$('me-pix').addEventListener('click', openAvatar);
$('me-stamp').addEventListener('click', openAvatar);
const ownerImg = () => `<img class="av-img" src="${CONFIG.ownerPhoto}" alt="">`;
$('owner-pix').insertAdjacentHTML('afterbegin', ownerImg());
$('chat-pix').insertAdjacentHTML('afterbegin', ownerImg());
$('back-btn').innerHTML = pix('back', 3);
const drawSound = () => {
  const svg = pix(store.sound ? 'soundOn' : 'soundOff', 3);
  $('sound-btn').innerHTML = svg;
  $('sound-btn2').innerHTML = svg;
};
drawSound();

// ===== 글자 채우기 =====
$('owner-name').textContent = CONFIG.owner;
$('owner-mood').textContent = CONFIG.ownerMood;
$('chat-name').textContent = CONFIG.owner;
$('notice-text').textContent = CONFIG.todayLine;
$('visit').textContent = store.visits === 1 ? '처음 와 줬네요, 반가워요 ♡' : `${store.visits}번째 놀러 왔어요 ♡`;
$('msg').placeholder = `${CONFIG.owner}에게 쪽지 쓰기…`;

const nick = $('nick');
nick.maxLength = CONFIG.nickMax;
// 대화명: 적고 '확인'을 눌러야 저장돼요. 비워 두고 확인하면 '익명'
const myName = () => store.nick || '익명';
function showNick(editing) {
  $('nick-form').hidden = !editing;
  $('nick-show').hidden = editing;
  $('nick-name').textContent = `${myName()} 님`;
  if (editing) { nick.value = store.nick; }
}
$('nick-form').addEventListener('submit', (e) => {
  e.preventDefault();
  store.nick = nick.value.trim().slice(0, CONFIG.nickMax);
  save();
  nick.blur();
  showNick(false);
  $('nick-msg').textContent = '✓ 저장됐어요';
  setTimeout(() => { $('nick-msg').textContent = ''; }, 1800);
  sfx.done();
});
$('nick-edit').addEventListener('click', () => {
  sfx.tap();
  showNick(true);
  nick.focus();
});
showNick(!store.nick);

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return '새벽이에요. 아직 안 자고 있었어요?';
  if (h < 11) return '좋은 아침이에요. 오늘 첫 쪽지 남겨 볼래요?';
  if (h < 17) return '나른한 오후예요. 궁금한 거 있어요?';
  if (h < 21) return '저녁 먹었어요? 천천히 쪽지 써 주세요.';
  return '오늘 하루도 수고했어요. 밤 쪽지 기다릴게요.';
}

function tick() {
  const d = new Date();
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  $('st-clock').textContent = hm;
  $('big-time').textContent = hm;
  $('big-date').textContent = fmtDate(d);
}
tick();
setInterval(tick, 10000);

function sentBadge() {
  const b = $('sent-badge');
  b.hidden = !store.sent.length;
  b.textContent = `보낸 쪽지 ${store.sent.length}`;
}

// ===== 화면 이동 =====
function showList() {
  $('page-login').hidden = true;
  $('page-chat').hidden = true;
  $('page-list').hidden = false;
  $('greet').textContent = greeting();
  sentBadge();
}
function showChat() {
  $('page-list').hidden = true;
  $('page-chat').hidden = false;
  renderLog();
  $('msg').value = store.draft;
  onType();
}
$('open-chat').addEventListener('click', () => { sfx.open(); showChat(); });
$('back-btn').addEventListener('click', () => { sfx.back(); showList(); });
for (const id of ['sound-btn', 'sound-btn2']) {
  $(id).addEventListener('click', () => {
    store.sound = !store.sound;
    save();
    drawSound();
    if (!store.sound && bgm.playing) { bgm.stop(); $('bgm-state').textContent = '소리 꺼짐'; }
    sfx.tap();
  });
}

// ===== 대화 기록 =====
const log = $('log');
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function sysLine(text) { log.append(el('p', 'sys', text)); }

// 닷지♡ 말풍선. 이어지는 말풍선은 프로필 없이 붙어요
function inRow(text, first = true) {
  const row = el('div', `row row-in${first ? '' : ' cont'}`);
  const av = el('span', first ? 'av' : 'av-space');
  if (first) av.innerHTML = ownerImg();
  const col = el('div', 'col');
  if (first) col.append(el('span', 'who', CONFIG.owner));
  const bub = el('p', 'bub', text);
  col.append(bub);
  row.append(av, col);
  log.append(row);
  return { row, bub };
}
function outRow(item, state = 'ok') {
  const row = el('div', 'row row-out');
  const meta = el('span', 'meta');
  const st = el('span', 'state');
  meta.append(st, el('span', '', fmtTime(new Date(item.at))));
  if (item.code) meta.append(el('span', 'code', `번호표 ${item.code}`));
  const bub = el('p', 'bub', item.text);
  row.append(bub, meta);
  log.append(row);
  const setState = (s) => {
    st.className = `state ${s}`;
    st.textContent = s === 'wait' ? '보내는 중' : s === 'fail' ? '전송 실패' : '✓ 전달됨';
  };
  setState(state);
  return { row, setState, nickLine: item.nickname };
}
const scrollEnd = () => { log.scrollTop = log.scrollHeight; };

let logToken = 0;
async function renderLog() {
  const token = ++logToken;
  log.textContent = '';
  const first = store.sent.length ? new Date(store.sent[store.sent.length - 1].at) : new Date();
  sysLine(`${fmtDate(first)} · ${CONFIG.owner}님과 대화를 시작했어요`);
  sysLine(`쪽지는 ${CONFIG.owner}만 볼 수 있어요`);
  if (store.greeted) {
    GREETING.forEach((t, i) => inRow(t, i === 0));
  } else {
    // 처음 열면 한 줄씩 입력하는 것처럼 보내요
    for (let i = 0; i < GREETING.length; i++) {
      const typing = inRow('', i === 0);
      typing.bub.classList.add('typing');
      typing.bub.innerHTML = '<i></i><i></i><i></i>';
      scrollEnd();
      await wait(Math.min(1500, 450 + len(GREETING[i]) * 28));
      if (token !== logToken) return;
      typing.bub.classList.remove('typing');
      typing.bub.textContent = GREETING[i];
      typing.row.classList.add('arrive');
      bloop(620, 900, 0.07, 0.06);
      scrollEnd();
      await wait(260);
      if (token !== logToken) return;
    }
    store.greeted = true;
    save();
  }
  [...store.sent].reverse().forEach((s) => outRow(s));
  requestAnimationFrame(scrollEnd);
}

// ===== 번호표: 쪽지마다 받는 6자리 (쪽지 id 앞 6자리) =====
const codeOf = (id) => String(id || '').slice(0, 6).toUpperCase();
function codeCard(code) {
  const card = el('div', 'code-card');
  card.append(document.createTextNode('내 쪽지 번호표'), el('b', '', code),
    document.createTextNode(`${CONFIG.qnaOpenLabel}부터 답장 노트에서 이 번호로 내 답장만 찾아볼 수 있어요`));
  const copy = el('button', 'mini-btn', '번호 복사');
  copy.type = 'button';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(code); copy.textContent = '복사됐어요 ✓'; } catch { copy.textContent = code; }
  });
  card.append(document.createElement('br'), copy);
  log.append(card);
  scrollEnd();
}
const myCodes = () => store.sent.map((s) => s.code).filter(Boolean);

// ===== 쪽지 쓰기 =====
const msg = $('msg');
const formMsg = (t) => { $('form-msg').textContent = t; };

EMOTES.forEach((em) => {
  const b = el('button', 'emote', em);
  b.type = 'button';
  b.addEventListener('click', () => {
    sfx.key();
    const { selectionStart: a, selectionEnd: z, value } = msg;
    msg.value = value.slice(0, a) + em + value.slice(z);
    msg.focus();
    msg.selectionStart = msg.selectionEnd = a + em.length;
    onType();
  });
  $('emotes').append(b);
});
$('emote-btn').addEventListener('click', () => {
  const box = $('emotes');
  box.hidden = !box.hidden;
  $('emote-btn').setAttribute('aria-expanded', String(!box.hidden));
  sfx.tap();
});

function onType() {
  const n = len(msg.value);
  $('count').textContent = `${n}/${CONFIG.maxLength}`;
  $('count').classList.toggle('over', n > CONFIG.maxLength);
  // 글이 길어지면 칸이 늘어나요
  msg.style.height = 'auto';
  msg.style.height = `${Math.min(msg.scrollHeight + 4, 120)}px`;
  store.draft = msg.value;
  save();
}
msg.addEventListener('input', () => { sfx.key(); formMsg(''); onType(); });

function checkCanSend(text) {
  if ($('hp').value) return '보낼 수 없어요.';
  if (len(text) < 2) return '두 글자 이상 적어 주세요.';
  if (len(text) > CONFIG.maxLength) return `${CONFIG.maxLength}자까지만 보낼 수 있어요.`;
  const left = Math.ceil((store.lastSend + CONFIG.cooldownSec * 1000 - Date.now()) / 1000);
  if (left > 0) return `조금만 쉬었다가 보내 주세요. (${left}초)`;
  if (store.day === new Date().toDateString() && store.dayCount >= CONFIG.dailyLimit) return `오늘은 쪽지를 ${CONFIG.dailyLimit}통까지 보낼 수 있어요. 내일 또 와 주세요!`;
  return '';
}

async function sendToServer(text, nickname) {
  const [{ db }, fs] = await Promise.all([
    import('./firebase.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'),
  ]);
  const ref = await fs.addDoc(fs.collection(db, 'notes'), { text, nickname, createdAt: fs.serverTimestamp(), read: false });
  return ref.id;
}

function soapBubbles() {
  const box = $('bubbles');
  for (let i = 0; i < 9; i++) {
    const s = el('span', 'soap');
    const size = 10 + Math.random() * 22;
    s.style.width = s.style.height = `${size}px`;
    s.style.left = `${50 + Math.random() * 45}%`;
    s.style.setProperty('--dx', `${(Math.random() - 0.5) * 80}px`);
    s.style.animationDelay = `${i * 0.08}s`;
    box.append(s);
    setTimeout(() => s.remove(), 2800);
  }
}

let busy = false;
$('composer').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const text = msg.value.trim();
  const problem = checkCanSend(text);
  if (problem) { sfx.error(); formMsg(problem); return; }

  busy = true;
  $('send-btn').disabled = true;
  const item = { text, nickname: store.nick, at: Date.now() };
  const bubble = outRow(item, 'wait');
  msg.value = '';
  onType();
  scrollEnd();
  sfx.send();

  let ok = true;
  await Promise.all([
    sendToServer(item.text, item.nickname).then((id) => { item.code = codeOf(id); }).catch((err) => { console.error(err); ok = false; }),
    wait(700),
  ]);
  busy = false;
  $('send-btn').disabled = false;

  if (!ok) {
    bubble.setState('fail');
    sfx.error();
    formMsg('쪽지를 보내지 못했어요. 쓴 글을 다시 넣어 뒀으니 잠시 뒤 다시 눌러 주세요.');
    msg.value = text;
    onType();
    setTimeout(() => bubble.row.remove(), 2500);
    return;
  }

  bubble.setState('ok');
  if (item.code) bubble.row.querySelector('.meta').append(el('span', 'code', `번호표 ${item.code}`));
  sfx.done();
  soapBubbles();
  if (item.code) codeCard(item.code);
  const today = new Date().toDateString();
  store.dayCount = store.day === today ? store.dayCount + 1 : 1;
  store.day = today;
  store.lastSend = Date.now();
  store.sent.unshift(item);
  store.sent = store.sent.slice(0, 50);
  save();
});

// ===== 미니홈피 카드 =====
const MOODS = { 설렘: '♡', 행복: '☀', 졸림: 'z z', 바쁨: '!!', 우울: '☂', 신남: '♪' };
$('hompy-title').textContent = `${CONFIG.owner}'s ROOM`;
$('hompy-pic').innerHTML = ownerImg();
$('mood').textContent = `${MOODS[CONFIG.mood] || '♡'} ${CONFIG.mood}`;
$('hompy-intro').textContent = CONFIG.ownerMood;
$('hompy-chat').addEventListener('click', () => { sfx.open(); showChat(); });

// 닷지♡ 지금 뭐 해요 (관리자가 바꾸면 바로 반영)
let nowStatus = null;
function agoText(d) {
  if (!d) return '';
  const m = Math.floor((Date.now() - d.getTime()) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.floor(m / 60)}시간 전`;
  return `${Math.floor(m / 1440)}일 전`;
}
function showStatus() {
  const s = nowStatus;
  $('now').hidden = !s;
  $('owner-mood').textContent = s ? `지금: ${s.text}` : CONFIG.ownerMood;
  if (!s) return;
  $('now-text').textContent = s.text;
  $('now-ago').textContent = agoText(s.at);
}
watchStatus((s) => { nowStatus = s; showStatus(); }).catch((err) => console.warn(err));
setInterval(showStatus, 60000);

const day = todayKey();
countVisit(day, store.countedDay === day)
  .then((c) => {
    store.countedDay = day;
    save();
    $('cnt-today').textContent = c.today;
    $('cnt-total').textContent = c.total;
  })
  .catch((err) => console.warn('방문자 수를 못 불러왔어요', err));

// ===== BGM =====
bgm.init({ root: document.querySelector('.bgm'), name: $('bgm-name'), time: $('bgm-time'), play: $('bgm-play') });
$('bgm-play').addEventListener('click', () => {
  if (bgm.playing) { bgm.stop(); $('bgm-state').textContent = '잠깐 멈춤'; return; }
  if (!store.sound) { store.sound = true; save(); drawSound(); }
  bgm.play();
  $('bgm-state').textContent = '지금 재생 중';
});
$('bgm-prev').addEventListener('click', () => { sfx.tap(); bgm.change(-1); });
$('bgm-next').addEventListener('click', () => { sfx.tap(); bgm.change(1); });

// ===== 오늘의 운세 =====
function showLuck(l) {
  const box = $('luck-box');
  box.innerHTML = '';
  box.closest('.luck').classList.add('done');
  const star = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  const d = new Date(`${l.day}T12:00:00+09:00`);
  const wd = '일월화수목금토'[d.getUTCDay()];
  const r = el('div', 'luck-result');
  const head = el('div', 'lk-head');
  head.append(el('span', 'lk-date', `${l.day.replaceAll('-', '.')} (${wd})`), el('b', 'lk-grade', l.grade), el('span', 'lk-score', `${l.total}점`));
  const fields = el('ul', 'lk-fields');
  l.fields.forEach((f) => {
    const li = el('li');
    li.append(el('span', 'lk-name', f.name), el('span', 'lk-star', star(f.s)), el('span', 'lk-line', f.text));
    fields.append(li);
  });
  const lucky = el('dl', 'lk-lucky');
  [['색', l.lucky.color], ['숫자', String(l.lucky.num)], ['시간', l.lucky.time], ['방향', l.lucky.dir], ['장소', l.lucky.place], ['물건', l.lucky.item]]
    .forEach(([k, v]) => { const w = el('div'); w.append(el('dt', '', k), el('dd', '', v)); lucky.append(w); });
  r.append(head, el('p', 'lk-text', l.text), fields, el('p', 'lk-sub', '오늘의 행운'), lucky);
  box.append(r);
  $('luck-btn').disabled = true;
  $('luck-btn').textContent = '내일 또 뽑아요';
}
const had = todayFortune(store);
if (had) showLuck(had);
$('luck-btn').addEventListener('click', async () => {
  if (todayFortune(store)) return;
  $('luck-btn').disabled = true;
  $('capsule').classList.add('shake');
  bloop(500, 700, 0.08); bloop(520, 760, 0.08, 0.1, 0.15); bloop(540, 820, 0.08, 0.1, 0.3);
  await wait(800);
  const l = drawFortune(store);
  save();
  sfx.done();
  showLuck(l);
});

// ===== 발자국 =====
function ago(d) {
  const m = Math.floor((Date.now() - d.getTime()) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.floor(m / 60)}시간 전`;
  return `${Math.floor(m / 1440)}일 전`;
}
function renderFoot(list, fresh = false) {
  const ul = $('foot-list');
  ul.textContent = '';
  if (!list.length) { ul.append(el('li', 'foot-empty', '아직 아무도 없어요. 첫 발자국을 남겨 주세요!')); return; }
  list.forEach((f, i) => {
    const li = el('li', fresh && i === 0 ? 'is-new' : '');
    const who = el('span', 'fa');
    who.innerHTML = avatarOf(f.look, 20);
    who.append(el('span', '', `${f.nick}님이 다녀갔어요`));
    li.append(who, el('small', '', ago(f.at)));
    ul.append(li);
  });
}
let feet = [];
loadFootprints()
  .then((list) => { feet = list; renderFoot(feet); })
  .catch((err) => { console.warn(err); $('foot-list').innerHTML = '<li class="foot-empty">발자국을 불러오지 못했어요.</li>'; });
const footDone = () => { $('foot-btn').disabled = true; $('foot-btn').textContent = '오늘 남겼어요'; };
if (store.footDay === day) footDone();
$('foot-btn').addEventListener('click', async () => {
  if (store.footDay === day) return;
  const name = myName();
  $('foot-btn').disabled = true;
  try {
    await addFootprint(name, loadAv().look);
    store.footDay = day;
    save();
    footDone();
    sfx.done();
    feet.unshift({ nick: name, look: loadAv().look, at: new Date() });
    renderFoot(feet.slice(0, 20), true);
  } catch (err) {
    console.warn(err);
    sfx.error();
    $('foot-btn').disabled = false;
    $('foot-btn').textContent = '다시 남기기';
  }
});

// ===== 탭: 친구 / 답장 노트 =====
$('diary-title').textContent = `${CONFIG.owner}의 답장 노트`;
let qnaLoaded = false;
let allQna = [];
function renderQna(list, found) {
  const box = $('qna-list');
  box.textContent = '';
  $('qna-count').textContent = `전체 ${allQna.length}개`;
  if (!list.length) { box.append(el('p', 'qna-empty', found ? '이 번호표의 답장은 아직 없어요. 공개되면 여기서 보여요!' : '아직 공개된 답장이 없어요. 곧 채워질 거예요!')); $('qna-end').hidden = true; return; }
  list.forEach((x) => {
    const i = allQna.indexOf(x);
    const card = el('article', 'page-card');
    const head = el('header', 'pc-head');
    head.append(el('b', '', 'Q&A'), el('span', 'pc-no', `No.${allQna.length - i}`));
    const q = el('p', 'pc-q');
    q.append(el('span', 'lbl', 'Q.'), document.createTextNode(x.q), el('span', 'pc-from', `from. ${x.from || '익명'}`));
    const a = el('div', 'pc-a');
    a.innerHTML = `<span class="av">${ownerImg()}</span>`;
    const ap = el('p');
    ap.append(el('span', 'lbl', 'A.'), document.createTextNode(x.a), el('small', '', `${CONFIG.owner}의 답장`));
    a.append(ap);
    card.append(head, q, a);
    box.append(card);
  });
  $('qna-end').hidden = false;
  if (!found && list.length > (store.qnaSeen || 0)) $('qna-new').hidden = false;
}

// 번호표로 내 답장 찾기
function renderMyCodes() {
  const box = $('my-codes');
  box.textContent = '';
  const codes = myCodes();
  if (!codes.length) return;
  box.append(el('span', '', '내 번호표'));
  codes.slice(0, 8).forEach((c) => {
    const b = el('button', 'chip', c);
    b.type = 'button';
    b.addEventListener('click', () => { $('find-code').value = c; findCode(); });
    box.append(b);
  });
}
function findCode() {
  const code = $('find-code').value.trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
  const m = $('find-msg');
  m.textContent = '';
  if (code.length !== 6) { m.textContent = '번호표 6자리를 적어 주세요.'; sfx.error(); return; }
  if (Date.now() < qnaOpenTime) { m.textContent = `답장 노트는 ${CONFIG.qnaOpenLabel}에 열려요. 그때 이 번호로 다시 찾아 주세요!`; sfx.tap(); return; }
  if (!qnaLoaded) { m.textContent = '답장을 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.'; return; }
  const hits = allQna.filter((x) => String(x.id).toUpperCase().startsWith(code));
  renderQna(hits, true);
  m.textContent = hits.length ? `번호표 ${code}의 답장이에요 ♡` : '';
  const all = el('button', 'mini-btn', '전체 보기');
  all.type = 'button';
  all.addEventListener('click', () => { $('find-msg').textContent = ''; $('find-code').value = ''; renderQna(allQna); });
  m.append(all);
  if (hits.length) sfx.done(); else sfx.tap();
}
$('finder').addEventListener('submit', (e) => { e.preventDefault(); findCode(); });
renderMyCodes();
const qnaOpenTime = new Date(CONFIG.qnaOpenAt).getTime();
let lockTimer = 0;
function showLocked() {
  const left = qnaOpenTime - Date.now();
  if (left <= 0) { clearInterval(lockTimer); lockTimer = 0; loadDiary(); return; }
  const d = Math.floor(left / 86400000);
  const h = Math.floor(left / 3600000) % 24;
  const m = Math.floor(left / 60000) % 60;
  const sec = Math.floor(left / 1000) % 60;
  const pad = (n) => String(n).padStart(2, '0');
  $('qna-count').textContent = `D-${d + 1}`;
  const box = $('qna-list');
  if (!box.querySelector('.qna-lock')) {
    box.textContent = '';
    const card = el('div', 'qna-lock');
    card.innerHTML = `<span class="lock-av">${ownerImg()}</span>`;
    card.append(
      el('p', 'lock-title', `답장 노트는 ${CONFIG.qnaOpenLabel}부터 열람 가능해요`),
      el('p', 'lock-sub', '그때까지 쪽지 많이 보내 주세요 ♡'),
      el('p', 'lock-sub', '쪽지를 보내면 번호표를 받아요. 열리는 날 위에서 번호표로 내 답장만 바로 찾을 수 있어요.'),
      el('p', 'lock-clock'),
    );
    box.append(card);
  }
  box.querySelector('.lock-clock').textContent = `열리기까지 ${d}일 ${pad(h)}:${pad(m)}:${pad(sec)}`;
}
function loadDiary() {
  if (Date.now() < qnaOpenTime) {
    showLocked();
    if (!lockTimer) lockTimer = setInterval(showLocked, 1000);
    return;
  }
  loadQna()
    .then((list) => { qnaLoaded = true; allQna = list; renderQna(list); window.__qnaCount = list.length; })
    .catch((err) => { console.warn(err); $('qna-list').innerHTML = '<p class="qna-empty">답장을 불러오지 못했어요.</p>'; });
}
loadDiary();
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
  const k = t.dataset.tab;
  document.querySelectorAll('.tab').forEach((b) => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', String(b === t)); });
  $('tab-friends').hidden = k !== 'friends';
  $('tab-qna').hidden = k !== 'qna';
  sfx.tap();
  if (k === 'qna') {
    renderMyCodes();
    if (!qnaLoaded) loadDiary();
    $('qna-new').hidden = true;
    if (window.__qnaCount != null) { store.qnaSeen = window.__qnaCount; save(); }
  }
}));

// ===== 접속 화면 =====
// 구름 표정: 기다릴 땐 깜빡깜빡, 접속하는 동안 바뀌어요
let cloudMood = 'normal';
const face = (k) => { cloudMood = k; $('splash-logo').innerHTML = cloudFace(k, 5); };
face('normal');
const blinker = setInterval(() => {
  if (cloudMood !== 'normal' || $('page-login').hidden) return;
  $('splash-logo').innerHTML = cloudFace('blink', 5);
  setTimeout(() => { if (cloudMood === 'normal') $('splash-logo').innerHTML = cloudFace('normal', 5); }, 140);
}, 2600);
let looker = 0;
$('login-nick').maxLength = CONFIG.nickMax;
$('login-nick').value = store.nick;
$('auto-login').checked = !!store.autoLogin;
const CONN = ['서버에 접속하는 중', '친구 목록 불러오는 중', `${CONFIG.owner}님 찾는 중`];
async function connect() {
  $('login-form').hidden = true;
  $('connecting').hidden = false;
  const t = $('conn-text');
  for (let i = 0; i < CONN.length; i++) {
    t.textContent = CONN[i];
    clearInterval(looker);
    if (i === 0) face('focus');
    if (i === 1) { let l = 0; face('lookL'); looker = setInterval(() => face((l = 1 - l) ? 'lookR' : 'lookL'), 200); }
    if (i === 2) face('wow');
    $('conn-fill').style.width = `${((i + 1) / (CONN.length + 1)) * 100}%`;
    bloop(500 + i * 120, 700 + i * 160, 0.08, 0.06);
    await wait(store.autoLogin ? 380 : 520);
  }
  clearInterval(looker);
  face('happy');
  $('splash-logo').classList.add('yay');
  $('conn-fill').style.width = '100%';
  t.textContent = '접속 완료!';
  t.classList.add('done');
  sfx.open();
  await wait(450);
  $('page-login').classList.add('leaving');
  await wait(380);
  $('page-login').hidden = true;
  showList();
}
$('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  store.nick = $('login-nick').value.trim().slice(0, CONFIG.nickMax);
  store.autoLogin = $('auto-login').checked;
  save();
  showNick(!store.nick);
  $('login-nick').blur();
  connect();
});
if (store.autoLogin) connect();

// ===== 놀이방 =====
async function showTopScore() {
  try {
    const list = await loadScores();
    $('pd-top').textContent = list.length ? `지금 1위 · ${list[0].name} ${list[0].score}점` : '아직 1위가 없어요! 첫 기록 도전';
  } catch (err) {
    console.warn(err);
    $('pd-top').textContent = '눈송이 받고 순위표에 이름 올리기';
  }
}
showTopScore();
$('open-play').addEventListener('click', () => {
  sfx.open();
  if (bgm.playing) { bgm.stop(); $('bgm-state').textContent = '잠깐 멈춤'; }
  if (!$('play-frame').src) $('play-frame').src = 'play.html';
  $('play-page').hidden = false;
});
window.addEventListener('message', (e) => {
  if (e.data === 'close-avatar') { closeAvatar(); return; }
  if (e.data === 'avatar-music-on' || e.data === 'avatar-music-off') { window.avatarMusic.set(e.data === 'avatar-music-on'); return; }
  if (e.source !== $('play-frame').contentWindow) return;
  if (e.data === 'close-play') { sfx.back(); $('play-page').hidden = true; showTopScore(); }
  if (e.data === 'scores-updated') showTopScore();
});
