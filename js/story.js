// ===== 닷지♡ 스토리: 관리자만 올리고, 24시간 뒤 방문자 화면에서 사라져요 =====
// 방문자는 하트를 누르고 답장할 수 있어요. 답장과 닷지♡의 답은 그 사람 대화창에만 떠요.
// 방문자마다 Firebase 익명 로그인 번호(uid)가 생기고, 보안 규칙이 "자기 번호의 답"만 읽게 막아요.
import { db, auth } from './firebase.js';
import { collection, query, where, onSnapshot, doc, setDoc, deleteDoc, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { onAuthStateChanged, signInAnonymously } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';

const $ = (id) => document.getElementById(id);
const KEY = 'puffy-buddy:story';
const local = Object.assign({ seen: [], liked: [], replies: [], dmSeen: [], lastReply: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(local)); } catch (err) { console.warn(err); } };

import { STORY_BGS } from './story-bgs.js';
export { STORY_BGS };
const okPhoto = (p) => typeof p === 'string' && p.startsWith('data:image/jpeg;base64,');
const DUR = 5000;
const REPLY_GAP = 10000;

let stories = [];
let dms = [];
let uid = null;
let opts = {};
let cur = 0;
let raf = 0;
let startAt = 0;
let pausedAt = 0;
let paused = false;

const ms = (t) => (t && t.toDate ? t.toDate().getTime() : +t || 0);
function agoText(at) {
  const m = Math.max(0, Math.floor((Date.now() - at) / 60000));
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  return `${Math.floor(m / 60)}시간 전`;
}

// ----- 방문자 번호 (익명 로그인) -----
// 관리자가 이 기기에서 로그인해 둔 상태면 그 계정을 그대로 써요 (로그아웃되지 않게)
let uidP = null;
export function getUid() {
  if (uidP) return uidP;
  return uidP = new Promise((ok) => {
    let done = false;
    const stop = onAuthStateChanged(auth, async (user) => {
      if (done) return;
      done = true;
      if (typeof stop === 'function') stop();
      if (user) { ok(user.uid); return; }
      try { ok((await signInAnonymously(auth)).user.uid); } catch (err) { console.warn('익명 로그인 실패', err); ok(null); }
    });
  });
}

// ----- 대화창에 끼워 넣을 것: 내 스토리 답장 + 닷지♡의 답 -----
export function storyChatItems() {
  const out = local.replies.map((r) => ({ at: r.at, kind: 'out', text: r.text, quote: `닷지♡의 스토리에 답장했어요 · "${r.storyText}"`, bg: r.bg }));
  // 닷지♡의 답 위에는 내가 보낸 답장을 보여 줘요 (이 기기에 남은 내 답장을 noteId로 찾아요)
  const cut = (t) => { const a = [...String(t).replace(/\s+/g, ' ')]; return a.length > 30 ? `${a.slice(0, 30).join('')}…` : a.join(''); };
  const inn = dms.map((d) => {
    const mine = (d.noteId && local.replies.find((r) => r.noteId === d.noteId))
      // 예전 답장(번호 없이 저장된 것): 같은 스토리에 그 답보다 먼저 보낸 마지막 답장
      || local.replies.filter((r) => !r.noteId && d.storyId && r.storyId === d.storyId && r.at <= d.at).pop();
    const quote = mine ? `내 답장 · "${cut(mine.text)}"` : d.storyText ? `내 스토리 답장에 답했어요 · "${d.storyText}"` : '';
    return { at: d.at, kind: 'in', text: d.text, quote };
  });
  return [...out, ...inn];
}
export function markDmsSeen() {
  local.dmSeen = dms.map((d) => d.id);
  save();
  drawDmBadge();
}
function drawDmBadge() {
  const n = dms.filter((d) => !local.dmSeen.includes(d.id)).length;
  $('dm-new').hidden = !n;
  $('dm-new').textContent = n > 1 ? `답장 ${n}개 왔어요` : '답장 왔어요';
}

