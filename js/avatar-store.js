// 내 프사 + 출석 도장 (이 기기에 저장)
import { OPTIONS, DEFAULT, avatarSVG } from './avatar.js';
export const AV_KEY = 'puffy-buddy:avatar';
const keyOf = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
export function loadAv() {
  let st = null;
  try { st = JSON.parse(localStorage.getItem(AV_KEY)); } catch {}
  st = st || { look: { ...DEFAULT }, days: [] };
  st.look = cleanLook(st.look);
  return st;
}
export function cleanLook(look) {
  const l = { ...DEFAULT, ...(look || {}) };
  for (const k in OPTIONS) if (!OPTIONS[k].some(([v]) => v === l[k])) l[k] = DEFAULT[k];
  return l;
}
// 들어오면 하루 한 번 자동 도장. 새로 찍었으면 true
export function attendToday() {
  const st = loadAv();
  const k = keyOf(Date.now());
  if (st.days.includes(k)) return { st, fresh: false };
  st.days.push(k);
  localStorage.setItem(AV_KEY, JSON.stringify(st));
  return { st, fresh: true };
}
export const avatarOf = (look, size) => avatarSVG(cleanLook(look), size);
