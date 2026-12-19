// ===== 픽셀 프사 만들기: 16×16 칸에 동물 + 털색 + 모자 + 목도리 + 배경을 겹쳐 그려요 =====
export const OPTIONS = {
  animal: [['cat', '고양이'], ['rabbit', '토끼'], ['bear', '곰'], ['dog', '강아지']],
  fur: [['white', '하양'], ['black', '까망'], ['cheese', '치즈'], ['gray', '회색'], ['choco', '초코']],
  face: [['smile', '기본'], ['happy', '웃음'], ['wink', '윙크'], ['sleepy', '졸림'], ['love', '하트 눈'], ['wow', '놀람']],
  eyewear: [['none', '없음'], ['shades', '선글라스']],
  hat: [['none', '없음'], ['santa', '산타 모자'], ['beanie', '털모자'], ['ribbon', '리본'], ['crown', '왕관']],
  scarf: [['none', '없음'], ['red', '빨강'], ['mint', '민트'], ['stripe', '줄무늬']],
  bg: [['sky', '하늘'], ['pink', '분홍'], ['mint', '민트'], ['lemon', '레몬'], ['night', '밤하늘'], ['snow', '눈 오는 날']],
};
// 출석으로 풀리는 것: [종류, 값, 필요한 출석일]
export const LOCKS = [['scarf', 'stripe', 3], ['eyewear', 'shades', 3], ['bg', 'night', 7], ['bg', 'snow', 14], ['hat', 'crown', 30]];
export const DEFAULT = { animal: 'cat', fur: 'white', face: 'smile', eyewear: 'none', hat: 'none', scarf: 'none', bg: 'sky' };

const FUR = {
  white: ['#ffffff', '#ffe3ee'], black: ['#2b2b3a', '#ff9ec4'], cheese: ['#ffc46b', '#ffe8c4'],
  gray: ['#b9c2d6', '#ffe3ee'], choco: ['#9a6a4a', '#e8c3a6'],
};
const BG = { sky: '#cfe8ff', pink: '#ffdcea', mint: '#c9f2e6', lemon: '#fff2b0', night: '#24336e', snow: '#cfe0ff' };
const INK = '#1b2a5c';

function grid() { return Array.from({ length: 16 }, () => Array(16).fill(null)); }
function put(g, x, y, c) { if (x >= 0 && x < 16 && y >= 0 && y < 16) g[y][x] = c; }
function ellipse(g, cx, cy, rx, ry, c) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1) put(g, x, y, c);
  }
}
function outline(g, color) {
  const out = g.map((r) => r.slice());
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (g[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx])) out[y][x] = color;
  }
  return out;
}
function rows(g, x0, y0, lines, pal) {
  lines.forEach((line, j) => [...line].forEach((ch, i) => { if (ch !== '.') put(g, x0 + i, y0 + j, pal[ch]); }));
}

