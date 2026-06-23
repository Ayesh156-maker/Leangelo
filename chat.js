import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc,
  updateDoc,
  getDoc,
  increment
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

// ================= FIREBASE =================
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

// ================= GLOBALS =================
const chatId = localStorage.getItem("chatId");
const messagesDiv = document.getElementById("messages");
const typingIndicator = document.getElementById("typingIndicator");

let unsubscribeMessages = null;
let sending = false;
let typingTimeout;

// ================= AUTH =================
onAuthStateChanged(auth, async (user) => {

  if (!user) return;

  document.getElementById("chatBuyerName").innerText =
    user.displayName || "You";

  document.getElementById("chatBuyerPhoto").src =
    user.photoURL ||
    "https://i.ibb.co/2kR3k5F/default-user.png";

  await loadChatInfo(user);

  loadMessages(user);

});
// ================= FILTER =================
function isSmartBlocked(text) {
  const t = text.toLowerCase().trim();

  // 1. Exact keyword blocks
  const keywords = [
    "bank",
    "bank account",
    "send money",
    "transfer money",
    "payment",
    "pay me",
    "whatsapp",
    "contact me",
    "phone number",
    "outside",
    "meet outside"
  ];

  if (keywords.some(k => t.includes(k))) {
    return true;
  }

  // 2. Pattern-based detection (smart phrases)
  const patterns = [
    /send\s+.*money/,
    /transfer\s+.*(cash|money)/,
    /give\s+me\s+your\s+number/,
    /call\s+me/,
    /message\s+me\s+on\s+whatsapp/,
    /meet\s+me\s+(outside|alone)/,
    /pay\s+later/
  ];

  if (patterns.some(p => p.test(t))) {
    return true;
  }

  // 3. Suspicious combinations (advanced rule)
  const suspiciousWords = ["send", "give", "transfer", "pay"];
  const hasMoneyWord = ["money", "cash", "bank", "payment"].some(w => t.includes(w));

  if (hasMoneyWord && suspiciousWords.some(w => t.includes(w))) {
    return true;
  }

  return false;
}

// ================= TIME =================
function formatTime(timestamp) {
  if (!timestamp) return "";
  return timestamp.toDate().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}
let currentRole = "";
let currentChatData = null;

const deliverBtn = document.getElementById("deliverBtn");
const approveBtn = document.getElementById("approveBtn");
// ================= FILE UPLOAD (CLOUDINARY) =================
let uploading = false;

document.getElementById("fileBtn").addEventListener("click", () => {
  document.getElementById("fileInput").click();
});

document.getElementById("fileInput").addEventListener("change", async (e) => {

  if (uploading) return;
  uploading = true;

  try {
    const file = e.target.files[0];
    if (!file || !auth.currentUser) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "lean_upload");

    const res = await fetch(
      "https://api.cloudinary.com/v1_1/dxpizcvi5/auto/upload",
      {
        method: "POST",
        body: formData
      }
    );

    const data = await res.json();

    let type = "file";
    if (file.type.startsWith("image/")) type = "image";

    await addDoc(collection(db, "chats", chatId, "messages"), {
      text: file.name,
      fileURL: data.secure_url,
      fileType: type,
      senderEmail: auth.currentUser.email,
      senderId: auth.currentUser.uid,
      senderPhotoURL: auth.currentUser.photoURL || null,
      createdAt: serverTimestamp(),
      seen: false,
      timestamp: serverTimestamp()
    });

    e.target.value = "";

  } catch (err) {
    console.error(err);
    alert("Upload failed");
  } finally {
    uploading = false;
  }
});

