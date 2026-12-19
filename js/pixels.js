// 도트 그림: 글자 한 칸 = 픽셀 한 칸. '.' 은 투명.
// 모두 이 사이트를 위해 새로 그린 그림이에요.
const PAL = {
  k: 'var(--ink)', w: '#ffffff', p: 'var(--pink)', P: 'var(--pink-d)', m: 'var(--mint)',
  l: 'var(--sky)', y: '#ffe27a', s: '#a9dcff', c: '#fffaf2', b: 'var(--blue)',
  r: '#ef5b6b', o: '#e0a96d', O: '#a8703a', d: 'var(--blue-d)', g: '#7fcf8a',
};

export const ART = {
  envelope: [
    'kkkkkkkkkkkkkkkk',
    'kllwwwwwwwwwwllk',
    'kwkkwwwwwwwwkkwk',
    'kwwwkkwwwwkkwwwk',
    'kwwwwwkkkkwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kmmmmmmmmmmmmmmk',
    'kkkkkkkkkkkkkkkk',
  ],
  heart: [
    '.kkk.kkk.',
    'kppwkpppk',
    'kpwpppppk',
    'kpppppppk',
    '.kpppppk.',
    '..kpppk..',
    '...kpk...',
    '....k....',
  ],
  cloud: [
    '......kkkk..........',
    '....kkwwwwkk.kkk....',
    '...kwwwwwwwwkkwwwk..',
    '..kwwwwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwwwwwwwk',
    'kwwwwkwwwwwwkwwwwwwk',
    'kwwwwkwwwwwwkwwwwwwk',
    'kwwppwwwkkwwwwppwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    '.kllwwwwwwwwwwwwllk.',
    '..kkkkkkkkkkkkkkkk..',
  ],
  signal: [
    '.......kk',
    '.......kk',
    '....kk.kk',
    '....kk.kk',
    '.kk.kk.kk',
    '.kk.kk.kk',
  ],
  battery: [
    'kkkkkkkkkkkkk.',
    'kmmkmmkmmkmmkk',
    'kmmkmmkmmkmmkk',
    'kmmkmmkmmkmmkk',
    'kkkkkkkkkkkkk.',
  ],
  back: [
    '...k...',
    '..kk...',
    '.kkkkkk',
    'kkkkkkk',
    '.kkkkkk',
    '..kk...',
    '...k...',
  ],
  home: [
    '....k....',
    '...kwk...',
    '..kwwwk..',
    '.kwwwwwk.',
    'kkwwwwwkk',
    '.kwkkkwk.',
    '.kwkwkwk.',
    '.kkkkkkk.',
  ],
  soundOn: [
    '...k.....',
    '..kk..k..',
    'kkwk...k.',
    'kwwk.k.k.',
    'kwwk.k.k.',
    'kkwk...k.',
    '..kk..k..',
    '...k.....',
  ],
  soundOff: [
    '...k.....',
    '..kk.....',
    'kkwk.k..k',
    'kwwk..kk.',
    'kwwk..kk.',
    'kkwk.k..k',
    '..kk.....',
    '...k.....',
  ],
  inbox: [
    'kkkkkkkkkkkkkk',
    'kcccccccccccck',
    'kcllllllllllck',
    'kcccccccccccck',
    'kcllllllllccck',
    'kcccccccccccck',
    'kkkkkcccckkkkk',
    'kmmmmkkkkmmmmk',
    'kmmmmmmmmmmmmk',
    'kkkkkkkkkkkkkk',
  ],
  star: [
    '..k..',
    '..k..',
    'kkwkk',
    '..k..',
    '..k..',
  ],
};

// 그림 → SVG 문자열
export function pix(name, scale = 2, cls = '') {
  const rows = ART[name];
  const h = rows.length;
  const w = rows[0].length;
  let rects = '';
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== '.' && PAL[ch]) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`;
    });
  });
  return `<svg class="pix ${cls}" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

