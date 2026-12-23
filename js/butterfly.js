
document.addEventListener("DOMContentLoaded", () => {

    /* ========================================
       BUTTERFLY CURSOR
    ======================================== */

    const canHover = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    let butterfly = null;
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let currentX = mouseX;
    let currentY = mouseY;
    let previousX = mouseX;
    let rotation = 0;
    let isDisappearing = false;

    if (canHover && !reduceMotion) {
        butterfly = document.createElement("div");
        butterfly.className = "cursor-butterfly";
        butterfly.setAttribute("aria-hidden", "true");

        const image = document.createElement("img");
        image.src = "../images/cursor-butterfly.webp";
        image.alt = "";
        image.draggable = false;

        butterfly.appendChild(image);
        document.body.appendChild(butterfly);

        document.addEventListener("pointermove", (event) => {
            if (isDisappearing) return;

            mouseX = event.clientX;
            mouseY = event.clientY;
        });

        function animateButterfly() {
            if (isDisappearing) return;

            currentX += (mouseX - currentX) * 0.09;
            currentY += (mouseY - currentY) * 0.09;

            const movement = mouseX - previousX;
            rotation += (movement * 0.2 - rotation) * 0.08;

            butterfly.style.left = `${currentX}px`;
            butterfly.style.top = `${currentY}px`;
            butterfly.style.setProperty(
                "--rotation",
                `${rotation}deg`
            );

            previousX = mouseX;

            requestAnimationFrame(animateButterfly);
        }

        requestAnimationFrame(() => {
            butterfly.classList.add("is-visible");
            animateButterfly();
        });
    }

    /* ========================================
       BUTTERFLY DISAPPEAR
    ======================================== */

    function disappearButterfly() {
        if (!butterfly || isDisappearing) return;

        isDisappearing = true;
        butterfly.classList.add("is-disappearing");
    }

    /* ========================================
       PAGE TRANSITION
       Internal links wait before navigation
    ======================================== */

    let isNavigating = false;

    document.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;

        /* Button click: butterfly disappears */
        const button = event.target.closest(
            "button, input[type='button'], input[type='submit']"
        );

        if (button) {
            disappearButterfly();
            return;
        }

        /* Link click */
        const link = event.target.closest("a[href]");

        if (!link) return;

        /* Keep normal browser behaviors */
        if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            link.target === "_blank" ||
            link.hasAttribute("download")
        ) {
            return;
        }

        const destination = new URL(link.href, window.location.href);

        /* External links and non-page links stay untouched */
        if (
            destination.origin !== window.location.origin ||
            destination.protocol !== "http:" &&
            destination.protocol !== "https:" ||
            destination.pathname === window.location.pathname &&
            destination.search === window.location.search &&
            destination.hash
        ) {
            return;
        }

        event.preventDefault();

        if (isNavigating) return;
        isNavigating = true;

        disappearButterfly();

        /* Start page fade-out */
        document.documentElement.classList.add("page-leaving");

        /* Navigate after the animation */
        window.setTimeout(() => {
            window.location.href = destination.href;
        }, 900);
    });

});