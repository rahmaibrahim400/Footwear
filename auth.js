// ==================================================================================================
// Auth (frontend-only simulation, no backend). Data lives in localStorage:
//   - users        : [{ id, name, email, passwordHash, phone, address, avatar }]
//   - currentUser  : the logged-in user (without password)
//   - orders       : [{ id, userEmail, date, items, total }]
// This is NOT real security - anyone can read localStorage in DevTools.
// A production app needs a real backend to hash/store credentials safely.
// ==================================================================================================

let authPendingAction = null;

function simpleHash(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) + hash) + str.charCodeAt(i);
        hash = hash & hash;
    }
    return hash.toString(36);
}

function getUsers() {
    try {
        return JSON.parse(localStorage.getItem("users")) || [];
    } catch (e) {
        return [];
    }
}

function saveUsers(users) {
    localStorage.setItem("users", JSON.stringify(users));
}

function findUserByEmail(email) {
    return getUsers().find((u) => u.email.toLowerCase() === (email || "").toLowerCase());
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("currentUser"));
    } catch (e) {
        return null;
    }
}

function setCurrentUser(user) {
    const { password, passwordHash, ...safeUser } = user;
    localStorage.setItem("currentUser", JSON.stringify(safeUser));
}

function isLoggedIn() {
    return !!getCurrentUser();
}

function registerUser(data) {
    if (findUserByEmail(data.email)) {
        return { success: false, error: "This email is already registered" };
    }
    const users = getUsers();
    const user = {
        id: Date.now(),
        name: data.name.trim(),
        email: data.email.trim(),
        passwordHash: simpleHash(data.password),
        phone: "",
        address: "",
        avatar: null
    };
    users.push(user);
    saveUsers(users);
    const { passwordHash, ...safeUser } = user;
    return { success: true, user: safeUser };
}

function loginUser(email, password) {
    const user = findUserByEmail(email);
    if (!user || user.passwordHash !== simpleHash(password)) {
        return { success: false, error: "Incorrect email or password" };
    }
    const { passwordHash, ...safeUser } = user;
    return { success: true, user: safeUser };
}

function updateCurrentUser(updates) {
    const current = getCurrentUser();
    if (!current) return null;

    if (updates.email && updates.email.toLowerCase() !== current.email.toLowerCase()) {
        const existing = findUserByEmail(updates.email);
        if (existing && existing.id !== current.id) return null;
    }

    const users = getUsers();
    const idx = users.findIndex((u) => u.id === current.id);
    if (idx === -1) return null;

    users[idx] = { ...users[idx], ...updates };
    saveUsers(users);

    const { passwordHash, ...safeUser } = users[idx];
    setCurrentUser(safeUser);
    renderNavAuth();
    return safeUser;
}

function logout() {
    Swal.fire({
        title: "Log out of your account?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes",
        cancelButtonText: "No",
        customClass: {
            popup: "custom-swal",
            title: "custom-title",
            confirmButton: "custom-btn"
        }
    }).then((result) => {
        if (!result.isConfirmed) return;

        localStorage.removeItem("currentUser");
        renderNavAuth();
        Swal.fire({
            title: "You've been logged out",
            icon: "success",
            customClass: {
                popup: "custom-swal",
                title: "custom-title",
                confirmButton: "custom-btn"
            }
        }).then(() => {
            if (window.location.pathname.toLowerCase().endsWith("profile.html")) {
                window.location.href = "index.html";
            }
        });
    });
}

function redirectToLogin(action, view) {
    if (action) {
        sessionStorage.setItem("pendingAuthAction", JSON.stringify(action));
    }
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const query = window.location.search || "";
    let url = `login.html?redirect=${encodeURIComponent(currentPage + query)}`;
    if (view) url += `&view=${view}`;
    window.location.href = url;
}

function requireAuth(action) {
    if (isLoggedIn()) return true;
    if (action) {
        sessionStorage.setItem("pendingAuthAction", JSON.stringify(action));
    }
    openAuthModal("gate");
    return false;
}

function runPendingAction(action) {
    if (!action) return;
    if (action.type === "addToCart" && typeof addToCart === "function") addToCart(action.id, action.options);
    else if (action.type === "goToCheckout" && typeof goToCheckout === "function") goToCheckout();
}

function finishAuthSuccess(user, title, text) {
    setCurrentUser(user);
    renderNavAuth();
    closeAuthModal();

    Swal.fire({
        title,
        text,
        icon: "success",
        customClass: {
            popup: "custom-swal",
            title: "custom-title",
            confirmButton: "custom-btn"
        }
    });

    const action = authPendingAction;
    authPendingAction = null;

    if (action && action.type === "gotoPage" && action.page) {
        window.location.href = action.page;
        return;
    }
    runPendingAction(action);
}

// ================================
// Modal (injected once per page)
// ================================

