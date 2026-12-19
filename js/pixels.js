// 도트 그림: 글자 한 칸 = 픽셀 한 칸. '.' 은 투명.
// 모두 이 사이트를 위해 새로 그린 그림이에요.
const PAL = {
  k: 'var(--ink)', w: '#ffffff', p: 'var(--pink)', P: 'var(--pink-d)', m: 'var(--mint)',
  l: 'var(--sky)', y: '#ffe27a', s: '#a9dcff', c: '#fffaf2', b: 'var(--blue)',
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
