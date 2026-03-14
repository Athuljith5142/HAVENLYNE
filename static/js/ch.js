// ===== GLOBAL VARIABLES =====
let selectedPaymentMethod = null;
const totalAmount = 1559;

// ===== HELPER FUNCTIONS =====

/**
 * Creates and displays a transient toast notification.
 * @param {string} message - The message to display.
 * @param {string} type - 'success' or 'error'.
 */
function showToast(message, type = 'success') {
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let iconSVG;
    // SVG paths from the original HTML/CSS structure
    if (type === 'success') {
        iconSVG = '<svg class="toast-icon success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>';
    } else {
        iconSVG = '<svg class="toast-icon error" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>';
    }

    toast.innerHTML = `
        ${iconSVG}
        <div class="toast-message">${message}</div>
        <button class="toast-close" onclick="closeToast(this)">×</button>
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
        closeToast(toast);
    }, 4000);
}

function closeToast(element) {
    const toast = element.closest ? element.closest('.toast') : element;
    toast.classList.add('slide-out');
    setTimeout(() => {
        toast.remove();
    }, 300);
}

// Attach to window for HTML onclick compatibility
window.closeToast = closeToast;


// ===== UI UPDATE LOGIC =====

function updateCheckoutButton() {
    const btn = document.getElementById('checkoutBtn');
    const total = `₹${totalAmount.toLocaleString()}`;
    const paymentLabels = {
        'upi': `Pay ${total} via UPI`,
        'netbanking': `Pay ${total} via Net Banking`,
        'card': `Pay ${total} via Card`,
        'cod': 'Place Order (Cash on Delivery)'
    };

    if (selectedPaymentMethod && paymentLabels[selectedPaymentMethod]) {
        btn.textContent = paymentLabels[selectedPaymentMethod];
    } else {
        btn.textContent = 'Complete Purchase';
    }
}


// ===== PAYMENT METHOD SELECTION LOGIC =====

function setupPaymentSelection() {
    const paymentOptions = document.querySelectorAll('.payment-option');
    const paymentRadios = document.querySelectorAll('input[name="payment"]');
    const detailSections = document.querySelectorAll('.payment-details');

    // Attach 'change' handler to radio buttons
    paymentRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            // 1. Update global state
            const paymentType = this.value;
            selectedPaymentMethod = paymentType;

            // 2. Update UI classes (selected state)
            paymentOptions.forEach(opt => opt.classList.remove('selected'));
            this.closest('.payment-option').classList.add('selected');

            // 3. Show/Hide details sections
            detailSections.forEach(detail => {
                detail.classList.remove('active');
            });

            const detailsSection = document.getElementById(`${paymentType}-details`);
            if (detailsSection) {
                detailsSection.classList.add('active');
            }

            // 4. Update button text
            updateCheckoutButton();
        });
    });

    // Make the entire card clickable to select the radio button
    paymentOptions.forEach(option => {
        option.addEventListener('click', function(e) {
            // Prevent toggling if the click target is the radio button itself (to avoid double-handling)
            if (e.target.tagName !== 'INPUT') {
                const radio = this.querySelector('input[type="radio"]');
                if (radio.checked === false) {
                    radio.checked = true;
                    radio.dispatchEvent(new Event('change'));
                }
            }
        });
    });
}


// ===== INPUT FORMATTING =====

function setupInputFormatting() {
    // Format card number with spaces (4 digits per group)
    const cardNumberInput = document.getElementById('cardNumber');
    if (cardNumberInput) {
        cardNumberInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\s/g, '').replace(/\D/g, '');
            let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
            e.target.value = formattedValue;
        });
    }

    // Format expiry date (MM/YY)
    const expiryInput = document.getElementById('expiry');
    if (expiryInput) {
        expiryInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = value.slice(0, 2) + '/' + value.slice(2, 4);
            }
            e.target.value = value;
        });
    }

    // Only allow numbers in CVV
    const cvvInput = document.getElementById('cvv');
    if (cvvInput) {
        cvvInput.addEventListener('input', function(e) {
            e.target.value = e.target.value.replace(/\D/g, '');
        });
    }

    // Only allow numbers in ZIP code
    const zipCodeInput = document.getElementById('zipCode');
    if (zipCodeInput) {
        zipCodeInput.addEventListener('input', function(e) {
            e.target.value = e.target.value.replace(/\D/g, '');
        });
    }
}


// ===== FORM VALIDATION & CHECKOUT =====

function handleCheckout() {
    // --- 1. Gather Data ---
    const data = {
        email: document.getElementById('email').value.trim(),
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        address: document.getElementById('address').value.trim(),
        city: document.getElementById('city').value.trim(),
        zipCode: document.getElementById('zipCode').value.trim(),
        
        // Payment data (may be empty based on selection)
        upiId: document.getElementById('upiId')?.value.trim() || '',
        bankSelect: document.getElementById('bankSelect')?.value || '',
        cardNumber: document.getElementById('cardNumber')?.value.trim() || '',
        cardName: document.getElementById('cardName')?.value.trim() || '',
        expiry: document.getElementById('expiry')?.value.trim() || '',
        cvv: document.getElementById('cvv')?.value.trim() || ''
    };
    
    // --- 2. Validate Basic Fields ---
    if (!data.email || !data.firstName || !data.lastName || !data.address || !data.city || !data.zipCode) {
        showToast('Please fill in all shipping information', 'error');
        return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }

    // --- 3. Validate Payment Selection ---
    if (!selectedPaymentMethod) {
        showToast('Please select a payment method', 'error');
        return;
    }

    // --- 4. Validate Payment-Specific Fields ---
    if (selectedPaymentMethod === 'upi') {
        if (!data.upiId || !data.upiId.includes('@')) {
            showToast('Please enter a valid UPI ID (e.g., name@upi)', 'error');
            return;
        }
    }

    if (selectedPaymentMethod === 'netbanking') {
        if (!data.bankSelect) {
            showToast('Please select your bank', 'error');
            return;
        }
    }

    if (selectedPaymentMethod === 'card') {
        const cardOnly = data.cardNumber.replace(/\s/g, '');
        const expiryRegex = /^(0[1-9]|1[0-2])\/\d{2}$/;
        
        if (!cardOnly || !data.cardName || !data.expiry || !data.cvv) {
            showToast('Please fill in all card details', 'error');
            return;
        }
        if (cardOnly.length < 13 || cardOnly.length > 19) {
            showToast('Please enter a valid card number', 'error');
            return;
        }
        if (!expiryRegex.test(data.expiry)) {
            showToast('Please enter a valid expiry date (MM/YY)', 'error');
            return;
        }
        if (data.cvv.length < 3 || data.cvv.length > 4) {
            showToast('Please enter a valid CVV', 'error');
            return;
        }
    }

    // --- 5. Success/Processing ---
    const successMessages = {
        'upi': 'Payment initiated via UPI! A request has been sent to your app. 🎉',
        'netbanking': 'Redirecting to your bank portal for payment... 🏦',
        'card': 'Payment processed successfully! Your order is confirmed. 💳',
        'cod': 'Order placed! Pay ₹1,559 in cash on delivery. 💰'
    };

    showToast(successMessages[selectedPaymentMethod], 'success');

    // --- 6. Reset for Demo ---
    setTimeout(() => {
        document.querySelectorAll('input[type="text"], input[type="email"]').forEach(input => input.value = '');
        document.querySelectorAll('input[type="radio"]').forEach(radio => radio.checked = false);
        document.querySelectorAll('.payment-option').forEach(opt => opt.classList.remove('selected'));
        document.querySelectorAll('.payment-details').forEach(detail => detail.classList.remove('active'));
        document.getElementById('bankSelect').value = '';
        selectedPaymentMethod = null;
        updateCheckoutButton();
    }, 2000);
}

// Attach to window for HTML onclick compatibility
window.handleCheckout = handleCheckout;


// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    setupPaymentSelection();
    setupInputFormatting();
    updateCheckoutButton(); // Initialize button text

    // Parallax effect on scroll
    window.addEventListener('scroll', function() {
        const scrolled = window.pageYOffset;
        const orbs = document.querySelectorAll('.gradient-orb');
        
        // Simple parallax effect for the background orbs
        orbs.forEach((orb, index) => {
            // Speed adjusted for different orbs
            const speed = 0.5 + (index * 0.2); 
            // Only apply Y translation to avoid interfering with CSS animation's X/Y/Scale
            orb.style.transform = `translateY(${scrolled * speed}px)`; 
        });
    });
});
document.addEventListener("DOMContentLoaded", function() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const checkoutDiv = document.getElementById("checkoutItems");
  const totalAmountEl = document.getElementById("totalAmount");

  checkoutDiv.innerHTML = "";

  if (cart.length === 0) {
    checkoutDiv.innerHTML = "<p>Your cart is empty.</p>";
    totalAmountEl.textContent = "";
    return;
  }

  let total = 0;
  cart.forEach(item => {
    total += item.price * item.quantity;
    const div = document.createElement("div");
    div.classList.add("checkout-item");
    div.innerHTML = `
      <div class="item-info">
        <img src="${item.image}" alt="${item.name}" style="width:80px;height:80px;object-fit:cover;">
        <div>
          <h4>${item.name}</h4>
          <p>Qty: ${item.quantity}</p>
          <p>₹${(item.price * item.quantity).toFixed(2)}</p>
        </div>
      </div>
    `;
    checkoutDiv.appendChild(div);
  });

  totalAmountEl.textContent = "Total Amount: ₹" + total.toFixed(2);

  document.getElementById("placeOrderBtn").addEventListener("click", () => {
    alert("Order placed successfully!");
    localStorage.removeItem("cart"); // Clear cart after placing order
    window.location.href = "{% url 'home_html' %}";
  });
});