
const loginForm = document.getElementById("login-form");

const email = document.getElementById("email");

const password = document.getElementById("password");

const togglePassword =
    document.getElementById("toggle-password");

const signInButton =
    document.querySelector(".sign-in-btn");


/* =========================================
   SHOW / HIDE PASSWORD
========================================= */

togglePassword.addEventListener("click", function () {

    if (password.type === "password") {

        password.type = "text";

        togglePassword.textContent = "Hide";

        togglePassword.setAttribute(
            "aria-label", "Hide password"
        );

    } else {

        password.type = "password";

        togglePassword.textContent = "Show";

        togglePassword.setAttribute(
            "aria-label", "Show password"
        );

    }

});


/* =========================================
   LOGIN FORM VALIDATION
========================================= */

function validateLoginForm() {

    const validEmail =
        email.value.trim() !== "" &&
        email.validity.valid;

    const validPassword =
        password.value.length > 0;

    signInButton.disabled =
        !(validEmail && validPassword);

}


/* =========================================
   REAL-TIME VALIDATION
========================================= */

email.addEventListener("input", validateLoginForm);

password.addEventListener("input", validateLoginForm);

email.addEventListener("change", validateLoginForm);

password.addEventListener("change", validateLoginForm);

window.addEventListener("pageshow", validateLoginForm);

window.addEventListener("focus", validateLoginForm);


/* =========================================
   LOGIN FORM SUBMISSION
========================================= */

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    validateLoginForm();

    if (signInButton.disabled) {
        return;
    }

    if (!loginForm.reportValidity()) {
        return;
    }

        if (loginForm.dataset.busy === "true") return;

    loginForm.dataset.busy = "true";
    signInButton.disabled = true;

    try {
        const response = await CivicFixAPI.login(
            email.value.trim(),
            password.value
        );

        const routes = {
            CITIZEN: "citizen-dashboard.html",
            ADMIN: "admin-dashboard.html",
            DEPARTMENT: "department-dashboard.html"
        };

        const destination = routes[response.data.role];

        if (!destination) {
            throw new Error("Unrecognized account role.");
        }

        window.location.replace(destination);

    } catch (error) {
        alert(error.message);
    } finally {
        loginForm.dataset.busy = "false";
        validateLoginForm();
    }

});


/* =========================================
   INITIAL VALIDATION
========================================= */

validateLoginForm();
