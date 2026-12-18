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
