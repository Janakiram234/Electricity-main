import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDuRmidqWLQvJ9As5KGcfE3bggUwva73r8",
  authDomain: "electricity-95073.firebaseapp.com",
  projectId: "electricity-95073",
  storageBucket: "electricity-95073.firebasestorage.app",
  messagingSenderId: "415052148331",
  appId: "1:415052148331:web:0e8523efb99b4df5570b2e",
  measurementId: "G-DXYBH15Q3V",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export {
  auth,
  googleProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
};
