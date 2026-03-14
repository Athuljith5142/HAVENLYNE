document.addEventListener('DOMContentLoaded', () => {
    const fadeElements = document.querySelectorAll('.fade-in');

    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                const delay = element.getAttribute('data-delay');
                if (delay) {
                    element.style.setProperty('--delay', delay);
                }
                element.classList.add('appear');
                observer.unobserve(element);
            }
        });
    }, observerOptions);

    fadeElements.forEach(el => {
        observer.observe(el);
    });

    const scrollToTopBtn = document.getElementById("scrollToTopBtn");

    const scrollFunction = () => {
        if (document.body.scrollTop > 300 || document.documentElement.scrollTop > 300) {
            scrollToTopBtn.style.display = "block";
        } else {
            scrollToTopBtn.style.display = "none";
        }
    };

    window.onscroll = scrollFunction;

    scrollToTopBtn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
});
// JavaScript for Cart Sidebar Toggle
const cartToggle = document.getElementById('cartToggle'); // The cart icon in the header
const cartClose = document.getElementById('cartClose'); // The 'Close' button inside the cart
const cartSidebar = document.getElementById('cartSidebar');

if (cartToggle && cartSidebar) {
    cartToggle.addEventListener('click', () => {
        cartSidebar.classList.add('active'); // Slides the cart into view
    });
}

if (cartClose && cartSidebar) {
    cartClose.addEventListener('click', () => {
        cartSidebar.classList.remove('active'); // Slides the cart out of view
    });
}