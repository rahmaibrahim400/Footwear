const FREE_SHIPPING_THRESHOLD = 150;
const SIZE_OPTIONS = [40, 41, 42, 43, 44, 45];
const COLOR_OPTIONS = [
    { name: "Black", hex: "#1c1c1e" },
    { name: "White", hex: "#ffffff" },
    { name: "Gray", hex: "#9a9a9a" },
    { name: "Navy", hex: "#1A2A40" }
];
const BEST_SELLER_COUNT = 5;

const productId = Number(new URLSearchParams(window.location.search).get("id"));
const product = products.find((p) => p.id === productId);

let selectedSize = null;
let selectedColor = null;
let quantity = 1;

function availableSizes(p) {
    return (p.sizes && p.sizes.length) ? p.sizes : SIZE_OPTIONS;
}

function availableColors(p) {
    const names = (p.colors && p.colors.length) ? p.colors : COLOR_OPTIONS.map((c) => c.name);
    return names.map((name) => COLOR_OPTIONS.find((c) => c.name === name)).filter(Boolean);
}

const detailSection = document.getElementById("productDetail");
const breadcrumb = document.getElementById("breadcrumb");
const tabsSection = document.getElementById("tabsSection");
const relatedSection = document.getElementById("relatedSec");

function isBestSeller(p) {
    return [...products]
        .sort((a, b) => b.soldCount - a.soldCount)
        .slice(0, BEST_SELLER_COUNT)
        .some((top) => top.id === p.id);
}

function getWishlist() {
    return JSON.parse(localStorage.getItem("wishlist")) || [];
}

function isWishlisted(id) {
    return getWishlist().includes(id);
}

function toggleWishlist(id) {
    const list = getWishlist();
    const index = list.indexOf(id);
    if (index === -1) list.push(id); else list.splice(index, 1);
    localStorage.setItem("wishlist", JSON.stringify(list));
    updateWishlistBadge();

    document.querySelectorAll(".js-wish-btn").forEach((btn) => {
        btn.classList.toggle("liked", isWishlisted(id));
    });
}

if (!product) {
    breadcrumb.innerHTML = `<a href="index.html">Home</a>`;
    detailSection.innerHTML = `<p style="grid-column:1/-1; text-align:center; padding:60px 20px; font-size:18px;">
        Product not found. <a href="index.html" style="color:#2C3E5C; font-weight:600;">Back to shop</a>
    </p>`;
    if (window.observeReveal) window.observeReveal();
} else {
    document.title = `${product.title} - Footwear`;
    selectedSize = null;
    selectedColor = availableColors(product)[0].name;

    breadcrumb.innerHTML = `
        <a href="index.html">Home</a> /
        <a href="index.html">${product.category}</a> /
        <span class="current">${product.title}</span>
    `;

    renderDetail();
    renderTabs();
    renderRelated();

    if (window.observeReveal) window.observeReveal();
}