// ----- 첫 화면 동그라미 -----
function liveStories() { return stories.filter((s) => s.expiresAt > Date.now()); }
function drawRing() {
  const list = liveStories();
  const ring = $('story-ring');
  const unseen = list.filter((s) => !local.seen.includes(s.id)).length;
  ring.classList.toggle('none', !list.length);
  ring.classList.toggle('seen', !!list.length && !unseen);
  ring.setAttribute('aria-label', list.length ? `닷지♡ 스토리 ${list.length}개 보기` : '닷지♡ 소개 카드 보기');
  const hint = $('story-hint');
  hint.hidden = !list.length;
  hint.classList.toggle('seen', !unseen);
  hint.textContent = unseen ? `● 새 스토리 ${unseen}개 · 눌러서 보기` : '스토리 다시 보기';
}

// ----- 스토리 보기 -----
function openViewer() {
  const list = liveStories();
  if (!list.length) { $('hompy-pic').click(); return; }
  let first = list.findIndex((s) => !local.seen.includes(s.id));
  if (first < 0) first = 0;
  $('sv-bars').innerHTML = list.map(() => '<i><b></b></i>').join('');
  $('sv-av').innerHTML = opts.ownerImg();
  $('sv-name').textContent = opts.owner;
  $('story-view').hidden = false;
  opts.sfx?.open?.();
  show(first);
}
function closeViewer() {
  cancelAnimationFrame(raf);
  $('story-view').hidden = true;
  $('sv-reply').blur();
  drawRing();
}
function show(i) {
  const list = liveStories();
  if (i < 0) i = 0;
  if (i >= list.length) { closeViewer(); return; }
  cur = i;
  const s = list[i];
  if (!local.seen.includes(s.id)) { local.seen.push(s.id); local.seen = local.seen.slice(-60); save(); }
  const slide = $('sv-slide');
  slide.style.background = okPhoto(s.photo) ? `#000 url("${s.photo}") center / cover no-repeat` : (STORY_BGS[s.bg] || STORY_BGS.lilac);
  slide.classList.toggle('photo', okPhoto(s.photo));
  $('sv-text').textContent = s.text || '';
  $('sv-text').hidden = !s.text;
  $('sv-ago').textContent = `${agoText(s.createdAt)} · 24시간 뒤 사라져요`;
  $('sv-msg').textContent = '';
  [...$('sv-bars').children].forEach((bar, k) => { bar.firstChild.style.width = k < i ? '100%' : '0'; });
  drawHeart();
  startAt = performance.now();
  paused = false;
  tick();
}
function tick() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(function f(now) {
    if (paused) { raf = requestAnimationFrame(f); return; }
    const t = Math.min(1, (now - startAt) / DUR);
    const bar = $('sv-bars').children[cur];
    if (bar) bar.firstChild.style.width = `${t * 100}%`;
    if (t >= 1) { show(cur + 1); return; }
    raf = requestAnimationFrame(f);
  });
}
function pause() { if (!paused) { paused = true; pausedAt = performance.now(); } }
function resume() { if (paused) { startAt += performance.now() - pausedAt; paused = false; } }

// ----- 하트 -----
function drawHeart() {
  const s = liveStories()[cur];
  const on = !!s && local.liked.includes(s.id);
  $('sv-heart').classList.toggle('on', on);
  $('sv-heart').setAttribute('aria-pressed', String(on));
}
async function toggleHeart(fromDouble = false) {
  const s = liveStories()[cur];
  if (!s) return;
  if (!uid) { $('sv-msg').textContent = '하트를 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.'; return; }
  const on = local.liked.includes(s.id);
  if (on && fromDouble) return; // 두 번 톡은 켜기만
  const ref = doc(db, 'storyHearts', `${s.id}_${uid}`);
  if (on) {
    local.liked = local.liked.filter((x) => x !== s.id);
    save(); drawHeart();
    deleteDoc(ref).catch((err) => console.warn(err));
  } else {
    local.liked.push(s.id);
    local.liked = local.liked.slice(-60);
    save(); drawHeart();
    const b = $('sv-burst');
    b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
    opts.sfx?.done?.();
    setDoc(ref, { storyId: s.id, uid, createdAt: serverTimestamp() }).catch((err) => {
      console.warn(err);
      local.liked = local.liked.filter((x) => x !== s.id); save(); drawHeart();
      $('sv-msg').textContent = '하트를 보내지 못했어요.';
    });
  }
}

