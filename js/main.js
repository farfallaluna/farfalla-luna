
/* ========================================
   farfalla_LUNA
   MAIN — SCROLL ANIMATION
   + ABOUT CINEMATIC MOTION
   + WORKS HORIZONTAL GALLERY
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ====================================
       01. SCROLL ANIMATION
       HOME / ABOUT 共通
    ==================================== */

    const scrollElements = document.querySelectorAll(
        "[data-scroll], [data-about-motion]"
    );

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {

        scrollElements.forEach((element) => {
            element.classList.add("is-visible");
        });

    } else if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(
            (entries) => {

                entries.forEach((entry) => {

                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                    } else {
                        entry.target.classList.remove("is-visible");
                    }

                });

            },
            {
                threshold: 0.1,
                rootMargin: "0px 0px -30px 0px"
            }
        );

        scrollElements.forEach((element) => {
            observer.observe(element);
        });

    } else {

        scrollElements.forEach((element) => {
            element.classList.add("is-visible");
        });

    }


    /* ====================================
       02. WORKS — HORIZONTAL GALLERY
    ==================================== */

    const gallery = document.querySelector(".works-horizontal");

    if (!gallery) return;

    // Shift + ホイール、横ホイールに対応
    gallery.addEventListener("wheel", (event) => {

        if (event.shiftKey && event.deltaY !== 0) {
            event.preventDefault();
            gallery.scrollLeft += event.deltaY;

        } else if (Math.abs(event.deltaX) > 0) {
            gallery.scrollLeft += event.deltaX;
        }

    }, { passive: false });


    // マウスのドラッグで横スクロール
    let isDragging = false;
    let startX = 0;
    let startScrollLeft = 0;
    let hasMoved = false;

    gallery.addEventListener("pointerdown", (event) => {

        if (event.pointerType !== "mouse" || event.button !== 0) return;

        isDragging = true;
        hasMoved = false;
        startX = event.clientX;
        startScrollLeft = gallery.scrollLeft;

        gallery.classList.add("is-dragging");

    });

    gallery.addEventListener("pointermove", (event) => {

        if (!isDragging) return;

        const distance = event.clientX - startX;

        if (Math.abs(distance) > 5) {
            hasMoved = true;
        }

        if (hasMoved) {
            gallery.scrollLeft = startScrollLeft - distance;
        }

    });

    function stopDragging() {
        isDragging = false;
        gallery.classList.remove("is-dragging");
    }

    gallery.addEventListener("pointerup", stopDragging);
    gallery.addEventListener("pointercancel", stopDragging);
    gallery.addEventListener("pointerleave", stopDragging);

    // ドラッグ直後にリンクが誤作動するのを防止
    gallery.addEventListener("click", (event) => {

        if (hasMoved) {
            event.preventDefault();
            event.stopPropagation();
            hasMoved = false;
        }

    }, true);

});