export function drawAvatar(a) {
  const [fur, inner] = FUR[a.fur] || FUR.white;
  const dark = a.fur === 'black';
  // 1) 몸 + 머리 + 귀 실루엣
  let g = grid();
  ellipse(g, 8, 17, 6.2, 4.2, fur);               // 어깨
  if (a.animal === 'cat') rows(g, 0, 1, ['....x......x....', '...xxx....xxx...', '...xxxx..xxxx...', '..xxxxxxxxxxxx..'], { x: fur });
  if (a.animal === 'rabbit') { ellipse(g, 5.5, 3.5, 1.4, 3.6, fur); ellipse(g, 10.5, 3.5, 1.4, 3.6, fur); }
  if (a.animal === 'bear') { ellipse(g, 4, 5, 1.9, 1.9, fur); ellipse(g, 12, 5, 1.9, 1.9, fur); }
  ellipse(g, 8, 9, 5.6, 4.6, fur);                // 머리
  if (a.animal === 'dog') { ellipse(g, 3, 9, 1.6, 3, fur); ellipse(g, 13, 9, 1.6, 3, fur); }
  g = outline(g, INK);
  // 2) 귀 안쪽, 얼굴
  if (a.animal === 'cat') { put(g, 4, 3, inner); put(g, 11, 3, inner); put(g, 4, 2, inner); put(g, 11, 2, inner); }
  if (a.animal === 'rabbit') { for (let y = 2; y <= 5; y++) { put(g, 5, y, inner); put(g, 10, y, inner); } }
  if (a.animal === 'bear') { put(g, 4, 5, inner); put(g, 11, 5, inner); }
  if (a.animal === 'dog') {
    const shade = { white: '#e6d8c8', black: '#141420', cheese: '#d9963a', gray: '#8a93aa', choco: '#6e4630' }[a.fur];
    for (let y = 6; y <= 12; y++) for (const x of [1, 2, 3, 12, 13, 14]) {
      const c = g[y][x];
      if (c && c !== INK && ((x <= 3 && (x + 0.5 - 3) ** 2 / 2.56 + (y + 0.5 - 9) ** 2 / 9 <= 1) || (x >= 12 && (x + 0.5 - 13) ** 2 / 2.56 + (y + 0.5 - 9) ** 2 / 9 <= 1))) put(g, x, y, shade);
    }
  }
  const eye = dark ? '#fff6c8' : INK;
  const BLUSH = '#ff9ec4', MOUTH = '#e0609a';
  const face = ['smile', 'happy', 'wink', 'sleepy', 'love', 'wow'].includes(a.face) ? a.face : 'smile';
  const eyes = {
    smile: [[5, 9], [5, 10], [10, 9], [10, 10]],
    happy: [[4, 10], [5, 9], [6, 10], [9, 10], [10, 9], [11, 10]],
    wink: [[5, 9], [5, 10], [9, 10], [10, 10], [11, 10]],
    sleepy: [[4, 10], [5, 10], [6, 10], [9, 10], [10, 10], [11, 10]],
    wow: [[5, 9], [5, 10], [10, 9], [10, 10], [4, 8], [11, 8]],
  }[face];
  if (eyes) eyes.forEach(([x, y]) => put(g, x, y, eye));
  if (face === 'love') [[4, 9], [6, 9], [4, 10], [5, 10], [6, 10], [5, 11], [9, 9], [11, 9], [9, 10], [10, 10], [11, 10], [10, 11]].forEach(([x, y]) => put(g, x, y, '#ff3d86'));
  if (face !== 'love') { put(g, 4, 11, BLUSH); put(g, 11, 11, BLUSH); }
  if (face === 'wow') { put(g, 7, 11, MOUTH); put(g, 8, 11, MOUTH); put(g, 7, 12, MOUTH); put(g, 8, 12, MOUTH); }
  else if (face === 'happy' || face === 'love') { put(g, 7, 11, MOUTH); put(g, 8, 11, MOUTH); put(g, 7, 12, '#c23a7a'); put(g, 8, 12, '#c23a7a'); }
  else { put(g, 7, 11, MOUTH); put(g, 8, 11, MOUTH); }
  if (face === 'sleepy') [[13, 4], [14, 4], [15, 4], [14, 5], [13, 6], [14, 6], [15, 6]].forEach(([x, y]) => put(g, x, y, '#5a8dee')); // z
  if (a.animal === 'cat') { // 수염: 얼굴 옆으로 두 가닥씩 (테두리는 그대로 두고 연한 색으로)
    const wk = dark ? '#d8dcec' : '#8a93aa';
    [[0, 9], [1, 10], [3, 10], [0, 12], [1, 12], [3, 12]].forEach(([x, y]) => {
      for (const xx of [x, 15 - x]) if (g[y][xx] !== INK) put(g, xx, y, wk);
    });
  }
  // 선글라스
  const EW = {
    shades: ['...kkkkkkkkkk...', '...kwkk..kwkk...', '....kk....kk....'],
  }[a.eyewear];
  if (EW) rows(g, 0, 9, EW, { k: '#141420', w: '#9fd0ff' });
  // 3) 목도리
  const SC = { red: ['#e0485a', '#b8303f'], mint: ['#5fd6b8', '#3aa88e'], stripe: ['#e0485a', '#ffffff'] }[a.scarf];
  if (SC) {
    for (let x = 3; x <= 12; x++) { put(g, x, 14, a.scarf === 'stripe' && x % 2 ? SC[1] : SC[0]); }
    for (let x = 3; x <= 12; x++) put(g, x, 13, INK === g[13][x] ? INK : g[13][x]);
    for (let y = 14; y <= 15; y++) { put(g, 10, y, a.scarf === 'stripe' && y % 2 ? SC[1] : SC[0]); put(g, 11, y, SC[a.scarf === 'stripe' ? 0 : 1]); }
    for (let x = 2; x <= 13; x++) { if (!g[14][x] || g[14][x] === INK) continue; }
  }
  // 4) 모자 (16칸 기준 줄 그림)
  const hat = {
    santa: [1, ['..........ww....', '......rrrrww....', '.....rrrrrr.....', '....rrrrrrrr....', '...wwwwwwwwww...']],
    beanie: [1, ['.......ww.......', '.....bbbbbb.....', '....bbbbbbbb....', '...kkkkkkkkkk...']],
    ribbon: [3, ['..........rr.rr.', '..........rrprr.', '...........r.r..']],
    crown: [2, ['.....y.yy.y.....', '.....yyyyyy.....', '.....yryyry.....']],
  }[a.hat];
  if (hat) rows(g, 0, hat[0], hat[1], { r: '#e0485a', w: '#ffffff', b: '#5a8dee', k: '#3d6fd0', y: '#ffd23f', p: '#ff3d86' });
  return g;
}

export function avatarSVG(a, size = 64) {
  const g = drawAvatar(a);
  let r = `<rect width="16" height="16" rx="3" fill="${BG[a.bg] || BG.sky}"/>`;
  if (a.bg === 'night') r += [[2, 2], [13, 3], [12, 7], [1, 8], [14, 12]].map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="#fff6c8"/>`).join('');
  if (a.bg === 'snow') r += [[1, 1], [6, 0], [14, 2], [2, 6], [13, 7], [1, 12], [14, 13]].map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="#fff"/>`).join('');
  g.forEach((row, y) => row.forEach((c, x) => { if (c) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="${size}" height="${size}" shape-rendering="crispEdges">${r}</svg>`;
}
