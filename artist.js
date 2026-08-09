import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";

import {
getFirestore,
collection,
addDoc,
serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";


const firebaseConfig = {
apiKey: "AIzaSyBASJQed83D5iCtGOYES8LfqAv5M0iwUaM",
authDomain: "mylamborghini.firebaseapp.com",
projectId: "mylamborghini",
storageBucket: "mylamborghini.firebasestorage.app",
messagingSenderId: "817085836076",
appId: "1:817085836076:web:dafa36f41d1ec24a5c5a89",
measurementId: "G-RY79N9C9R1"
};


const app = initializeApp(firebaseConfig);
const db = getFirestore(app);


const form = document.getElementById("artistForm");

const categorySelect = document.getElementById("category");
const selectedBox = document.getElementById("selectedCategories");
const categoryLabel = document.getElementById("categoryLabel");

let selectedCategories = [];


function updateCategories(){

selectedBox.innerHTML="";

selectedCategories.forEach((category,index)=>{

let tag=document.createElement("div");

tag.className="categoryTag";

tag.innerHTML=
category+
` <span data-index="${index}">×</span>`;


selectedBox.appendChild(tag);

});


categoryLabel.innerHTML=
`Art Categories * (${selectedCategories.length}/5)`;


if(selectedCategories.length>=5){

categorySelect.style.display="none";

}else{

categorySelect.style.display="block";

}

}


categorySelect.addEventListener("change",()=>{

let value=categorySelect.value;


if(value && !selectedCategories.includes(value)){

if(selectedCategories.length<5){

selectedCategories.push(value);

}

}


categorySelect.value="";

updateCategories();

});


selectedBox.addEventListener("click",(e)=>{

if(e.target.tagName==="SPAN"){

let index=e.target.dataset.index;

selectedCategories.splice(index,1);

updateCategories();

}

});
document.getElementById("category").addEventListener("change",function(){

if(this.selectedOptions.length > 5){

this.options[this.selectedIndex].selected = false;

alert("You can select maximum 5 categories");

}

});


form.addEventListener("submit",async(e)=>{
    const submitBtn = document.getElementById("submitBtn");
const btnText = document.getElementById("btnText");
const loader = document.getElementById("loader");


submitBtn.disabled = true;
submitBtn.classList.add("loading");

btnText.textContent = "Creating Artist Account...";
loader.style.display = "inline-block";

e.preventDefault();

try{

const portfolioFiles = document.getElementById("portfolio").files;

let portfolioImages = [];

for(let i = 0; i < portfolioFiles.length; i++){

portfolioImages.push(portfolioFiles[i].name);

}


const profilePhoto = document.getElementById("profilePhoto").files[0];


const categories = [
...document.getElementById("category").selectedOptions
].map(option=>option.value);



await addDoc(collection(db,"artists"),{

name:document.getElementById("name").value,

email:document.getElementById("email").value,

phone:document.getElementById("phone").value,

country:document.getElementById("country").value,

city:document.getElementById("city").value,

profilePhoto:profilePhoto ? profilePhoto.name : "",

bio:document.getElementById("bio").value,

category:selectedCategories,

experience:Number(document.getElementById("experience").value),

commission:document.getElementById("commission").value,

portfolio:portfolioImages,

status:"pending",

createdAt:serverTimestamp()

});
window.location.href="artist-payment.html";


}catch(error){

console.error(error);

alert("Registration Failed");

}

});