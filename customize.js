import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyBASJQed83D5iCtGOYES8LfqAv5M0iwUaM",
    authDomain: "mylamborghini.firebaseapp.com",
    projectId: "mylamborghini",
    storageBucket: "mylamborghini.appspot.com",
    messagingSenderId: "817085836076",
    appId: "1:817085836076:web:dafa36f41d1ec24a5c5a89"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let currentUser = null;

// HTML Elements
const saveStoreBtn = document.getElementById("saveStoreBtn");
const saveText = document.getElementById("saveText");
const loader = document.getElementById("loader");
const storeName = document.getElementById("storeName");
const storeDescription = document.getElementById("storeDescription");
const storeCategory = document.getElementById("storeCategory");
const artistName = document.getElementById("artistName");
const locationInput = document.getElementById("location");
const socialLink = document.getElementById("socialLink");
const contactEmail = document.getElementById("contactEmail");
const featuredMessage = document.getElementById("featuredMessage");
const fileLogo = document.getElementById("fileLogo");
const fileBanner = document.getElementById("fileBanner");
const logoPreview = document.getElementById("logoPreview");
const bannerPreview = document.getElementById("bannerPreview");

async function uploadImage(file) {
    const cloudName = "dxpizcvi5";
    const uploadPreset = "ayeshleangelo";

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: formData
    });

    const data = await res.json();
    return data.secure_url;
}

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        alert("Please login first");
        location.href = "landing.html";
        return;
    }
    currentUser = user;
    loadStore();
});

async function loadStore() {
    const snap = await getDoc(doc(db, "stores", currentUser.uid));
    if (!snap.exists()) return;

    const store = snap.data();

    storeName.value = store.name || "";
    storeDescription.value = store.description || "";
    storeCategory.value = store.category || "Wall Art";
    artistName.value = store.artistName || "";
    locationInput.value = store.location || "";
    socialLink.value = store.socialLink || "";
    contactEmail.value = store.contactEmail || "";
    featuredMessage.value = store.featuredMessage || "";

    if (store.logo) logoPreview.src = store.logo;
    if (store.banner) bannerPreview.src = store.banner;
}

saveStoreBtn.addEventListener("click", saveStore);

async function saveStore() {
    // Loader එක පෙන්වීම සහ Button එක Disable කිරීම
    saveStoreBtn.disabled = true;
    loader.style.display = "inline-block";
    saveText.innerText = "Saving...";

    try {
        const storeNameValue = storeName.value;
        const descriptionValue = storeDescription.value;
        const logoFile = fileLogo.files[0];
        const bannerFile = fileBanner.files[0];

        let logoUrl = "";
        let bannerUrl = "";

        if (logoFile) logoUrl = await uploadImage(logoFile);
        if (bannerFile) bannerUrl = await uploadImage(bannerFile);

        await setDoc(doc(db, "stores", currentUser.uid), {
            ownerId: currentUser.uid,
            ownerEmail: currentUser.email,
            name: storeNameValue,
            description: descriptionValue,
            category: storeCategory.value,
            artistName: artistName.value,
            location: locationInput.value,
            socialLink: socialLink.value,
            contactEmail: contactEmail.value,
            featuredMessage: featuredMessage.value,
            ...(logoUrl && { logo: logoUrl }),
            ...(bannerUrl && { banner: bannerUrl }),
            updatedAt: serverTimestamp()
        }, { merge: true });

        alert("Store Saved Successfully 💎");
        window.location.href = "dashboard.html";
    } catch (error) {
        console.error(error);
        alert(error.message);
    } finally {
        // වැඩේ ඉවර වූ පසු හෝ Error එකක් ආ පසු Loader එක Hide කිරීම
        saveStoreBtn.disabled = false;
        loader.style.display = "none";
        saveText.innerText = "Save Luxury Store";
    }
}

fileLogo.addEventListener("change", () => {
    if (fileLogo.files[0]) {
        logoPreview.src = URL.createObjectURL(fileLogo.files[0]);
    }
});

bannerFile.addEventListener("change", () => {
    if (bannerFile.files[0]) {
        bannerPreview.src = URL.createObjectURL(bannerFile.files[0]);
    }
});