(function () {

    async function updateNavigation() {

        try {

            const response = await fetch("/api/auth/me", {
                credentials: "same-origin",
                cache: "no-store"
            });

            if (!response.ok) return;

            const result = await response.json();

            if (!result.success || !result.data) return;

            const routes = {
                CITIZEN: "/pages/citizen-dashboard.html",
                ADMIN: "/pages/admin-dashboard.html",
                DEPARTMENT: "/pages/department-dashboard.html"
            };

            const destination = routes[result.data.role];

            if (!destination) return;

            document.querySelectorAll("a[href]").forEach(link => {

                const url = new URL(link.href, location.href);

                if (
                    url.origin === location.origin &&
                    url.pathname === "/pages/login.html" &&
                    /^sign\s*in$/i.test(link.textContent.trim())
                ) {
                    link.textContent = "My dashboard";
                    link.href = destination;
                }

            });

            console.log("Navigation synchronized");

        } catch (error) {

            console.error("Navigation check failed:", error);

        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", updateNavigation
        );
    } else {
        updateNavigation();
    }

    window.addEventListener("pageshow", updateNavigation);

})();