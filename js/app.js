// ===== Puffy Buddy: 친구 목록, 대화창, 쪽지 보내기 =====
import { shrinkPhoto, openViewer } from './photo.js';
import { CONFIG, EMOTES, GREETING, AUTO_CHAT } from './config.js';
import { pix, cloudFace } from './pixels.js';
import { bgm } from './bgm.js';
import { todayFortune, drawFortune, todayKey } from './fortune.js';
import { loadAv, attendToday, avatarOf } from './avatar-store.js';
import { initExtras } from './extras.js';
import { initStory, storyChatItems, markDmsSeen, getUid } from './story.js?v=1227e';
import { countVisit, loadFootprints, addFootprint, loadQna, loadScores, watchStatus, loadQnaHearts, setQnaHeart } from './live.js?v=1227e';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${DAYS[d.getDay()]}`;
const fmtTime = (d) => `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${pad(d.getMinutes())}`;
const len = (s) => [...s].length;

// ----- 이 기기에만 저장되는 것 -----
const KEY = 'puffy-buddy:v1';
const store = Object.assign({ sound: true, sent: [], bot: [], botSeen: [], lastSend: 0, day: '', dayCount: 0, visits: 0, nick: '', draft: '' }, JSON.parse(localStorage.getItem(KEY) || '{}'));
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
  drawSign();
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
// 언덕 위 나무 팻말: 누르면 작은 창에서 대화명 바꾸기
function drawSign() {
  const el = $('ns-name');
  if (!el) return;
  const n = myName();
  el.textContent = n;
  el.className = n.length > 8 ? 'xs' : n.length > 5 ? 's' : '';
  $('name-sign').classList.toggle('anon', !store.nick);
}
$('name-sign').addEventListener('click', () => {
  sfx.tap();
  $('np-input').maxLength = CONFIG.nickMax;
  $('np-input').value = store.nick;
  $('name-pop').hidden = false;
  setTimeout(() => $('np-input').focus(), 50);
});
const closePop = () => { $('np-input').blur(); $('name-pop').hidden = true; };
$('np-no').addEventListener('click', () => { sfx.tap(); closePop(); });
$('name-pop').addEventListener('click', (e) => { if (e.target === $('name-pop')) closePop(); });
$('np-form').addEventListener('submit', (e) => {
  e.preventDefault();
  store.nick = $('np-input').value.trim().slice(0, CONFIG.nickMax);
  save();
  closePop();
  showNick(!store.nick);
  syncNames();
  $('name-sign').classList.remove('pop'); void $('name-sign').offsetWidth; $('name-sign').classList.add('pop');
  sfx.done();
});
showNick(!store.nick);
// 쪽지·엽서·발자국 칸 옆의 이름: 어디서 바꿔도 같이 바뀌어요 (비우면 익명)
const nameIns = [...document.querySelectorAll('[data-name]')];
function syncNames(from) { nameIns.forEach((i) => { if (i !== from) i.value = store.nick; i.maxLength = CONFIG.nickMax; }); }
nameIns.forEach((i) => i.addEventListener('input', () => {
  store.nick = i.value.trim().slice(0, CONFIG.nickMax);
  save();
  syncNames(i);
  showNick(!store.nick);
}));
syncNames();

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
  const bub = el('div', 'bub');
  if (item.photos && item.photos.length) {
    const ph = el('span', `bub-photos n${item.photos.length}`);
    item.photos.forEach((src) => {
      const b = el('button', 'bub-photo');
      b.type = 'button';
      b.setAttribute('aria-label', '사진 크게 보기');
      const im = el('img');
      im.src = src;
      im.alt = '보낸 사진';
      b.append(im);
      b.addEventListener('click', () => openViewer(src));
      ph.append(b);
    });
    bub.append(ph);
  }
  else if (item.photoCount) bub.append(el('span', 'bub-gone', `사진 ${item.photoCount}장`));
  if (item.text) bub.append(el('span', 'bub-text', item.text));
  if (!item.text && item.photos) bub.classList.add('only-photo');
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
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function dayLine(d) {
  const p = el('div', 'day-line');
  p.append(el('span', '', `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`));
  log.append(p);
}
let lastDay = '';
const dayCheck = (at) => { const d = new Date(at); const k = dayKey(d); if (k !== lastDay) { lastDay = k; dayLine(d); } };
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// 닷지♡가 '입력 중' 점을 보이다가 한 줄씩 보내요
async function typeLines(lines, token) {
  for (let i = 0; i < lines.length; i++) {
    const typing = inRow('', i === 0);
    typing.bub.classList.add('typing');
    typing.bub.innerHTML = '<i></i><i></i><i></i>';
    scrollEnd();
    await wait(Math.min(1500, 450 + len(lines[i]) * 28));
    if (token !== logToken) { typing.row.remove(); return false; }
    typing.bub.classList.remove('typing');
    typing.bub.textContent = lines[i];
    typing.row.classList.add('arrive');
    bloop(620, 900, 0.07, 0.06);
    scrollEnd();
    await wait(260);
    if (token !== logToken) return false;
  }
  return true;
}
// 보낸 닷지♡ 말은 기록해 둬서 다음에 열어도 그대로 보여요
async function botSay(lines, token, tag) {
  const at = Date.now();
  dayCheck(at);
  if (tag) { store.botSeen = [tag, ...store.botSeen].slice(0, 60); }
  store.bot = [{ at, lines }, ...store.bot].slice(0, 80);
  save();
  return typeLines(lines, token);
}
// 받침에 맞춰 조사 붙이기
const batchim = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; };
const JOSA = { 이: ['이', '가'], 이라도: ['이라도', '라도'], 이다: ['이다', '다'], 은: ['은', '는'], 을: ['을', '를'] };
// 메뉴는 최근에 나온 건 빼고 골라요
function pickMenu(list) {
  const recent = store.recentMenus || [];
  const fresh = list.filter((m) => !recent.includes(m));
  const m = pick(fresh.length ? fresh : list);
  store.recentMenus = [m, ...recent].slice(0, 20);
  return m;
}
function fillLines(set, menus) {
  const menu = menus && set.some((t) => t.includes('{menu')) ? pickMenu(menus) : '';
  const year = new Date().getFullYear();
  return set.map((t) => t
    .replace(/\{menu:([^}]+)\}/g, (_, j) => menu + (JOSA[j] ? JOSA[j][batchim(menu) ? 0 : 1] : j))
    .replaceAll('{menu}', menu).replaceAll('{year}', year));
}
// 같은 묶음이 연달아 나오지 않게
function pickSet(id, sets) {
  const last = (store.lastSet || {})[id];
  const pool = sets.length > 1 ? sets.filter((_, i) => i !== last) : sets;
  const set = pick(pool);
  store.lastSet = { ...(store.lastSet || {}), [id]: sets.indexOf(set) };
  return set;
}
// 지금 열었을 때 닷지♡가 먼저 보낼 말
async function autoOnOpen(token) {
  const now = new Date();
  const today = dayKey(now);
  const prevDay = store.lastChatDay;
  store.lastChatDay = today;
  save();
  // 처음 온 날엔 첫 인사만 (자동 메시지는 다음에 다시 왔을 때부터)
  if (dayKey(new Date(store.chatStart)) === today) return;
  const md = today.slice(5);
  const special = AUTO_CHAT.special[md];
  if (special && !store.botSeen.includes(`special:${today}`)) {
    await wait(500);
    if (!(await botSay(fillLines(pickSet(`sp${md}`, special)), token, `special:${today}`))) return;
  } else if (prevDay && prevDay !== today && !store.botSeen.includes(`revisit:${today}`)) {
    const gap = (new Date(`${today}T00:00:00`) - new Date(`${prevDay}T00:00:00`)) / 86400000;
    const far = gap >= AUTO_CHAT.longAwayDays;
    await wait(500);
    const set = far ? pickSet('longAway', AUTO_CHAT.longAway) : pickSet('revisit', AUTO_CHAT.revisit);
    if (!(await botSay(fillLines(set), token, `revisit:${today}`))) return;
  }
  const h = now.getHours();
  const slot = (AUTO_CHAT.slots || []).find((x) => h >= x.from && h < x.to);
  if (slot && !store.botSeen.includes(`${slot.id}:${today}`)) {
    await wait(500);
    await botSay(fillLines(pickSet(slot.id, slot.lines), slot.menus), token, `${slot.id}:${today}`);
  }
}

async function renderLog() {
  const token = ++logToken;
  log.textContent = '';
  lastDay = '';
  if (!store.chatStart) { store.chatStart = store.sent.length ? store.sent[store.sent.length - 1].at : Date.now(); save(); }
  dayCheck(store.chatStart);
  sysLine(`${CONFIG.owner}님과 대화를 시작했어요 · 쪽지는 ${CONFIG.owner}만 볼 수 있어요`);
  if (store.greeted) {
    GREETING.forEach((t, i) => inRow(t, i === 0));
  } else {
    // 처음 열면 한 줄씩 입력하는 것처럼 보내요
    if (!(await typeLines(GREETING, token))) return;
    store.greeted = true;
    save();
  }
  // 내가 보낸 쪽지와 닷지♡ 말을 시간 순서대로, 날짜가 바뀌면 날짜 선
  const items = [
    ...store.sent.map((s) => ({ at: s.at, out: s })),
    ...store.bot.map((b) => ({ at: b.at, lines: b.lines })),
    ...storyChatItems().map((x) => ({ at: x.at, story: x })),
  ].sort((a, b) => a.at - b.at);
  items.forEach((it) => {
    dayCheck(it.at);
    if (it.story) storyRow(it.story);
    else if (it.out) outRow(it.out);
    else it.lines.forEach((t, i) => inRow(t, i === 0));
  });
  requestAnimationFrame(scrollEnd);
  markDmsSeen();
  await autoOnOpen(token);
}
// 스토리 답장(내 말풍선)과 닷지♡의 답: 어떤 스토리인지 작게 붙여요
function storyRow(x) {
  const quote = el('span', 'story-quote', x.quote);
  if (x.kind === 'out') {
    const { row } = outRow({ at: x.at, text: x.text });
    row.querySelector('.bub').prepend(quote);
  } else {
    const { bub } = inRow(x.text, true);
    if (x.quote) bub.prepend(quote);
  }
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

// ===== 사진 붙이기 =====
let photos = []; // { full, thumb }
let photoBusy = false;
function drawTray() {
  const tray = $('photo-tray');
  tray.textContent = '';
  tray.hidden = !photos.length && !photoBusy;
  photos.forEach((p, i) => {
    const t = el('span', 'tray-item');
    const im = el('img');
    im.src = p.thumb;
    im.alt = `붙인 사진 ${i + 1}`;
    const x = el('button', 'tray-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', `사진 ${i + 1} 빼기`);
    x.addEventListener('click', () => { sfx.back(); photos.splice(i, 1); drawTray(); });
    t.append(im, x);
    tray.append(t);
  });
  if (photoBusy) tray.append(el('span', 'tray-wait', '사진 줄이는 중…'));
  else if (photos.length) tray.append(el('span', 'tray-note', `사진 ${photos.length}/${CONFIG.maxPhotos} · ${CONFIG.owner}만 볼 수 있어요`));
  $('photo-btn').classList.toggle('on', photos.length > 0);
}
$('photo-btn').addEventListener('click', () => {
  if (photoBusy) return;
  if (photos.length >= CONFIG.maxPhotos) { sfx.error(); formMsg(`사진은 쪽지 하나에 ${CONFIG.maxPhotos}장까지예요.`); return; }
  sfx.tap();
  $('photo-input').click();
});
$('photo-input').addEventListener('change', async (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  if (!files.length) return;
  const room = CONFIG.maxPhotos - photos.length;
  if (files.length > room) formMsg(`사진은 ${CONFIG.maxPhotos}장까지라 앞의 ${room}장만 붙였어요.`);
  else formMsg('');
  photoBusy = true;
  drawTray();
  for (const f of files.slice(0, room)) {
    try { photos.push(await shrinkPhoto(f, CONFIG.photoBytes)); }
    catch (err) { console.warn(err); sfx.error(); formMsg(`${err.message || '사진을 붙이지 못했어요'}. 다른 사진으로 해 주세요.`); }
  }
  photoBusy = false;
  drawTray();
  if (photos.length) sfx.done();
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
  if (photoBusy) return '사진을 줄이는 중이에요. 잠깐만요!';
  if (!photos.length && len(text) < 2) return '두 글자 이상 적어 주세요.';
  if (len(text) > CONFIG.maxLength) return `${CONFIG.maxLength}자까지만 보낼 수 있어요.`;
  const left = Math.ceil((store.lastSend + CONFIG.cooldownSec * 1000 - Date.now()) / 1000);
  if (left > 0) return `조금만 쉬었다가 보내 주세요. (${left}초)`;
  if (store.day === new Date().toDateString() && store.dayCount >= CONFIG.dailyLimit) return `오늘은 쪽지를 ${CONFIG.dailyLimit}통까지 보낼 수 있어요. 내일 또 와 주세요!`;
  return '';
}

async function sendToServer(text, nickname, pics) {
  const [{ db }, fs] = await Promise.all([
    import('./firebase.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'),
  ]);
  const data = { text, nickname, createdAt: fs.serverTimestamp(), read: false };
  if (pics.length) data.photos = pics;
  const ref = await fs.addDoc(fs.collection(db, 'notes'), data);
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
  const sending = photos;
  const item = { text, nickname: store.nick, at: Date.now() };
  if (sending.length) item.photos = sending.map((p) => p.thumb);
  dayCheck(item.at);
  const bubble = outRow(item, 'wait');
  photos = [];
  drawTray();
  msg.value = '';
  onType();
  scrollEnd();
  sfx.send();

  let ok = true;
  await Promise.all([
    sendToServer(item.text, item.nickname, sending.map((p) => p.full)).then((id) => { item.code = codeOf(id); }).catch((err) => { console.error(err); ok = false; }),
    wait(700),
  ]);
  busy = false;
  $('send-btn').disabled = false;

  if (!ok) {
    bubble.setState('fail');
    sfx.error();
    formMsg('쪽지를 보내지 못했어요. 쓴 글을 다시 넣어 뒀으니 잠시 뒤 다시 눌러 주세요.');
    msg.value = text;
    photos = sending;
    drawTray();
    onType();
    setTimeout(() => bubble.row.remove(), 2500);
    return;
  }

  bubble.setState('ok');
  sfx.done();
  soapBubbles();
  const today = new Date().toDateString();
  store.dayCount = store.day === today ? store.dayCount + 1 : 1;
  store.day = today;
  store.lastSend = Date.now();
  store.sent.unshift(item);
  store.sent = store.sent.slice(0, 50);
  // 작은 사진은 최근 쪽지 10개까지만 내 기기에 남겨요 (저장 공간 아끼기)
  store.sent.forEach((x, i) => { if (i >= 10 && x.photos) { x.photoCount = x.photos.length; delete x.photos; } });
  try { save(); } catch (err) { console.warn(err); store.sent.forEach((x) => { if (x.photos) { x.photoCount = x.photos.length; delete x.photos; } }); save(); }
  // 새벽에 보내면 닷지♡가 걱정해요 (그날 밤 한 번), 많이 보낸 날엔 고마워해요 (하루 한 번)
  const now = new Date();
  const dk = dayKey(now);
  const replies = [];
  const firstDay = dayKey(new Date(store.chatStart)) === dk;
  if (!firstDay && AUTO_CHAT.dawn && now.getHours() >= AUTO_CHAT.dawn.from && now.getHours() < AUTO_CHAT.dawn.to && !store.botSeen.includes(`dawn:${dk}`)) replies.push(['dawn', AUTO_CHAT.dawn.lines]);
  if (!firstDay && store.dayCount >= AUTO_CHAT.manyNotes.many && !store.botSeen.includes(`many:${dk}`)) replies.push(['many', AUTO_CHAT.manyNotes.lines]);
  for (const [id, sets] of replies) {
    await wait(1400);
    await botSay(fillLines(pickSet(id, sets)), logToken, `${id}:${dk}`);
  }
});

// ===== 미니홈피 카드 =====
const MOODS = { 설렘: '♡', 행복: '☀', 졸림: 'z z', 바쁨: '!!', 우울: '☂', 신남: '♪' };
$('hompy-title').textContent = `${CONFIG.owner}'s ROOM`;
$('hompy-pic').innerHTML = ownerImg();
$('mood').textContent = `${MOODS[CONFIG.mood] || '♡'} ${CONFIG.mood}`;
$('hompy-intro').textContent = CONFIG.ownerMood;
$('hompy-chat').addEventListener('click', () => { sfx.open(); showChat(); });

