// ===== 관리자 쪽지함: 로그인한 관리자만 쪽지를 읽을 수 있어요 (보안 규칙이 막아 줘요) =====
import { db, auth } from './firebase.js';
import { CONFIG } from './config.js';
import { pingNewNote, lastNotifyError } from './notify.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, setDoc, getDocs, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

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
  const q = query(collection(db, 'notes'), orderBy('createdAt', 'desc'));
  stop = onSnapshot(q, async (snap) => {
    notes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    await loadPublished();
    render();
  }, (err) => {
    console.error(err);
    $('stats').textContent = '쪽지를 불러오지 못했어요. 관리자 계정이 맞는지, 보안 규칙을 게시했는지 확인해 주세요.';
  });
});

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

function render() {
  const unread = notes.filter((n) => !n.read).length;
  $('stats').textContent = `전체 ${notes.length}통 · 안 읽음 ${unread}통`;
  $('tab-new').hidden = !unread;
  $('list').innerHTML = notes.length ? notes.map((n) => `
    <article class="note panel ${n.read ? '' : 'unread'} ${open.has(n.id) ? 'open' : ''}" data-id="${esc(n.id)}">
      <button class="note-btn" type="button">
        <span class="note-head"><span>${n.read ? '' : '<span class="note-new">NEW </span>'}${esc(n.nickname || '익명')}</span><span>${fmt(n.createdAt)}</span></span>
        <span class="note-code">번호표 ${esc(n.id.slice(0, 6).toUpperCase())}</span>
        ${n.text ? `<p class="note-text">${esc(n.text)}</p>` : ''}
      </button>
      ${photoHtml(n)}
      <div class="note-foot">
        <p class="pub-state">${published.has(n.id) ? '<b class="on">● 답장 노트에 공개 중</b>' : '○ 아직 비공개'}</p>
        <label class="pub-label">공개용 질문 <small>다른 사람에게 보여 줄 부분만 남기고 지워도 돼요. 원문은 여기 쪽지에만 남아요.</small></label>
        <textarea class="answer pubq" data-pubq maxlength="1200">${esc(qDrafts[n.id] ?? published.get(n.id)?.q ?? n.text)}</textarea>
        <div class="tag-picks">${CONFIG.qnaTags.map((t) => `<label><input type="checkbox" data-tag value="${esc(t)}" ${(tagDrafts[n.id] ?? published.get(n.id)?.tags ?? []).includes(t) ? 'checked' : ''}> #${esc(t)}</label>`).join('')}</div>
        <label class="pub-label">답장</label>
        <textarea class="answer" data-answer placeholder="답장을 적어 주세요" maxlength="1000">${esc(drafts[n.id] ?? published.get(n.id)?.a ?? '')}</textarea>
        <div class="foot-btns">
          <button class="pbtn small" type="button" data-del>쪽지 지우기</button>
          ${published.has(n.id) ? '<button class="pbtn small" type="button" data-unpub>공개 취소</button>' : ''}
          <button class="pbtn pbtn-main small" type="button" data-pub>${published.has(n.id) ? '답장 고치기' : '답장 공개'}</button>
        </div>
      </div>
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
  if (e.target.closest('[data-answer], [data-pubq], .tag-picks')) return;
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
    if (published.has(id)) await deleteDoc(doc(db, 'qna', id)).catch(console.error);
    if (!confirm('이 쪽지를 지울까요? 되돌릴 수 없어요.')) return;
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

// ===== 새 쪽지 알림 시험 =====
$('ntfy-topic').textContent = CONFIG.notify?.topic || '(꺼져 있어요)';
$('ntfy-test').addEventListener('click', async () => {
  const b = $('ntfy-test');
  b.disabled = true;
  const ok = await pingNewNote('시험 알림이에요 ♡', '알림이 잘 오네요!');
  b.disabled = false;
  b.textContent = ok ? '보냈어요 ✓' : ok === null ? '보냈어요(확인 불가)' : '못 보냈어요';
  if (lastNotifyError) $('ntfy-topic').textContent = `${CONFIG.notify.topic} · ${lastNotifyError}`;
  setTimeout(() => { b.textContent = '시험 알림'; }, 3000);
});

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
