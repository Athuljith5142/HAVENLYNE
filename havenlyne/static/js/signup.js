import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyD1dOXgzhjAuf5PeVqjZ00QiALU2puaYfg",
  authDomain: "login-2b1cc.firebaseapp.com",
  projectId: "login-2b1cc",
  storageBucket: "login-2b1cc.firebasestorage.app",
  messagingSenderId: "836182047572",
  appId: "1:836182047572:web:9139a950a70732e04b26c1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Toast Notification
let toastBox = document.getElementById("toastBox");

function showToast(message, type="success") {
  let toast = document.createElement("div");
  toast.classList.add("toast", type);
  toast.innerHTML = message;
  toastBox.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// Signup Form
document.getElementById("signupForm").addEventListener("submit", function(e) {
  e.preventDefault();

  let username = document.getElementById("username").value.trim();
  let email = document.getElementById("email").value.trim();
  let password = document.getElementById("password").value;
  let confirmPassword = document.getElementById("confirm-password").value;

  // Validation
  if (!username || !email || !password || !confirmPassword) {
    showToast('<i class="fa-solid fa-circle-exclamation"></i> Please fill all fields', "invalid");
    return;
  }
  if (password !== confirmPassword) {
    showToast('<i class="fa-solid fa-circle-xmark"></i> Passwords do not match', "error");
    return;
  }

  // Firebase Signup
  createUserWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
      showToast('<i class="fa-solid fa-circle-check"></i> Sign Up Successful!', "success");

      setTimeout(() => {
        window.location.href = "home.html";
      }, 3200);
    })
    .catch((error) => {
      showToast(`<i class="fa-solid fa-triangle-exclamation"></i> ${error.message}`, "error");
    });
});
