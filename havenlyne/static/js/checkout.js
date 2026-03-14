document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("checkoutForm");
    const checkoutBtn = document.getElementById("checkoutBtn");
    const paymentOptions = document.querySelectorAll(".payment-option");
    const paymentRadios = document.querySelectorAll('input[name="payment_method"]');
    const detailSections = document.querySelectorAll(".payment-details");
    const razorpayEnabled = checkoutBtn?.dataset.razorpayEnabled === "true";

    function getCookie(name) {
        const cookieString = document.cookie || "";
        const cookies = cookieString.split(";");
        for (const rawCookie of cookies) {
            const cookie = rawCookie.trim();
            if (cookie.startsWith(name + "=")) {
                return decodeURIComponent(cookie.substring(name.length + 1));
            }
        }
        return null;
    }

    function updatePaymentUI(selectedMethod) {
        paymentOptions.forEach((option) => {
            const radio = option.querySelector('input[type="radio"]');
            option.classList.toggle("selected", radio?.value === selectedMethod);
        });

        detailSections.forEach((section) => {
            section.classList.toggle("active", section.id === selectedMethod + "-details");
        });

        if (!checkoutBtn) {
            return;
        }

        if (selectedMethod === "cod") {
            checkoutBtn.textContent = "Place Order";
        } else {
            checkoutBtn.textContent = "Pay Securely";
        }
    }

    paymentRadios.forEach((radio) => {
        radio.addEventListener("change", function () {
            updatePaymentUI(this.value);
        });
    });

    paymentOptions.forEach((option) => {
        option.addEventListener("click", function () {
            const radio = option.querySelector('input[type="radio"]');
            if (radio && !radio.checked) {
                radio.checked = true;
                radio.dispatchEvent(new Event("change"));
            }
        });
    });

    const selectedPayment = document.querySelector('input[name="payment_method"]:checked');
    updatePaymentUI(selectedPayment ? selectedPayment.value : "cod");

    if (!form || !checkoutBtn) {
        return;
    }

    form.addEventListener("submit", async function (event) {
        const selectedMethod = document.querySelector('input[name="payment_method"]:checked')?.value || "cod";
        if (selectedMethod === "cod") {
            return;
        }

        event.preventDefault();

        if (!razorpayEnabled) {
            window.alert("Online payment is not configured yet. Please choose Cash on Delivery.");
            return;
        }

        const formData = new FormData(form);

        try {
            const response = await fetch("/payments/razorpay/order/", {
                method: "POST",
                headers: {
                    "X-CSRFToken": getCookie("csrftoken"),
                    "X-Requested-With": "XMLHttpRequest",
                },
                body: formData,
            });

            const payload = await response.json();
            if (payload.status !== "success") {
                throw new Error(payload.message || "Unable to create payment order.");
            }

            const razorpay = new window.Razorpay({
                key: payload.key,
                amount: payload.amount,
                currency: payload.currency,
                name: payload.name,
                order_id: payload.order_id,
                description: "HAVENLYNE checkout",
                prefill: {
                    name: [formData.get("first_name"), formData.get("last_name")].filter(Boolean).join(" "),
                    email: formData.get("email"),
                },
                handler: function (paymentResponse) {
                    document.getElementById("razorpayOrderId").value = paymentResponse.razorpay_order_id;
                    document.getElementById("razorpayPaymentId").value = paymentResponse.razorpay_payment_id;
                    document.getElementById("razorpaySignature").value = paymentResponse.razorpay_signature;
                    form.submit();
                },
                theme: {
                    color: "#c69a63",
                },
            });

            razorpay.on("payment.failed", function (failureResponse) {
                const message = failureResponse?.error?.description || "Payment failed. Please try again or choose Cash on Delivery.";
                window.alert(message);
            });

            razorpay.open();
        } catch (error) {
            window.alert(error.message || "Unable to start payment. Please try again.");
        }
    });
});
