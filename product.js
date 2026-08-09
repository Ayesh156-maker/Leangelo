import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";

import {
  getFirestore,
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyBASJQed83D5iCtGOYES8LfqAv5M0iwUaM",
  authDomain: "mylamborghini.firebaseapp.com",
  projectId: "mylamborghini",
  storageBucket: "mylamborghini.firebasestorage.app",
  messagingSenderId: "817085836076",
  appId: "1:817085836076:web:dafa36f41d1ec24a5c5a89",
  measurementId: "G-RY79N9C9R1"
};

// Init Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
// URL Product ID
const params = new URLSearchParams(window.location.search);
const productId = params.get("id");
let currentProduct = null;
loadProduct();

async function loadProduct() {
  try {

    const snap = await getDoc(doc(db, "products", productId));

    if (!snap.exists()) {
      document.body.innerHTML = "<h1>Product Not Found</h1>";
      return;
    }


    const p = snap.data();
    const sellerNameTop =
  document.getElementById("sellerNameTop");

const sellerNameCard =
  document.getElementById("sellerNameCard");

const sellerLogoEl =
  document.getElementById("sellerLogo");

if (p.sellerId) {

  const storeSnap = await getDoc(
    doc(db, "stores", p.sellerId)
  );

  if (storeSnap.exists()) {

    const store = storeSnap.data();

    sellerNameTop.textContent =
  store.name || "Store";

sellerNameCard.textContent =
  store.name || "Store";

sellerLogoEl.src =
  store.logo ||
  "https://via.placeholder.com/80";
  }
}
   currentProduct = {
  id: productId,
  ...p,
  sellerEmail: p.email
};

    const img = document.getElementById("productImage");

    img.src =
      p.image ||
      "https://via.placeholder.com/500x400?text=No+Image";

    img.onerror = () => {
      img.src =
        "https://via.placeholder.com/500x400?text=Image+Error";
    };

    document.getElementById("productTitle").textContent =
      p.brand || "Unnamed Product";

    document.getElementById("productPrice").textContent =
      "Rs " + (p.price || 0);

    document.getElementById("productDescription").textContent =
      p.description || "No description available";

    await loadReviews();

    document
      .getElementById("submitReview")
      .addEventListener("click", submitReview);

  } catch (err) {
    console.error(err);
  }
  document
  .getElementById("addCartBtn")
  .addEventListener("click", addToCart);

document
  .getElementById("buyNowBtn")
  .addEventListener("click", buyNow);
}

async function loadReviews() {

  const reviewsContainer =
    document.getElementById("reviewsContainer");

  const q = query(
    collection(db, "reviews"),
    where("productId", "==", productId)
  );

  const snap = await getDocs(q);

  if (snap.empty) {

    document.getElementById("reviewCount").textContent =
      "0 Reviews";

    document.getElementById("averageRating").textContent =
      "0.0 ⭐";

    reviewsContainer.innerHTML =
      "<p>No reviews yet.</p>";

    return;
  }

  let total = 0;
  let html = "";

  snap.forEach(docSnap => {

    const review = docSnap.data();

    total += Number(review.rating || 0);

    html += `
      <div class="review-card">

        <div class="review-user">

          <div class="avatar">
  ${
    review.userPhoto && review.userPhoto !== ""
      ? `<img src="${review.userPhoto}" class="avatar-img" referrerpolicy="no-referrer">`
      : (review.userName || "A").charAt(0).toUpperCase()
  }
</div>

          <div>
            <strong>${review.userName}</strong>
            <div class="review-date">
              Verified Purchase
            </div>
          </div>

        </div>

        <div class="review-stars">
          ${"⭐".repeat(review.rating || 0)}
        </div>

        <div class="review-title">
          EXCELLENT
        </div>

        <p>${review.comment}</p>

      </div>
    `;
  });

  const average =
    (total / snap.size).toFixed(1);

  document.getElementById("reviewCount").textContent =
    `${snap.size} Reviews`;

  document.getElementById("averageRating").textContent =
    `${average} ⭐`;

  reviewsContainer.innerHTML = html;
}

