// Lightweight scroll-reveal: fade + slide-up, staggered within a [data-reveal-group],
// activated only when an element enters the viewport. Respects prefers-reduced-motion.
(function () {
    const STAGGER_MS = 70;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function revealImmediately(container) {
        (container || document).querySelectorAll(".reveal-item").forEach((el) => {
            el.classList.add("revealed");
        });
    }

    function observe(container) {
        const root = container || document;
        const items = root.querySelectorAll(".reveal-item:not(.revealed)");
        if (items.length === 0) return;

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                const el = entry.target;
                const group = el.closest("[data-reveal-group]");
                let delay = 0;
                if (group) {
                    const siblings = Array.from(group.querySelectorAll(".reveal-item"));
                    delay = Math.max(0, siblings.indexOf(el)) * STAGGER_MS;
                }

                el.style.transitionDelay = `${delay}ms`;
                el.classList.add("revealed");
                obs.unobserve(el);
            });
        }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });

        items.forEach((el) => observer.observe(el));
    }

    if (prefersReducedMotion) {
        document.addEventListener("DOMContentLoaded", () => revealImmediately());
        window.observeReveal = revealImmediately;
        return;
    }

    document.addEventListener("DOMContentLoaded", () => observe());
    window.observeReveal = observe;
})();
