
document.addEventListener("DOMContentLoaded", function () {

    const resetForm =
        document.getElementById("resetForm");

    const newPassword =
        document.getElementById("newPassword");

    const confirmPassword =
        document.getElementById("confirmPassword");

    const resetPasswordBtn =
        document.getElementById("resetPasswordBtn");

    const strengthText =
        document.getElementById("strengthText");

    const strengthBars =
        document.querySelectorAll(".strength-meter span");

    const matchMessage =
        document.getElementById("matchMessage");

    const resetSection =
        document.getElementById("resetSection");

    const resetSuccessSection =
        document.getElementById("resetSuccessSection");

    const successHeading =
        document.getElementById("successHeading");

    // Use a URL fragment so reset credentials are not sent in the page request.
    const token = new URLSearchParams(location.hash.slice(1)).get("token");
    history.replaceState(null,"",location.pathname);
    const resetMessage = document.createElement("p");
    resetMessage.setAttribute("role","status");
    resetForm.prepend(resetMessage);
    if (!token) resetMessage.textContent = "Open the reset link sent to your email.";

    /* =========================================
       PASSWORD REQUIREMENTS
    ========================================= */

    function getPasswordRules(password) {

        return {

            length:
                password.length >= 8 &&
                new TextEncoder().encode(password).length <= 72,

            letters:
                /[A-Z]/.test(password) &&
                /[a-z]/.test(password),

            number:
                /[0-9]/.test(password),

            special:
                /[^A-Za-z0-9\s]/.test(password)

        };

    }

    /* =========================================
       UPDATE REQUIREMENTS
    ========================================= */

    function updateRequirements(rules) {

        document.getElementById("lengthRule")
            .classList.toggle("met", rules.length);

        document.getElementById("letterRule")
            .classList.toggle("met", rules.letters);

        document.getElementById("numberRule")
            .classList.toggle("met", rules.number);

        document.getElementById("specialRule")
            .classList.toggle("met", rules.special);

    }

    /* =========================================
       PASSWORD STRENGTH INDICATOR
    ========================================= */

    function updateStrength(password, rules) {

        const score =
            Object.values(rules).filter(Boolean).length;

        strengthBars.forEach(function (bar) {

            bar.className = "";

        });

        if (password.length === 0) {

            strengthText.textContent = "Password strength";

            return;

        }

        let level;
        let message;

        if (score <= 1) {

            level = "weak";
            message = "Weak";

        } else if (score === 2) {

            level = "fair";
            message = "Fair";

        } else if (score === 3) {

            level = "good";
            message = "Good";

        } else {

            level = "strong";
            message = "Strong";

        }

        strengthBars.forEach(function (bar, index) {

            if (index < Math.max(1, score)) {

                bar.classList.add(level);

            }

        });

        strengthText.textContent =
            "Password strength: " + message;

    }

    /* =========================================
       PASSWORD MATCHING
    ========================================= */

    function checkPasswordMatch() {

        const password = newPassword.value;

        const confirmation = confirmPassword.value;

        matchMessage.className = "match-message";

        if (confirmation.length === 0) {

            matchMessage.hidden = true;

            confirmPassword.removeAttribute("aria-invalid");

            return false;

        }

        matchMessage.hidden = false;

        if (password === confirmation) {

            matchMessage.textContent = "Passwords match.";

            matchMessage.classList.add("valid");

            confirmPassword.removeAttribute("aria-invalid");

            return true;

        }

        matchMessage.textContent = "Passwords do not match.";

        matchMessage.classList.add("invalid");

        confirmPassword.setAttribute("aria-invalid", "true");

        return false;

    }

    /* =========================================
       FORM VALIDATION
    ========================================= */

    let sending = false;
    function validateForm() {

        const password = newPassword.value;

        const rules = getPasswordRules(password);

        updateRequirements(rules);

        updateStrength(password, rules);

        const allRulesMet =
            Object.values(rules).every(Boolean);

        const passwordsMatch = checkPasswordMatch();

        const isValid =
            allRulesMet && passwordsMatch;

        resetPasswordBtn.disabled = sending || !isValid || !token;

        return isValid;

    }

    newPassword.addEventListener("input", validateForm);

    confirmPassword.addEventListener("input", validateForm);

    /* =========================================
       SHOW / HIDE PASSWORD
    ========================================= */

    document.querySelectorAll(".password-toggle")
        .forEach(function (button) {

            button.addEventListener("click", function () {

                const targetId = button.dataset.target;

                const input =
                    document.getElementById(targetId);

                const isHidden = input.type === "password";

                input.type = isHidden ? "text" : "password";

                button.textContent =
                    isHidden ? "Hide" : "Show";

                const fieldName =
                    targetId === "newPassword"
                    ? "new password"
                    : "confirmation password";

                button.setAttribute(
                    "aria-label",
                    (isHidden ? "Hide " : "Show ") + fieldName
                );

            });

        });

    /* =========================================
       RESET PASSWORD REQUEST
    ========================================= */

    resetForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (sending || !validateForm()) {

            return;

        }

        if (!token) {
            resetMessage.textContent = "A valid emailed password reset link is required.";
            return;
        }
        if (resetPasswordBtn.disabled) return;
        sending = true;
        resetPasswordBtn.disabled = true;
        try {
            await CivicFixAPI.post("/auth/reset-password",{token,password:newPassword.value});
        } catch (error) {
            resetMessage.textContent = error.message;
            sending = false;
            validateForm();
            return;
        }
        sending = false;
        resetForm.reset();

        document.querySelectorAll(".password-toggle")
            .forEach(function (button) {

                const input =
                    document.getElementById(button.dataset.target);

                input.type = "password";

                button.textContent = "Show";

                button.setAttribute(
                    "aria-label",
                    button.dataset.target === "newPassword"
                    ? "Show new password"
                    : "Show confirmation password"
                );

            });

        validateForm();

        resetSection.hidden = true;

        resetSuccessSection.hidden = false;

        successHeading.focus();

    });

    /* INITIALIZATION */

    validateForm();

});
