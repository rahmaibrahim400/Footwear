const FREE_SHIPPING_THRESHOLD = 150;
const SHIPPING_METHODS = {
    standard: { label: "Standard Shipping", sub: "3-5 business days" },
    express: { label: "Express Shipping", sub: "1-2 business days", flatFee: 19.99 }
};

const cart = JSON.parse(localStorage.getItem("cart")) || [];

// ---- Guards: must be logged in, and cart must not be empty ----

const currentUser = getCurrentUser();
if (!currentUser) {
    sessionStorage.setItem("authRedirect", "checkout");
    window.location.href = "index.html";
} else if (cart.length === 0) {
    window.location.href = "cart.html";
}

let step = 1;
let shippingMethod = "standard";
let paymentMethod = null;
let editingAddress = false;

const stepperEl = document.getElementById("stepper");
const layoutEl = document.getElementById("checkoutLayout");

function subtotal() {
    return cart.reduce((sum, item) => sum + item.price * (item.quantity || 1), 0);
}

function shippingCost() {
    if (shippingMethod === "express") return SHIPPING_METHODS.express.flatFee;
    return subtotal() >= FREE_SHIPPING_THRESHOLD ? 0 : 9.99;
}

function total() {
    return subtotal() + shippingCost();
}

function renderStepper() {
    const steps = [
        { n: 1, label: "Shipping" },
        { n: 2, label: "Payment" },
        { n: 3, label: "Review" }
    ];

    stepperEl.innerHTML = steps.map((s, i) => {
        const cls = s.n < step ? "done" : s.n === step ? "active" : "";
        const line = i < steps.length - 1 ? `<span class="step-line ${s.n < step ? "done" : ""}"></span>` : "";
        return `
            <div class="step ${cls}">
                <span class="step-circle">${s.n < step ? "&check;" : s.n}</span>
                <span class="step-label">${s.label}</span>
            </div>
            ${line}
        `;
    }).join("");
}

function renderStep() {
    renderStepper();

    if (step === 1) renderShippingStep();
    else if (step === 2) renderPaymentStep();
    else renderReviewStep();

    if (window.observeReveal) window.observeReveal(layoutEl);
}

function renderShippingStep() {
    layoutEl.innerHTML = `
        <div class="checkout-card reveal-item">
            <h2>
                Shipping Address
                ${!editingAddress ? `<button class="edit-address-btn" id="editAddressBtn"><i class="fa-solid fa-pen"></i> Edit</button>` : ""}
            </h2>
            <div id="addressContent"></div>
        </div>

        <div class="checkout-card reveal-item">
            <h2>Shipping Method</h2>
            <label class="option-card ${shippingMethod === "standard" ? "selected" : ""}">
                <input type="radio" name="shippingMethod" value="standard" ${shippingMethod === "standard" ? "checked" : ""}>
                <div class="option-info">
                    <div class="option-title">Standard Shipping</div>
                    <div class="option-sub">3-5 business days</div>
                </div>
                <div class="option-price">${subtotal() >= FREE_SHIPPING_THRESHOLD ? "Free" : "$9.99"}</div>
            </label>
            <label class="option-card ${shippingMethod === "express" ? "selected" : ""}">
                <input type="radio" name="shippingMethod" value="express" ${shippingMethod === "express" ? "checked" : ""}>
                <div class="option-info">
                    <div class="option-title">Express Shipping</div>
                    <div class="option-sub">1-2 business days</div>
                </div>
                <div class="option-price">$${SHIPPING_METHODS.express.flatFee.toFixed(2)}</div>
            </label>
        </div>

        <div class="checkout-actions">
            <a class="btn-pill btn-pill-outline" href="cart.html">Back</a>
            <button class="btn-pill btn-pill-primary" id="nextBtn">Next Step</button>
        </div>
    `;

    renderAddressContent();

    document.querySelectorAll('input[name="shippingMethod"]').forEach((el) => {
        el.addEventListener("change", () => {
            shippingMethod = el.value;
            renderStep();
        });
    });

    document.getElementById("nextBtn").addEventListener("click", () => {
        if (!currentUser.address) {
            Swal.fire({
                title: "Please add a shipping address",
                icon: "warning",
                customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
            });
            return;
        }
        step = 2;
        renderStep();
    });
}

