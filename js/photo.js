// ===== 쪽지에 사진 붙이기 =====
// 사진을 브라우저에서 작게 줄여(JPEG) 쪽지 글과 같이 저장해요. 따로 사진 저장소(유료 요금제)가 필요 없어요.

const loadImg = (file) => new Promise((ok, no) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); ok(img); };
  img.onerror = () => { URL.revokeObjectURL(url); no(new Error('사진을 열 수 없어요')); };
  img.src = url;
});

function draw(img, maxSide, quality) {
  const r = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * r));
  const h = Math.max(1, Math.round(img.naturalHeight * r));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; // 투명한 PNG는 흰 바탕으로
  g.fillRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', quality);
}

// 보낼 사진: 긴 쪽 최대 1080px, 한 장에 약 300KB 안으로 맞춰요
// 내 기기에 남길 작은 사진(대화창 표시용): 긴 쪽 360px
export async function shrinkPhoto(file, maxBytes) {
  if (!file.type.startsWith('image/')) throw new Error('사진만 보낼 수 있어요');
  const img = await loadImg(file);
  let side = 1080;
  let q = 0.78;
  let full = draw(img, side, q);
  for (let i = 0; i < 8 && full.length > maxBytes; i++) {
    if (q > 0.5) q -= 0.1; else side = Math.round(side * 0.8);
    full = draw(img, side, q);
  }
  if (full.length > maxBytes) throw new Error('사진이 너무 커요');
  const thumb = draw(img, 360, 0.7);
  return { full, thumb };
}

// 크게 보기 (화면을 누르면 닫혀요)
export function openViewer(src) {
  let v = document.getElementById('photo-viewer');
  if (!v) {
    v = document.createElement('div');
    v.id = 'photo-viewer';
    v.className = 'photo-viewer';
    v.setAttribute('role', 'dialog');
    v.setAttribute('aria-label', '사진 크게 보기');
    v.innerHTML = '<img alt="보낸 사진"><button type="button" aria-label="닫기">닫기</button>';
    v.addEventListener('click', () => { v.hidden = true; });
    document.body.append(v);
  }
  v.querySelector('img').src = src;
  v.hidden = false;
}
