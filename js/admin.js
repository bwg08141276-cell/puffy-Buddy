// ===== 관리자 쪽지함: 로그인한 관리자만 쪽지를 읽을 수 있어요 (보안 규칙이 막아 줘요) =====
import { db, auth } from './firebase.js';
import { CONFIG } from './config.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, setDoc, getDocs, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { shrinkPhoto } from './photo.js';
import { STORY_BGS } from './story-bgs.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const fmt = (ts) => {
  if (!ts) return '방금';
  const d = ts.toDate();
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

let notes = [];
const drafts = {};
const qDrafts = {};
const tagDrafts = {};
let published = new Map(); // 공개된 Q&A (쪽지 id → 답)
let stop = null;
const open = new Set();

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-error').textContent = '';
  try {
    await signInWithEmailAndPassword(auth, $('email').value.trim(), $('password').value);
  } catch (err) {
    console.error(err);
    $('login-error').textContent = '이메일이나 비밀번호가 맞지 않아요';
  }
});
$('logout').addEventListener('click', () => signOut(auth));

onAuthStateChanged(auth, (user) => {
  if (stop) { stop(); stop = null; }
  $('login-form').hidden = !!user;
  $('box').hidden = !user;
  if (!user) return;
  watchStatusAdmin();
  watchMailAdmin();
  watchCardsAdmin();
  watchStoriesAdmin();
  watchDmsAdmin();
  const q = query(collection(db, 'notes'), orderBy('createdAt', 'desc'));
  // 10초가 지나도 안 오면 안내 (사파리에서 연결이 멈출 때)
  const slow = setTimeout(() => {
    if (!notes.length) $('stats').textContent = '연결이 느려요. 화면을 아래로 당겨 새로고침해 주세요.';
  }, 10000);
  let gotPublished = false;
  stop = onSnapshot(q, (snap) => {
    clearTimeout(slow);
    notes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    safeRender();
    // 공개 상태는 따로 불러와서 다시 그려요 (기다리느라 쪽지가 안 보이는 일 없게)
    if (!gotPublished) { gotPublished = true; loadPublished().then(safeRender); }
  }, (err) => {
    clearTimeout(slow);
    console.error(err);
    $('stats').textContent = '쪽지를 불러오지 못했어요. 관리자 계정이 맞는지, 보안 규칙을 게시했는지 확인해 주세요.';
  });
});

function safeRender() {
  try { render(); } catch (err) {
    console.error(err);
    $('stats').textContent = `쪽지를 그리다 문제가 생겼어요: ${err.message}`;
  }
}

async function loadPublished() {
  try {
    const snap = await getDocs(collection(db, 'qna'));
    published = new Map(snap.docs.map((d) => [d.id, d.data()]));
  } catch (err) { console.error(err); }
}

// 쪽지에 붙은 사진 (data:image/jpeg 만 보여 줘요)
const okPhoto = (p) => typeof p === 'string' && p.startsWith('data:image/jpeg;base64,');
function photoHtml(n) {
  const list = Array.isArray(n.photos) ? n.photos.filter(okPhoto) : [];
  if (!list.length) return '';
  return `<div class="note-photos">${list.map((p, i) => `<button class="note-photo" type="button" data-photo="${i}" aria-label="사진 ${i + 1} 크게 보기"><img src="${p}" alt="받은 사진 ${i + 1}"></button>`).join('')}<small>사진 ${list.length}장 · 답장 노트엔 공개되지 않아요</small></div>`;
}
function viewPhoto(src) {
  let v = document.getElementById('photo-viewer');
  if (!v) {
    v = document.createElement('div');
    v.id = 'photo-viewer';
    v.className = 'photo-viewer';
    v.innerHTML = '<img alt="받은 사진"><a download="puffy-photo.jpg">사진 저장</a><button type="button">닫기</button>';
    v.addEventListener('click', (e) => { if (!e.target.closest('a')) v.hidden = true; });
    document.body.append(v);
  }
  v.querySelector('img').src = src;
  v.querySelector('a').href = src;
  v.hidden = false;
}

