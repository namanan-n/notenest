import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAlrtfuf__RFKXQDTnF9ZmvVM2ss7qMj7U",
  authDomain: "notenest-app-2026.firebaseapp.com",
  projectId: "notenest-app-2026",
  storageBucket: "notenest-app-2026.firebasestorage.app",
  messagingSenderId: "120641205896",
  appId: "1:120641205896:web:15f467d3617659bf0b513d"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);