function injectAuthModal() {
    if (document.getElementById("authModal")) return;

    const wrapper = document.createElement("div");
    wrapper.id = "authModal";
    wrapper.className = "modal auth-modal";
    wrapper.innerHTML = `
        <div class="modal-content auth-modal-content">
            <span class="close-btn" id="authCloseBtn">&times;</span>

            <div class="auth-view" data-view="gate">
                <div class="auth-gate-icon"><i class="fa-solid fa-lock"></i></div>
                <h2>Sign in to continue</h2>
                <p>You need an account to add products to your cart or complete your purchase.</p>
                <div class="auth-gate-actions">
                    <button class="btn-primary" id="authGateLoginBtn">Login</button>
                    <button class="btn-secondary" id="authGateRegisterBtn">Register</button>
                </div>
            </div>

            <div class="auth-view" data-view="login">
                <div class="auth-tabs">
                    <button class="auth-tab" data-target="login">Login</button>
                    <button class="auth-tab" data-target="register">Register</button>
                </div>
                <form id="loginForm" novalidate>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" id="loginEmail" autocomplete="email">
                        <span class="field-error" id="loginEmailError"></span>
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" id="loginPassword" autocomplete="current-password">
                        <span class="field-error" id="loginPasswordError"></span>
                    </div>
                    <button type="submit" class="btn-primary auth-submit">Login</button>
                </form>
                <p class="auth-switch-text">Don't have an account? <a href="#" data-target="register">Create a new one</a></p>
            </div>

            <div class="auth-view" data-view="register">
                <div class="auth-tabs">
                    <button class="auth-tab" data-target="login">Login</button>
                    <button class="auth-tab" data-target="register">Register</button>
                </div>
                <form id="registerForm" novalidate>
                    <div class="form-group">
                        <label>Full Name</label>
                        <input type="text" id="regName" autocomplete="name">
                        <span class="field-error" id="regNameError"></span>
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" id="regEmail" autocomplete="email">
                        <span class="field-error" id="regEmailError"></span>
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" id="regPassword" autocomplete="new-password">
                        <span class="field-error" id="regPasswordError"></span>
                    </div>
                    <div class="form-group">
                        <label>Confirm Password</label>
                        <input type="password" id="regConfirmPassword" autocomplete="new-password">
                        <span class="field-error" id="regConfirmPasswordError"></span>
                    </div>
                    <button type="submit" class="btn-primary auth-submit">Create Account</button>
                </form>
                <p class="auth-switch-text">Already have an account? <a href="#" data-target="login">Sign in</a></p>
            </div>
        </div>
    `;

    document.body.appendChild(wrapper);

    wrapper.addEventListener("click", (e) => {
        if (e.target === wrapper) {
            closeAuthModal();
            return;
        }
        const target = e.target.closest("[data-target]");
        if (target) {
            e.preventDefault();
            switchAuthView(target.dataset.target);
        }
    });

    document.getElementById("authCloseBtn").addEventListener("click", closeAuthModal);
    document.getElementById("loginForm").addEventListener("submit", handleLoginSubmit);
    document.getElementById("registerForm").addEventListener("submit", handleRegisterSubmit);
    document.getElementById("authGateLoginBtn").addEventListener("click", () => redirectToLogin());
    document.getElementById("authGateRegisterBtn").addEventListener("click", () => redirectToLogin(null, "register"));
}

function switchAuthView(view) {
    document.querySelectorAll("#authModal .auth-view").forEach((v) => {
        v.classList.toggle("active", v.dataset.view === view);
    });
    document.querySelectorAll("#authModal .auth-tab").forEach((t) => {
        t.classList.toggle("active", t.dataset.target === view);
    });
}

function openAuthModal(view) {
    injectAuthModal();
    clearAuthErrors();
    switchAuthView(view);
    document.getElementById("authModal").style.display = "flex";
}

function closeAuthModal() {
    const modal = document.getElementById("authModal");
    if (modal) modal.style.display = "none";
    clearAuthErrors();

    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    if (loginForm) loginForm.reset();
    if (registerForm) registerForm.reset();
}

function clearAuthErrors() {
    document.querySelectorAll("#authModal .field-error").forEach((span) => {
        span.textContent = "";
        if (span.previousElementSibling) span.previousElementSibling.classList.remove("invalid");
    });
}

function setFieldError(spanId, message) {
    const span = document.getElementById(spanId);
    if (!span) return;
    span.textContent = message || "";
    const input = span.previousElementSibling;
    if (input && input.tagName === "INPUT") {
        input.classList.toggle("invalid", !!message);
    }
}

function shakeAuthForm() {
    const content = document.querySelector("#authModal .modal-content");
    if (!content) return;
    content.classList.remove("shake");
    void content.offsetWidth;
    content.classList.add("shake");
}

function validateRegisterForm(data) {
    let valid = true;
    setFieldError("regNameError", "");
    setFieldError("regEmailError", "");
    setFieldError("regPasswordError", "");
    setFieldError("regConfirmPasswordError", "");

    if (!data.name || data.name.trim().length < 2) {
        setFieldError("regNameError", "Name must be at least 2 characters");
        valid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
        setFieldError("regEmailError", "Please enter a valid email address");
        valid = false;
    } else if (findUserByEmail(data.email)) {
        setFieldError("regEmailError", "This email is already registered");
        valid = false;
    }

    if (!data.password || data.password.length < 6) {
        setFieldError("regPasswordError", "Password must be at least 6 characters");
        valid = false;
    }

    if (data.confirmPassword !== data.password) {
        setFieldError("regConfirmPasswordError", "Passwords do not match");
        valid = false;
    }

    return valid;
}

