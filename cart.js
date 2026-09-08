// Rating

function rating(rating){
    stars =""
    fullStrs = Math.floor(rating);
    halfStars = rating % 1 !==0;

    for(let i = 0; i < fullStrs; i++){
        stars += '<i class="fa-solid fa-star"></i>'
    }

    if(halfStars){
        stars += '<i class="fa-solid fa-star-half-stroke"></i>'
    }

    return stars;
}

function formatCount(count){
    if (count >= 1000) return (count / 1000).toFixed(1) + "k";
    return count;
}

// ==================================================================================================

const FREE_SHIPPING_THRESHOLD = 150;
const SHIPPING_FEE = 9.99;

const cart = JSON.parse(localStorage.getItem("cart"))  || [];

const updatCount = () => {
    const countElement = document.getElementById("cartCount");
    const totalQty = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    countElement.textContent = totalQty;
}

updatCount()

const cartLayout = document.getElementById("cartLayout");

function renderCart() {
    if (cart.length === 0) {
        cartLayout.innerHTML = `
            <div class="cart-empty reveal-item">
                <i class="fa-solid fa-bag-shopping"></i>
                <p>Cart is empty.</p>
                <button class="btn-pill btn-pill-primary" id="continueShoppingBtn">Continue Shopping</button>
            </div>
        `;
        document.getElementById("continueShoppingBtn").addEventListener("click", () => {
            window.location.href = "index.html";
        });
        if (window.observeReveal) window.observeReveal(cartLayout);
        return;
    }

    const rows = cart.map((item, index) => {
        const meta = (item.size || item.color)
            ? `<div class="cart-row-meta">${[item.size ? `Size: ${item.size}` : "", item.color ? `Color: ${item.color}` : ""].filter(Boolean).join(" | ")}</div>`
            : "";

        return `
        <div class="cart-row reveal-item">
            <button class="remove-btn" onclick="removeItems(${index})" title="Remove"><i class="fa-solid fa-trash"></i></button>
            <div class="cart-row-img">
                <img src="${item.image}" alt="${item.title}">
            </div>
            <div class="cart-row-info">
                <h2>${item.title}</h2>
                ${meta}
                <span class="cart-row-rating">${rating(item.rating)} ${item.rating} (${formatCount(item.soldCount || 0)} Items Sold)</span>
                <span class="cart-row-price">$${item.price}</span>
            </div>
            <div class="qty-stepper">
                <button onclick="decrement(${index})">-</button>
                <span>${item.quantity || 1}</span>
                <button onclick="increment(${index})">+</button>
            </div>
        </div>`;
    }).join("");

    cartLayout.innerHTML = `
        <div class="cart-main">
            <div class="cart-card" id="cartItems" data-reveal-group>${rows}</div>
            <div class="shipping-banner reveal-item">
                <i class="fa-solid fa-truck"></i>
                <div>
                    <strong>Free shipping on orders over $${FREE_SHIPPING_THRESHOLD}</strong>
                    <span>Get your favorite sneakers delivered to your door.</span>
                </div>
            </div>
            <button class="clear-cart-link" id="clearCartBtn"><i class="fa-solid fa-trash"></i> Clear Cart</button>
        </div>
        <div class="order-summary reveal-item" id="cartSummary"></div>
    `;

    document.getElementById("clearCartBtn").addEventListener("click", clearCart);

    renderSummary();

    if (window.observeReveal) window.observeReveal(cartLayout);
}

function renderSummary(){
    const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * (item.quantity || 1), 0);
    const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const total = subtotal + shipping;

    const summary = document.getElementById("cartSummary");
    summary.innerHTML = `
        <h2>Order Summary</h2>
        <div class="summary-row">
            <span>Subtotal (${totalItems} items)</span>
            <span>$${subtotal.toFixed(2)}</span>
        </div>
        <div class="summary-row ${shipping === 0 ? "free" : ""}">
            <span>Shipping</span>
            <span>${shipping === 0 ? "Free" : "$" + shipping.toFixed(2)}</span>
        </div>
        <div class="summary-row total">
            <span>Total</span>
            <span>$${total.toFixed(2)}</span>
        </div>
        <button class="btn-pill btn-pill-primary" id="checkoutBtn">Proceed to Checkout &rarr;</button>
        <button class="btn-pill btn-pill-outline" id="continueShoppingBtn2">Continue Shopping</button>
    `;

    document.getElementById("checkoutBtn").addEventListener("click", goToCheckout);
    document.getElementById("continueShoppingBtn2").addEventListener("click", () => {
        window.location.href = "index.html";
    });
}

function increment(index){
    cart[index].quantity = cart[index].quantity + 1 ;
    savCart()
}

function decrement(index){
    if(cart[index].quantity > 1){
        cart[index].quantity--;
    }else{
        cart[index].quantity =1;
    }
    savCart();
}

function removeItems(index){
    const products = cart[index];
    Swal.fire({
    title: "Remove this item?",
    text: `${products.title} will be removed from your cart`,
    icon: "warning",
    confirmButtonText: "Yes",
    cancelButtonText: "No",
    showCancelButton: true,
    customClass:{
        popup: "custom-swal",
        title: "custom-title",
        confirmButton: "custom-btn"
    }
})
    .then((result) =>{
        if(result.isConfirmed){
            const removedTitle = products.title;
            cart.splice(index, 1)
            savCart()
            Swal.fire({
                title: "Item removed",
                text: `${removedTitle} was removed from your cart`,
                icon: "success",
                customClass:{
                    popup: "custom-swal",
                    title: "custom-title",
                    confirmButton: "custom-btn"
                }
})
        }
    })

}

function clearCart(){
    Swal.fire({
        title: "Clear the whole cart?",
        text: "All items will be removed from your cart",
        icon: "warning",
        confirmButtonText: "Yes",
        cancelButtonText: "No",
        showCancelButton: true,
        customClass:{
            popup: "custom-swal",
            title: "custom-title",
            confirmButton: "custom-btn"
        }
    }).then((result) => {
        if(result.isConfirmed){
            cart.length = 0;
            savCart();
        }
    })
}

function goToCheckout(){
    if (!requireAuth({ type: "goToCheckout" }))
        return;

    if (cart.length === 0) return;

    window.location.href = "checkout.html";
}


function savCart(){
     localStorage.setItem("cart" , JSON.stringify(cart))
     updatCount()
     renderCart()
}

window.addEventListener("storage", (e) => {
    if (e.key === "cart") {
        location.reload();
    }
});

renderCart();