// ----- 답장 -----
async function sendReply(e) {
  e.preventDefault();
  const s = liveStories()[cur];
  const input = $('sv-reply');
  const text = input.value.trim();
  if (!s || !text) { input.focus(); return; }
  if ([...text].length > 300) { $('sv-msg').textContent = '300자까지 보낼 수 있어요.'; return; }
  const wait = REPLY_GAP - (Date.now() - local.lastReply);
  if (wait > 0) { $('sv-msg').textContent = `${Math.ceil(wait / 1000)}초 뒤에 다시 보낼 수 있어요.`; return; }
  $('sv-send').disabled = true;
  const storyText = (s.text || (okPhoto(s.photo) ? '사진' : '스토리')).replace(/\s+/g, ' ').slice(0, 40);
  const data = { text, nickname: opts.nick() || '익명', createdAt: serverTimestamp(), read: false, storyId: s.id, storyText };
  if (uid) data.uid = uid;
  try {
    var noteRef = await addDoc(collection(db, 'notes'), data);
  } catch (err) {
    console.error(err);
    $('sv-send').disabled = false;
    $('sv-msg').textContent = '답장을 보내지 못했어요. 잠시 뒤 다시 보내 주세요.';
    return;
  }
  $('sv-send').disabled = false;
  local.lastReply = Date.now();
  local.replies.push({ at: Date.now(), text, storyId: s.id, storyText, bg: s.bg || 'lilac', noteId: noteRef?.id || '' });
  local.replies = local.replies.slice(-30);
  save();
  input.value = '';
  input.blur();
  showSendBtn(false);
  opts.sfx?.send?.();
  $('sv-msg').textContent = uid ? '보냈어요! 닷지♡의 답은 대화창으로 와요' : '보냈어요!';
  setTimeout(() => { closeViewer(); opts.openChat(); }, 900);
}
function showSendBtn(on) {
  $('sv-send').hidden = !on;
  $('sv-heart').hidden = on;
}

export function initStory(o) {
  opts = o;
  $('story-ring').addEventListener('click', openViewer);
  $('sv-x').addEventListener('click', () => { opts.sfx?.back?.(); closeViewer(); });
  $('sv-prev').addEventListener('click', () => show(cur - 1));
  $('sv-next').addEventListener('click', () => show(cur + 1));
  let lastTap = 0;
  $('sv-slide').addEventListener('pointerup', (ev) => {
    const now = Date.now();
    if (now - lastTap < 300) { ev.preventDefault(); toggleHeart(true); }
    lastTap = now;
  });
  $('sv-heart').addEventListener('click', () => toggleHeart(false));
  $('sv-reply').addEventListener('focus', () => { pause(); showSendBtn(true); });
  $('sv-reply').addEventListener('blur', () => { if (!$('sv-reply').value.trim()) { showSendBtn(false); resume(); } });
  $('sv-form').addEventListener('submit', sendReply);

  // 스토리 목록 (24시간 안 지난 것만). 보안 규칙이 지난 스토리는 관리자만 읽게 막아서,
  // 폰 시계가 조금 늦어도 되게 몇 분 여유를 두고 물어봐요. 거절되면 여유를 늘려 다시 물어봐요.
  const watchStories = (i = 0) => {
    const margin = [2, 15, 60][i] * 60000;
    onSnapshot(query(collection(db, 'stories'), where('expiresAt', '>', new Date(Date.now() + margin))), (snap) => {
      stories = snap.docs.map((d) => { const v = d.data(); return { id: d.id, ...v, createdAt: ms(v.createdAt), expiresAt: ms(v.expiresAt) }; })
        .sort((a, b) => a.createdAt - b.createdAt);
      drawRing();
    }, (err) => {
      console.warn('스토리를 불러오지 못했어요', err);
      if (err?.code === 'permission-denied' && i < 2) watchStories(i + 1);
    });
  };
  watchStories();
  setInterval(drawRing, 60000); // 24시간이 지나면 저절로 사라지게

  // 내 번호로 온 닷지♡의 답 (대화창)
  getUid().then((u) => {
    uid = u;
    if (!uid) return;
    onSnapshot(query(collection(db, 'dms'), where('uid', '==', uid)), (snap) => {
      dms = snap.docs.map((d) => { const v = d.data(); return { id: d.id, text: v.text, noteId: v.noteId || '', storyId: v.storyId || '', storyText: v.storyText || '', at: ms(v.createdAt) }; })
        .sort((a, b) => a.at - b.at);
      drawDmBadge();
      opts.refreshChat();
    }, (err) => console.warn('답을 불러오지 못했어요', err));
  });
}
