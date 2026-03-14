document.addEventListener('DOMContentLoaded', () => {

    // 1. Smooth Scrolling Navigation
    document.querySelectorAll('.nav-links a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                const headerHeight = document.getElementById('header').offsetHeight;
                const offsetPosition = targetElement.offsetTop - headerHeight;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                });
            }
        });
    });


    // 2. Fade-in on Scroll Effect (Intersection Observer)
    const fadeElements = document.querySelectorAll('.fade-in');

    const observerOptions = {
        root: null, 
        rootMargin: '0px',
        threshold: 0.2 
    };

    const observerCallback = (entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target); 
            }
        });
    };

    const scrollObserver = new IntersectionObserver(observerCallback, observerOptions);

    fadeElements.forEach(element => {
        scrollObserver.observe(element);
    });
    
    const heroContent = document.querySelector('.hero-content');
    if (heroContent) {
        heroContent.classList.add('visible');
    }


    // 3. Hero Section Background Slideshow
    const slideshowImages = document.querySelectorAll('.slideshow-image');
    const dots = document.querySelectorAll('.dot');
    let currentSlide = 0;
    const slideIntervalTime = 5000;

    function showSlide(index) {
        slideshowImages.forEach(img => img.classList.remove('active'));
        dots.forEach(dot => dot.classList.remove('active'));

        slideshowImages[index].classList.add('active');
        dots[index].classList.add('active');
        currentSlide = index;
    }

    function nextSlide() {
        currentSlide = (currentSlide + 1) % slideshowImages.length;
        showSlide(currentSlide);
    }

    if (slideshowImages.length > 0) {
        showSlide(currentSlide);
        setInterval(nextSlide, slideIntervalTime);

        dots.forEach(dot => {
            dot.addEventListener('click', (e) => {
                const slideIndex = parseInt(e.target.dataset.slide);
                showSlide(slideIndex);
            });
        });
    }

    // 4. Room Visualizer Functionality
    const uploadBox = document.getElementById('upload-box');
    const fileInput = document.getElementById('room-image-upload');
    const chooseFileBtn = document.getElementById('choose-file-btn');
    const fileNameDisplay = uploadBox.querySelector('.file-name');
    const getSuggestionsBtn = document.getElementById('get-suggestions-btn');
    const aiSuggestionsBox = document.getElementById('ai-suggestions');
    const suggestionsText = document.getElementById('suggestions-text');
    const loadingSpinner = aiSuggestionsBox.querySelector('.loading-spinner');

    let uploadedFile = null;

    chooseFileBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
    });

    uploadBox.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadBox.classList.add('dragover');
    });

    uploadBox.addEventListener('dragleave', () => {
        uploadBox.classList.remove('dragover');
    });

    uploadBox.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadBox.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
    });

    function handleFiles(files) {
        if (files.length === 0) return;

        uploadedFile = files[0];
        fileNameDisplay.textContent = uploadedFile.name;

        if (uploadedFile.type.startsWith('image/')) {
            getSuggestionsBtn.classList.remove('hidden');
            aiSuggestionsBox.classList.add('hidden'); 
            suggestionsText.textContent = ''; 
        } else {
            alert('Please upload an image file (JPG or PNG).');
            fileNameDisplay.textContent = '';
            getSuggestionsBtn.classList.add('hidden');
            uploadedFile = null;
        }
    }

    getSuggestionsBtn.addEventListener('click', () => {
        if (!uploadedFile) {
            alert('Please upload a room image first.');
            return;
        }

        aiSuggestionsBox.classList.remove('hidden');
        loadingSpinner.classList.remove('hidden');
        suggestionsText.classList.add('hidden');
        suggestionsText.textContent = '';

        setTimeout(() => {
            loadingSpinner.classList.add('hidden');
            suggestionsText.classList.remove('hidden');
            suggestionsText.textContent = 'Suggested Products: Aura Float, Volt Stream Pro, Artisan Vault, Terra Forma';
        }, 3000); 
    });

    // 5. Scroll to Top Button Functionality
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

    // --- NEW: Shopping Cart Slide-in Functionality ---
    const cartIcon = document.querySelector('.icon-cart');
    const cartTab = document.querySelector('.cart-tab');
    const closeCartBtn = document.querySelector('.close-cart-btn');
    const cartOverlay = document.querySelector('.cart-overlay');
    const body = document.body;

    const openCart = () => {
        cartTab.classList.add('active');
        cartOverlay.classList.add('active');
        body.classList.add('no-scroll');
    };

    const closeCart = () => {
        cartTab.classList.remove('active');
        cartOverlay.classList.remove('active');
        body.classList.remove('no-scroll');
    };

    if (cartIcon && cartTab && closeCartBtn && cartOverlay) {
        cartIcon.addEventListener('click', (e) => {
            e.preventDefault();
            openCart();
        });

        closeCartBtn.addEventListener('click', closeCart);
        cartOverlay.addEventListener('click', closeCart);
    }
    // --- END of Shopping Cart ---


    // Hamburger Menu
    const hamburger = document.getElementById('hamburger-menu');
    const navLinks = document.querySelector('.nav-links');
    hamburger.addEventListener('click', () => {
        navLinks.classList.toggle('active');
        hamburger.classList.toggle('active');
    });

});