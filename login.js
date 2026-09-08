const redirectTarget = new URLSearchParams(window.location.search).get("redirect") || "index.html";

// If already logged in, no reason to see this page.
if (isLoggedIn()) {
    window.location.href = redirectTarget;
}

function switchAuthPageView(view) {
    document.querySelectorAll(".auth-view").forEach((v) => {
        v.classList.toggle("active", v.dataset.view === view);
    });
    document.querySelectorAll(".auth-tab").forEach((t) => {
        t.classList.toggle("active", t.dataset.target === view);
    });
}

document.querySelectorAll("[data-target]").forEach((el) => {
    el.addEventListener("click", (e) => {
        e.preventDefault();
        switchAuthPageView(el.dataset.target);
    });
});

const requestedView = new URLSearchParams(window.location.search).get("view");
if (requestedView === "register") {
    switchAuthPageView("register");
}

document.querySelectorAll(".toggle-password").forEach((btn) => {
    btn.addEventListener("click", () => {
        const input = document.getElementById(btn.dataset.targetInput);
        const icon = btn.querySelector("i");
        const showing = input.type === "text";
        input.type = showing ? "password" : "text";
        icon.classList.toggle("fa-eye", showing);
        icon.classList.toggle("fa-eye-slash", !showing);
    });
});

document.getElementById("forgotPasswordBtn").addEventListener("click", () => {
    Swal.fire({
        title: "Password reset",
        text: "Password reset isn't available in this demo. Please contact support or try logging in again.",
        icon: "info",
        customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
    });
});

function setAuthFieldError(spanId, message) {
    const span = document.getElementById(spanId);
    if (!span) return;
    span.textContent = message || "";
    const input = span.parentElement.querySelector("input");
    if (input) input.classList.toggle("invalid", !!message);
}

function shakeForm(form) {
    form.classList.remove("shake");
    void form.offsetWidth;
    form.classList.add("shake");
}

function finishAuthPageSuccess(user, title, text) {
    setCurrentUser(user);
    Swal.fire({
        title,
        text,
        icon: "success",
        customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
    }).then(() => {
        window.location.href = redirectTarget;
    });
}

document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    setAuthFieldError("loginEmailError", "");
    setAuthFieldError("loginPasswordError", "");

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    let valid = true;
    if (!email) {
        setAuthFieldError("loginEmailError", "Please enter your email");
        valid = false;
    }
    if (!password) {
        setAuthFieldError("loginPasswordError", "Please enter your password");
        valid = false;
    }
    if (!valid) {
        shakeForm(e.target);
        return;
    }

    const result = loginUser(email, password);
    if (!result.success) {
        setAuthFieldError("loginPasswordError", result.error);
        shakeForm(e.target);
        return;
    }

    finishAuthPageSuccess(result.user, "Logged in successfully", `Welcome, ${result.user.name}`);
});

document.getElementById("registerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    setAuthFieldError("regNameError", "");
    setAuthFieldError("regEmailError", "");
    setAuthFieldError("regPasswordError", "");
    setAuthFieldError("regConfirmPasswordError", "");

    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;

    let valid = true;
    if (name.length < 2) {
        setAuthFieldError("regNameError", "Name must be at least 2 characters");
        valid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        setAuthFieldError("regEmailError", "Please enter a valid email address");
        valid = false;
    } else if (findUserByEmail(email)) {
        setAuthFieldError("regEmailError", "This email is already registered");
        valid = false;
    }

    if (password.length < 6) {
        setAuthFieldError("regPasswordError", "Password must be at least 6 characters");
        valid = false;
    }

    if (confirmPassword !== password) {
        setAuthFieldError("regConfirmPasswordError", "Passwords do not match");
        valid = false;
    }

    if (!valid) {
        shakeForm(e.target);
        return;
    }

    const result = registerUser({ name, email, password });
    if (!result.success) {
        setAuthFieldError("regEmailError", result.error);
        shakeForm(e.target);
        return;
    }

    finishAuthPageSuccess(result.user, "Account created successfully", `Welcome, ${result.user.name}`);
});