// ================= LOAD MESSAGES =================
function loadMessages(user) {

  if (unsubscribeMessages) unsubscribeMessages();

  const q = query(
    collection(db, "chats", chatId, "messages"),
    orderBy("createdAt", "asc")
  );

  unsubscribeMessages = onSnapshot(q, (snapshot) => {

    messagesDiv.innerHTML = "";

    const me = user.email.toLowerCase();

    snapshot.forEach((docSnap) => {

      const m = docSnap.data();
      const sender = (m.senderEmail || "").toLowerCase();

      const div = document.createElement("div");
      div.classList.add("msg");
      if (sender === me) div.classList.add("me");
      else div.classList.add("other");

      const wrapper = document.createElement("div");
      wrapper.classList.add("msg-wrapper");

      const img = document.createElement("img");
      img.classList.add("msg-avatar");
      img.src = m.senderPhotoURL || "https://i.ibb.co/2kR3k5F/default-user.png";

      const content = document.createElement("div");

      // FILE OR TEXT
      if (m.fileURL) {

        if (m.fileType === "image") {
          const image = document.createElement("img");
          image.src = m.fileURL;
          image.style.width = "160px";
          image.style.height = "160px";
          image.style.objectFit = "cover";
          image.style.borderRadius = "12px";
          image.onclick = () => window.open(m.fileURL, "_blank");
          content.appendChild(image);
        } else {
          const a = document.createElement("a");
          a.href = m.fileURL;
          a.target = "_blank";
          a.innerText = "📎 " + m.text;
          a.style.padding = "8px 12px";
          a.style.background = "#ffb547";
          a.style.color = "black";
          a.style.borderRadius = "10px";
          a.style.textDecoration = "none";
          content.appendChild(a);
        }

      } else {
        content.innerText = m.text;
      }
      

      wrapper.appendChild(img);
      wrapper.appendChild(content);
      div.appendChild(wrapper);

      const time = document.createElement("small");
      time.innerText = formatTime(m.createdAt);
      div.appendChild(time);

      if (sender !== me && !m.seen) {
        updateDoc(doc(db, "chats", chatId, "messages", docSnap.id), {
          seen: true
        });
      }

      messagesDiv.appendChild(div);
    });

    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  });
  
}

// ================= SEND MESSAGE =================
async function sendMessage() {

  if (sending) return;

  const input = document.getElementById("msgInput");
  const text = input.value.trim();

  if (!text || !auth.currentUser) return;

  if (isSmartBlocked(text)) {
    alert("Blocked message");
    return;
  }

  sending = true;

  try {
   await addDoc(collection(db, "chats", chatId, "messages"), {
  text,
  senderEmail: auth.currentUser.email,
  senderPhotoURL: auth.currentUser.photoURL || null,
  createdAt: serverTimestamp(),
  seen: false
});
const chatRef = doc(db, "chats", chatId);

if (currentRole === "buyer") {

  await updateDoc(chatRef, {
    unreadSeller: increment(1),
    lastMessage: text,
    updatedAt: serverTimestamp()
  });

} else {

  await updateDoc(chatRef, {
    unreadBuyer: increment(1),
    lastMessage: text,
    updatedAt: serverTimestamp()
  });

}

    input.value = "";
  } finally {
    sending = false;
  }
}

// ================= EVENTS =================
document.getElementById("sendBtn").addEventListener("click", sendMessage);

document.getElementById("msgInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    sendMessage();
  }
});

// ================= TYPING =================
document.getElementById("msgInput").addEventListener("input", async () => {

  if (!auth.currentUser) return;

  await updateDoc(doc(db, "chats", chatId), {
    typingBy: auth.currentUser.email
  });

  clearTimeout(typingTimeout);

  typingTimeout = setTimeout(() => {
    updateDoc(doc(db, "chats", chatId), {
      typingBy: ""
    });
  }, 1500);
});

// typing listener
onSnapshot(doc(db, "chats", chatId), (snap) => {
  const data = snap.data();
  if (!data || !auth.currentUser) return;

  typingIndicator.innerHTML =
    (data.typingBy && data.typingBy !== auth.currentUser.email)
      ? "✍️ typing..."
      : "";
});
let selectedFile = null;

// preview box
const previewBox = document.getElementById("previewBox");

