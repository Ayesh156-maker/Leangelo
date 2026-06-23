import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import {
  getMessaging,
  getToken,
  onMessage
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-messaging.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

// ================= FIREBASE CONFIG =================
const firebaseConfig = {
  apiKey: "AIzaSyBASJQed83D5iCtGOYES8LfqAv5M0iwUaM",
  authDomain: "mylamborghini.firebaseapp.com",
  projectId: "mylamborghini",
  storageBucket: "mylamborghini.firebasestorage.app",
  messagingSenderId: "817085836076",
  appId: "1:817085836076:web:dafa36f41d1ec24a5c5a89",
  measurementId: "G-RY79N9C9R1"
};

// ================= INIT =================
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
const messaging = getMessaging(app);

window.auth = auth;

let allProducts = [];

// ================= CART =================
let cart = JSON.parse(localStorage.getItem("cart") || "[]");
window.cart = cart;

// ================= SECURITY =================
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("dragstart", (e) => e.preventDefault());

// ================= MODALS =================
window.openModal = (id) => document.getElementById(id).style.display = "block";
window.closeModal = (id) => document.getElementById(id).style.display = "none";
window.openCheckout = () => document.getElementById("checkoutModal").style.display = "block";
window.closeCheckout = () => document.getElementById("checkoutModal").style.display = "none";

// ================= CART PANEL =================
window.toggleCart = () => document.getElementById("cartPanel").classList.toggle("active");
window.closeCart = () => document.getElementById("cartPanel").classList.remove("active");

// ================= ADD TO CART =================
// Only called for digital products — routes to checkout.html
window.addToCart = (name, price, sellerEmail, productId, category, downloadUrl, image) => {
  if (!productId) return;

 const existing = cart.find(
  item => item.id === productId
);

if (existing) {

  existing.quantity =
    (existing.quantity || 1) + 1;

} else {

  cart.push({
    id: productId,
    name,
    price,
    image,
    category,
    downloadUrl,
    sellerEmail,
    quantity: 1
  });

}

localStorage.setItem(
  "cart",
  JSON.stringify(cart)
);

updateCart();

  localStorage.setItem("cart", JSON.stringify(cart));
  updateCart();

 
};
window.removeFromCart = (index) => {
  cart.splice(index, 1);
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCart();
};

function updateCart() {
  const cartItems = document.getElementById("cartItems");
  const cartCount = document.getElementById("cartCount");
  const cartTotal = document.getElementById("cartTotal");
  if (!cartItems) return;

  let total = 0;
  cartItems.innerHTML = "";

  cart.forEach((item, i) => {
    total += item.price * (item.quantity || 1);
    cartItems.innerHTML += `
      <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0;padding:8px;background:rgba(255,255,255,0.05);border-radius:6px;">
        <div>
         <b>${item.name}</b><br>
Qty: ${item.quantity || 1}<br>
<span style="color:#fa6338;">
Rs ${item.price * (item.quantity || 1)}
</span>
        </div>
        <button onclick="removeFromCart(${i})" style="background:red;color:#fff;border:none;border-radius:4px;padding:4px 10px;cursor:pointer;">Remove</button>
      </div>
    `;
  });

  if (cartCount) cartCount.innerText = cart.length;
  if (cartTotal) cartTotal.innerText = total;
}

window.updateCart = updateCart;

// ================= CHECKOUT PAGE REDIRECT =================
window.goCheckoutPage = () => {
  if (cart.length === 0) {
    alert("Your cart is empty!");
    return;
  }
  localStorage.setItem("cart", JSON.stringify(cart));
  window.location.href = "checkout.html";
};

// ================= CONTACT SELLER (non-digital → chat.html) =================
window.contactSeller = async (sellerEmail, productId) => {
  if (!auth.currentUser) {
    alert("Please login first");
    return;
  }

  const buyerEmail = auth.currentUser.email;
  const chatId = `${productId}_${buyerEmail}_${sellerEmail}`;

  await setDoc(
    doc(db, "chats", chatId),
    {
      buyerEmail,
      sellerEmail,
      productId,
      lastMessage: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  localStorage.setItem("chatId", chatId);

  // ✅ NON DIGITAL → chat page
  window.location.href = "chat.html";
};
// ================= RENDER PRODUCTS =================
function renderProducts(list) {
  const productsGrid = document.getElementById("productsGrid");
  if (!productsGrid) return;

  productsGrid.innerHTML = "";

  list.forEach((p) => {
    let actionButton = "";

   if (p.category === "digital-art") {
  actionButton = `
    <button onclick='event.stopPropagation(); addToCart(
      ${JSON.stringify(p.brand)},
      ${Number(p.price)},
      ${JSON.stringify(p.email || "")},
      ${JSON.stringify(p.id)},
      ${JSON.stringify(p.category)},
      ${JSON.stringify(p.downloadUrl || "")},
      ${JSON.stringify(p.image || "")}
    )'>
      🛒 Add to Cart
    </button>
  `;
} else {
  actionButton = `
    <button onclick='event.stopPropagation(); contactSeller(
      ${JSON.stringify(p.email || "")},
      ${JSON.stringify(p.id)}
    )'>
      💬 Contact Seller
    </button>
  `;
}
    productsGrid.innerHTML += `
      <div class="product-card glass"
  onclick="${p.category === 'digital-art' ? `openProductPage('${p.id}')` : ''}">
        <div class="product-image">
          <img src="${p.image || ''}" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'" alt="${p.brand}">
        </div>
        <div class="product-info">
          <h2>${p.brand || "Product"}</h2>
          <p>${p.description || ""}</p>
          <div class="price-row">
            <span class="price">Rs ${p.price || 0}</span>
          </div>
          ${actionButton}
        </div>
      </div>
    `;
  });
}

// ================= OPEN PRODUCT PAGE =================
window.openProductPage = (productId) => {
  window.location.href = `product.html?id=${productId}`;
};

// ================= FILTER / SEARCH =================
window.filterProducts = () => {
  const searchValue = (document.getElementById("searchInput")?.value || "").toLowerCase();
  const categoryValue = (document.getElementById("categoryFilter")?.value || "").toLowerCase();

  const filtered = allProducts.filter((p) => {
    const matchesSearch =
      (p.brand || "").toLowerCase().includes(searchValue) ||
      (p.description || "").toLowerCase().includes(searchValue) ||
      (p.tags || "").toLowerCase().includes(searchValue);

    const matchesCategory =
      categoryValue === "" ||
      (p.category || "").toLowerCase() === categoryValue;

    return matchesSearch && matchesCategory;
  });

  renderProducts(filtered);
};

// ================= LOAD PRODUCTS =================
async function loadProducts() {
  try {
    const snapshot = await getDocs(collection(db, "products"));
    allProducts = [];
    snapshot.forEach((docSnap) => {
      allProducts.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderProducts(allProducts);
  } catch (err) {
    console.error("loadProducts error:", err);
  }
}

loadProducts();

// ================= AUTH STATE (single listener) =================
onAuthStateChanged(auth, (user) => {
  const loginBtn = document.getElementById("googleLoginBtn");
  const profileBtn = document.getElementById("userProfileBtn");
  const photoSmall = document.getElementById("userPhotoSmall");
  const profileName = document.getElementById("profileName");

  if (user) {
    if (loginBtn) loginBtn.style.display = "none";
    if (profileBtn) profileBtn.style.display = "flex";
    if (photoSmall) photoSmall.src = user.photoURL || "https://www.gravatar.com/avatar/?d=mp&s=200";
    if (profileName) profileName.innerText = user.displayName || "User";
  } else {
    if (loginBtn) loginBtn.style.display = "block";
    if (profileBtn) profileBtn.style.display = "none";
  }
});

// ================= LOGIN =================
window.googleLogin = () => {
  signInWithPopup(auth, provider)
    .then((result) => {
      const user = result.user;
      localStorage.setItem("sellerEmail", user.email);
      initNotifications();
    })
    .catch((err) => console.error("Login error:", err));
};

// ================= LOGOUT =================
window.logout = () => {
  signOut(auth).then(() => {
    localStorage.removeItem("sellerEmail");
    localStorage.removeItem("role");
    localStorage.removeItem("cart");
    location.reload();
  });
};

// ================= PROFILE MENU =================
window.toggleProfileMenu = () => {
  document.getElementById("profileMenu")?.classList.toggle("active");
};

window.addEventListener("click", (e) => {
  const profile = document.getElementById("userProfile");
  const menu = document.getElementById("profileMenu");
  if (profile && menu && !profile.contains(e.target)) {
    menu.classList.remove("active");
  }
});

// ================= SELLER / DASHBOARD =================
window.goSellerPage = () => window.location.href = "seller.html";
window.goDashboard = () => window.location.href = "dashboard.html";

const role = localStorage.getItem("role");
const sellerBtn = document.getElementById("becomeSellerBtn");
if (sellerBtn && role === "seller") sellerBtn.style.display = "none";

// ================= ORDERS (admin) =================
window.loadOrders = async function () {
  const snap = await getDocs(collection(db, "orders"));
  let html = "<h3>Orders</h3>";

  snap.forEach((docSnap) => {
    const data = docSnap.data();
    let cartHTML = "";

    if (data.cart && data.cart.length > 0) {
      data.cart.forEach(item => {
        cartHTML += `
          <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.1);">
            <span>${item.name}</span>
            <span>Rs ${item.price}</span>
          </div>
        `;
      });
    } else {
      cartHTML = "<i>No items</i>";
    }

    html += `
      <div class="glass" style="margin:15px;padding:15px;">
        <p><b>Name:</b> ${data.fullname}</p>
        <p><b>Phone:</b> ${data.phone}</p>
        <p><b>Address:</b> ${data.address}</p>
        <p><b>Total:</b> Rs ${data.total}</p>
        <p><b>User:</b> ${data.userName} (${data.userEmail})</p>
        <p><b>Postal:</b> ${data.postal || "-"}</p>
        <h4 style="margin-top:10px;">🛒 Cart Items</h4>
        <div style="margin-top:5px;">${cartHTML}</div>
      </div>
    `;
  });

  document.getElementById("output").innerHTML = html;
};

// ================= IMAGE ZOOM =================
window.zoomImage = (imgSrc) => {
  document.getElementById("zoomModal").style.display = "flex";
  document.getElementById("zoomedImage").src = imgSrc;
};

window.closeZoom = () => {
  document.getElementById("zoomModal").style.display = "none";
};

// ================= NOTIFICATIONS =================
async function initNotifications() {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return;

    const registration = await navigator.serviceWorker.ready;
    const token = await getToken(messaging, {
      vapidKey: "BOcBTLUBRWuVC-1LCMFEr3zzZnHpcH8K0bpNTLsgFT9c_K-fdo83885lB1j3j74I775XHJhJsm1daerNcwIDmcA",
      serviceWorkerRegistration: registration
    });

    await addDoc(collection(db, "fcmTokens"), {
      token,
      email: auth.currentUser?.email
    });
  } catch (err) {
    console.error("initNotifications error:", err);
  }
}

onMessage(messaging, (payload) => {
  alert(payload.notification.title + "\n" + payload.notification.body);
});

// ================= SERVICE WORKER =================
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/firebase-messaging-sw.js")
    .then(() => console.log("SW registered"))
    .catch(err => console.error("SW error:", err));
}

// ================= DOM READY =================
document.addEventListener("DOMContentLoaded", () => {

  updateCart();

  const latestCart =
    JSON.parse(localStorage.getItem("cart") || "[]");

  cart = latestCart;

  updateCart();

  if(localStorage.getItem("openCart") === "true"){

    document
      .getElementById("cartPanel")
      ?.classList.add("active");

    localStorage.removeItem("openCart");
  }

});