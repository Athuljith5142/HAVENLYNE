document.addEventListener('DOMContentLoaded', (event) => {
    const toastBox = document.getElementById('toastBox');
    const djangoMessages = document.getElementById('django-messages');

    // Function to show toast notifications
    function showToast(msg, level) {
        let toast = document.createElement('div');
        toast.classList.add('toast');
        
        // Add specific class based on Django's message level (e.g., 'success', 'error')
        if (level) {
            toast.classList.add(level);
        }

        // Add icons based on level for better UI
        if (level === 'success') {
            msg = `<i class="fa-solid fa-circle-check"></i> ${msg}`;
        } else if (level === 'error') {
            msg = `<i class="fa-solid fa-circle-xmark"></i> ${msg}`;
        } else {
            msg = `<i class="fa-solid fa-circle-exclamation"></i> ${msg}`;
        }

        toast.innerHTML = msg;
        toastBox.appendChild(toast);

        // Auto-remove the toast after a delay
        setTimeout(() => {
            toast.remove();
        }, 5500);
    }

    // Check for messages passed from the Django backend
    if (djangoMessages) {
        const messageDivs = djangoMessages.querySelectorAll('div[data-message]');
        messageDivs.forEach(div => {
            const message = div.dataset.message;
            const level = div.dataset.level; // 'success', 'error', 'info', 'warning'
            showToast(message, level);
        });
    }
});