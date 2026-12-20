// ===== 새 쪽지 알림 (ntfy) =====
// 쪽지가 저장되면 닷지♡ 폰의 ntfy 앱으로 "새 쪽지가 왔어요" 알림만 보내요.
// 쪽지 내용은 알림에 담지 않아요 (내용은 관리자 화면에서만).
import { CONFIG } from './config.js';

export function pingNewNote(title = '새 쪽지가 왔어요 ♡', message = '관리자 화면에서 확인해 주세요') {
  const n = CONFIG.notify;
  if (!n || !n.topic) return Promise.resolve(false);
  const q = new URLSearchParams({ title, tags: 'love_letter', click: n.click || '' });
  // text/plain 으로 보내야 브라우저가 따로 허락을 묻지 않아요 (사전 요청 없음)
  return fetch(`${n.server}/${encodeURIComponent(n.topic)}?${q}`, {
    method: 'POST',
    body: message,
    headers: { 'Content-Type': 'text/plain' },
    keepalive: true,
  }).then((r) => r.ok).catch(() => false);
}
