// Guard: guests get redirected to index.html and prompted to log in there.
const profileUser = getCurrentUser();

if (!profileUser) {
    sessionStorage.setItem("authRedirect", "profile");
    window.location.href = "index.html";
} else {
    document.getElementById("sidebarLogoutBtn").addEventListener("click", logout);

    document.querySelectorAll("#sidebarNav button").forEach((btn) => {
        btn.addEventListener("click", () => switchSection(btn.dataset.section));
    });

    document.getElementById("avatarEditBtn").addEventListener("click", () => {
        document.getElementById("avatarInput").click();
    });

    document.getElementById("avatarInput").addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            Swal.fire({
                title: "Unsupported file",
                text: "Please choose an image file",
                icon: "error",
                customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
            });
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            const updated = updateCurrentUser({ avatar: reader.result });
            if (updated) renderSidebarInfo(updated);
        };
        reader.readAsDataURL(file);
    });

    renderSidebarInfo(profileUser);
    switchSection("profile");
}

function renderSidebarInfo(user) {
    document.getElementById("sidebarName").textContent = user.name;
    document.getElementById("sidebarEmail").textContent = user.email;

    const avatarEl = document.getElementById("profileAvatarBig");
    if (user.avatar) {
        avatarEl.innerHTML = `<img src="${user.avatar}" alt="${user.name}">`;
    } else {
        avatarEl.textContent = (user.name || "?").trim().charAt(0).toUpperCase();
    }
}

function switchSection(name) {
    document.querySelectorAll("#sidebarNav button").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.section === name);
    });

    const renderers = {
        profile: renderProfileSection,
        orders: renderOrdersSection,
        wishlist: renderWishlistSection,
        addresses: renderAddressSection,
        payment: renderPaymentSection,
        settings: renderSettingsSection
    };

    (renderers[name] || renderProfileSection)();
}

// ================= My Profile =================

function renderProfileSection() {
    const user = getCurrentUser();
    const content = document.getElementById("profileContent");

    content.innerHTML = `
        <h2>Profile Information</h2>
        <p class="section-desc">Keep your personal details up to date.</p>

        <form id="profileForm" novalidate>
            <div class="form-grid">
                <div class="form-group">
                    <label>Full Name</label>
                    <input type="text" id="profileNameInput" value="${user.name}">
                    <span class="field-error" id="profileNameError"></span>
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="profileEmailInput" value="${user.email}">
                    <span class="field-error" id="profileEmailError"></span>
                </div>
                <div class="form-group">
                    <label>Phone</label>
                    <input type="text" id="profilePhoneInput" placeholder="01xxxxxxxxx" value="${user.phone || ""}">
                </div>
                <div class="form-group">
                    <label>Address</label>
                    <input type="text" id="profileAddressInput" placeholder="Your shipping address" value="${user.address || ""}">
                </div>
            </div>

            <div class="form-actions">
                <button type="submit" class="btn-primary">Save Changes</button>
            </div>
        </form>
    `;

    document.getElementById("profileForm").addEventListener("submit", (e) => {
        e.preventDefault();

        setFieldError("profileNameError", "");
        setFieldError("profileEmailError", "");

        const name = document.getElementById("profileNameInput").value.trim();
        const email = document.getElementById("profileEmailInput").value.trim();
        const phone = document.getElementById("profilePhoneInput").value.trim();
        const address = document.getElementById("profileAddressInput").value.trim();

        let valid = true;
        if (name.length < 2) {
            setFieldError("profileNameError", "Name must be at least 2 characters");
            valid = false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setFieldError("profileEmailError", "Please enter a valid email address");
            valid = false;
        } else {
            const existing = findUserByEmail(email);
            const current = getCurrentUser();
            if (existing && existing.id !== current.id) {
                setFieldError("profileEmailError", "This email is already registered");
                valid = false;
            }
        }

        if (!valid) return;

        const updated = updateCurrentUser({ name, email, phone, address });
        if (!updated) return;

        renderSidebarInfo(updated);
        Swal.fire({
            title: "Changes saved",
            icon: "success",
            customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
        });
    });
}

// ================= My Orders =================

function renderOrdersSection() {
    const current = getCurrentUser();
    const content = document.getElementById("profileContent");

    const orders = (JSON.parse(localStorage.getItem("orders")) || [])
        .filter((o) => o.userEmail === current.email)
        .reverse();

    content.innerHTML = `
        <h2>My Orders</h2>
        <p class="section-desc">All the orders you've placed with Footwear.</p>
        <div class="orders-list" id="ordersList" data-reveal-group></div>
    `;

    const list = document.getElementById("ordersList");

    if (orders.length === 0) {
        list.innerHTML = `
            <div class="empty-state reveal-item">
                <i class="fa-solid fa-box"></i>
                <p>You haven't placed any orders yet. <a href="products.html">Start shopping</a></p>
            </div>
        `;
        if (window.observeReveal) window.observeReveal(list);
        return;
    }

    list.innerHTML = orders.map((order) => `
        <div class="order-card reveal-item">
            <div class="order-card-header">
                <span>#${order.id}</span>
                <span>${new Date(order.date).toLocaleDateString()}</span>
            </div>
            <p class="order-items-count">${order.items.length} item(s)</p>
            <p class="order-total">$${order.total.toFixed(2)}</p>
        </div>
    `).join("");

    if (window.observeReveal) window.observeReveal(list);
}

// ================= My Wishlist =================