// 답장했는지: 답장 노트에 공개했거나, 스토리 답장에 톡으로 답했으면 "답장함"
const replyKind = (n) => (published.has(n.id) ? 'pub' : dms.some((d) => d.noteId === n.id) ? 'dm' : '');
function replyBadge(n) {
  const k = replyKind(n);
  if (k === 'pub') return '<span class="rb rb-pub">✓ 답장함 · 답장 노트</span>';
  if (k === 'dm') return '<span class="rb rb-dm">✓ 톡 답장함</span>';
  return '<span class="rb rb-no">답장 전</span>';
}
let listFilter = 'all';
function render() {
  const unread = notes.filter((n) => !n.read).length;
  const todo = notes.filter((n) => !replyKind(n)).length;
  $('stats').textContent = `전체 ${notes.length}통 · 안 읽음 ${unread}통`;
  $('tab-new').hidden = !unread;
  $('lf-all').textContent = `전체 ${notes.length}`;
  $('lf-todo').textContent = `답장 전 ${todo}`;
  document.querySelectorAll('[data-lf]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lf === listFilter)));
  const shown = listFilter === 'todo' ? notes.filter((n) => !replyKind(n)) : notes;
  if (listFilter === 'todo' && !shown.length) { $('list').innerHTML = '<p class="empty panel">답장 안 한 쪽지가 없어요! 다 답했어요 ♡</p>'; return; }
  $('list').innerHTML = notes.length ? shown.map((n) => `
    <article class="note panel ${n.read ? '' : 'unread'} ${open.has(n.id) ? 'open' : ''}" data-id="${esc(n.id)}">
      <button class="note-btn" type="button">
        <span class="note-head"><span>${n.read ? '' : '<span class="note-new">NEW </span>'}${esc(n.nickname || '익명')}</span><span>${fmt(n.createdAt)}</span></span>
        ${replyBadge(n)}
        ${n.storyId ? `<span class="story-tag">스토리 답장 · "${esc(n.storyText || '')}"</span>` : ''}
        ${n.text ? `<p class="note-text">${esc(n.text)}</p>` : ''}
      </button>
      ${photoHtml(n)}
      ${n.storyId ? dmBox(n) : `<div class="note-foot">
        <p class="pub-state">${published.has(n.id) ? '<b class="on">● 답장 노트에 공개 중</b>' : '○ 아직 비공개'}</p>
        <label class="pub-label">공개용 질문 <small>다른 사람에게 보여 줄 부분만 남기고 지워도 돼요. 원문은 여기 쪽지에만 남아요.</small></label>
        <textarea class="answer pubq" data-pubq maxlength="1200">${esc(qDrafts[n.id] ?? published.get(n.id)?.q ?? n.text)}</textarea>
        <div class="tag-picks"${CONFIG.qnaTags.length ? '' : ' hidden'}>${CONFIG.qnaTags.map((t) => `<label><input type="checkbox" data-tag value="${esc(t)}" ${(tagDrafts[n.id] ?? published.get(n.id)?.tags ?? []).includes(t) ? 'checked' : ''}> #${esc(t)}</label>`).join('')}</div>
        <label class="pub-label">답장</label>
        <textarea class="answer" data-answer placeholder="답장을 적어 주세요" maxlength="1000">${esc(drafts[n.id] ?? published.get(n.id)?.a ?? '')}</textarea>
        <div class="foot-btns">
          <button class="pbtn small" type="button" data-del>쪽지 지우기</button>
          ${published.has(n.id) ? '<button class="pbtn small" type="button" data-unpub>공개 취소</button>' : ''}
          <button class="pbtn pbtn-main small" type="button" data-pub>${published.has(n.id) ? '답장 고치기' : '답장 공개'}</button>
        </div>
      </div>`}
    </article>`).join('') : '<p class="empty">아직 받은 쪽지가 없어요.</p>';
}

$('list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-photo]');
  if (!b) return;
  e.stopPropagation();
  const n = notes.find((x) => x.id === b.closest('.note').dataset.id);
  const list = (n?.photos || []).filter(okPhoto);
  if (list[+b.dataset.photo]) viewPhoto(list[+b.dataset.photo]);
}, true);
$('list').addEventListener('input', (e) => {
  const t = e.target.closest('[data-answer]');
  if (t) drafts[t.closest('.note').dataset.id] = t.value;
  const dt = e.target.closest('[data-dm-text]');
  if (dt) dmDrafts[dt.closest('.note').dataset.id] = dt.value;
  const pq = e.target.closest('[data-pubq]');
  if (pq) qDrafts[pq.closest('.note').dataset.id] = pq.value;
});
$('list').addEventListener('change', (e) => {
  const c = e.target.closest('[data-tag]');
  if (!c) return;
  const card = c.closest('.note');
  tagDrafts[card.dataset.id] = [...card.querySelectorAll('[data-tag]:checked')].map((x) => x.value);
});

