// let body = document.body;
// let togleBtn = document.getElementById("moon");


// togleBtn.addEventListener("click" , () => {
//     if(body.classList.contains("light")){
//         body.classList.replace("light" , "dark")
//         togleBtn.classList.replace("fa-moon" , "fa-sun")
//     } else{
//         body.classList.replace("dark" , "light")
//         togleBtn.classList.replace("fa-sun" , "fa-moon")

//     }

// })


// ==================================================
// `products` comes from products-data.js (loaded before this file).

function badgeHTML(product) {
    if (product.soldOut) return `<span class="pro-badge badge-soldout">Sold out</span>`;
    if (product.isNew) return `<span class="pro-badge badge-new">Just in</span>`;
    return "";
}

// Wishlist (shared localStorage key with product.html/products.html/wishlist.html)

function getWishlist() {
    return JSON.parse(localStorage.getItem("wishlist")) || [];
}

function isWishlisted(id) {
    return getWishlist().includes(id);
}

function toggleWishlistOnGrid(id, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const list = getWishlist();
    const index = list.indexOf(id);
    if (index === -1) list.push(id); else list.splice(index, 1);
    localStorage.setItem("wishlist", JSON.stringify(list));
    if (typeof updateWishlistBadge === "function") updateWishlistBadge();

    document.querySelectorAll(`.grid-wish-btn[data-id="${id}"]`).forEach((btn) => {
        btn.classList.toggle("liked", isWishlisted(id));
    });
}

function goToProduct(id) {
    window.location.href = `product.html?id=${id}`;
}

let dealsProducts = document.getElementById("dealsProducts")

function disPlayProductas(list) {

    list.forEach((product) => {
        let productCard = document.createElement("div");
        productCard.className = "product-card reveal-item";


        productCard.innerHTML = `
                        ${badgeHTML(product)}
                        <img src="${product.image}" alt="${product.title}" width="100px" height="100px">

                        <div class="card-info">
                            <div class="pro-category">${product.category}</div>
                            <h3 class="pro-titile">${product.title}</h3>
                            <div class="rating">
                               ⭐ ${product.rating} · ${product.soldCount} Items Sold
                               <p class="pro-price">$${product.price}</p>
                            </div>

                        </div>

                    </div> `

        productCard.addEventListener("click" , ()=>{
            goToProduct(product.id)
        })

        dealsProducts.appendChild(productCard);
    })

    if (window.observeReveal) window.observeReveal(dealsProducts);
}

if (dealsProducts) {
    disPlayProductas(products.slice(0, 5));
}

// ================================

let shopNow = document.getElementById("shopNow")

function displayGridPtoducts(list) {
    shopNow.innerHTML = "";

    if (list.length === 0) {
        shopNow.innerHTML = `<p style= 'font-size:18px '>No Products Found</p>`
        return;
    }

    list.forEach((product) => {
        const productCard = document.createElement("div");
        productCard.className = "product-card reveal-item";

        const liked = isWishlisted(product.id);

        productCard.innerHTML = `
                        ${badgeHTML(product)}
                        <i class="${liked ? "fa-solid liked" : "fa-regular"} fa-heart grid-wish-btn" data-id="${product.id}" onclick="toggleWishlistOnGrid(${product.id}, event)"></i>
                        <img src="${product.image}" alt="${product.title}" width="100px" height="100px">

                        <div class="card-info">
                            <div class="pro-category">${product.category}</div>
                            <h3 class="pro-titile">${product.title}</h3>
                            <div class="rating">
                               ⭐ ${product.rating} · ${product.soldCount} Items Sold
                               <p class="pro-price">$${product.price}</p>
                            </div>
                           ${product.soldOut
                               ? `<button class="add-to-cart sold-out" disabled>Sold Out</button>`
                               : `<button class="add-to-cart" onclick="event.stopPropagation(); addToCart(${product.id})">Add To Cart</button>`}
                        </div>
                     `

        productCard.addEventListener("click", () => {
            goToProduct(product.id)
        })

        shopNow.appendChild(productCard)
    })

    if (window.observeReveal) window.observeReveal(shopNow);
}

if (shopNow) {
    displayGridPtoducts(products.slice(0, 15));
}


//  Filteration

let searchInput = document.getElementById("search-input");
let categoryFilter = document.getElementById("categoriesFilter");
let brandFilter = document.getElementById("brandFiltr");
let sortFilter = document.getElementById("sortFilter");

const filterProducts = () => {
    let filterationProduct = products

    const searchValue = searchInput.value.toLowerCase().trim();
    filterationProduct = filterationProduct.filter((product) => product.title.toLowerCase().includes(searchValue))

    const categoryValue = categoryFilter.value;
    if (categoryValue !== "all") {
        filterationProduct = filterationProduct.filter((product) => product.category == categoryValue);
    }

    const barandValue = brandFilter.value;
    if (barandValue !== "Brand") {
        filterationProduct = filterationProduct.filter((product) => product.brand == barandValue);
    }

    const sortValue = sortFilter.value;
    filterationProduct = [...filterationProduct];
    if (sortValue === "price-asc") {
        filterationProduct.sort((a, b) => a.price - b.price);
    } else if (sortValue === "price-desc") {
        filterationProduct.sort((a, b) => b.price - a.price);
    } else if (sortValue === "rating-desc") {
        filterationProduct.sort((a, b) => b.rating - a.rating);
    }

    displayGridPtoducts(filterationProduct)
}

if (searchInput && categoryFilter && brandFilter && sortFilter) {
    searchInput.addEventListener("input", filterProducts)
    categoryFilter.addEventListener("change", filterProducts)
    brandFilter.addEventListener("change", filterProducts)
    sortFilter.addEventListener("change", filterProducts)

    filterProducts()
}