function renderWishlistSection() {
    const content = document.getElementById("profileContent");
    const wishlistIds = JSON.parse(localStorage.getItem("wishlist")) || [];
    const items = (typeof products !== "undefined" ? products : []).filter((p) => wishlistIds.includes(p.id));

    content.innerHTML = `
        <h2>My Wishlist</h2>
        <p class="section-desc">Your favorite sneakers, all in one place.</p>
        <div id="wishlistMiniContainer"></div>
    `;

    const container = document.getElementById("wishlistMiniContainer");

    if (items.length === 0) {
        container.innerHTML = `
            <div class="empty-state reveal-item">
                <i class="fa-solid fa-heart"></i>
                <p>Your wishlist is empty. <a href="products.html">Browse products</a></p>
            </div>
        `;
        if (window.observeReveal) window.observeReveal(container);
        return;
    }

    container.innerHTML = `
        <div class="wishlist-mini-grid" data-reveal-group>
            ${items.slice(0, 6).map((p) => `
                <a class="wishlist-mini-card reveal-item" href="product.html?id=${p.id}">
                    <img src="${p.image}" alt="${p.title}">
                    <h4>${p.title}</h4>
                    <div class="price">$${p.price}</div>
                </a>
            `).join("")}
        </div>
        <a class="view-all-link" href="wishlist.html">View Full Wishlist &rarr;</a>
    `;

    if (window.observeReveal) window.observeReveal(container);
}

// ================= Addresses =================

function renderAddressSection() {
    const user = getCurrentUser();
    const content = document.getElementById("profileContent");

    content.innerHTML = `
        <h2>Addresses</h2>
        <p class="section-desc">This is the shipping address used at checkout.</p>

        <form id="addressForm" novalidate>
            <div class="form-grid">
                <div class="form-group">
                    <label>Full Name</label>
                    <input type="text" id="addrNameInput" value="${user.name}">
                </div>
                <div class="form-group">
                    <label>Phone</label>
                    <input type="text" id="addrPhoneInput" value="${user.phone || ""}">
                </div>
                <div class="form-group full">
                    <label>Address</label>
                    <input type="text" id="addrAddressInput" placeholder="Your shipping address" value="${user.address || ""}">
                    <span class="field-error" id="addrAddressError"></span>
                </div>
            </div>

            <div class="form-actions">
                <button type="submit" class="btn-primary">Save Address</button>
            </div>
        </form>
    `;

    document.getElementById("addressForm").addEventListener("submit", (e) => {
        e.preventDefault();
        setFieldError("addrAddressError", "");

        const name = document.getElementById("addrNameInput").value.trim();
        const phone = document.getElementById("addrPhoneInput").value.trim();
        const address = document.getElementById("addrAddressInput").value.trim();

        if (!address) {
            setFieldError("addrAddressError", "Please enter your address");
            return;
        }

        const updated = updateCurrentUser({ name, phone, address });
        if (!updated) return;

        renderSidebarInfo(updated);
        Swal.fire({
            title: "Address saved",
            icon: "success",
            customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
        });
    });
}

// ================= Payment Methods =================

function renderPaymentSection() {
    const content = document.getElementById("profileContent");
    content.innerHTML = `
        <h2>Payment Methods</h2>
        <p class="section-desc">Manage how you pay for your orders.</p>
        <div class="empty-state">
            <i class="fa-solid fa-credit-card"></i>
            <p>No saved payment methods.<br>Card details are entered securely at checkout and are never stored.</p>
        </div>
    `;
}

// ================= Settings (Change Password) =================

function renderSettingsSection() {
    const content = document.getElementById("profileContent");
    content.innerHTML = `
        <h2>Settings</h2>
        <p class="section-desc">Update your password.</p>

        <form id="passwordForm" novalidate>
            <div class="form-group">
                <label>Current Password</label>
                <input type="password" id="currentPasswordInput">
                <span class="field-error" id="currentPasswordError"></span>
            </div>
            <div class="form-group">
                <label>New Password</label>
                <input type="password" id="newPasswordInput">
                <span class="field-error" id="newPasswordError"></span>
            </div>
            <div class="form-group">
                <label>Confirm New Password</label>
                <input type="password" id="confirmPasswordInput">
                <span class="field-error" id="confirmPasswordError"></span>
            </div>
            <div class="form-actions">
                <button type="submit" class="btn-primary">Change Password</button>
            </div>
        </form>
    `;

    document.getElementById("passwordForm").addEventListener("submit", (e) => {
        e.preventDefault();

        setFieldError("currentPasswordError", "");
        setFieldError("newPasswordError", "");
        setFieldError("confirmPasswordError", "");

        const current = document.getElementById("currentPasswordInput").value;
        const newPassword = document.getElementById("newPasswordInput").value;
        const confirmPassword = document.getElementById("confirmPasswordInput").value;

        const users = getUsers();
        const user = getCurrentUser();
        const idx = users.findIndex((u) => u.id === user.id);

        let valid = true;
        if (idx === -1 || users[idx].passwordHash !== simpleHash(current)) {
            setFieldError("currentPasswordError", "Current password is incorrect");
            valid = false;
        }
        if (newPassword.length < 6) {
            setFieldError("newPasswordError", "Password must be at least 6 characters");
            valid = false;
        }
        if (confirmPassword !== newPassword) {
            setFieldError("confirmPasswordError", "Passwords do not match");
            valid = false;
        }

        if (!valid) return;

        users[idx].passwordHash = simpleHash(newPassword);
        saveUsers(users);

        document.getElementById("passwordForm").reset();
        Swal.fire({
            title: "Password updated",
            icon: "success",
            customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
        });
    });
}
