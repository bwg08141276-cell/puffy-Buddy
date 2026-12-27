// ===== Firebase 로 같이 보는 것: 방문자 수, 발자국 =====
// Firebase 에 닿지 못하면 조용히 실패하고, 화면에는 "·" 나 안내 문구가 남아요.
const FS = 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

async function load() {
  const [{ db }, fs] = await Promise.all([import('./firebase.js'), import(FS)]);
  return { db, fs };
}

// 방문자 수: 이 기기에서 하루 한 번만 올려요
export async function countVisit(day, alreadyCounted) {
  const { db, fs } = await load();
  const ref = fs.doc(db, 'stats', 'visits');
  if (alreadyCounted) {
    const snap = await fs.getDoc(ref);
    const d = snap.exists() ? snap.data() : { total: 0, today: 0, day };
    return { total: d.total, today: d.day === day ? d.today : 0 };
  }
  return fs.runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      const next = { total: 1, today: 1, day };
      tx.set(ref, next);
      return next;
    }
    const d = snap.data();
    const next = { total: d.total + 1, today: d.day === day ? d.today + 1 : 1, day };
    tx.update(ref, next);
    return next;
  });
}

// 발자국: 최근 20개 보기
export async function loadFootprints() {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'footprints'), fs.orderBy('createdAt', 'desc'), fs.limit(20));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => ({ nick: d.data().nick, look: d.data().look || null, at: d.data().createdAt?.toDate?.() || new Date() }));
}

export async function addFootprint(nick, look) {
  const { db, fs } = await load();
  const col = fs.collection(db, 'footprints');
  // 보안 규칙이 아직 예전 것이면 프사 없이 한 번 더 시도해요
  try { await fs.addDoc(col, { nick, look, createdAt: fs.serverTimestamp() }); }
  catch (err) { if (err?.code !== 'permission-denied') throw err; await fs.addDoc(col, { nick, createdAt: fs.serverTimestamp() }); }
}

// 공개된 Q&A: 최신 것부터 100개까지
export async function loadQna() {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'qna'), fs.orderBy('publishedAt', 'desc'), fs.limit(500));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// 놀이방 순위표: 점수 높은 순으로 10개
export async function loadScores() {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'scores'), fs.orderBy('score', 'desc'), fs.limit(10));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, name: d.data().name, score: d.data().score, round: d.data().round, look: d.data().look || null }));
}

export async function addScore(name, score, round, look) {
  const { db, fs } = await load();
  const col = fs.collection(db, 'scores');
  let ref;
  try { ref = await fs.addDoc(col, { name, score, round, look, createdAt: fs.serverTimestamp() }); }
  catch (err) { if (err?.code !== 'permission-denied') throw err; ref = await fs.addDoc(col, { name, score, round, createdAt: fs.serverTimestamp() }); }
  return ref.id;
}

// 닷지♡ "지금 뭐 해요": 관리자가 바꾸면 바로 보여요
export async function watchStatus(cb) {
  const { db, fs } = await load();
  return fs.onSnapshot(fs.doc(db, 'settings', 'status'), (snap) => {
    const d = snap.exists() ? snap.data() : null;
    cb(d && d.text ? { text: d.text, at: d.updatedAt?.toDate?.() || null } : null);
  }, (err) => { console.warn(err); cb(null); });
}

// 선물 쌓기 순위표: 점수 높은 순 10개
export async function loadStackScores() {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'stackScores'), fs.orderBy('score', 'desc'), fs.limit(10));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, name: d.data().name, score: d.data().score, boxes: d.data().boxes, look: d.data().look || null }));
}

export async function addStackScore(name, score, boxes, look) {
  const { db, fs } = await load();
  const ref = await fs.addDoc(fs.collection(db, 'stackScores'), { name, score, boxes, look, createdAt: fs.serverTimestamp() });
  return ref.id;
}

// 우체통 편지: 최신 것부터 30통
export async function loadMail() {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'mail'), fs.orderBy('createdAt', 'desc'), fs.limit(30));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, title: d.data().title, body: d.data().body, kind: d.data().kind, at: d.data().createdAt?.toDate?.() || new Date() }));
}

// 방명록 엽서: 최신 것부터 30장
export async function loadCards() {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'postcards'), fs.orderBy('createdAt', 'desc'), fs.limit(30));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, nick: d.data().nick, text: d.data().text, color: d.data().color, look: d.data().look || null, at: d.data().createdAt?.toDate?.() || new Date() }));
}

export async function addCard(nick, text, color, look) {
  const { db, fs } = await load();
  const ref = await fs.addDoc(fs.collection(db, 'postcards'), { nick, text, color, look, createdAt: fs.serverTimestamp() });
  return ref.id;
}

// ===== 답장 노트 하트 =====
// 숫자는 문서 하나(stats/qnaHearts = {답장id: 개수})에 모아서, 한 번만 읽으면 돼요.
// 누른 사람 표시(qnaHearts/답장id_내번호)와 숫자를 같이 바꿔야만 규칙이 통과시켜요.
export async function loadQnaHearts() {
  const { db, fs } = await load();
  const snap = await fs.getDoc(fs.doc(db, 'stats', 'qnaHearts'));
  const d = snap.exists() ? snap.data() : {};
  delete d._k;
  return d;
}
export async function setQnaHeart(qid, uid, on) {
  const { db, fs } = await load();
  const b = fs.writeBatch(db);
  const mark = fs.doc(db, 'qnaHearts', `${qid}_${uid}`);
  const cnt = fs.doc(db, 'stats', 'qnaHearts');
  if (on) b.set(mark, { qid, uid, createdAt: fs.serverTimestamp() });
  else b.delete(mark);
  b.set(cnt, { [qid]: fs.increment(on ? 1 : -1), _k: qid }, { merge: true });
  await b.commit();
}
