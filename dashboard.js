import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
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
  getDocs,
  doc,
  query,
  where,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";
import {
  getDatabase,
  ref,
  onDisconnect,
  set,
  onValue,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js";
import { setupPresence } from "./presence.js";

// ================= FIREBASE CONFIG =================
const firebaseConfig = {
  apiKey: "AIzaSyBASJQed83D5iCtGOYES8LfqAv5M0iwUaM",
  authDomain: "mylamborghini.firebaseapp.com",
  projectId: "mylamborghini",
  storageBucket: "mylamborghini.firebasestorage.app",
  messagingSenderId: "817085836076",
  appId: "1:817085836076:web:dafa36f41d1ec24a5c5a89",
  databaseURL: "https://mylamborghini-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
const realtimeDB = getDatabase(app);

// ================= GLOBALS =================
let salesChart = null;
let lineChart = null;

// ================= LOGIN & LOGOUT =================
window.googleLogin = async () => {
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    console.error("Login Error:", error);
  }
};

window.logout = async () => {
  await signOut(auth);
  const loginBtn = document.getElementById("loginBtn");
  if (loginBtn) loginBtn.style.display = "block";
};

// ================= AUTH STATE OBSERVER =================
onAuthStateChanged(auth, (user) => {
  const loginBtn = document.getElementById("loginBtn");

  if (!user) {
    if (loginBtn) loginBtn.style.display = "block";
    return;
  }

  // Presence setup
  setupPresence(realtimeDB, user);

  if (loginBtn) loginBtn.style.display = "none";

  const email = user.email.toLowerCase().trim();

  const userName = document.getElementById("userName");
  const userEmail = document.getElementById("userEmail");
  const userPhoto = document.getElementById("userPhoto");

  if (userName) userName.innerText = user.displayName || "";
  if (userEmail) userEmail.innerText = user.email || "";
  if (userPhoto) userPhoto.src = user.photoURL || "";

  loadStoreUI(user.uid);
  loadDashboard(email);
  listenChats(email);
  listenOrders(email);
});

// ================= STORE UI =================
function loadStoreUI(uid) {
  onSnapshot(doc(db, "stores", uid), (snap) => {
    if (!snap.exists()) return;

    const store = snap.data();

    const banner = document.getElementById("dashboardBanner");
    const logo = document.getElementById("userPhoto");
    const name = document.getElementById("dashboardStoreName");

    if (banner) banner.src = store.banner || "";
    if (logo) logo.src = store.logo || "";
    if (name) name.innerText = store.name || "My Store";
  });
}

window.openStore = () => {
  window.location.href = "edit-store.html";
};

// ================= PRODUCTS =================
function loadDashboard(email) {
  const q = query(collection(db, "products"), where("email", "==", email));

  getDocs(q).then((snap) => {
    let html = "";
    let count = 0;

    snap.forEach((d) => {
      const p = d.data();
      count++;

      html += `
        <div class="product-card">
          <img src="${p.image}" />
          <h3>${p.brand}</h3>
          <p>Rs ${p.price}</p>
        </div>
      `;
    });

    const productCount = document.getElementById("myProducts");
    const productList = document.getElementById("myProductList");

    if (productCount) productCount.innerText = count;
    if (productList) productList.innerHTML = html;
  });
}

// ================= ORDERS + CHARTS =================
function listenOrders(email) {
  onSnapshot(collection(db, "orders"), (snapshot) => {
    let orders = 0;
    let earnings = 0;

    const monthly = {
      Jan: 0, Feb: 0, Mar: 0, Apr: 0, May: 0, Jun: 0,
      Jul: 0, Aug: 0, Sep: 0, Oct: 0, Nov: 0, Dec: 0
    };

    snapshot.forEach((docSnap) => {
      const order = docSnap.data();
      if (!order.cart) return;

      order.cart.forEach((item) => {
        if (item.sellerEmail === email) {
          const qty = Number(item.quantity || 1);
          const price = Number(item.price || 0);

          orders += qty;
          earnings += price * qty;

          const date = order.createdAt?.toDate
            ? order.createdAt.toDate()
            : new Date(order.createdAt);

          const month = date.toLocaleString("en-US", { month: "short" });

          if (monthly[month] !== undefined) {
            monthly[month] += price * qty;
          }
        }
      });
    });

    const myOrders = document.getElementById("myOrders");
    const myEarnings = document.getElementById("myEarnings");

    if (myOrders) myOrders.innerText = orders;
    if (myEarnings) myEarnings.innerText = "Rs " + earnings;

    updateCharts(Object.keys(monthly), Object.values(monthly));
  });
}

// ================= CHARTS =================
function updateCharts(labels, data) {
  const barCtx = document.getElementById("salesChart");
  const lineCtx = document.getElementById("salesLineChart");

  if (!barCtx || !lineCtx) return;

  // Bar Chart
  if (salesChart) {
    salesChart.data.labels = labels;
    salesChart.data.datasets[0].data = data;
    salesChart.update();
  } else {
    salesChart = new Chart(barCtx, {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label: "Monthly Revenue",
          data,
          backgroundColor: "#ffb547",
          borderRadius: 12,
          borderSkipped: false,
          maxBarThickness: 40
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: "#ffffff",
              font: { size: 14, weight: "bold" }
            }
          },
          tooltip: {
            backgroundColor: "#111",
            titleColor: "#fff",
            bodyColor: "#ffb547",
            padding: 12,
            cornerRadius: 10
          }
        },
        scales: {
          x: {
            ticks: { color: "#ffffff" },
            grid: { color: "rgba(255,255,255,0.05)" }
          },
          y: {
            beginAtZero: true,
            ticks: { color: "#ffffff" },
            grid: { color: "rgba(255,255,255,0.08)" }
          }
        }
      }
    });
  }

  // Line Chart
  if (lineChart) {
    lineChart.data.labels = labels;
    lineChart.data.datasets[0].data = data;
    lineChart.update();
  } else {
    const ctx = lineCtx.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, "rgba(245, 166, 35, 0.35)");
    gradient.addColorStop(1, "rgba(245, 166, 35, 0.0)");

    lineChart = new Chart(lineCtx, {
      type: "line",
      data: {
        labels,
        datasets: [{
          label: "Earnings",
          data,
          borderColor: "#f5a623",
          borderWidth: 2,
          backgroundColor: gradient,
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: "#f5a623",
          pointBorderColor: "#1b2130",
          pointBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#161b26",
            titleColor: "#8c9ba5",
            bodyColor: "#ffffff",
            borderColor: "#2a3447",
            borderWidth: 1,
            padding: 10,
            displayColors: false,
            callbacks: {
              label: function(context) {
                return "Rs. " + context.raw.toLocaleString();
              }
            }
          }
        },
        scales: {
          x: {
            ticks: { color: "#6c7a89", font: { size: 11 } },
            grid: { display: false }
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: "#6c7a89",
              font: { size: 11 },
              callback: function(value) {
                return value >= 1000 ? (value / 1000) + 'K' : value;
              }
            },
            grid: {
              color: "rgba(255, 255, 255, 0.05)",
              drawBorder: false
            }
          }
        }
      }
    });
  }
}