// 접속 화면 구름: 표정만 바꿔 그려요
const FACES = {
  normal: { k: [[5, 5], [5, 6], [12, 5], [12, 6], [8, 7], [9, 7]] },
  blink: { k: [[4, 6], [5, 6], [12, 6], [13, 6], [8, 7], [9, 7]] },
  focus: { k: [[4, 6], [5, 6], [6, 6], [11, 6], [12, 6], [13, 6], [8, 7], [9, 7], [8, 8], [9, 8]] },
  lookL: { k: [[4, 5], [4, 6], [11, 5], [11, 6], [8, 8]] },
  lookR: { k: [[6, 5], [6, 6], [13, 5], [13, 6], [9, 8]] },
  wow: { k: [[5, 5], [6, 5], [5, 6], [6, 6], [12, 5], [13, 5], [12, 6], [13, 6], [8, 8], [9, 8], [8, 7], [9, 7]], s: [[5, 5], [12, 5]] },
  happy: { k: [[4, 6], [5, 5], [6, 6], [11, 6], [12, 5], [13, 6], [7, 7], [10, 7], [8, 8], [9, 8]], P: [[8, 7], [9, 7]] },
};
export function cloudFace(kind = 'normal', scale = 5) {
  const rows = ART.cloud.map((r) => [...r]);
  // 원래 얼굴 지우기
  [[5, 5], [5, 6], [12, 5], [12, 6], [8, 7], [9, 7]].forEach(([x, y]) => { rows[y][x] = 'w'; });
  const f = FACES[kind] || FACES.normal;
  for (const [ch, pts] of Object.entries(f)) pts.forEach(([x, y]) => { rows[y][x] = ch; });
  if (kind === 'happy') { rows[7][3] = rows[7][4] = rows[7][14] = rows[7][15] = 'P'; }
  const h = rows.length, w = rows[0].length;
  let rects = '';
  rows.forEach((row, y) => row.forEach((ch, x) => { if (ch !== '.' && PAL[ch]) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`; }));
  return `<svg class="pix" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

// 우체통: 깃발이 올라가 있으면 새 편지가 있다는 뜻
export function mailbox(up = false, letter = false, scale = 3) {
  const W = 24, H = 24;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const R = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };
  // 기둥
  R(8, 12, 11, 21, 'o'); R(10, 12, 10, 20, 'O'); R(8, 12, 8, 21, 'k'); R(11, 12, 11, 21, 'k');
  // 풀
  R(3, 22, 16, 22, 'k'); R(4, 21, 7, 21, 'g'); R(12, 21, 15, 21, 'g'); R(3, 21, 3, 21, 'k'); R(16, 21, 16, 21, 'k');
  R(5, 20, 5, 20, 'g'); R(14, 20, 14, 20, 'g');
  // 몸통 둥근 지붕
  R(4, 0, 15, 0, 'k');
  R(2, 1, 3, 1, 'k'); R(4, 1, 15, 1, 'l'); R(16, 1, 17, 1, 'k');
  R(1, 2, 1, 2, 'k'); R(2, 2, 17, 2, 'l'); R(18, 2, 18, 2, 'k');
  R(0, 3, 0, 3, 'k'); R(1, 3, 18, 3, 'l'); R(19, 3, 19, 3, 'k');
  R(5, 1, 6, 1, 'w'); R(3, 2, 4, 2, 'w'); R(2, 3, 2, 3, 'w');
  R(0, 4, 19, 4, 'k');
  R(0, 5, 0, 10, 'k'); R(19, 5, 19, 10, 'k'); R(1, 5, 18, 10, 'b'); R(1, 10, 18, 10, 'd');
  R(0, 11, 19, 11, 'k');
  R(2, 5, 2, 9, 's');
  // 편지 넣는 구멍
  R(5, 8, 14, 8, 'k');
  if (letter) { R(6, 5, 13, 5, 'k'); R(6, 6, 6, 7, 'k'); R(13, 6, 13, 7, 'k'); R(7, 6, 12, 7, 'w'); R(9, 7, 10, 7, 'p'); R(9, 6, 10, 6, 'w'); }
  // 깃발
  if (up) { R(20, 1, 20, 10, 'k'); R(21, 1, 23, 3, 'r'); R(21, 4, 23, 4, 'k'); R(23, 1, 23, 3, 'r'); }
  else { R(20, 8, 23, 8, 'k'); R(21, 9, 23, 10, 'r'); R(20, 9, 20, 10, 'k'); }
  let rects = '';
  g.forEach((row, y) => row.forEach((ch, x) => { if (ch !== '.' && PAL[ch]) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`; }));
  return `<svg class="pix mailbox-pix" viewBox="0 0 ${W} ${H}" width="${W * scale}" height="${H * scale}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
