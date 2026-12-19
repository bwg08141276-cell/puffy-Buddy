// ===== 우체통(공지 편지), 닷지♡ 소개 카드, 방명록 엽서 =====
import { CONFIG, PROFILE } from './config.js';
import { mailbox } from './pixels.js';
import { loadAv, avatarOf } from './avatar-store.js';
import { loadMail, loadCards, addCard } from './live.js';
import { todayKey } from './fortune.js';

const $ = (id) => document.getElementById(id);
const KEY = 'puffy-buddy:extra';
const box = Object.assign({ readMail: [], cardDay: '', cardCount: 0, cardLast: 0, cardColor: 'sky' }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(box));
const pad = (n) => String(n).padStart(2, '0');
const dt = (d) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
function ago(d) {
  const m = Math.floor((Date.now() - d.getTime()) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.floor(m / 60)}시간 전`;
  return `${Math.floor(m / 1440)}일 전`;
}
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
const kindOf = (k) => CONFIG.mailKinds[k] || CONFIG.mailKinds.news;
const MAIL = 'images/mail2/';
const COOKIES = ['face', 'paw', 'sit', 'fish'];
const heartSrc = (k) => `${MAIL}heart-${k.heart || 'pink'}.png`;
// 편지 그림 미리 불러 두기 (봉투가 열릴 때 깜빡이지 않게)
['env0', 'env1', 'env2', 'env3', ...COOKIES.map((c) => `cookie-${c}`), 'heart-pink', 'heart-blue', 'heart-green', 'heart-yellow'].forEach((n) => { const i = new Image(); i.src = `${MAIL}${n}.png`; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function initExtras({ sfx, myName, ownerImg }) {
  // ================= 우체통 =================
  let mail = [];
  let current = null;
  const isRead = (m) => box.readMail.includes(m.id);
  const unread = () => mail.filter((m) => !isRead(m));

  function drawBox() {
    const n = unread().length;
    $('mb-pic').innerHTML = mailbox(n > 0, n > 0, 3);
    $('open-mail').classList.toggle('has-new', n > 0);
    $('mb-new').hidden = n === 0;
    $('open-mail').setAttribute('aria-label', !mail.length ? '우체통 (편지 없음)' : n ? `우체통: 새 편지 ${n}통` : `우체통: 지난 편지 ${mail.length}통`);
  }
  loadMail()
    .then((list) => { mail = list; drawBox(); })
    .catch((err) => { console.warn(err); $('mb-pic').innerHTML = mailbox(false, false, 3); });

  const view = (name) => {
    $('env-stage').hidden = name !== 'env';
    $('letter').hidden = name !== 'letter';
    $('mail-list').hidden = name !== 'list';
    $('mail-body').scrollTop = 0;
    $('mail-page').dataset.view = name;
  };

  function showEnvelope(m) {
    current = m;
    const k = kindOf(m.kind);
    $('mail-title').textContent = '새 편지가 왔어요';
    $('env').className = 'env';
    $('env').style.setProperty('--kc', k.color);
    $('env-img').src = `${MAIL}env0.png`;
    $('seal-img').src = heartSrc(k);
    $('env-kind').textContent = `${k.label} · ${pad(m.at.getMonth() + 1)}.${pad(m.at.getDate())}`;
    $('env-kind').style.setProperty('--kc', k.color);
    $('env-hint').textContent = '하트 스티커를 눌러 열어 보세요';
    $('seal').disabled = false;
    view('env');
  }
  function showLetter(m, fresh = false) {
    current = m;
    const k = kindOf(m.kind);
    $('mail-title').textContent = '편지';
    $('letter').className = `letter${fresh ? ' unfold' : ''}`;
    $('letter').style.setProperty('--kc', k.color);
    $('letter-sticker').src = heartSrc(k);
    // 편지마다 쿠키 하나씩 돌아가며
    const n = mail.length - mail.indexOf(m) - 1;
    $('letter-cookie').src = `${MAIL}cookie-${COOKIES[((n % COOKIES.length) + COOKIES.length) % COOKIES.length]}.png`;
    $('letter-kind').textContent = k.label;
    $('letter-title').textContent = m.title;
    $('letter-date').textContent = dt(m.at);
    $('letter-body').textContent = m.body;
    $('letter-sign').textContent = `― ${CONFIG.owner}`;
    if (!isRead(m)) { box.readMail = [m.id, ...box.readMail].slice(0, 100); save(); drawBox(); }
    view('letter');
  }
  function showList() {
    $('mail-title').textContent = `지난 편지 (${mail.length})`;
    const wrap = $('mail-list');
    wrap.textContent = '';
    if (!mail.length) wrap.append(el('p', 'foot-empty', '아직 편지가 없어요.'));
    mail.forEach((m) => {
      const k = kindOf(m.kind);
      const b = el('button', `ml-row${isRead(m) ? '' : ' unread'}`);
      b.type = 'button';
      b.style.setProperty('--kc', k.color);
      const ic = el('span', 'ml-env');
      const img = el('img'); img.src = `${MAIL}${isRead(m) ? 'env3' : 'env0'}.png`; img.alt = '';
      const hi = el('img', 'ml-heart'); hi.src = heartSrc(k); hi.alt = '';
      ic.append(img, hi);
      const txt = el('span', 'ml-text');
      txt.append(el('b', '', m.title), el('small', '', `${k.label} · ${dt(m.at)}`));
      b.append(ic, txt, el('span', 'ml-state', isRead(m) ? '읽음' : 'NEW'));
      b.addEventListener('click', () => { sfx.tap(); if (isRead(m)) showLetter(m); else showEnvelope(m); });
      wrap.append(b);
    });
    view('list');
  }
  $('open-mail').addEventListener('click', () => {
    sfx.open();
    $('mail-page').hidden = false;
    const u = unread();
    if (u.length) showEnvelope(u[0]); else showList();
  });
  $('seal').addEventListener('click', async () => {
    $('seal').disabled = true;
    sfx.tap();
    $('env').classList.add('open');
    $('env-hint').textContent = '';
    const img = $('env-img');
    for (const [f, ms] of [[1, 380], [2, 300], [3, 300]]) { await sleep(ms); img.src = `${MAIL}env${f}.png`; }
    await sleep(420);
    sfx.done();
    showLetter(current, true);
  });
  $('letter-list').addEventListener('click', () => { sfx.tap(); showList(); });
  const closeMail = () => { sfx.back(); $('mail-page').hidden = true; };
  $('mail-close').addEventListener('click', closeMail);
  $('mail-back').addEventListener('click', () => {
    if ($('mail-page').dataset.view === 'list') closeMail();
    else { sfx.back(); showList(); }
  });

  // ================= 닷지♡ 소개 카드 =================
  const front = $('pc-front');
  const back = $('pc-back');
  front.innerHTML = '';
  const fh = el('span', 'bc-head');
  fh.append(el('b', '', `PUFFY BUDDY · ${PROFILE.title}`), el('small', '', PROFILE.no));
  const photo = el('span', 'bc-photo');
  photo.innerHTML = ownerImg();
  const fname = el('span', 'bc-name', CONFIG.owner);
  const fmood = el('span', 'bc-mood', CONFIG.ownerMood);
  const holo = el('span', 'bc-holo', 'since 2002 ☆ puffy buddy ☆ member');
  front.append(fh, photo, fname, fmood, holo, el('span', 'bc-turn', '↻ 뒤집기'));
  const bh = el('span', 'bc-head');
  bh.append(el('b', '', `ABOUT ${CONFIG.owner}`), el('small', '', PROFILE.no));
  const rows = el('span', 'bc-rows');
  PROFILE.rows.forEach(([k, v]) => {
    const r = el('span', 'bc-row');
    let val;
    if (Array.isArray(v)) { val = el('span', 'bc-tags'); v.forEach((t) => val.append(el('i', '', `#${t}`))); }
    else val = el('span', '', v);
    r.append(el('em', '', k), val);
    rows.append(r);
  });
  const words = el('span', 'bc-words');
  words.append(el('em', '', '한마디'), el('span', '', PROFILE.words));
  back.append(bh, rows, words);
  if (PROFILE.openChat && PROFILE.openChat.url) {
    const oc = document.createElement('a');
    oc.className = 'bc-chat';
    oc.href = PROFILE.openChat.url;
    oc.target = '_blank';
    oc.rel = 'noopener noreferrer';
    oc.innerHTML = '<i class="bc-chat-ic" aria-hidden="true"></i>';
    oc.append(el('span', '', PROFILE.openChat.label), el('b', '', '↗'));
    oc.addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); });
    back.append(oc);
  }
  back.append(el('span', 'bc-turn', '↻ 앞면'));

  const openCard = () => { sfx.open(); $('flip').classList.remove('flipped'); $('card-page').hidden = false; };
  $('hompy-pic').addEventListener('click', openCard);
  const flipCard = () => { sfx.tap(); $('flip').classList.toggle('flipped'); };
  $('flip-btn').addEventListener('click', flipCard);
  $('flip-btn').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); } });
  $('card-close').addEventListener('click', () => { sfx.back(); $('card-page').hidden = true; });
  $('card-page').addEventListener('click', (e) => { if (e.target === $('card-page')) { sfx.back(); $('card-page').hidden = true; } });

  // ================= 방명록 엽서 =================
  const STEP = 6;
  let cards = [];
  let shown = STEP;
  const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const PINS = ['#ef5b6b', '#2f6fd6', '#3fae7a', '#f2a93b', '#a57be0'];
  function renderCards(freshId) {
    const cork = $('cork');
    cork.textContent = '';
    $('card-count').textContent = cards.length ? `(${cards.length})` : '';
    if (!cards.length) { cork.append(el('p', 'foot-empty', '아직 엽서가 없어요. 첫 엽서를 꽂아 주세요!')); $('card-more').hidden = true; return; }
    cards.slice(0, shown).forEach((c) => {
      const h = hash(c.id);
      const card = el('div', `pcard${c.id === freshId ? ' fresh' : ''}`);
      card.style.setProperty('--bg', CONFIG.cardColors[c.color] || CONFIG.cardColors.sky);
      card.style.setProperty('--tilt', `${(h % 7) - 3}deg`);
      card.style.setProperty('--pin', PINS[h % PINS.length]);
      const foot = el('div', 'pc-from');
      const who = el('span', 'fa');
      who.innerHTML = avatarOf(c.look, 16);
      who.append(el('span', '', c.nick));
      foot.append(who, el('small', '', ago(c.at)));
      card.append(el('i', 'pin'), el('p', 'pc-text', c.text), foot);
      cork.append(card);
    });
    const left = cards.length - shown;
    $('card-more').hidden = left <= 0;
    $('card-more').textContent = `엽서 더 보기 (${left}장 더)`;
  }
  loadCards()
    .then((list) => { cards = list; renderCards(); })
    .catch((err) => { console.warn(err); $('cork').innerHTML = '<p class="foot-empty">엽서를 불러오지 못했어요.</p>'; });
  $('card-more').addEventListener('click', () => { sfx.tap(); shown += STEP; renderCards(); });

  // 엽서 색 고르기
  const colors = $('card-colors');
  Object.entries(CONFIG.cardColors).forEach(([k, v]) => {
    const b = el('button', 'cc');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', k);
    b.dataset.color = k;
    b.style.background = v;
    colors.append(b);
  });
  const pickColor = (k) => {
    box.cardColor = k; save();
    colors.querySelectorAll('.cc').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.color === k)));
    $('card-text').style.background = CONFIG.cardColors[k];
  };
  colors.addEventListener('click', (e) => { const b = e.target.closest('.cc'); if (b) { sfx.tap(); pickColor(b.dataset.color); } });
  pickColor(CONFIG.cardColors[box.cardColor] ? box.cardColor : 'sky');

  const day = () => todayKey();
  const leftToday = () => CONFIG.cardDaily - (box.cardDay === day() ? box.cardCount : 0);
  const cardMsg = (t) => { $('card-msg').textContent = t; };
  const text = $('card-text');
  const onType = () => { $('card-len').textContent = `${[...text.value].length}/${CONFIG.cardMax}`; $('card-len').classList.toggle('over', [...text.value].length > CONFIG.cardMax); };
  text.addEventListener('input', onType);
  $('card-write').addEventListener('click', () => {
    sfx.tap();
    const f = $('card-form');
    f.hidden = !f.hidden;
    $('card-from').textContent = `from. ${myName()} · 오늘 ${Math.max(0, leftToday())}장 남음`;
    cardMsg('');
    if (!f.hidden) text.focus();
  });
  $('card-cancel').addEventListener('click', () => { sfx.back(); $('card-form').hidden = true; });
  $('card-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = text.value.trim().replace(/\s+/g, ' ');
    if ([...t].length < 2) { cardMsg('두 글자 이상 적어 주세요'); sfx.error(); return; }
    if ([...t].length > CONFIG.cardMax) { cardMsg(`${CONFIG.cardMax}자까지 쓸 수 있어요`); sfx.error(); return; }
    if (/https?:|www\./i.test(t)) { cardMsg('엽서에는 링크를 붙일 수 없어요'); sfx.error(); return; }
    if (leftToday() <= 0) { cardMsg(`엽서는 하루에 ${CONFIG.cardDaily}장까지 꽂을 수 있어요`); sfx.error(); return; }
    const wait = Math.ceil((box.cardLast + 30000 - Date.now()) / 1000);
    if (wait > 0) { cardMsg(`${wait}초 뒤에 또 꽂을 수 있어요`); sfx.error(); return; }
    $('card-pin').disabled = true;
    try {
      const look = loadAv().look;
      const id = await addCard(myName(), t, box.cardColor, look);
      if (box.cardDay !== day()) { box.cardDay = day(); box.cardCount = 0; }
      box.cardCount += 1; box.cardLast = Date.now(); save();
      cards.unshift({ id, nick: myName(), text: t, color: box.cardColor, look, at: new Date() });
      shown = Math.max(shown, STEP);
      text.value = ''; onType();
      $('card-form').hidden = true;
      sfx.done();
      renderCards(id);
    } catch (err) {
      console.warn(err);
      sfx.error();
      cardMsg('엽서를 꽂지 못했어요. 잠시 뒤에 다시 해 주세요');
    } finally { $('card-pin').disabled = false; }
  });
}