function renderAddressContent() {
    const container = document.getElementById("addressContent");

    if (editingAddress) {
        container.innerHTML = `
            <div class="form-group">
                <label>Full Name</label>
                <input type="text" id="addrName" value="${currentUser.name || ""}">
            </div>
            <div class="form-group">
                <label>Phone</label>
                <input type="text" id="addrPhone" value="${currentUser.phone || ""}">
            </div>
            <div class="form-group">
                <label>Address</label>
                <input type="text" id="addrAddress" value="${currentUser.address || ""}">
            </div>
            <button class="btn-pill btn-pill-primary" id="saveAddressBtn">Save Address</button>
        `;

        document.getElementById("saveAddressBtn").addEventListener("click", () => {
            const name = document.getElementById("addrName").value.trim();
            const phone = document.getElementById("addrPhone").value.trim();
            const address = document.getElementById("addrAddress").value.trim();

            if (!name || !address) {
                Swal.fire({
                    title: "Name and address are required",
                    icon: "warning",
                    customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
                });
                return;
            }

            const updated = updateCurrentUser({ name, phone, address });
            if (updated) Object.assign(currentUser, updated);
            editingAddress = false;
            renderStep();
        });
    } else if (!currentUser.address) {
        container.innerHTML = `<p style="color:#8a8a90;">No address saved yet. Click "Edit" to add one.</p>`;
    } else {
        container.innerHTML = `
            <div class="address-display">
                <p class="addr-name">${currentUser.name}</p>
                <p>${currentUser.address}</p>
                ${currentUser.phone ? `<p>${currentUser.phone}</p>` : ""}
            </div>
        `;
    }

    const editBtn = document.getElementById("editAddressBtn");
    if (editBtn) {
        editBtn.addEventListener("click", () => {
            editingAddress = true;
            renderStep();
        });
    }
}

function renderPaymentStep() {
    layoutEl.innerHTML = `
        <div class="checkout-card reveal-item">
            <h2>Payment Method</h2>
            <label class="option-card ${paymentMethod === "cod" ? "selected" : ""}">
                <input type="radio" name="paymentMethod" value="cod" ${paymentMethod === "cod" ? "checked" : ""}>
                <div class="option-info">
                    <div class="option-title">Cash on Delivery</div>
                    <div class="option-sub">Pay when your order arrives</div>
                </div>
            </label>
            <label class="option-card ${paymentMethod === "card" ? "selected" : ""}">
                <input type="radio" name="paymentMethod" value="card" ${paymentMethod === "card" ? "checked" : ""}>
                <div class="option-info">
                    <div class="option-title">Credit / Debit Card</div>
                    <div class="option-sub">Visa, MasterCard</div>
                </div>
            </label>

            ${paymentMethod === "card" ? `
                <div class="form-grid" style="margin-top:16px;">
                    <div class="form-group form-group-full">
                        <label>Name on Card</label>
                        <input type="text" id="cardName" placeholder="Full name">
                    </div>
                    <div class="form-group form-group-full">
                        <label>Card Number</label>
                        <input type="text" id="cardNumber" placeholder="0000 0000 0000 0000" maxlength="19">
                    </div>
                    <div class="form-group">
                        <label>Expiry</label>
                        <input type="text" id="cardExpiry" placeholder="MM/YY">
                    </div>
                    <div class="form-group">
                        <label>CVC</label>
                        <input type="text" id="cardCvc" placeholder="123" maxlength="4">
                    </div>
                </div>
                <p style="font-size:12px; color:#8a8a90;">This is a demo store — card details are never stored or sent anywhere.</p>
            ` : ""}
        </div>

        <div class="checkout-actions">
            <button class="btn-pill btn-pill-outline" id="backBtn">Back</button>
            <button class="btn-pill btn-pill-primary" id="nextBtn">Next Step</button>
        </div>
    `;

    document.querySelectorAll('input[name="paymentMethod"]').forEach((el) => {
        el.addEventListener("change", () => {
            paymentMethod = el.value;
            renderStep();
        });
    });

    document.getElementById("backBtn").addEventListener("click", () => {
        step = 1;
        renderStep();
    });

    document.getElementById("nextBtn").addEventListener("click", () => {
        if (!paymentMethod) {
            Swal.fire({
                title: "Please select a payment method",
                icon: "warning",
                customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
            });
            return;
        }

        if (paymentMethod === "card") {
            const name = document.getElementById("cardName").value.trim();
            const number = document.getElementById("cardNumber").value.trim();
            const expiry = document.getElementById("cardExpiry").value.trim();
            const cvc = document.getElementById("cardCvc").value.trim();
            if (!name || !number || !expiry || !cvc) {
                Swal.fire({
                    title: "Please fill in all card details",
                    icon: "warning",
                    customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
                });
                return;
            }
        }

        step = 3;
        renderStep();
    });
}