function renderDetail() {
    const bestSeller = isBestSeller(product);
    const liked = isWishlisted(product.id);

    let badge = "";
    if (product.soldOut) badge = `<span class="gallery-badge sold-out">Sold Out</span>`;
    else if (bestSeller) badge = `<span class="gallery-badge best-seller">Best Seller</span>`;

    const hasDiscount = product.originalPrice && product.originalPrice > product.price;
    const discountPct = hasDiscount ? Math.round(100 - (product.price / product.originalPrice) * 100) : 0;

    detailSection.innerHTML = `
        <div class="product-gallery">
            ${badge}
            <button class="gallery-wish-btn js-wish-btn ${liked ? "liked" : ""}" onclick="toggleWishlist(${product.id})">
                <i class="fa-solid fa-heart"></i>
            </button>
            <img src="${product.image}" alt="${product.title}">
        </div>

        <div class="product-info">
            <h1>${product.title}</h1>
            <div class="info-row">
                <span><i class="fa-solid fa-star"></i> ${product.rating} (${product.soldCount} Items Sold)</span>
                <span class="${product.soldOut ? "stock-out" : "stock-in"}">
                    <i class="fa-solid fa-circle" style="font-size:8px;"></i> ${product.soldOut ? "Out of Stock" : "In Stock"}
                </span>
            </div>

            <div class="price-row">
                <span class="price-current">$${product.price}</span>
                ${hasDiscount ? `<span class="price-old">$${product.originalPrice}</span><span class="price-discount">-${discountPct}%</span>` : ""}
            </div>

            <p class="description">${product.description}</p>

            <div class="option-group">
                <label>Color: ${selectedColor}</label>
                <div class="color-options" id="colorOptions">
                    ${availableColors(product).map((c) => `
                        <span class="color-swatch ${c.name === selectedColor ? "active" : ""}"
                              style="background-color:${c.hex}"
                              data-color="${c.name}"
                              onclick="selectColor('${c.name}')"></span>
                    `).join("")}
                </div>
            </div>

            <div class="option-group">
                <label>Size</label>
                <div class="size-options" id="sizeOptions">
                    ${availableSizes(product).map((s) => `
                        <button type="button" class="size-box ${s === selectedSize ? "active" : ""}" onclick="selectSize(${s})">${s}</button>
                    `).join("")}
                </div>
            </div>

            <div class="purchase-row">
                <div class="qty-stepper">
                    <button onclick="changeQuantity(-1)">-</button>
                    <span id="qtyValue">${quantity}</span>
                    <button onclick="changeQuantity(1)">+</button>
                </div>
                <button class="btn-pill btn-pill-primary" id="addToCartBtn" ${product.soldOut ? "disabled" : ""} onclick="handleAddToCart()">
                    ${product.soldOut ? "Sold Out" : "Add to Cart"}
                </button>
                <button class="wish-btn js-wish-btn ${liked ? "liked" : ""}" onclick="toggleWishlist(${product.id})">
                    <i class="fa-solid fa-heart"></i>
                </button>
            </div>

            <div class="perks-row">
                <div class="perk">
                    <i class="fa-solid fa-truck"></i>
                    <div><strong>Free Shipping</strong><span>On orders over $${FREE_SHIPPING_THRESHOLD}</span></div>
                </div>
                <div class="perk">
                    <i class="fa-solid fa-rotate-left"></i>
                    <div><strong>Easy Returns</strong><span>Within 7 days</span></div>
                </div>
                <div class="perk">
                    <i class="fa-solid fa-lock"></i>
                    <div><strong>Secure Payment</strong><span>100% secure checkout</span></div>
                </div>
            </div>
        </div>
    `;
}

function selectColor(name) {
    selectedColor = name;
    renderDetail();
}

function selectSize(size) {
    selectedSize = size;
    renderDetail();
}

function changeQuantity(delta) {
    quantity = Math.max(1, quantity + delta);
    document.getElementById("qtyValue").textContent = quantity;
}

function handleAddToCart() {
    if (!selectedSize) {
        Swal.fire({
            title: "Please select a size",
            icon: "warning",
            customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
        });
        return;
    }

    addToCart(product.id, { quantity, size: selectedSize, color: selectedColor });
}

function renderTabs() {
    tabsSection.innerHTML = `
        <div class="tabs-nav">
            <button class="tab-btn active" data-tab="description">Description</button>
            <button class="tab-btn" data-tab="specifications">Specifications</button>
            <button class="tab-btn" data-tab="reviews">Reviews</button>
        </div>

        <div class="tab-panel active" data-panel="description">
            <h3>Product Details</h3>
            <p>${product.description}</p>
        </div>

        <div class="tab-panel" data-panel="specifications">
            <ul class="spec-list">
                <li><span>Brand</span><span>${product.brand}</span></li>
                <li><span>Category</span><span>${product.category}</span></li>
                <li><span>Rating</span><span>${product.rating} / 5</span></li>
                <li><span>Items Sold</span><span>${product.soldCount}</span></li>
            </ul>
        </div>

        <div class="tab-panel" data-panel="reviews">
            <p>${product.soldCount} customers have purchased this item. No written reviews yet — be the first to share your experience!</p>
        </div>
    `;

    tabsSection.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            tabsSection.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
            tabsSection.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
            btn.classList.add("active");
            tabsSection.querySelector(`[data-panel="${btn.dataset.tab}"]`).classList.add("active");
        });
    });
}

function renderRelated() {
    const related = products
        .filter((p) => p.category === product.category && p.id !== product.id)
        .slice(0, 3);

    if (related.length === 0) {
        relatedSection.innerHTML = "";
        return;
    }

    relatedSection.innerHTML = `
        <h2 class="reveal-item">You might also like</h2>
        <div class="related-grid" data-reveal-group>
            ${related.map((p) => `
                <a class="related-card reveal-item" href="product.html?id=${p.id}">
                    <img src="${p.image}" alt="${p.title}">
                    <h4>${p.title}</h4>
                    <div class="related-rating"><i class="fa-solid fa-star"></i> ${p.rating}</div>
                    <div class="related-price">$${p.price}</div>
                </a>
            `).join("")}
        </div>
    `;
}
