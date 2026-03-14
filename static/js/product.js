// DOM Selectors
const iconCart = document.querySelector('.icon-cart');
const cartTab = document.querySelector('.cartTab');
const closeCartBtn = document.querySelector('.cartTab .close');
const cartQuantityIcon = document.querySelector('.icon-cart span');
const listCartHTML = document.querySelector('.listCart');
const body = document.querySelector('body');
const cartButtons = document.querySelectorAll(".cart-btn");

let cart = [];

 const products = [
    { 
      id: "{{ product.id }}", 
      title: "{{ product.name }}", 
      price: "{{ product.price }}", 
      image: "{{ product.image.url }}",   
      link: "{% url 'product/' product.id %}" 
    }
  ];
iconCart.addEventListener('click', () => {
    body.classList.toggle('showCart');
});
closeCartBtn.addEventListener('click', () => {
    body.classList.toggle('showCart');
});


cartButtons.forEach((btn) => {
    btn.addEventListener("click", (event) => {
        event.preventDefault(); 
        event.stopPropagation();

        const productCard = btn.closest(".product-card");
        const productId = productCard.dataset.productId;
        
        addToCart(productId);
    });
});
listCartHTML.addEventListener('click', (event) => {
    let positionClick = event.target;
    if(positionClick.classList.contains('minus') || positionClick.classList.contains('plus')){
        let productId = positionClick.closest('.item').dataset.id;
        let type = 'minus';
        if(positionClick.classList.contains('plus')){
            type = 'plus';
        }
        changeQuantity(productId, type);
    }
})


// --- FUNCTIONS ---

const addToCart = (productId) => {
    let productInCart = cart.find(item => item.productId === productId);

    if (productInCart) {
        productInCart.quantity++;
    } else {
        cart.push({ productId, quantity: 1 });
    }
    addCartToHTML();
};

const changeQuantity = (productId, type) => {
    let itemInCart = cart.find(item => item.productId === productId);
    if(itemInCart){
        if(type === 'plus'){
            itemInCart.quantity++;
        }else{
            itemInCart.quantity--;
            if(itemInCart.quantity <= 0){
                cart = cart.filter(item => item.productId !== productId);
            }
        }
    }
    addCartToHTML();
}

const addCartToHTML = () => {
    listCartHTML.innerHTML = '';
    let totalQuantity = 0;

    if (cart.length > 0) {
        cart.forEach(item => {
            totalQuantity += item.quantity;
            let product = products.find(p => p.id === item.productId);
            if(product){ // Ensure product exists before rendering
                let newItem = document.createElement('div');
                newItem.classList.add('item');
                newItem.dataset.id = item.productId;
                
                newItem.innerHTML = `
                    <div class="image">
                        <img src="${product.image}" alt="${product.title}">
                    </div>
                    <div class="name">
                        ${product.title}
                    </div>
                    <div class="price">₹${(product.price * item.quantity).toFixed(2)}</div>
                    <div class="quantity">
                        <span class="minus">-</span>
                        <span>${item.quantity}</span>
                        <span class="plus">+</span>
                    </div>
                `;
                listCartHTML.appendChild(newItem);
            }
        });
    }

    cartQuantityIcon.innerText = totalQuantity;
};
//scroll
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