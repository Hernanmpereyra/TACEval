// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// ── AGREGAMOS LA IMPORTACIÓN DE FIRESTORE ──
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC1g80DiEwfSypT7sPqvjHNNLfzXmlHcsg",
  authDomain: "tac-eval-system.firebaseapp.com",
  projectId: "tac-eval-system",
  storageBucket: "tac-eval-system.firebasestorage.app",
  messagingSenderId: "784702343044",
  appId: "1:784702343044:web:f795a590df1b056b65bfd1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// ── INICIALIZAMOS Y EXPORTAMOS LA BASE DE DATOS ──
export const db = getFirestore(app);