async function submitReview() {

  const user = auth.currentUser;

  if (!user) {
    alert("Please login first");
    return;
  }

  const rating =
    Number(document.getElementById("reviewRating").value);

  const comment =
    document.getElementById("reviewComment").value.trim();

  if (!comment) {
    alert("Write a review");
    return;
  }

  try {

    await addDoc(collection(db, "reviews"), {

      productId,
      userId: user.uid,
      userName: user.displayName || "User",
      userPhoto: user.photoURL || "",
      rating,
      comment,
      createdAt: serverTimestamp()

    });

    document.getElementById("reviewComment").value = "";

    await loadReviews();

  } catch (err) {

    console.error(err);
    alert("Failed to submit review");

  }
}
window.changeQty = function(change) {

  const qtyInput =
    document.getElementById("qtyInput");

  let qty = Number(qtyInput.value);

  qty += change;

  if (qty < 1) qty = 1;

  qtyInput.value = qty;
};

function addToCart() {

  const qty = Number(
    document.getElementById("qtyInput").value
  );

  let cart =
    JSON.parse(localStorage.getItem("cart") || "[]");

  const existing =
    cart.find(item => item.id === currentProduct.id);

  if (existing) {

    existing.quantity += qty;

  } else {

    cart.push({
  id: currentProduct.id,
  name: currentProduct.brand,
  price: Number(currentProduct.price),
  image: currentProduct.image,
  quantity: qty,
  sellerEmail: currentProduct.sellerEmail
});

  }

  localStorage.setItem(
    "cart",
    JSON.stringify(cart)
  );

  // Main page open karana welawata cart eka open karanna
  localStorage.setItem("openCart","true");

  alert("Added To Cart");

}

document.addEventListener("contextmenu", e => {
  e.preventDefault();
});
document.addEventListener("dragstart", e => {
  if (e.target.tagName === "IMG") {
    e.preventDefault();
  }
});
setInterval(() => {
  if (
    window.outerWidth - window.innerWidth > 160 ||
    window.outerHeight - window.innerHeight > 160
  ) {
    document.body.innerHTML =
      "<h1>Developer Tools Not Allowed</h1>";
  }
}, 1000);
function buyNow() {

  const qty =
    Number(document.getElementById("qtyInput").value);

  const cart = [{
  id: currentProduct.id,
  name: currentProduct.brand,
  price: currentProduct.price,
  image: currentProduct.image,
  quantity: qty,
  sellerEmail: currentProduct.sellerEmail
}];

  localStorage.setItem(
    "cart",
    JSON.stringify(cart)
  );

  window.location.href =
    "checkout.html";
}

let cart = JSON.parse(localStorage.getItem("cart")) || [];

// OPEN CART
function toggleCart() {

  const panel =
    document.getElementById("cartPopup");

  panel.classList.toggle("active");

  renderCart();
}

// CLOSE CART
function closeCartPopup() {
  document.getElementById("cartPopup").classList.remove("active");
}

// ADD TO CART


// RENDER CART
function renderCart() {

  cart =
    JSON.parse(localStorage.getItem("cart") || "[]");

  const container =
    document.getElementById("cartPopupItems");

  const totalEl =
    document.getElementById("cartPopupTotal");

  container.innerHTML = "";

  let total = 0;

  if(cart.length === 0){

    container.innerHTML =
      "<p style='color:white'>Cart Empty</p>";

    totalEl.innerText = 0;
    return;
  }

  cart.forEach((item,index)=>{

    total += item.price * item.quantity;

    container.innerHTML += `
      <div class="cart-item">

        <div>

          <strong>${item.name}</strong><br>

          Rs ${item.price}<br>

          Qty : ${item.quantity}

        </div>

        <button
          onclick="removeItem(${index})">
          ❌
        </button>

      </div>
    `;
  });

  totalEl.innerText = total;
}
// REMOVE ITEM
function removeItem(index) {
  cart.splice(index, 1);
  localStorage.setItem("cart", JSON.stringify(cart));
  renderCart();
  updateCartCount();
}

// CART COUNT UPDATE
function updateCartCount() {

  const cart =
    JSON.parse(localStorage.getItem("cart") || "[]");

  let count = 0;

  cart.forEach(item=>{
    count += item.quantity || 1;
  });

  document.getElementById("cartCount").innerText =
    count;
}

updateCartCount();


// GLOBAL
window.toggleCart = toggleCart;

window.removeItem = removeItem;

window.closeCartPopup = closeCartPopup;

renderCart();

updateCartCount();

window.openSellerPage = function () {
  if (!currentProduct?.id) return;

  const sellerId = currentProduct.sellerId || null;

  if (!sellerId) {
    alert("Seller not found");
    return;
  }

  window.location.href = `seller2.html?id=${sellerId}`;
};