$('list').addEventListener('click', async (e) => {
  const card = e.target.closest('.note');
  if (!card) return;
  const id = card.dataset.id;
  if (e.target.closest('[data-answer], [data-pubq], .tag-picks, [data-dm-text]')) return;
  if (e.target.closest('[data-dm-send]')) { sendDm(id, card); return; }
  if (e.target.closest('[data-pub]')) {
    const n = notes.find((x) => x.id === id);
    const a = card.querySelector('[data-answer]').value.trim();
    const q = card.querySelector('[data-pubq]').value.trim();
    const tags = [...card.querySelectorAll('[data-tag]:checked')].map((x) => x.value);
    if (!a) { alert('답장을 먼저 적어 주세요.'); return; }
    if (!q) { alert('공개용 질문을 적어 주세요.'); return; }
    try {
      await setDoc(doc(db, 'qna', id), {
        q, from: n.nickname || '익명', a, tags, edited: q !== n.text.trim(),
        askedAt: n.createdAt || serverTimestamp(),
        publishedAt: published.get(id)?.publishedAt || serverTimestamp(),
      });
      delete drafts[id]; delete qDrafts[id]; delete tagDrafts[id];
      await loadPublished();
      render();
      alert('답장 노트에 공개했어요!');
    } catch (err) { console.error(err); alert('공개하지 못했어요. 보안 규칙을 게시했는지 확인해 주세요.'); }
    return;
  }
  if (e.target.closest('[data-unpub]')) {
    if (!confirm('답장 노트에서 내릴까요? 쪽지는 그대로 남아요.')) return;
    await deleteDoc(doc(db, 'qna', id)).catch((err) => { console.error(err); alert('내리지 못했어요.'); });
    await loadPublished();
    render();
    return;
  }
  if (e.target.closest('[data-del]')) {
    if (!confirm('이 쪽지를 지울까요? 되돌릴 수 없어요.')) return;
    if (published.has(id)) await deleteDoc(doc(db, 'qna', id)).catch(console.error);
    await deleteDoc(doc(db, 'notes', id)).catch((err) => { console.error(err); alert('지우지 못했어요.'); });
    return;
  }
  if (open.has(id)) open.delete(id); else open.add(id);
  const n = notes.find((x) => x.id === id);
  if (n && !n.read) await updateDoc(doc(db, 'notes', id), { read: true }).catch(console.error);
  render();
});

