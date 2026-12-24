// ===== 답장 노트 빠른 스크롤 =====
// 오른쪽 손잡이를 잡고 끌면 빠르게 이동해요. 끄는 동안 지금 몇 번째 답장인지 보여 줘요.
export function initFastScroll(box, { sfx } = {}) {
  const rail = document.createElement('div');
  rail.className = 'fs-rail';
  rail.hidden = true;
  rail.innerHTML = '<div class="fs-track"></div><button class="fs-thumb" type="button" aria-label="잡고 끌어서 빠르게 이동"><i></i><i></i><i></i></button><span class="fs-tip" hidden></span>';
  document.body.append(rail);
  const thumb = rail.querySelector('.fs-thumb');
  const tip = rail.querySelector('.fs-tip');
  const TH = 34; // 손잡이 높이
  let dragging = false;
  let hideT = 0;

  function place() {
    const visible = !box.hidden && box.offsetParent !== null;
    const max = box.scrollHeight - box.clientHeight;
    const show = visible && max > box.clientHeight * 0.8;
    rail.hidden = !show;
    if (!show) return;
    const r = box.getBoundingClientRect();
    const pad = 54; // 위쪽 제목줄 피하기
    rail.style.top = `${r.top + pad}px`;
    rail.style.height = `${r.height - pad - 12}px`;
    rail.style.left = `${r.right - 30}px`;
    const room = rail.clientHeight - TH;
    thumb.style.transform = `translateY(${Math.round((box.scrollTop / max) * room)}px)`;
  }
  // 지금 화면 가운데쯤 있는 답장 번호
  function currentNo() {
    const r = box.getBoundingClientRect();
    const y = r.top + r.height * 0.35;
    let found = '';
    box.querySelectorAll('.page-card').forEach((c) => {
      const cr = c.getBoundingClientRect();
      if (!found && cr.bottom > y) found = c.querySelector('.pc-no')?.textContent || '';
    });
    return found;
  }
  function wake() {
    rail.classList.add('awake');
    clearTimeout(hideT);
    if (!dragging) hideT = setTimeout(() => rail.classList.remove('awake'), 1400);
  }
  function moveTo(clientY) {
    const rr = rail.getBoundingClientRect();
    const room = rr.height - TH;
    const t = Math.min(1, Math.max(0, (clientY - rr.top - TH / 2) / room));
    box.scrollTop = t * (box.scrollHeight - box.clientHeight);
    const no = currentNo();
    tip.hidden = !no;
    tip.textContent = no;
    tip.style.transform = `translateY(${Math.round(t * room) + 10}px)`;
  }
  thumb.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dragging = true;
    thumb.setPointerCapture(e.pointerId);
    rail.classList.add('drag');
    wake();
    if (sfx) sfx.tap();
  });
  thumb.addEventListener('pointermove', (e) => { if (dragging) moveTo(e.clientY); });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    rail.classList.remove('drag');
    tip.hidden = true;
    wake();
  };
  thumb.addEventListener('pointerup', end);
  thumb.addEventListener('pointercancel', end);
  // 빈 길을 누르면 그 자리로
  rail.querySelector('.fs-track').addEventListener('pointerdown', (e) => { moveTo(e.clientY); wake(); setTimeout(() => { tip.hidden = true; }, 700); });

  box.addEventListener('scroll', () => { place(); wake(); }, { passive: true });
  window.addEventListener('resize', place);
  // 탭을 바꾸거나 카드가 늘어나면 다시 맞추기
  new MutationObserver(() => requestAnimationFrame(place)).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  setInterval(place, 1000);
  place();
}