// ================= LIVE CHATS =================
function listenChats(email) {
  const box = document.getElementById("chatSection");
  const msgCount = document.getElementById("msgCount");

  onSnapshot(collection(db, "chats"), (snapshot) => {
    let unread = 0;
    let chats = [];

    snapshot.forEach((docSnap) => {
      const chat = docSnap.data();

      if ((chat.sellerEmail || "").toLowerCase().trim() !== email) return;

      chats.push({
        id: docSnap.id,
        ...chat
      });

      unread += Number(chat.unreadSeller || 0);
    });

    chats.sort(
      (a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0)
    );

    if (msgCount) {
      msgCount.textContent = unread;
    }

    if (!box) return;

    box.innerHTML = "";

    chats.forEach((chat) => {
      box.innerHTML += `
        <div class="chat-card">
          <img src="${chat.productImage}" class="chat-product">
          <h3>${chat.productName}</h3>
          <p>👤 ${chat.buyerName}</p>
          <p>📧 ${chat.buyerEmail}</p>
          <p>💰 Rs ${chat.price}</p>
          <p>💬 ${chat.lastMessage || "No messages yet"}</p>
          <button onclick="openChat('${chat.id}')">Open Chat</button>
        </div>
      `;
    });
  });
}

// ================= UTILITIES & EVENT LISTENERS =================
window.openChat = (id) => {
  localStorage.setItem("chatId", id);
  window.location.href = "chat.html";
};

window.toggleProfileMenu = function () {
  const menu = document.getElementById("profileMenu") || document.getElementById("profileDropdown");
  if (menu) {
    menu.classList.toggle("show");
    menu.classList.toggle("active");
  }
};

window.toggleTheme = function () {
  const body = document.body;
  const icon = document.getElementById("themeIcon") || document.getElementById("themeToggle");

  body.classList.toggle("dark");

  if (body.classList.contains("dark")) {
    if (icon) icon.innerHTML = "☀️";
    localStorage.setItem("theme", "dark");
  } else {
    if (icon) icon.innerHTML = "🌙";
    localStorage.setItem("theme", "light");
  }
};

// DOM Load Handlers
window.addEventListener("DOMContentLoaded", () => {
  // Theme initialization
  const savedTheme = localStorage.getItem("theme");
  const icon = document.getElementById("themeIcon") || document.getElementById("themeToggle");

  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    if (icon) icon.innerHTML = "☀️";
  } else {
    if (icon) icon.innerHTML = "🌙";
  }

  // Profile Menu click Handler
  const userProfile = document.getElementById("userProfile");
  const profileMenu = document.getElementById("profileMenu");

  if (userProfile && profileMenu) {
    userProfile.addEventListener("click", (e) => {
      e.stopPropagation();
      profileMenu.classList.toggle("show");
    });

    document.addEventListener("click", () => {
      profileMenu.classList.remove("show");
    });
  }
});