// ===== 탭 (쪽지함 / 지금 뭐 해요 / 우체통 / 방명록) =====
const TAB_KEY = 'puffy-buddy:admin-tab';
function showTab(name) {
  document.querySelectorAll('.adm-tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  document.querySelectorAll('.adm-pane').forEach((p) => { p.hidden = p.dataset.pane !== name; });
  localStorage.setItem(TAB_KEY, name);
}
document.querySelectorAll('.adm-tabs [data-tab]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
showTab(localStorage.getItem(TAB_KEY) || 'notes');

// ===== 닷지♡ 지금 뭐 해요 =====
let stopStatus = null;
function watchStatusAdmin() {
  if (stopStatus) return;
  stopStatus = onSnapshot(doc(db, 'settings', 'status'), (snap) => {
    const t = snap.exists() ? snap.data().text : '';
    $('status-now').textContent = t || '(비어 있어요 · 사이트엔 소개 문구가 보여요)';
    $('status-now').classList.toggle('empty', !t);
  }, (err) => { console.error(err); $('status-now').textContent = '불러오지 못했어요'; });
}
async function saveStatus(text) {
  try {
    await setDoc(doc(db, 'settings', 'status'), { text, updatedAt: serverTimestamp() });
    $('status-input').value = '';
  } catch (err) { console.error(err); alert('바꾸지 못했어요. 보안 규칙을 게시했는지 확인해 주세요.'); }
}
$('status-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const t = $('status-input').value.trim().slice(0, 30);
  if (!t) { $('status-input').focus(); return; }
  saveStatus(t);
});
$('status-clear').addEventListener('click', () => saveStatus(''));

// ===== 우체통 편지 =====
Object.entries(CONFIG.mailKinds).forEach(([k, v], i) => {
  $('kind-picks').insertAdjacentHTML('beforeend', `<label><input type="radio" name="kind" value="${esc(k)}" ${i === 0 ? 'checked' : ''}> <i style="background:${esc(v.color)}"></i>${esc(v.label)}</label>`);
});
let stopMail = null;
function watchMailAdmin() {
  if (stopMail) return;
  stopMail = onSnapshot(query(collection(db, 'mail'), orderBy('createdAt', 'desc')), (snap) => {
    $('mail-count').textContent = `(${snap.docs.length}통)`;
    $('mail-admin-list').innerHTML = snap.docs.map((d) => {
      const m = d.data();
      const k = CONFIG.mailKinds[m.kind] || CONFIG.mailKinds.news;
      return `<li data-id="${esc(d.id)}"><i class="dot" style="background:${esc(k.color)}"></i><span>${esc(m.title)}<small>${esc(k.label)} · ${fmt(m.createdAt)}</small></span><button class="pbtn small" type="button" data-mail-del>지우기</button></li>`;
    }).join('') || '<li>아직 보낸 편지가 없어요.</li>';
  }, (err) => console.error(err));
}
$('mail-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('mail-title-in').value.trim().slice(0, 30);
  const body = $('mail-body-in').value.trim().slice(0, 1000);
  const kind = document.querySelector('input[name=kind]:checked').value;
  if (!title || !body) { alert('제목과 내용을 모두 적어 주세요.'); return; }
  try {
    await addDoc(collection(db, 'mail'), { kind, title, body, createdAt: serverTimestamp() });
    $('mail-title-in').value = ''; $('mail-body-in').value = '';
    alert('우체통에 넣었어요! 방문자 우체통에 깃발이 올라가요.');
  } catch (err) { console.error(err); alert('보내지 못했어요. 보안 규칙을 게시했는지 확인해 주세요.'); }
});
$('mail-admin-list').addEventListener('click', async (e) => {
  const li = e.target.closest('[data-mail-del]')?.closest('li');
  if (!li || !confirm('이 편지를 지울까요?')) return;
  await deleteDoc(doc(db, 'mail', li.dataset.id)).catch((err) => { console.error(err); alert('지우지 못했어요.'); });
});

// ===== 방명록 엽서 =====
let stopCards = null;
function watchCardsAdmin() {
  if (stopCards) return;
  stopCards = onSnapshot(query(collection(db, 'postcards'), orderBy('createdAt', 'desc')), (snap) => {
    $('pc-count').textContent = `(${snap.docs.length}장)`;
    $('card-admin-list').innerHTML = snap.docs.map((d) => {
      const c = d.data();
      return `<li data-id="${esc(d.id)}"><i class="dot" style="background:${esc(CONFIG.cardColors[c.color] || '#fff')}"></i><span>${esc(c.text)}<small>${esc(c.nick)} · ${fmt(c.createdAt)}</small></span><button class="pbtn small" type="button" data-card-del>지우기</button></li>`;
    }).join('') || '<li>아직 엽서가 없어요.</li>';
  }, (err) => console.error(err));
}
$('card-admin-list').addEventListener('click', async (e) => {
  const li = e.target.closest('[data-card-del]')?.closest('li');
  if (!li || !confirm('이 엽서를 지울까요? 되돌릴 수 없어요.')) return;
  await deleteDoc(doc(db, 'postcards', li.dataset.id)).catch((err) => { console.error(err); alert('지우지 못했어요.'); });
});

