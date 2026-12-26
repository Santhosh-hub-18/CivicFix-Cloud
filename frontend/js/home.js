
document.addEventListener("DOMContentLoaded", function () {

    const scrollButton = document.getElementById("homeScrollBtn");

    const targetSection = document.querySelector(".home-categories");

    if (!scrollButton || !targetSection) {
        return;
    }

    /* CONTROL ARROW VISIBILITY */

    function updateScrollArrow() {

        const sectionPosition =
            targetSection.getBoundingClientRect();

        scrollButton.hidden = sectionPosition.top <= 100;

    }

    /* SCROLL TO ISSUE CATEGORIES */

    scrollButton.addEventListener("click", function () {

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        targetSection.scrollIntoView({

            behavior: reducedMotion ? "instant" : "smooth",

            block: "start"

        });

    });

    /* MONITOR SCROLLING */

    window.addEventListener(
        "scroll",
        updateScrollArrow,
        { passive: true }
    );

    window.addEventListener(
        "resize",
        updateScrollArrow
    );

    /* INITIALIZE */

    updateScrollArrow();

});
