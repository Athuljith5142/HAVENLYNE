document.addEventListener("DOMContentLoaded", function () {
    const cartStorageKey = "cart";
    const cartIconCount = document.querySelector(".icon-cart span");
    const cartList = document.querySelector(".cart-items-container");
    const cartTab = document.querySelector(".cart-sidebar");
    const cartToggle = document.getElementById("cartToggle");
    const closeBtn = document.getElementById("cartClose");
    const checkoutBtn = document.getElementById("checkoutBtn");

    let cart = Array.isArray(window.__INITIAL_CART__)
        ? [...window.__INITIAL_CART__]
        : JSON.parse(localStorage.getItem(cartStorageKey) || "[]");

    function getCookie(name) {
        let cookieValue = null;
        if (!document.cookie) {
            return cookieValue;
        }

        const cookies = document.cookie.split(";");
        for (const rawCookie of cookies) {
            const cookie = rawCookie.trim();
            if (cookie.startsWith(`${name}=`)) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
        return cookieValue;
    }

    function updateCartCount() {
        const total = cart.reduce((sum, item) => sum + item.quantity, 0);
        if (cartIconCount) {
            cartIconCount.textContent = total;
        }
    }

    function renderCart() {
        if (!cartList) {
            return;
        }

        cartList.innerHTML = "";

        if (cart.length === 0) {
            cartList.innerHTML = '<div class="empty-cart-message">Your cart is currently empty.</div>';
            if (checkoutBtn) {
                checkoutBtn.disabled = true;
            }
            return;
        }

        if (checkoutBtn) {
            checkoutBtn.disabled = false;
        }

        let subtotal = 0;

        cart.forEach((item) => {
            subtotal += item.price * item.quantity;
            const itemDiv = document.createElement("div");
            itemDiv.classList.add("item");
            itemDiv.dataset.id = item.id;
            itemDiv.innerHTML = `
                <div class="image"><img src="${item.image || ""}" alt="${item.name}"></div>
                <div class="content">
                    <h3>${item.name}</h3>
                    <p>Rs. ${item.price}</p>
                    <div class="quantity-controls">
                        <button class="minus">-</button>
                        <span>${item.quantity}</span>
                        <button class="plus">+</button>
                    </div>
                </div>
                <div class="meta">
                    <strong>Rs. ${(item.price * item.quantity).toFixed(2)}</strong>
                    <button class="remove">Remove</button>
                </div>
            `;
            cartList.appendChild(itemDiv);
        });

        const summaryDiv = document.createElement("div");
        summaryDiv.classList.add("cart-summary");
        summaryDiv.innerHTML = `
            <div class="cart-summary-row"><span>Subtotal</span><strong>Rs. ${subtotal.toFixed(2)}</strong></div>
            <a class="cart-summary-link" href="/checkout.html">Proceed to Checkout</a>
        `;
        cartList.appendChild(summaryDiv);
    }

    function syncCartToServer() {
        fetch("/sync_cart/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": getCookie("csrftoken"),
            },
            body: JSON.stringify(cart),
        }).catch((error) => {
            console.error("Cart sync failed.", error);
        });
    }

    function persistCart() {
        localStorage.setItem(cartStorageKey, JSON.stringify(cart));
        updateCartCount();
        renderCart();
        syncCartToServer();
    }

    if (cartToggle && cartTab) {
        cartToggle.addEventListener("click", function () {
            cartTab.classList.toggle("showCart");
            cartTab.classList.add("active");
            document.body.classList.add("cart-open");
            renderCart();
        });
    }

    if (closeBtn && cartTab) {
        closeBtn.addEventListener("click", function () {
            cartTab.classList.remove("showCart");
            cartTab.classList.remove("active");
            document.body.classList.remove("cart-open");
        });
    }

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && cartTab?.classList.contains("showCart")) {
            cartTab.classList.remove("showCart");
            cartTab.classList.remove("active");
            document.body.classList.remove("cart-open");
        }
    });

    if (cartList) {
        cartList.addEventListener("click", function (event) {
            const itemDiv = event.target.closest(".item");
            if (!itemDiv) {
                return;
            }

            const id = itemDiv.dataset.id;
            const item = cart.find((cartItem) => cartItem.id === id);
            if (!item) {
                return;
            }

            if (event.target.classList.contains("plus")) {
                item.quantity += 1;
            }

            if (event.target.classList.contains("minus")) {
                item.quantity -= 1;
            }

            if (event.target.classList.contains("remove")) {
                item.quantity = 0;
            }

            if (item.quantity <= 0) {
                cart = cart.filter((cartItem) => cartItem.id !== id);
            }

            persistCart();
        });
    }

    document.querySelectorAll(".cart-btn").forEach((button) => {
        button.addEventListener("click", function (event) {
            const productCard = button.closest(".product-card");
            if (!productCard) {
                return;
            }

            event.preventDefault();

            const id = productCard.dataset.productId;
            const name = productCard.dataset.name;
            const price = parseFloat(productCard.dataset.price);
            const imageElement = productCard.querySelector(".product-image");
            const imageStyle = imageElement ? imageElement.style.backgroundImage : "";
            const image = imageStyle.replace(/^url\(['"]?/, "").replace(/['"]?\)$/, "");

            const existingItem = cart.find((cartItem) => cartItem.id === id);
            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                cart.push({ id, name, price, quantity: 1, image });
            }

            persistCart();
        });
    });

    if (checkoutBtn) {
        checkoutBtn.addEventListener("click", function (event) {
            event.preventDefault();

            if (cart.length === 0) {
                alert("Your cart is empty!");
                return;
            }

            persistCart();
            window.location.href = "/checkout.html";
        });
    }

    window.addEventListener("storage", function (event) {
        if (event.key !== cartStorageKey) {
            return;
        }

        cart = JSON.parse(event.newValue || "[]");
        updateCartCount();
        renderCart();
    });

    updateCartCount();
    renderCart();
});
