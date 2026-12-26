const registerForm = document.getElementById("registerForm");

const fullName = document.getElementById("fullName");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");
const formMessage = document.getElementById("formMessage");

const toggleButtons = document.querySelectorAll(".toggle-password");

// Show validation message

function showMessage(message, type) {

    formMessage.textContent = message;

    formMessage.classList.remove("success", "error");

    formMessage.classList.add(type);

}

// Clear validation message

function clearMessage() {

    formMessage.textContent = "";

    formMessage.classList.remove("success", "error");

}

// Show and hide passwords

toggleButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        const targetId = button.dataset.target;
        const input = document.getElementById(targetId);

        const isHidden = input.type === "password";

        input.type = isHidden ? "text" : "password";

        button.textContent = isHidden ? "Hide" : "Show";

        button.setAttribute(
            "aria-label",
            (isHidden ? "Hide " : "Show ") +
            (targetId === "password"
                ? "password"
                : "confirmation password")
        );

    });

});

// Clear validation message when editing

registerForm.addEventListener("input", function () {

    clearMessage();

});

// Registration form validation

registerForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    clearMessage();

    if (fullName.value.trim() === "") {

        showMessage("Please enter your full name.", "error");

        fullName.focus();
        return;

    }

    if (password.value.length < 8) {

        showMessage(
            "Password must contain at least 8 characters.",
            "error"
        );

        password.focus();
        return;

    }

    if (password.value !== confirmPassword.value) {

        showMessage("Passwords do not match.", "error");

        confirmPassword.focus();
        return;

    }

        if (!registerForm.reportValidity()) return;

    if (registerForm.dataset.busy === "true") return;

    registerForm.dataset.busy = "true";

    const submitButton =
        registerForm.querySelector('[type="submit"]');

    submitButton.disabled = true;

    try {
        await CivicFixAPI.register({
            fullName: fullName.value.trim(),
            email: document.getElementById("email").value.trim(),
            phone: document.getElementById("mobile").value.trim(),
            password: password.value
        });

        showMessage(
            "Account created successfully. Redirecting to sign in...",
            "success"
        );

        setTimeout(() => {
            window.location.replace("login.html");
        }, 1200);

    } catch (error) {
        showMessage(error.message, "error");
        registerForm.dataset.busy = "false";
        submitButton.disabled = false;
    }

});