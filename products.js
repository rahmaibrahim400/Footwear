const PRICE_RANGES = [
    { id: "under-100", label: "Under $100", test: (p) => p.price < 100 },
    { id: "100-150", label: "$100 - $150", test: (p) => p.price >= 100 && p.price <= 150 },
    { id: "150-200", label: "$150 - $200", test: (p) => p.price > 150 && p.price <= 200 },
    { id: "over-200", label: "Over $200", test: (p) => p.price > 200 }
];

const COLOR_HEX = {
    Black: "#1c1c1e",
    White: "#ffffff",
    Gray: "#9a9a9a",
    Navy: "#1A2A40"
};

const state = {
    category: "all",
    priceRange: null,
    sizes: [],
    colors: [],
    sort: "newest",
    page: 1
};

const PAGE_SIZE = 12;
let filteredProducts = [];

// Wishlist (shared localStorage key with product.html)

function getWishlist() {
    return JSON.parse(localStorage.getItem("wishlist")) || [];
}

function isWishlisted(id) {
    return getWishlist().includes(id);
}

function toggleWishlistOnGrid(id, event) {
    event.preventDefault();
    event.stopPropagation();

    const list = getWishlist();
    const index = list.indexOf(id);
    if (index === -1) list.push(id); else list.splice(index, 1);
    localStorage.setItem("wishlist", JSON.stringify(list));
    updateWishlistBadge();

    document.querySelectorAll(`.tile-wish-btn[data-id="${id}"]`).forEach((btn) => {
        btn.classList.toggle("liked", isWishlisted(id));
    });
}

const categories = [...new Set(products.map((p) => p.category))];
const allSizes = [...new Set(products.flatMap((p) => p.sizes || []))].sort((a, b) => a - b);
const allColors = [...new Set(products.flatMap((p) => p.colors || []))];

function renderSidebar() {
    const sidebar = document.getElementById("filtersSidebar");

    sidebar.innerHTML = `
        <div class="filter-group">
            <h3>Categories</h3>
            <div class="filter-option category-option ${state.category === "all" ? "active" : ""}" data-category="all">
                <span>All</span>
            </div>
            ${categories.map((c) => `
                <div class="filter-option category-option ${state.category === c ? "active" : ""}" data-category="${c}">
                    <span>${c}</span>
                </div>
            `).join("")}
        </div>

        <div class="filter-group">
            <h3>Price Range</h3>
            ${PRICE_RANGES.map((r) => `
                <label class="filter-option">
                    <input type="radio" name="priceRange" value="${r.id}" ${state.priceRange === r.id ? "checked" : ""}>
                    ${r.label}
                </label>
            `).join("")}
        </div>

        <div class="filter-group">
            <h3>Size</h3>
            ${allSizes.map((s) => `
                <label class="filter-option">
                    <input type="checkbox" value="${s}" ${state.sizes.includes(s) ? "checked" : ""} data-size="${s}">
                    EU ${s}
                </label>
            `).join("")}
        </div>

        <div class="filter-group">
            <h3>Color</h3>
            <div class="color-filter-options">
                ${allColors.map((c) => `
                    <span class="color-filter-swatch ${state.colors.includes(c) ? "active" : ""}"
                          style="background-color:${COLOR_HEX[c] || "#ccc"}"
                          data-color="${c}"
                          title="${c}"></span>
                `).join("")}
            </div>
        </div>

        <button class="reset-filters-btn" id="resetFiltersBtn">Reset Filters</button>
    `;

    sidebar.querySelectorAll(".category-option").forEach((el) => {
        el.addEventListener("click", () => {
            state.category = el.dataset.category;
            renderSidebar();
            applyFilters();
        });
    });

    sidebar.querySelectorAll('input[name="priceRange"]').forEach((el) => {
        el.addEventListener("change", () => {
            state.priceRange = el.value;
            applyFilters();
        });
    });

    sidebar.querySelectorAll("input[data-size]").forEach((el) => {
        el.addEventListener("change", () => {
            const size = Number(el.dataset.size);
            if (el.checked) state.sizes.push(size);
            else state.sizes = state.sizes.filter((s) => s !== size);
            applyFilters();
        });
    });

    sidebar.querySelectorAll(".color-filter-swatch").forEach((el) => {
        el.addEventListener("click", () => {
            const color = el.dataset.color;
            if (state.colors.includes(color)) state.colors = state.colors.filter((c) => c !== color);
            else state.colors.push(color);
            renderSidebar();
            applyFilters();
        });
    });

    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
        state.category = "all";
        state.priceRange = null;
        state.sizes = [];
        state.colors = [];
        renderSidebar();
        applyFilters();
    });
}