// ===== 스토리 답장에 톡으로 답하기: 보낸 사람 대화창에만 떠요 (답장 노트에 안 올라가요) =====
let dms = [];
const dmDrafts = {};
function dmBox(n) {
  const sent = dms.filter((d) => d.noteId === n.id);
  const list = sent.length ? `<ul class="dm-sent">${sent.map((d) => `<li>${esc(d.text)}<small>${fmt(d.createdAt)} · 대화창으로 보냄</small></li>`).join('')}</ul>` : '';
  const can = !!n.uid;
  return `<div class="note-foot dm-box">
      ${list}
      ${can ? `<label class="pub-label">톡으로 답하기 <small>이 사람 대화창에만 닷지♡ 말풍선으로 떠요. 다른 사람은 볼 수 없어요.</small></label>
      <textarea class="answer" data-dm-text maxlength="1000" placeholder="답을 적어 주세요">${esc(dmDrafts[n.id] || '')}</textarea>
      <div class="foot-btns"><button class="pbtn small" type="button" data-del>쪽지 지우기</button><button class="pbtn pbtn-main small" type="button" data-dm-send>대화창으로 보내기</button></div>`
      : '<p class="pub-state">이 답장은 보낸 사람 번호가 없어서 톡으로 답할 수 없어요.</p><div class="foot-btns"><button class="pbtn small" type="button" data-del>쪽지 지우기</button></div>'}
    </div>`;
}
async function sendDm(id, card) {
  const n = notes.find((x) => x.id === id);
  const t = card.querySelector('[data-dm-text]');
  const text = (t?.value || '').trim();
  if (!n?.uid || !text) { alert('답을 먼저 적어 주세요.'); return; }
  try {
    await addDoc(collection(db, 'dms'), { uid: n.uid, text, noteId: id, storyId: n.storyId || '', storyText: n.storyText || '', createdAt: serverTimestamp() });
    delete dmDrafts[id];
    safeRender();
  } catch (err) { console.error(err); alert('보내지 못했어요. 보안 규칙을 게시했는지 확인해 주세요.'); }
}
document.querySelectorAll('[data-lf]').forEach((b) => b.addEventListener('click', () => { listFilter = b.dataset.lf; safeRender(); }));
function watchDmsAdmin() {
  onSnapshot(query(collection(db, 'dms'), orderBy('createdAt', 'asc')), (snap) => {
    dms = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    safeRender();
  }, (err) => console.error(err));
}

// ===== 스토리 올리기 · 보관함 =====
let stories = [];
let hearts = [];
let storyBg = 'lilac';
let storyPhoto = null;
const msOf = (t) => (t && t.toDate ? t.toDate().getTime() : +t || 0);
function drawBgPicks() {
  $('story-bgs').innerHTML = Object.entries(STORY_BGS).map(([k, v]) => `<button class="bgpick" type="button" role="radio" data-bg="${k}" aria-checked="${k === storyBg}" aria-label="${k}" style="background:${v}"></button>`).join('');
}
drawBgPicks();
$('story-bgs').addEventListener('click', (e) => { const b = e.target.closest('[data-bg]'); if (b) { storyBg = b.dataset.bg; drawBgPicks(); drawStoryPreview(); } });