function handleLoginSubmit(e) {
    e.preventDefault();
    setFieldError("loginEmailError", "");
    setFieldError("loginPasswordError", "");

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    let valid = true;
    if (!email) {
        setFieldError("loginEmailError", "Please enter your email");
        valid = false;
    }
    if (!password) {
        setFieldError("loginPasswordError", "Please enter your password");
        valid = false;
    }
    if (!valid) {
        shakeAuthForm();
        return;
    }

    const result = loginUser(email, password);
    if (!result.success) {
        setFieldError("loginPasswordError", result.error);
        shakeAuthForm();
        return;
    }

    finishAuthSuccess(result.user, "Logged in successfully", `Welcome, ${result.user.name}`);
}

function handleRegisterSubmit(e) {
    e.preventDefault();
    const data = {
        name: document.getElementById("regName").value,
        email: document.getElementById("regEmail").value.trim(),
        password: document.getElementById("regPassword").value,
        confirmPassword: document.getElementById("regConfirmPassword").value
    };

    if (!validateRegisterForm(data)) {
        shakeAuthForm();
        return;
    }

    const result = registerUser(data);
    if (!result.success) {
        setFieldError("regEmailError", result.error);
        shakeAuthForm();
        return;
    }

    finishAuthSuccess(result.user, "Account created successfully", `Welcome, ${result.user.name}`);
}

// ================================
// Navbar auth widget
// ================================

function renderNavAuth() {
    const container = document.getElementById("navAuth");
    if (!container) return;

    const user = getCurrentUser();

    if (!user) {
        container.innerHTML = `<button class="nav-login-btn" id="navLoginBtn"><i class="fa-solid fa-user"></i> Login</button>`;
        document.getElementById("navLoginBtn").addEventListener("click", () => {
            const returnTo = window.location.pathname.split("/").pop() + window.location.search;
            window.location.href = `login.html?redirect=${encodeURIComponent(returnTo || "index.html")}`;
        });
        return;
    }

    const initial = (user.name || "?").trim().charAt(0).toUpperCase();
    const avatarInner = user.avatar
        ? `<img src="${user.avatar}" alt="${user.name}">`
        : initial;
    const firstName = (user.name || "").split(" ")[0];

    container.innerHTML = `
        <div class="nav-user">
            <button class="nav-user-btn" id="navUserBtn">
                <span class="nav-avatar">${avatarInner}</span>
                <span class="nav-user-name">${firstName}</span>
                <i class="fa-solid fa-chevron-down"></i>
            </button>
            <div class="nav-user-menu" id="navUserMenu">
                <a href="profile.html"><i class="fa-solid fa-user"></i> Profile</a>
                <button id="navLogoutBtn"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
            </div>
        </div>
    `;

    const btn = document.getElementById("navUserBtn");
    const menu = document.getElementById("navUserMenu");

    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        menu.classList.toggle("open");
    });
    document.addEventListener("click", () => menu.classList.remove("open"));

    document.getElementById("navLogoutBtn").addEventListener("click", logout);
}

function updateCartBadge() {
    const el = document.getElementById("cartCount");
    if (!el) return;
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const total = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    el.textContent = total;
}

function updateWishlistBadge() {
    const el = document.getElementById("wishlistCount");
    if (!el) return;
    const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
    el.textContent = wishlist.length;
}

document.addEventListener("DOMContentLoaded", () => {
    injectAuthModal();
    renderNavAuth();
    updateCartBadge();
    updateWishlistBadge();

    if (isLoggedIn()) {
        const pendingRaw = sessionStorage.getItem("pendingAuthAction");
        if (pendingRaw) {
            sessionStorage.removeItem("pendingAuthAction");
            try {
                runPendingAction(JSON.parse(pendingRaw));
            } catch (e) {
                // ignore malformed pending action
            }
        }
    }

    const productModal = document.getElementById("productModal");
    if (productModal) {
        productModal.addEventListener("click", (e) => {
            if (e.target === productModal) productModal.style.display = "none";
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        const authModalEl = document.getElementById("authModal");
        if (authModalEl && authModalEl.style.display === "flex") closeAuthModal();
        if (productModal && productModal.style.display === "flex") productModal.style.display = "none";
    });

    const navEl = document.querySelector("nav.nav");
    if (navEl) {
        const toggleNavScrolled = () => {
            navEl.classList.toggle("nav-scrolled", window.scrollY > 10);
        };
        toggleNavScrolled();
        window.addEventListener("scroll", toggleNavScrolled);
    }
});

window.addEventListener("storage", (e) => {
    if (e.key === "cart") updateCartBadge();
    if (e.key === "wishlist") updateWishlistBadge();
    if (e.key === "currentUser") renderNavAuth();
});