// 우체통, 소개 카드, 방명록 엽서
initExtras({ sfx, myName, ownerImg });
$('hero-name').textContent = CONFIG.owner;

// 첫 화면에 보일 것 고르기 (config.js 의 features)
const FEAT = Object.assign({ story: true, bgm: true, luck: true, mail: true, notice: true, me: true }, CONFIG.features || {});
for (const [k, on] of Object.entries(FEAT)) $('page-list').classList.toggle(`no-${k}`, !on);
$('story-ring').hidden = false;

// 닷지♡ 스토리 (하트, 답장 → 대화창)
if (FEAT.story) initStory({
  sfx, ownerImg, owner: CONFIG.owner,
  nick: () => store.nick,
  openChat: () => showChat(),
  refreshChat: () => { if (!$('page-chat').hidden) renderLog(); },
});
else $('story-ring').addEventListener('click', () => { sfx.tap(); $('hompy-pic').click(); });

// 작은 메뉴 네 칸
document.querySelectorAll('.menu4 [data-go]').forEach((b) => b.addEventListener('click', () => {
  sfx.tap();
  const go = b.dataset.go;
  if (go === 'qna') { document.querySelector('.tab[data-tab=qna]').click(); return; }
  const target = $({ board: 'board-sec', luck: 'luck-sec', foot: 'foot-sec' }[go]);
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  target.classList.remove('flash'); void target.offsetWidth; target.classList.add('flash');
}));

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
  const mood = $('owner-mood');
  mood.textContent = '';
  if (s) { const mk = document.createElement('mark'); mk.className = 'hl'; mk.textContent = s.text; mood.append(mk); }
  else mood.textContent = CONFIG.ownerMood;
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
const PAGE = 10;
let qView = { tag: '전체', query: '', code: '', shown: PAGE };
// 정렬: 최신순(new) / 오래된 순(old), 이 기기에 기억해요
let qSort = localStorage.getItem('puffy-buddy:qna-sort') === 'old' ? 'old' : 'new';
const dt = (d) => { const t = d?.toDate ? d.toDate() : d ? new Date(d) : null; if (!t) return ''; const p = (n) => String(n).padStart(2, '0'); return `${t.getFullYear()}.${p(t.getMonth() + 1)}.${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}`; };
function qnaFiltered() {
  let list = allQna;
  if (qView.tag !== '전체') list = list.filter((x) => (x.tags || []).includes(qView.tag));
  if (qView.code) list = list.filter((x) => String(x.id).toUpperCase().startsWith(qView.code));
  else if (qView.query) {
    const w = qView.query.toLowerCase();
    list = list.filter((x) => [x.q, x.a, x.from].some((t) => String(t || '').toLowerCase().includes(w)));
  }
  return qSort === 'old' ? [...list].reverse() : list;
}
// 해시태그 줄 대신: 전체 개수 + 정렬 버튼
function renderTags() {
  const n = qnaFiltered().length;
  const searching = qView.query || qView.code;
  $('qna-total').textContent = searching ? `찾은 답장 ${n}개 / 전체 ${allQna.length}개` : `전체 ${allQna.length}개`;
}
function clampText(cls, text, label) {
  const wrap = el('div', `clamp ${cls}`);
  wrap.append(el('span', 'lbl', label), el('span', 'txt', text));
  return wrap;
}
function renderQna() {
  const box = $('qna-list');
  box.textContent = '';
  $('qna-count').textContent = '';
  renderTags();
  const list = qnaFiltered();
  const searching = qView.query || qView.code;
  if (!list.length) {
    box.append(el('p', 'qna-empty', qView.code ? '이 번호표의 답장은 아직 없어요. 공개되면 여기서 보여요!' : searching ? '찾는 답장이 없어요. 다른 단어로 찾아 볼까요?' : allQna.length ? '이 주제의 답장은 아직 없어요.' : '아직 공개된 답장이 없어요. 곧 채워질 거예요!'));
    $('qna-end').hidden = true; $('qna-more').hidden = true; return;
  }
  list.slice(0, qView.shown).forEach((x) => {
    const i = allQna.indexOf(x);
    const card = el('article', 'page-card');
    card.append(el('span', 'pc-tape'));
    // 위 한 줄: 번호 · 보낸 사람 · 날짜 (작게)
    const top = el('div', 'pc-top');
    const who = el('span', 'pc-who');
    who.append(el('span', 'pc-no', `No.${allQna.length - i}`), el('span', '', `from. ${x.from || '익명'}`));
    if (x.edited) who.append(el('span', 'pc-cut', '✂ 일부만 공개'));
    top.append(who, el('time', 'pc-date', dt(x.askedAt)));
    const q = el('div', 'pc-q');
    q.append(clampText('q', x.q, 'Q.'));
    const a = el('div', 'pc-a');
    a.innerHTML = `<span class="av">${ownerImg()}</span>`;
    const ap = el('div', 'pc-ap');
    const sign = el('div', 'pc-meta');
    sign.append(heartBtn(x.id), el('time', 'pc-date', dt(x.publishedAt)));
    ap.append(clampText('a', x.a, 'A.'), sign);
    a.append(ap);
    card.append(top, q, a);
    box.append(card);
  });
  // 4줄 넘는 글은 접어 두고 "펼치기"
  measureClamps();
  const left = list.length - qView.shown;
  $('qna-more').hidden = left <= 0;
  $('qna-more').textContent = `더보기 ▼ (${left}개 더)`;
  $('qna-end').hidden = left > 0;
  if (!searching && allQna.length > (store.qnaSeen || 0)) $('qna-new').hidden = false;
}
function measureClamps() {
  if ($('tab-qna').hidden) return; // 보일 때 다시 재요
  $('qna-list').querySelectorAll('.clamp:not(.measured)').forEach((c) => {
    c.classList.add('measured');
    if (c.scrollHeight <= c.clientHeight + 2) return;
    const btn = el('button', 'unfold', '펼치기 ▼');
    btn.type = 'button';
    btn.addEventListener('click', () => { const open = c.classList.toggle('open'); btn.textContent = open ? '접기 ▲' : '펼치기 ▼'; sfx.tap(); });
    c.after(btn);
  });
}
$('diary-back').addEventListener('click', () => document.querySelector('.tab[data-tab=friends]').click());
// ⋯ 눌러서 정렬 고르기
function drawSort() {
  document.querySelectorAll('#sort-menu [data-sort]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.sort === qSort)));
  $('sort-label').textContent = qSort === 'old' ? '오래된 순' : '최신순';
}
function closeSort() { $('sort-menu').hidden = true; $('sort-btn').setAttribute('aria-expanded', 'false'); }
$('sort-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  const open = $('sort-menu').hidden;
  $('sort-menu').hidden = !open;
  $('sort-btn').setAttribute('aria-expanded', String(open));
  sfx.tap();
});
document.querySelectorAll('#sort-menu [data-sort]').forEach((b) => b.addEventListener('click', () => {
  qSort = b.dataset.sort;
  localStorage.setItem('puffy-buddy:qna-sort', qSort);
  qView.shown = PAGE;
  drawSort();
  closeSort();
  sfx.done();
  renderQna();
  $('tab-qna').scrollTop = 0;
}));
document.addEventListener('click', (e) => { if (!$('sort-menu').hidden && !e.target.closest('#sort-menu')) closeSort(); });
drawSort();
$('qna-more').addEventListener('click', () => { qView.shown += PAGE; sfx.tap(); renderQna(); });

