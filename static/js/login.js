document.addEventListener('DOMContentLoaded', (event) => {
    const toastContainer = document.getElementById('toastContainer');
    const djangoMessages = document.getElementById('django-messages');
    const allowedToastPatterns = [
        "login",
        "sign up",
        "account created",
        "added to cart",
        "quantity updated",
    ];

    function shouldShowToast(message) {
        const normalizedMessage = (message || "").toLowerCase();
        if (normalizedMessage.includes("logged out")) {
            return false;
        }
        return allowedToastPatterns.some(pattern => normalizedMessage.includes(pattern));
    }

    // Function to create and show a toast notification
    function showToast(message, level) {
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast ${level}`; // 'error', 'success', etc.

        let icon = '';
        if (level === 'error') {
            icon = '<i class="fa-solid fa-circle-xmark"></i>';
        } else if (level === 'success') {
            icon = '<i class="fa-solid fa-circle-check"></i>';
        } else {
            icon = '<i class="fa-solid fa-circle-exclamation"></i>';
        }

        toast.innerHTML = `${icon} ${message}`;
        toastContainer.appendChild(toast);

        // Animate the toast in
        setTimeout(() => {
            toast.classList.add('show');
        }, 100);

        // Set a timeout to automatically hide and remove the toast
        setTimeout(() => {
            toast.classList.remove('show');
            // Remove the element after the transition is complete
            toast.addEventListener('transitionend', () => toast.remove());
        }, 5000); // Toast will be visible for 5 seconds
    }

    // Check for messages passed from the Django backend
    if (djangoMessages) {
        const messageDivs = djangoMessages.querySelectorAll('div[data-message]');
        messageDivs.forEach(div => {
            const message = div.dataset.message;
            const level = div.dataset.level;
            if (shouldShowToast(message)) {
                showToast(message, level);
            }
        });
    }
});

  setTimeout(() => {
    document.querySelectorAll('.alert').forEach(el => el.remove());
  }, 4000);