// ----- 스토리 미리보기: 방문자 화면과 같은 방식으로 그려요 -----
function drawStoryPreview() {
  const text = $('story-text').value.trim();
  document.querySelectorAll('.stp-screen').forEach((sc) => {
    const slide = sc.querySelector('[data-stp-slide]');
    slide.style.background = storyPhoto ? `#000 url("${storyPhoto}") center / cover no-repeat` : (STORY_BGS[storyBg] || STORY_BGS.lilac);
    slide.classList.toggle('photo', !!storyPhoto);
    const t = sc.querySelector('[data-stp-text]');
    t.textContent = text || (storyPhoto ? '' : '여기에 글이 보여요');
    t.hidden = !t.textContent;
    t.style.opacity = text ? '' : '0.55';
    sc.querySelector('[data-stp-name]').textContent = CONFIG.owner;
    const av = sc.querySelector('[data-stp-av]');
    if (!av.getAttribute('src')) av.src = CONFIG.ownerPhoto;
  });
}
function fitFull() {
  const k = Math.min((innerWidth - 24) / 390, (innerHeight - 110) / 760, 1.2);
  const box = $('stp-box');
  box.style.width = `${390 * k}px`; box.style.height = `${760 * k}px`;
  box.querySelector('.stp-screen').style.transform = `scale(${k})`;
}
$('story-text').addEventListener('input', drawStoryPreview);
$('stp-phone').addEventListener('click', () => { drawStoryPreview(); fitFull(); $('stp-full').hidden = false; });
$('stp-full-x').addEventListener('click', () => { $('stp-full').hidden = true; });
$('stp-full').addEventListener('click', (e) => { if (e.target === $('stp-full')) $('stp-full').hidden = true; });
addEventListener('resize', () => { if (!$('stp-full').hidden) fitFull(); });
drawStoryPreview();
$('story-photo-btn').addEventListener('click', () => $('story-photo').click());
$('story-photo').addEventListener('change', async () => {
  const f = $('story-photo').files[0];
  $('story-photo').value = '';
  if (!f) return;
  $('story-msg').textContent = '사진 줄이는 중…';
  try {
    storyPhoto = (await shrinkPhoto(f, 300000)).full;
    $('story-thumb').style.backgroundImage = `url("${storyPhoto}")`;
    $('story-thumb').hidden = false;
    $('story-photo-x').hidden = false;
    $('story-msg').textContent = '';
    drawStoryPreview();
  } catch (err) { $('story-msg').textContent = err.message || '사진을 넣지 못했어요'; }
});
$('story-photo-x').addEventListener('click', () => { storyPhoto = null; $('story-thumb').hidden = true; $('story-photo-x').hidden = true; drawStoryPreview(); });
$('story-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('story-text').value.trim();
  if (!text && !storyPhoto) { $('story-msg').textContent = '글이나 사진을 넣어 주세요.'; return; }
  $('story-go').disabled = true;
  const data = { text, bg: storyBg, createdAt: serverTimestamp(), expiresAt: new Date(Date.now() + 24 * 3600000) };
  if (storyPhoto) data.photo = storyPhoto;
  try {
    await addDoc(collection(db, 'stories'), data);
    $('story-text').value = '';
    storyPhoto = null; $('story-thumb').hidden = true; $('story-photo-x').hidden = true;
    drawStoryPreview();
    $('story-msg').textContent = '';
    alert('스토리를 올렸어요! 24시간 동안 보여요.');
  } catch (err) { console.error(err); $('story-msg').textContent = '올리지 못했어요. 보안 규칙을 게시했는지 확인해 주세요.'; }
  $('story-go').disabled = false;
});
function storyLeft(s) {
  const h = Math.max(0, Math.round((s.expiresAt - Date.now()) / 3600000));
  return h >= 1 ? `${h}시간 남음` : '곧 사라져요';
}
function storyLi(s, live) {
  const nh = hearts.filter((h) => h.storyId === s.id).length;
  const nr = notes.filter((n) => n.storyId === s.id).length;
  const bg = s.photo ? `background-image:url('${s.photo}')` : `background:${STORY_BGS[s.bg] || STORY_BGS.lilac}`;
  const d = new Date(s.createdAt);
  return `<li data-sid="${esc(s.id)}"><span class="st-mini" style="${bg}">${s.photo ? '' : esc((s.text || '').slice(0, 18))}</span>
    <span>${esc(s.text || '(사진)')}<span class="st-meta"><b>♡ ${nh}</b><span>답장 ${nr}</span><span>${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}</span><span>${live ? storyLeft(s) : '보관됨'}</span></span></span>
    <button class="pbtn small" type="button" data-sdel>지우기</button></li>`;
}
function renderStories() {
  const now = Date.now();
  const live = stories.filter((s) => s.expiresAt > now);
  const old = stories.filter((s) => s.expiresAt <= now);
  $('story-live-count').textContent = live.length ? `${live.length}개` : '';
  $('story-live').innerHTML = live.length ? live.map((s) => storyLi(s, true)).join('') : '<li><span>지금 보이는 스토리가 없어요.</span></li>';
  $('story-archive').innerHTML = old.length ? old.map((s) => storyLi(s, false)).join('') : '<li><span>아직 보관된 스토리가 없어요.</span></li>';
}
for (const id of ['story-live', 'story-archive']) {
  $(id).addEventListener('click', async (e) => {
    if (!e.target.closest('[data-sdel]')) return;
    const sid = e.target.closest('li').dataset.sid;
    if (!confirm('이 스토리를 완전히 지울까요? 보관함에서도 사라져요.')) return;
    await deleteDoc(doc(db, 'stories', sid)).catch((err) => { console.error(err); alert('지우지 못했어요.'); });
  });
}
function watchStoriesAdmin() {
  onSnapshot(query(collection(db, 'stories'), orderBy('createdAt', 'desc')), (snap) => {
    stories = snap.docs.map((d) => { const v = d.data(); return { id: d.id, ...v, createdAt: msOf(v.createdAt), expiresAt: msOf(v.expiresAt) }; });
    renderStories();
  }, (err) => console.error(err));
  onSnapshot(collection(db, 'storyHearts'), (snap) => {
    hearts = snap.docs.map((d) => d.data());
    renderStories();
  }, (err) => console.error(err));
  setInterval(renderStories, 60000);
}