function applyFilters() {
    let result = [...products];

    if (state.category !== "all") {
        result = result.filter((p) => p.category === state.category);
    }

    if (state.priceRange) {
        const range = PRICE_RANGES.find((r) => r.id === state.priceRange);
        if (range) result = result.filter(range.test);
    }

    if (state.sizes.length > 0) {
        result = result.filter((p) => p.sizes && state.sizes.some((s) => p.sizes.includes(s)));
    }

    if (state.colors.length > 0) {
        result = result.filter((p) => p.colors && state.colors.some((c) => p.colors.includes(c)));
    }

    if (state.sort === "price-asc") result.sort((a, b) => a.price - b.price);
    else if (state.sort === "price-desc") result.sort((a, b) => b.price - a.price);
    else if (state.sort === "rating-desc") result.sort((a, b) => b.rating - a.rating);
    else result.sort((a, b) => b.id - a.id);

    filteredProducts = result;
    state.page = 1;
    renderPage();
}

function renderPage() {
    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = filteredProducts.slice(start, start + PAGE_SIZE);
    renderGrid(pageItems);
    renderPagination();
}

function renderGrid(pageItems) {
    const grid = document.getElementById("productsGrid");
    const total = filteredProducts.length;
    document.getElementById("productsCount").textContent = `${total} product${total !== 1 ? "s" : ""} found`;

    if (total === 0) {
        grid.innerHTML = `<p class="no-results">No products match your filters. Try adjusting or resetting them.</p>`;
        return;
    }

    grid.innerHTML = pageItems.map((p) => `
        <a class="product-tile reveal-item" href="product.html?id=${p.id}">
            ${badgeHTML(p)}
            <button class="tile-wish-btn ${isWishlisted(p.id) ? "liked" : ""}" data-id="${p.id}" onclick="toggleWishlistOnGrid(${p.id}, event)">
                <i class="fa-solid fa-heart"></i>
            </button>
            <img src="${p.image}" alt="${p.title}">
            <h4>${p.title}</h4>
            <div class="tile-rating"><i class="fa-solid fa-star"></i> ${p.rating} (${p.soldCount} Items Sold)</div>
            <div class="tile-price">$${p.price}</div>
        </a>
    `).join("");

    if (window.observeReveal) window.observeReveal(grid);
}

function renderPagination() {
    const container = document.getElementById("pagination");
    if (!container) return;

    const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);

    if (totalPages <= 1) {
        container.innerHTML = "";
        return;
    }

    let html = `<button class="page-btn page-nav" data-page="${state.page - 1}" ${state.page === 1 ? "disabled" : ""}><i class="fa-solid fa-chevron-left"></i></button>`;

    for (let i = 1; i <= totalPages; i++) {
        html += `<button class="page-btn ${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }

    html += `<button class="page-btn page-nav" data-page="${state.page + 1}" ${state.page === totalPages ? "disabled" : ""}><i class="fa-solid fa-chevron-right"></i></button>`;

    container.innerHTML = html;

    container.querySelectorAll(".page-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const targetPage = Number(btn.dataset.page);
            if (!targetPage || targetPage < 1 || targetPage > totalPages || targetPage === state.page) return;
            state.page = targetPage;
            renderPage();
            document.getElementById("productsGrid").scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });
}

document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    applyFilters();
});

renderSidebar();
applyFilters();
