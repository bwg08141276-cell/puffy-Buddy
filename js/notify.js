// ===== 새 쪽지 알림 (ntfy) =====
// 쪽지가 저장되면 닷지♡ 폰의 ntfy 앱으로 "새 쪽지가 왔어요" 알림만 보내요.
// 쪽지 내용은 알림에 담지 않아요 (내용은 관리자 화면에서만).
import { CONFIG } from './config.js';

export let lastNotifyError = '';

// 아이폰 사파리에서도 잘 가도록 세 가지 방법을 차례로 시도해요
export async function pingNewNote(title = '새 쪽지가 왔어요 ♡', message = '관리자 화면에서 확인해 주세요') {
  const n = CONFIG.notify;
  if (!n || !n.topic) return false;
  const base = `${n.server}/${encodeURIComponent(n.topic)}`;
  const q = new URLSearchParams({ title, tags: 'love_letter' });
  if (n.click) q.set('click', n.click);
  const errs = [];
  // 1) 글자 그대로 POST (추가 머리말 없음)
  try {
    const r = await fetch(`${base}?${q}`, { method: 'POST', body: message });
    if (r.ok) { lastNotifyError = ''; return true; }
    errs.push(`POST ${r.status}`);
  } catch (e) { errs.push(`POST ${e.message}`); }
  // 2) 주소만으로 보내기 (GET …/publish?message=)
  q.set('message', message);
  try {
    const r = await fetch(`${base}/publish?${q}`);
    if (r.ok) { lastNotifyError = ''; return true; }
    errs.push(`GET ${r.status}`);
  } catch (e) { errs.push(`GET ${e.message}`); }
  // 3) 답을 못 읽는 방식으로라도 보내기
  try {
    await fetch(`${base}/publish?${q}`, { mode: 'no-cors' });
    lastNotifyError = errs.join(' / ');
    return null; // 보냈지만 확인은 못 함
  } catch (e) { errs.push(`NC ${e.message}`); }
  lastNotifyError = errs.join(' / ');
  return false;
}
