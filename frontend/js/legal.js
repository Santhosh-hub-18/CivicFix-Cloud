document.addEventListener("DOMContentLoaded", () => {

    // Initialize Lucide icons

    if (window.lucide) {
        window.lucide.createIcons();
    }

    // Select page elements

    const sections = document.querySelectorAll(
        ".legal-content section[id]"
    );

    const sidebarLinks = document.querySelectorAll(
        '.legal-sidebar nav a[href^="#"]'
    );

    const progressBar = document.getElementById(
        "readingProgressBar"
    );

    const progressPercentage = document.getElementById(
        "readingPercentage"
    );

    const progressContainer = document.getElementById(
        "readingProgress"
    );

    const backToTop = document.getElementById("backToTop");

    const header = document.querySelector(".legal-header");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );


    // =========================================
    // READING PROGRESS
    // =========================================

    function updateReadingProgress() {

        const scrollTop = window.scrollY;

        const scrollableHeight =
            document.documentElement.scrollHeight -
            window.innerHeight;

        const progress = scrollableHeight > 0
            ? Math.round((scrollTop / scrollableHeight) * 100)
            : 100;

        const percentage = Math.min(
            100,
            Math.max(0, progress)
        );

        if (progressBar) {
            progressBar.style.width = `${percentage}%`;
        }

        if (progressPercentage) {
            progressPercentage.textContent = `${percentage}%`;
        }

        if (progressContainer) {
            progressContainer.setAttribute(
                "aria-valuenow",
                percentage
            );
        }

    }


    // =========================================
    // ACTIVE SIDEBAR SECTION
    // =========================================

    function setActiveSection(sectionId) {

        sidebarLinks.forEach(link => {

            const isActive =
                link.getAttribute("href") === `#${sectionId}`;

            link.classList.toggle("active", isActive);

            if (isActive) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }

        });

    }


    function updateActiveSection() {

        if (!sections.length) return;

        const headerHeight = header
            ? header.offsetHeight
            : 76;

        const activationPoint = headerHeight + 70;

        let currentSection = sections[0].id;

        sections.forEach(section => {

            if (
                section.getBoundingClientRect().top
                <= activationPoint
            ) {
                currentSection = section.id;
            }

        });

        const reachedBottom =
            window.scrollY + window.innerHeight >=
            document.documentElement.scrollHeight - 5;

        if (reachedBottom) {
            currentSection = sections[sections.length - 1].id;
        }

        setActiveSection(currentSection);

    }


    // =========================================
    // SMOOTH SECTION NAVIGATION
    // =========================================

    sidebarLinks.forEach(link => {

        link.addEventListener("click", event => {

            const sectionId = link
                .getAttribute("href")
                .substring(1);

            const targetSection =
                document.getElementById(sectionId);

            if (!targetSection) return;

            event.preventDefault();

            targetSection.scrollIntoView({
                behavior: reducedMotion.matches
                    ? "instant"
                    : "smooth",
                block: "start"
            });

            setActiveSection(sectionId);

            if (window.location.hash !== `#${sectionId}`) {

                history.pushState(
                    null,
                    "",
                    `#${sectionId}`
                );

            }

        });

    });


    // =========================================
    // BACK TO TOP BUTTON
    // =========================================

    function updateBackToTop() {

        if (!backToTop) return;

        backToTop.hidden = window.scrollY < 350;

    }


    if (backToTop) {

        backToTop.addEventListener("click", () => {

            window.scrollTo({
                top: 0,
                behavior: reducedMotion.matches
                    ? "instant"
                    : "smooth"
            });

            if (window.location.hash) {

                history.replaceState(
                    null,
                    "",
                    window.location.pathname +
                    window.location.search
                );

            }

        });

    }


    // =========================================
    // SCROLL EVENT OPTIMIZATION
    // =========================================

    let ticking = false;

    function updatePage() {

        updateReadingProgress();
        updateActiveSection();
        updateBackToTop();

        ticking = false;

    }


    function requestPageUpdate() {

        if (!ticking) {

            window.requestAnimationFrame(updatePage);

            ticking = true;

        }

    }


    window.addEventListener(
        "scroll",
        requestPageUpdate,
        { passive: true }
    );

    window.addEventListener(
        "resize",
        requestPageUpdate
    );

    window.addEventListener(
        "load",
        requestPageUpdate
    );


    // =========================================
    // INITIAL PAGE STATE
    // =========================================

    updatePage();

});
