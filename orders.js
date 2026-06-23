import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  onSnapshot,
  query,
  where
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
const firebaseConfig = {
  apiKey: "AIzaSyBASJQed83D5iCtGOYES8LfqAv5M0iwUaM",
  authDomain: "mylamborghini.firebaseapp.com",
  projectId: "mylamborghini",
  storageBucket: "mylamborghini.firebasestorage.app",
  messagingSenderId: "817085836076",
  appId: "1:817085836076:web:dafa36f41d1ec24a5c5a89"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

const auth = getAuth(app);


const provider = new GoogleAuthProvider();

window.googleLogin = function () {
  signInWithPopup(auth, provider)
    .then((result) => {
      const user = result.user;

      console.log("Logged in:", user.email);

      // reload / redirect orders page
      location.reload();
    })
    .catch((error) => {
      console.error("Login error:", error);
    });
};
window.logout = function () {
  signOut(auth)
    .then(() => {
      location.href = "Main.html";
    })
    .catch((error) => {
      console.error("Logout error:", error);
    });
};

function loadOrders(email){

  const box = document.getElementById("ordersContainer");

  onSnapshot(collection(db, "orders"), (snapshot) => {

    let html = "";

    snapshot.forEach((docSnap) => {

      const order = docSnap.data();

      if (!order.cart) return;

      order.cart.forEach((item) => {

        // ✅ filter inside cart
        if (item.sellerEmail?.toLowerCase().trim() !== email) return;

        html += `
<div class="order-card">

  <!-- HEADER -->
  <div class="order-header">
    <img class="avatar"
         src="${order.userPhoto || 'https://i.imgur.com/1X5Q9.png'}">

    <div class="user-info">
      <h3>${order.fullname || "Customer"}</h3>
      <p>${order.userEmail}</p>
    </div>

    <span class="status">NEW</span>
  </div>

  <!-- ORDER ITEMS -->
  <div class="order-items">

    <div class="item-row">
      <div class="item-name">📦 ${item.name}</div>
      <div class="item-price">Rs ${item.price}</div>
    </div>

  </div>

  <!-- FOOTER -->
  <div class="order-footer">

    <div class="info">
      📞 ${order.phone || "-"}
    </div>

    <div class="info">
      📍 ${order.address || "-"}
    </div>

  </div>

</div>
`;
      });

    });

    box.innerHTML = html || "<h3>No Orders Yet</h3>";

  });
}
onAuthStateChanged(auth, (user) => {

  if (!user) {
    document.getElementById("loginBtn").style.display = "block";
    document.getElementById("profileBox").style.display = "none";
    return;
  }

  document.getElementById("loginBtn").style.display = "none";
  document.getElementById("profileBox").style.display = "flex";

  document.getElementById("userPhoto").src = user.photoURL || "default.png";
  document.getElementById("userName").innerText = user.displayName || "Seller";
  document.getElementById("userEmail").innerText = user.email;

  loadOrders(user.email.toLowerCase().trim());
});