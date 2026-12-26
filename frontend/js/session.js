(async function () {

    const routes = {
        CITIZEN: "citizen-dashboard.html",
        ADMIN: "admin-dashboard.html",
        DEPARTMENT: "department-dashboard.html"
    };

    const page = location.pathname.split("/").pop();

    try {
        const response = await CivicFixAPI.me();
        const user = response.data;

        const destination = routes[user.role];

        if (!destination) {
            throw new Error("Invalid account role.");
        }

        if (page !== destination) {
            location.replace(destination);
            return;
        }

        window.CivicFixUser = user;

    } catch (error) {
        if (error.status === 401 || error.status === 403) {
            location.replace("login.html");
        } else {
            alert("Unable to verify your session. Please try again.");
            location.replace("login.html");
        }
    }

})();

// Intercept the existing demonstration logout handler.

document.addEventListener("click", async function (event) {

    if (!event.target.closest("#logoutBtn")) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    if (!confirm("Are you sure you want to sign out?")) return;

    try {
        await CivicFixAPI.logout();
        location.replace("login.html");
    } catch (error) {
        alert(error.message);
    }

}, true);