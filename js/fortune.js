// ===== 오늘의 운세 뽑기 (하루에 한 번, 이 기기 기준) =====
const LUCK = [
  ['대길 ★★★★★', '오늘 보낸 쪽지는 꼭 닿을 거예요.'],
  ['길 ★★★★', '생각지도 못한 좋은 소식이 와요.'],
  ['길 ★★★★', '좋아하는 노래가 우연히 들려올 거예요.'],
  ['소길 ★★★', '따뜻한 음료 한 잔이 행운을 불러요.'],
  ['소길 ★★★', '오늘은 일찍 자면 좋은 꿈을 꿔요.'],
  ['대길 ★★★★★', '말하고 싶던 걸 말하기 딱 좋은 날!'],
  ['길 ★★★★', '창밖 하늘을 한 번 올려다봐요.'],
  ['소길 ★★★', '작은 친절이 두 배로 돌아와요.'],
  ['길 ★★★★', '잃어버린 물건을 찾게 될지도 몰라요.'],
  ['중길 ★★★', '천천히 가도 괜찮아요. 다 잘 될 거예요.'],
  ['대길 ★★★★★', '오늘의 당신, 반짝반짝 빛나는 중.'],
  ['중길 ★★★', '맛있는 걸 먹으면 기분이 확 풀려요.'],
];
const ITEMS = ['민트 사탕', '구름 모양 지우개', '파란 볼펜', '귤 하나', '털모자', '줄 이어폰', '딸기 우유', '스티커 한 장', '편지지', '작은 거울', '목도리', '별사탕'];

function todayKey() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
}

export function todayFortune(store) {
  return store.luck && store.luck.day === todayKey() ? store.luck : null;
}

export function drawFortune(store) {
  const [grade, text] = LUCK[Math.floor(Math.random() * LUCK.length)];
  const item = ITEMS[Math.floor(Math.random() * ITEMS.length)];
  store.luck = { day: todayKey(), grade, text, item };
  return store.luck;
}

export { todayKey };