function renderReviewStep() {
    const methodLabel = shippingMethod === "express" ? SHIPPING_METHODS.express.label : SHIPPING_METHODS.standard.label;
    const paymentLabel = paymentMethod === "card" ? "Credit / Debit Card" : "Cash on Delivery";

    layoutEl.innerHTML = `
        <div class="checkout-card reveal-item">
            <h2>Order Items</h2>
            ${cart.map((item) => `
                <div class="review-item">
                    <span>${item.title} &times; ${item.quantity || 1}</span>
                    <span>$${(item.price * (item.quantity || 1)).toFixed(2)}</span>
                </div>
            `).join("")}
        </div>

        <div class="checkout-card reveal-item">
            <h2>Shipping To</h2>
            <div class="address-display">
                <p class="addr-name">${currentUser.name}</p>
                <p>${currentUser.address}</p>
            </div>
            <p style="margin-top:10px; font-size:13px; color:#8a8a90;">${methodLabel}</p>
        </div>

        <div class="checkout-card reveal-item">
            <h2>Payment</h2>
            <p style="font-size:14px;">${paymentLabel}</p>
        </div>

        <div class="checkout-card reveal-item">
            <h2>Total</h2>
            <div class="summary-row">
                <span>Subtotal</span>
                <span>$${subtotal().toFixed(2)}</span>
            </div>
            <div class="summary-row">
                <span>Shipping</span>
                <span>${shippingCost() === 0 ? "Free" : "$" + shippingCost().toFixed(2)}</span>
            </div>
            <div class="summary-row total">
                <span>Total</span>
                <span>$${total().toFixed(2)}</span>
            </div>
        </div>

        <div class="checkout-actions">
            <button class="btn-pill btn-pill-outline" id="backBtn">Back</button>
            <button class="btn-pill btn-pill-primary" id="placeOrderBtn">Place Order</button>
        </div>
    `;

    document.getElementById("backBtn").addEventListener("click", () => {
        step = 2;
        renderStep();
    });

    document.getElementById("placeOrderBtn").addEventListener("click", placeOrder);
}

function placeOrder() {
    const orderItems = cart.map((item) => ({ title: item.title, price: item.price, quantity: item.quantity || 1 }));

    Swal.fire({
        title: "Thanks for your order",
        text: "Your order has been confirmed, we'll be in touch soon",
        icon: "success",
        customClass: { popup: "custom-swal", title: "custom-title", confirmButton: "custom-btn" }
    }).then(() => {
        const orders = JSON.parse(localStorage.getItem("orders")) || [];
        orders.push({
            id: Date.now(),
            userEmail: currentUser.email,
            date: new Date().toISOString(),
            items: orderItems,
            shippingMethod,
            paymentMethod,
            total: total()
        });
        localStorage.setItem("orders", JSON.stringify(orders));
        localStorage.setItem("cart", "[]");

        window.location.href = "index.html";
    });
}

if (currentUser && cart.length > 0) {
    renderStep();
}
