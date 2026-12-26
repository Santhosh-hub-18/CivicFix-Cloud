
document.addEventListener("DOMContentLoaded", function () {

    const recoveryForm =
        document.getElementById("recoveryForm");

    const emailInput =
        document.getElementById("recoveryEmail");

    const emailError =
        document.getElementById("emailError");

    const sendResetBtn =
        document.getElementById("sendResetBtn");

    const requestSection =
        document.getElementById("requestSection");

    const confirmationSection =
        document.getElementById("confirmationSection");

    const confirmationHeading =
        document.getElementById("confirmationHeading");

    const tryAgainBtn =
        document.getElementById("tryAgainBtn");

    /* =========================================
       EMAIL VALIDATION
    ========================================= */

    function isValidEmail(email) {

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        return email.length <= 254 &&
               emailPattern.test(email) &&
               emailInput.validity.valid;
    }

    function showError(message) {

        emailError.textContent = message;

        emailError.hidden = false;

        emailInput.setAttribute("aria-invalid", "true");
    }

    function clearError() {

        emailError.textContent = "";

        emailError.hidden = true;

        emailInput.removeAttribute("aria-invalid");
    }

    let sending = false;
    function updateButton() {

        const email = emailInput.value.trim();

        sendResetBtn.disabled = sending || !isValidEmail(email);
    }

    /* =========================================
       LIVE VALIDATION
    ========================================= */

    emailInput.addEventListener("input", function () {

        clearError();

        updateButton();

    });

    emailInput.addEventListener("blur", function () {

        const email = emailInput.value.trim();

        if (email && !isValidEmail(email)) {

            showError("Please enter a valid email address.");

        }

    });

    /* =========================================
       PASSWORD RESET REQUEST
    ========================================= */

    recoveryForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = emailInput.value.trim();

        if (!email) {

            showError("Please enter your email address.");

            emailInput.focus();

            return;
        }

        if (!isValidEmail(email)) {

            showError("Please enter a valid email address.");

            emailInput.focus();

            return;
        }

        clearError();

        if (sending) return;
        sending = true;
        sendResetBtn.disabled = true;
        try {
            await CivicFixAPI.post("/auth/forgot-password", {email});
        } catch (error) {
            showError(error.status === 503
                ? "Password recovery email is not configured or temporarily unavailable."
                : error.message);
            sending = false;
            updateButton();
            return;
        }
        sending = false;
        requestSection.hidden = true;

        confirmationSection.hidden = false;

        confirmationHeading.focus();

    });

    /* =========================================
       TRY ANOTHER EMAIL
    ========================================= */

    tryAgainBtn.addEventListener("click", function () {

        recoveryForm.reset();

        clearError();

        confirmationSection.hidden = true;

        requestSection.hidden = false;

        updateButton();

        emailInput.focus();

    });

    /* INITIALIZATION */

    updateButton();

});