// 번호표로 내 답장 찾기
function renderMyCodes() {
  const box = $('my-codes');
  if (!box) return; // 12/24부터 번호표 칩은 숨겨요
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
  const raw = $('find-code').value.trim();
  const m = $('find-msg');
  m.textContent = '';
  if (Date.now() < qnaOpenTime) { m.textContent = `답장 노트는 ${CONFIG.qnaOpenLabel}에 열려요. 그때 다시 찾아 주세요!`; sfx.tap(); return; }
  if (!qnaLoaded) { m.textContent = '답장을 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.'; return; }
  // 12/24 공개 후엔 번호표 없이 단어로만 찾아요
  qView = { tag: '전체', query: raw, code: '', shown: PAGE };
  renderQna();
  const n = qnaFiltered().length;
  if (raw) {
    m.textContent = `"${raw}" 찾은 답장 ${n}개`;
    const all = el('button', 'mini-btn', '전체 보기');
    all.type = 'button';
    all.addEventListener('click', () => { $('find-msg').textContent = ''; $('find-code').value = ''; qView = { tag: '전체', query: '', code: '', shown: PAGE }; renderQna(); });
    m.append(all);
  }
  if (n) sfx.done(); else sfx.tap();
}
$('finder').addEventListener('submit', (e) => { e.preventDefault(); $('find-code').blur(); findCode(); });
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
      el('p', 'lock-sub', '열리는 날 여기서 닷지♡의 답장을 모두 볼 수 있어요. 단어로 검색도 돼요.'),
      el('p', 'lock-clock'),
    );
    box.append(card);
  }
  box.querySelector('.lock-clock').textContent = `열리기까지 ${d}일 ${pad(h)}:${pad(m)}:${pad(sec)}`;
}
// ----- 답장 노트 하트: 한 사람(익명 번호)이 글마다 한 번, 다시 누르면 취소 -----
const HK = 'puffy-buddy:qna-hearts';
let myHearts = new Set(JSON.parse(localStorage.getItem(HK) || '[]'));
let heartCounts = {};
const heartBusy = new Set();
const saveHearts = () => localStorage.setItem(HK, JSON.stringify([...myHearts]));
const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.8 8 3.1 4 7 4c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.9 0 6.2 4 4.6 7.7C19.5 16.4 12 21 12 21z"/></svg>';
function heartBtn(id) {
  const b = el('button', 'qh');
  b.type = 'button';
  b.dataset.qh = id;
  drawHeart(b);
  return b;
}
function drawHeart(b) {
  const id = b.dataset.qh;
  const on = myHearts.has(id);
  const n = Math.max(0, heartCounts[id] || 0);
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', `하트 ${n}개${on ? ', 내가 누름' : ''}`);
  b.innerHTML = `${HEART_SVG}<b>${n}</b>`;
}
const redrawHearts = (id) => document.querySelectorAll(id ? `[data-qh="${id}"]` : '[data-qh]').forEach(drawHeart);
$('qna-list').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-qh]');
  if (!b) return;
  const id = b.dataset.qh;
  if (heartBusy.has(id)) return;
  heartBusy.add(id);
  const on = !myHearts.has(id);
  // 먼저 화면부터 바꾸고, 저장이 안 되면 되돌려요
  if (on) myHearts.add(id); else myHearts.delete(id);
  heartCounts[id] = (heartCounts[id] || 0) + (on ? 1 : -1);
  redrawHearts(id);
  if (on) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); sfx.tap(); }
  try {
    const uid = await getUid();
    if (!uid) throw new Error('no uid');
    await setQnaHeart(id, uid, on);
    saveHearts();
  } catch (err) {
    console.warn('하트 저장 실패', err);
    // 이미 눌러 둔 하트(다른 브라우저 저장이 지워진 경우 등)면 눌린 걸로 맞춰요
    const fresh = await loadQnaHearts().catch(() => null);
    if (on) myHearts.delete(id); else myHearts.add(id);
    if (fresh) heartCounts = fresh; else heartCounts[id] = (heartCounts[id] || 0) + (on ? -1 : 1);
    if (on && err?.code === 'permission-denied') myHearts.add(id);
    saveHearts();
    redrawHearts(id);
  } finally { heartBusy.delete(id); }
});

function loadDiary() {
  if (Date.now() < qnaOpenTime) {
    showLocked();
    if (!lockTimer) lockTimer = setInterval(showLocked, 1000);
    return;
  }
  loadQna()
    .then((list) => { qnaLoaded = true; allQna = list; renderQna(); window.__qnaCount = list.length; })
    .then(() => loadQnaHearts().then((c) => { heartCounts = c; redrawHearts(); }).catch((err) => console.warn('하트 수를 못 불러왔어요', err)))
    .catch((err) => { console.warn(err); $('qna-list').innerHTML = '<p class="qna-empty">답장을 불러오지 못했어요.</p>'; });
}
loadDiary();
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
  const k = t.dataset.tab;
  document.querySelectorAll('.tab').forEach((b) => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', String(b === t)); });
  $('tab-friends').hidden = k !== 'friends';
  $('tab-qna').hidden = k !== 'qna';
  $('page-list').classList.toggle('qna-mode', k === 'qna');
  if (k === 'qna') $('tab-qna').scrollTop = 0;
  if (k === 'qna') measureClamps();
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
  syncNames();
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
