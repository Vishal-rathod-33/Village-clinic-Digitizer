const API_URL = "http://localhost:5000/api";

const emailForm = document.getElementById("emailForm");
const otpForm = document.getElementById("otpForm");
const resetForm = document.getElementById("resetForm");

const emailInput = document.getElementById("email");
const otpInput = document.getElementById("otp");
const newPasswordInput = document.getElementById("newPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");

const recoveryTitle = document.getElementById("recoveryTitle");
const recoverySubtitle = document.getElementById("recoverySubtitle");
const recoveryMessage = document.getElementById("recoveryMessage");

const sendOtpButton = document.getElementById("sendOtpButton");
const verifyOtpButton = document.getElementById("verifyOtpButton");
const resetPasswordButton = document.getElementById("resetPasswordButton");
const backToEmailButton = document.getElementById("backToEmailButton");

let registeredEmail = "";
let resetToken = "";

function showMessage(message, type = "error") {
    recoveryMessage.textContent = message;
    recoveryMessage.className = `recovery-message ${type}`;
}

function clearMessage() {
    recoveryMessage.textContent = "";
    recoveryMessage.className = "recovery-message";
}

function showStep(step) {
    emailForm.classList.toggle("hidden", step !== "email");
    otpForm.classList.toggle("hidden", step !== "otp");
    resetForm.classList.toggle("hidden", step !== "reset");

    const titles = {
        email: {
            title: "Forgot Password?",
            subtitle:
                "Enter your registered email address to receive a verification code."
        },
        otp: {
            title: "Verify Your Email",
            subtitle:
                "Enter the six-digit OTP sent to your registered email."
        },
        reset: {
            title: "Create New Password",
            subtitle:
                "Choose a new password with at least eight characters."
        }
    };

    recoveryTitle.textContent = titles[step].title;
    recoverySubtitle.textContent = titles[step].subtitle;

    clearMessage();
}

async function postJson(endpoint, body) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message || "The request failed. Please try again."
        );
    }

    return data;
}

function setLoading(button, loading, normalText, loadingText) {
    button.disabled = loading;
    button.textContent = loading ? loadingText : normalText;
}

// STEP 1: Request an OTP
emailForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (sendOtpButton.disabled) return;

    registeredEmail = emailInput.value.trim().toLowerCase();

    setLoading(sendOtpButton, true, "Send OTP", "Sending OTP...");
    clearMessage();

    try {
        const data = await postJson("/auth/forgot-password", {
            email: registeredEmail
        });

        showStep("otp");
        otpInput.value = "";
        otpInput.focus();

        showMessage(
            data.message ||
                "If the email is registered, a verification code has been sent.",
            "success"
        );
    } catch (error) {
        showMessage(
            error instanceof TypeError
                ? "Cannot connect to the server. Check that the backend is running."
                : error.message
        );
    } finally {
        setLoading(sendOtpButton, false, "Send OTP", "Sending OTP...");
    }
});

// STEP 2: Verify the OTP
otpForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (verifyOtpButton.disabled) return;

    const otp = otpInput.value.trim();

    if (!/^\d{6}$/.test(otp)) {
        showMessage("Please enter a valid six-digit OTP.");
        return;
    }

    setLoading(
        verifyOtpButton,
        true,
        "Verify OTP",
        "Verifying..."
    );
    clearMessage();

    try {
        const data = await postJson("/auth/verify-reset-otp", {
            email: registeredEmail,
            otp
        });

        if (!data.resetToken) {
            throw new Error(
                "OTP verified, but the server did not return a reset token."
            );
        }

        // Keep the short-lived token in memory only.
        resetToken = data.resetToken;

        showStep("reset");
        newPasswordInput.focus();
    } catch (error) {
        showMessage(
            error instanceof TypeError
                ? "Cannot connect to the server. Check that the backend is running."
                : error.message
        );
    } finally {
        setLoading(
            verifyOtpButton,
            false,
            "Verify OTP",
            "Verifying..."
        );
    }
});

// Return to the email step
backToEmailButton.addEventListener("click", function () {
    registeredEmail = "";
    resetToken = "";
    otpInput.value = "";
    showStep("email");
    emailInput.focus();
});

// STEP 3: Reset the password
resetForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (resetPasswordButton.disabled) return;

    const password = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (password.length < 8) {
        showMessage("Your password must contain at least 8 characters.");
        return;
    }

    if (password !== confirmPassword) {
        showMessage("The passwords do not match.");
        confirmPasswordInput.focus();
        return;
    }

    if (!resetToken) {
        showMessage("Your reset session is missing. Please request a new OTP.");
        showStep("email");
        return;
    }

    setLoading(
        resetPasswordButton,
        true,
        "Reset Password",
        "Resetting Password..."
    );
    clearMessage();

    try {
        const data = await postJson("/auth/reset-password", {
            resetToken,
            password
        });

        // Remove the token from memory after success.
        resetToken = "";
        registeredEmail = "";
        resetForm.reset();

        showMessage(
            data.message ||
                "Password reset successfully. Redirecting to login...",
            "success"
        );

        resetPasswordButton.disabled = true;

        window.setTimeout(() => {
            window.location.replace("login.html");
        }, 1500);
    } catch (error) {
        showMessage(
            error instanceof TypeError
                ? "Cannot connect to the server. Check that the backend is running."
                : error.message
        );
    } finally {
        if (resetToken) {
            setLoading(
                resetPasswordButton,
                false,
                "Reset Password",
                "Resetting Password..."
            );
        }
    }
});