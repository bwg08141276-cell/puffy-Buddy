# Puffy Buddy

닷지♡에게 익명 쪽지(질문)를 보내는 옛날 폰 메신저 느낌의 작은 사이트예요.
(예전 쿠키 질문함 자리를 이걸로 바꿨어요. 예전 파일은 git 기록에 남아 있어요.)

## 파일
- `index.html`, `css/style.css`, `js/app.js`: 방문자 화면 (홈, 쪽지 쓰기, 보낸 쪽지함)
- `js/config.js`: 닉네임, 한마디, 글자 수 제한 같은 문구 바꾸는 곳
- `js/pixels.js`: 도트 그림 (모두 직접 그린 그림)
- `admin.html`, `js/admin.js`: 관리자 쪽지함 (로그인해야 열려요)
- `js/firebase.js`: Firebase 주소 정보 (비밀번호 아님)
- `firestore.rules`: 보안 규칙. Firebase 콘솔 > Firestore > 규칙 탭에 붙여넣고 게시해야 해요.
- `fonts/`: Galmuri11 글꼴 (OFL 라이선스)

## 답장 노트 (공개 Q&A)
- 관리자 쪽지함(admin.html)에서 쪽지를 열고 답장을 적은 뒤 "답장 공개"를 누르면 `qna`에 질문+답이 복사돼 첫 화면 "답장 노트" 탭에 보여요.
- "공개 취소"는 답장 노트에서만 내리고 쪽지는 남겨요.

## 보안
- 방문자는 `notes`에 새 쪽지 만들기만 가능 (2~1200자, 화면에서는 1000자, 이름 24자 이하)
- 쪽지(`notes`) 읽기, 읽음 표시, 지우기는 관리자 UID만
- `qna`는 누구나 읽기, 쓰기는 관리자만 / `stats/visits`는 1씩만 증가 / `footprints`는 이름만 남기기
- 스팸 방지: 숨은 칸, 30초 간격, 기기당 하루 10통

## 놀이방 ★ (눈송이 받기)
- 친구 목록의 "놀이방 ★" 배너 → `play.html` 이 앱 안에서 열려요.
- 1라운드 25초, 20점 넘으면 2라운드(더 빠르고 바람). 게임 BGM "코코아가 식기 전에".
- 순위표는 Firestore `scores` {name, score, round, createdAt}. 누구나 TOP 10 보기·올리기, 고치기 불가, 지우기는 관리자만. 점수 0~300, 이름 12자.
- 아이템 그림: `images/items/{snow,gift,ice}1~5.png`

## 닷지♡ 지금 뭐 해요 · 번호표
- 관리자 화면 맨 위에서 상태를 바꾸면 Firestore `settings/status` {text(30자), updatedAt} → 사이트에 바로 반영.
- 번호표 = 쪽지 id 앞 6자리(대문자). 답장 노트 `qna/{쪽지id}` 와 id가 같아서, 번호표로 내 답장만 찾아요.
