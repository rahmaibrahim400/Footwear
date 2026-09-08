function getWishlist() {
    return JSON.parse(localStorage.getItem("wishlist")) || [];
}

function saveWishlist(list) {
    localStorage.setItem("wishlist", JSON.stringify(list));
    updateWishlistBadge();
}

function removeFromWishlist(id, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const list = getWishlist().filter((itemId) => itemId !== id);
    saveWishlist(list);
    renderWishlist();
}

function clearWishlist() {
    Swal.fire({
        title: "Clear your wishlist?",
        text: "All saved items will be removed",
        icon: "warning",
        confirmButtonText: "Yes",
        cancelButtonText: "No",
        showCancelButton: true,
        customClass: {
            popup: "custom-swal",
            title: "custom-title",
            confirmButton: "custom-btn"
        }
    }).then((result) => {
        if (result.isConfirmed) {
            saveWishlist([]);
            renderWishlist();
        }
    });
}

function renderWishlist() {
    const wrapper = document.getElementById("wishlistWrapper");
    const actions = document.getElementById("wishlistActions");
    const wishlistIds = getWishlist();
    const items = products.filter((p) => wishlistIds.includes(p.id));

    if (items.length === 0) {
        wrapper.innerHTML = `
            <div class="wishlist-empty reveal-item">
                <i class="fa-solid fa-heart"></i>
                <p>Your wishlist is empty.</p>
                <a class="btn-pill btn-pill-primary" href="products.html">Continue Shopping</a>
            </div>
        `;
        actions.innerHTML = "";
        if (window.observeReveal) window.observeReveal(wrapper);
        return;
    }

    wrapper.innerHTML = `
        <div class="products-grid">
            ${items.map((p) => `
                <a class="product-tile reveal-item" href="product.html?id=${p.id}">
                    ${badgeHTML(p)}
                    <button class="tile-wish-btn" title="Remove from wishlist" onclick="removeFromWishlist(${p.id}, event)">
                        <i class="fa-solid fa-heart"></i>
                    </button>
                    <img src="${p.image}" alt="${p.title}">
                    <h4>${p.title}</h4>
                    <div class="tile-rating"><i class="fa-solid fa-star"></i> ${p.rating} (${p.soldCount} Items Sold)</div>
                    <div class="tile-price">$${p.price}</div>
                </a>
            `).join("")}
        </div>
    `;

    actions.innerHTML = `
        <button class="clear-wishlist-btn" onclick="clearWishlist()"><i class="fa-solid fa-trash"></i> Clear Wishlist</button>
    `;

    if (window.observeReveal) window.observeReveal(wrapper);
}

renderWishlist();
