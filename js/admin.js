// ===== 관리자 쪽지함: 로그인한 관리자만 쪽지를 읽을 수 있어요 (보안 규칙이 막아 줘요) =====
import { db, auth } from './firebase.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, setDoc, getDocs, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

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

function render() {
  const unread = notes.filter((n) => !n.read).length;
  $('stats').textContent = `전체 ${notes.length}통 · 안 읽음 ${unread}통`;
  $('list').innerHTML = notes.length ? notes.map((n) => `
    <article class="note panel ${n.read ? '' : 'unread'} ${open.has(n.id) ? 'open' : ''}" data-id="${esc(n.id)}">
      <button class="note-btn" type="button">
        <span class="note-head"><span>${n.read ? '' : '<span class="note-new">NEW </span>'}${esc(n.nickname || '익명')}</span><span>${fmt(n.createdAt)}</span></span>
        <span class="note-code">번호표 ${esc(n.id.slice(0, 6).toUpperCase())}</span>
        <p class="note-text">${esc(n.text)}</p>
      </button>
      <div class="note-foot">
        <p class="pub-state">${published.has(n.id) ? '<b class="on">● 답장 노트에 공개 중</b>' : '○ 아직 비공개'}</p>
        <textarea class="answer" data-answer placeholder="답장을 적어 주세요" maxlength="1000">${esc(drafts[n.id] ?? published.get(n.id)?.a ?? '')}</textarea>
        <div class="foot-btns">
          <button class="pbtn small" type="button" data-del>쪽지 지우기</button>
          ${published.has(n.id) ? '<button class="pbtn small" type="button" data-unpub>공개 취소</button>' : ''}
          <button class="pbtn pbtn-main small" type="button" data-pub>${published.has(n.id) ? '답장 고치기' : '답장 공개'}</button>
        </div>
      </div>
    </article>`).join('') : '<p class="empty">아직 받은 쪽지가 없어요.</p>';
}

$('list').addEventListener('input', (e) => {
  const t = e.target.closest('[data-answer]');
  if (t) drafts[t.closest('.note').dataset.id] = t.value;
});

$('list').addEventListener('click', async (e) => {
  const card = e.target.closest('.note');
  if (!card) return;
  const id = card.dataset.id;
  if (e.target.closest('[data-answer]')) return;
  if (e.target.closest('[data-pub]')) {
    const n = notes.find((x) => x.id === id);
    const a = card.querySelector('[data-answer]').value.trim();
    if (!a) { alert('답장을 먼저 적어 주세요.'); return; }
    try {
      await setDoc(doc(db, 'qna', id), {
        q: n.text, from: n.nickname || '익명', a,
        publishedAt: published.get(id)?.publishedAt || serverTimestamp(),
      });
      delete drafts[id];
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

// ===== 닷지♡ 지금 뭐 해요 =====
let stopStatus = null;
function watchStatusAdmin() {
  if (stopStatus) return;
  stopStatus = onSnapshot(doc(db, 'settings', 'status'), (snap) => {
    const t = snap.exists() ? snap.data().text : '';
    $('status-now').textContent = t ? `지금: ${t}` : '(비어 있어요)';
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
