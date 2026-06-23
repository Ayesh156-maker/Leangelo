document.addEventListener("DOMContentLoaded", () => {

  const total = localStorage.getItem("cartTotal") || 0;

  document.getElementById("checkoutTotal").innerText = total;

});

window.placeOrder = () => {

  const order = {
    name: document.getElementById("fullname").value,
    address: document.getElementById("address").value,
    phone: document.getElementById("phone").value,
    postal: document.getElementById("postal").value,
    notes: document.getElementById("notes").value,
    total: localStorage.getItem("cartTotal")
  };

  console.log("ORDER:", order);

  alert("Order placed successfully!");

  localStorage.removeItem("cartTotal");

  window.location.href = "Main.html";
};
