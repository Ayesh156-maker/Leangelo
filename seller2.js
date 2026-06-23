import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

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

// GET SELLER ID
const params = new URLSearchParams(window.location.search);
const sellerId = params.get("id");

loadSeller();

async function loadSeller() {

  if (!sellerId) {
    document.body.innerHTML = "<h2>Seller not found</h2>";
    return;
  }

  // STORE INFO
  const storeSnap = await getDoc(doc(db, "stores", sellerId));

 if (storeSnap.exists()) {

  const store = storeSnap.data();

  document.getElementById("sellerName").textContent =
    store.name || "Unknown Store";

  document.getElementById("sellerLogo").src =
    store.logo || "https://via.placeholder.com/150";

  document.getElementById("storeBanner").src =
    store.banner || "https://via.placeholder.com/1200x300";

  document.getElementById("sellerBio").textContent =
    store.description || "No description available";

  document.getElementById("joinedDate").textContent =
    store.updatedAt?.toDate?.().toDateString() || "Unknown";

  document.getElementById("chatBtn").onclick = () => {
    window.location.href = `chat.html?sellerId=${sellerId}`;
  };
}

  // PRODUCTS
  const q = query(
    collection(db, "products"),
    where("sellerId", "==", sellerId)
  );

  const snap = await getDocs(q);

  const container = document.getElementById("sellerProducts");
  container.innerHTML = "";

  let productCount = 0;

  snap.forEach(docSnap => {

    const p = docSnap.data();

    productCount++;

    container.innerHTML += `
      <div class="card" onclick="openProduct('${docSnap.id}')">
        <img src="${p.image}">
        <h3>${p.brand}</h3>
        <p class="price">Rs ${p.price}</p>
      </div>
    `;
  });

  document.getElementById("productCount").textContent = productCount;
}
// OPEN PRODUCT PAGE
window.openProduct = function(id) {
  window.location.href = `product.html?id=${id}`;
};
// SELLER INFO
const storeSnap = await getDoc(doc(db, "stores", sellerId));

if (storeSnap.exists()) {
  const store = storeSnap.data();

  document.getElementById("sellerName").textContent = store.name;
  document.getElementById("sellerLogo").src = store.logo;

  document.getElementById("sellerBio").textContent =
    store.bio || "No description available";

  document.getElementById("joinedDate").textContent =
    store.createdAt?.toDate?.().toDateString() || "Unknown";
}
let totalRating = 0;
let productCount = 0;

// inside snap.forEach
snap.forEach(docSnap => {
  const p = docSnap.data();

  productCount++;

  container.innerHTML += `
    <div class="card" onclick="openProduct('${docSnap.id}')">
      <img src="${p.image}">
      <h3>${p.brand}</h3>
      <p class="price">Rs ${p.price}</p>
    </div>
  `;
});

document.getElementById("productCount").textContent = productCount;