// ===== Firebase 연결 설정 =====
// 이 값들은 비밀번호가 아니에요. "어느 Firebase 프로젝트인지" 알려 주는 주소 정보라서
// 공개돼도 괜찮아요. 질문은 Firebase 보안 규칙(firestore.rules)이 지켜요.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { initializeFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDt-dRsVaaI3PDCSTBJuNrytpoNwOMdQgM",
  authDomain: "cookie-letter-box.firebaseapp.com",
  projectId: "cookie-letter-box",
  storageBucket: "cookie-letter-box.firebasestorage.app",
  messagingSenderId: "1000951284496",
  appId: "1:1000951284496:web:a500818eaa15e0f1389b95",
};

const app = initializeApp(firebaseConfig);
// 아이폰 사파리에서 실시간 연결이 멈추는 일이 있어서, 더 단순한 연결 방식(롱 폴링)을 써요
export const db = initializeFirestore(app, { experimentalForceLongPolling: true });
export const auth = getAuth(app);
