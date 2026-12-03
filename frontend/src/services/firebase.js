import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyDujfCAoq-um7t4KSEecJtwhMiR0Z56hJ8",
    authDomain: "autenticacao-1cf6b.firebaseapp.com",
    projectId: "autenticacao-1cf6b",
    storageBucket: "autenticacao-1cf6b.firebasestorage.app",
    messagingSenderId: "4001691863",
    appId: "1:4001691863:web:ca6a990bcd699722c1d892",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);