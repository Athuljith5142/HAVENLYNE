// ===== CART FUNCTIONALITY =====

// Load cart from localStorage or start empty
let cart = JSON.parse(localStorage.getItem("cart")) || [];

const cartToggle = document.getElementById("cartToggle");
const cartSidebar = document.getElementById("cartSidebar");
const cartClose = document.getElementById("cartClose");
const checkoutBtn = document.getElementById("checkoutBtn");
const cartCount = document.querySelector(".icon-cart span");
const cartItemsContainer = document.querySelector(".cart-items-container");

// ---- Update cart count and sidebar ----
function updateCartDisplay() {
    cartItemsContainer.innerHTML = "";

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart-message">Your cart is currently empty.</p>';
        cartCount.textContent = "0";
        return;
    }

    let total = 0;
    cart.forEach((item, index) => {
        total += item.price * item.quantity;

        const itemDiv = document.createElement("div");
        itemDiv.classList.add("cart-item");
        itemDiv.innerHTML = `
            <img src="${item.image}" alt="${item.name}" class="cart-item-img">
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p>₹${item.price.toFixed(2)}</p>
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="changeQuantity(${index}, -1)">−</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="changeQuantity(${index}, 1)">+</button>
                </div>
            </div>
            <button class="remove-item" onclick="removeFromCart(${index})">&times;</button>
        `;
        cartItemsContainer.appendChild(itemDiv);
    });

    const totalDiv = document.createElement("div");
    totalDiv.classList.add("cart-total");
    totalDiv.innerHTML = `<strong>Total: ₹${total.toFixed(2)}</strong>`;
    cartItemsContainer.appendChild(totalDiv);

    cartCount.textContent = cart.length;
    localStorage.setItem("cart", JSON.stringify(cart));
}

// ---- Add item to cart ----
function addToCart(name, price, image) {
    const existing = cart.find(item => item.name === name);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ name, price: parseFloat(price), image, quantity: 1 });
    }
    updateCartDisplay();
}

// ---- Change quantity ----
function changeQuantity(index, delta) {
    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }
    updateCartDisplay();
}

// ---- Remove item ----
function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartDisplay();
}

// ---- Checkout button ----
checkoutBtn.addEventListener("click", () => {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }
    window.location.href = "{% url 'checkout_html' %}";
});

// ---- Sidebar toggle ----
cartToggle.addEventListener("click", () => cartSidebar.classList.toggle("active"));
cartClose.addEventListener("click", () => cartSidebar.classList.remove("active"));

// ---- Handle "Add to Cart" button clicks ----
document.querySelectorAll(".add-to-cart-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
        const name = e.target.getAttribute("data-name");
        const price = e.target.getAttribute("data-price");
        const image = e.target.getAttribute("data-image");
        addToCart(name, price, image);
    });
});

// ---- Initialize ----
updateCartDisplay();

// Make global functions available for inline buttons
window.changeQuantity = changeQuantity;
window.removeFromCart = removeFromCart;