const toggleBtn = document.getElementById("viewBtn");

let isExpanded = false;

// أول ما الصفحة تفتح: اعرض أول 10 منتجات فقط
if (shopNow) {
    displayGridPtoducts(products.slice(0, 10));
}

const toggleProducts = () => {
    isExpanded = !isExpanded;

    if (isExpanded) {
        // إظهار كل المنتجات
        displayGridPtoducts(products);

        // تغيير الزر
        toggleBtn.textContent = "View Less";
    } else {
        // إظهار أول 10 منتجات فقط
        displayGridPtoducts(products.slice(0, 10));

        // رجوع الزر
        toggleBtn.textContent = "View More";
    }
};

if (toggleBtn) {
    toggleBtn.addEventListener("click", toggleProducts);
}

// Add To Cart

const cart = JSON.parse(localStorage.getItem("cart")) || [];

function addToCart(id, options = {}) {

    if (!requireAuth({ type: "addToCart", id, options }))
        return;

    const product = products.find((p) => p.id === id)
    if (!product)
        return;

    const addQty = options.quantity || 1;

    const existing = cart.find((p) => p.id === id)
    if (existing) {
        existing.quantity = (existing.quantity || 1) + addQty;
        localStorage.setItem("cart", JSON.stringify(cart))
        updatCount()

        Swal.fire({
            title: "Quantity updated",
            text: `${product.title} quantity increased in your cart`,
            icon: "success",
            customClass: {
                popup: "custom-swal",
                title: "custom-title",
                confirmButton: "custom-btn"
            }
        });
        return;
    }




    cart.push({
        ...product,
        quantity: addQty,
        ...(options.size ? { size: options.size } : {}),
        ...(options.color ? { color: options.color } : {}),
    })

    localStorage.setItem("cart", JSON.stringify(cart))
    updatCount()

    Swal.fire({
        title: "Added to cart",
        text: `${product.title} was added to your cart successfully`,
        icon: "success",
        customClass: {
            popup: "custom-swal",
            title: "custom-title",
            confirmButton: "custom-btn"
        }

    });
}


const updatCount = () => {
    const countElement = document.getElementById("cartCount");
    const totalQty = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    countElement.textContent = totalQty;
}
updatCount()

window.addEventListener("storage", (e) => {
    if (e.key === "cart") {
        location.reload();
    }
});

// Official Store (brand showcase) — real ratings/products, follower counts are cosmetic placeholders

const brandFollowers = {
    "Nike": "2.7M",
    "Adidas": "3.4M",
    "Puma": "1.9M",
    "New Balance": "1.2M",
    "Converse": "900K",
    "Vans": "850K",
    "Reebok": "600K"
};

function getBrandStats() {
    const brands = [...new Set(products.map((p) => p.brand))];

    return brands
        .map((brand) => {
            const brandProducts = products.filter((p) => p.brand === brand);
            const avgRating = brandProducts.reduce((sum, p) => sum + p.rating, 0) / brandProducts.length;
            return {
                brand,
                avgRating: avgRating.toFixed(1),
                followers: brandFollowers[brand] || "500K",
                thumbs: brandProducts.slice(0, 4).map((p) => p.image)
            };
        })
        .sort((a, b) => b.avgRating - a.avgRating);
}

const brandGrid = document.getElementById("brandGrid");
const brandViewBtn = document.getElementById("brandViewBtn");
let brandsExpanded = false;

function renderBrands() {
    const stats = getBrandStats();
    const list = brandsExpanded ? stats : stats.slice(0, 3);

    brandGrid.innerHTML = list.map((b) => `
        <div class="brand-card reveal-item">
            <div class="brand-card-header">
                <div class="brand-card-name">${b.brand} <i class="fa-solid fa-circle-check"></i></div>
                <button class="brand-visit-btn" onclick="visitBrand('${b.brand}')">Visit</button>
            </div>
            <div class="brand-card-stats">
                <span><i class="fa-solid fa-star"></i> ${b.avgRating}</span>
                <span>${b.followers} Followers</span>
            </div>
            <div class="brand-thumb-grid">
                ${b.thumbs.map((src) => `<img src="${src}" alt="${b.brand}">`).join("")}
            </div>
        </div>
    `).join("");

    brandViewBtn.textContent = brandsExpanded ? "View less" : "View more";

    if (window.observeReveal) window.observeReveal(brandGrid);
}

function visitBrand(brand) {
    brandFilter.value = brand;
    filterProducts();
    document.getElementById("shopNow").scrollIntoView({ behavior: "smooth", block: "start" });
}

if (brandGrid) {
    brandViewBtn.addEventListener("click", () => {
        brandsExpanded = !brandsExpanded;
        renderBrands();
    });

    renderBrands();
}

// Hero background image: zoom-in on load, then zoom back out as the user scrolls

const heroBgImg = document.querySelector(".hero-bg-img");
if (heroBgImg) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
        heroBgImg.style.transform = "scale(1)";
    } else {
        const startHeroScrollZoom = () => {
            const heroSection = document.querySelector(".hero-content");
            const scrollRange = Math.max(heroSection.offsetHeight, 1);

            const updateHeroZoom = () => {
                const progress = Math.min(window.scrollY / scrollRange, 1);
                const scale = 1.15 - (0.15 * progress);
                heroBgImg.style.transform = `scale(${scale})`;
            };

            window.addEventListener("scroll", updateHeroZoom, { passive: true });
            updateHeroZoom();
        };

        heroBgImg.addEventListener("animationend", startHeroScrollZoom, { once: true });
    }
}

// About Us button (promotion banner)

const aboutUsBtn = document.getElementById("aboutUs");
if (aboutUsBtn) {
    aboutUsBtn.addEventListener("click", () => {
        window.location.href = "about.html";
    });
}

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