// file select
document.getElementById("fileInput").addEventListener("change", (e) => {

  const file = e.target.files[0];
  if (!file) return;

  selectedFile = file;

  // only image preview
  if (file.type.startsWith("image/")) {

    const reader = new FileReader();

    reader.onload = (ev) => {
      previewBox.innerHTML = `
        <div class="preview-item">
          <img src="${ev.target.result}">
          <button id="removePreview">×</button>
        </div>
      `;

      document.getElementById("removePreview").onclick = () => {
        selectedFile = null;
        previewBox.innerHTML = "";
        document.getElementById("fileInput").value = "";
      };
    };

    reader.readAsDataURL(file);

  } else {

    previewBox.innerHTML = `
      <div class="preview-item">
        <img src="https://cdn-icons-png.flaticon.com/512/337/337946.png">
        <button id="removePreview">×</button>
      </div>
    `;

    document.getElementById("removePreview").onclick = () => {
      selectedFile = null;
      previewBox.innerHTML = "";
      document.getElementById("fileInput").value = "";
    };
  }
});
onAuthStateChanged(auth, (user) => {
  if (!user) return;

  document.getElementById("chatBuyerName").innerText =
    user.displayName || "You";

  document.getElementById("chatBuyerPhoto").src =
    user.photoURL || "https://i.ibb.co/2kR3k5F/default-user.png";

  loadMessages(user);
});
async function loadChatInfo(user) {

  const snap = await getDoc(doc(db, "chats", chatId));

  if (!snap.exists()) return;

  currentChatData = snap.data();
  console.log("SELLER PHOTO =", currentChatData.sellerPhoto);
console.log("BUYER PHOTO =", currentChatData.buyerPhoto);

  if (
    currentChatData.sellerEmail &&
    currentChatData.sellerEmail.toLowerCase() ===
    user.email.toLowerCase()
  ) {
    currentRole = "seller";
  } else {
    currentRole = "buyer";
  }
  const chatRef = doc(db, "chats", chatId);

if (currentRole === "seller") {

  await updateDoc(chatRef, {
    unreadSeller: 0
  });

} else {

  await updateDoc(chatRef, {
    unreadBuyer: 0
  });

}

  updateDeliveryUI();
}

function updateDeliveryUI() {

  if (!currentChatData) return;

  const statusBox =
    document.getElementById("deliveryStatus");

  const fileBox =
    document.getElementById("deliveryFileBox");

  if (!statusBox || !fileBox) return;

  deliverBtn.style.display = "none";
  approveBtn.style.display = "none";

  fileBox.innerHTML = "";

  const status =
    currentChatData.status || "active";

  if (status === "active") {

    statusBox.innerHTML =
      "🟡 Project In Progress";

    if (currentRole === "seller") {
      deliverBtn.style.display = "block";
    }
  }

  if (status === "delivered") {

    statusBox.innerHTML =
      "📦 Project Delivered";

    if (currentRole === "buyer") {
      approveBtn.style.display = "block";
    }

    if (currentChatData.deliveryFile) {

      fileBox.innerHTML = `
      <a href="${currentChatData.deliveryFile}" target="_blank">
      📥 Download Final Project
      </a>
      `;
    }
  }

  if (status === "completed") {

    statusBox.innerHTML =
      "✅ Order Completed";
  }
}

async function deliverProject() {

  const picker =
    document.createElement("input");

  picker.type = "file";

  picker.onchange = async (e) => {

    const file = e.target.files[0];

    if (!file) return;

    const formData = new FormData();

    formData.append("file", file);
    formData.append(
      "upload_preset",
      "lean_upload"
    );

    const res = await fetch(
      "https://api.cloudinary.com/v1_1/dxpizcvi5/auto/upload",
      {
        method: "POST",
        body: formData
      }
    );

    const data = await res.json();

    await updateDoc(
      doc(db, "chats", chatId),
      {
        status: "delivered",
        deliveryFile: data.secure_url,
        deliveryName: file.name,
        deliveredAt: serverTimestamp()
      }
    );
  };

  picker.click();
}

async function approveDelivery() {

  await updateDoc(
    doc(db, "chats", chatId),
    {
      status: "completed",
      completedAt:
      serverTimestamp()
    }
  );

  alert("Project completed");
}
onSnapshot(doc(db, "chats", chatId), (snap) => {

  if (!snap.exists()) return;

  currentChatData = snap.data();
  console.log(currentChatData);

  updateDeliveryUI();

});