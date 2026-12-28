
const API_URL = "http://localhost:5000/api";

const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (loginButton.disabled) {
        return;
    }

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";
    loginMessage.textContent = "";

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Login failed. Please try again.");
        }

        if (!data.token) {
            throw new Error("The server did not return an authentication token.");
        }

        localStorage.setItem("vcd_token", data.token);
        localStorage.setItem("vcd_user", JSON.stringify(data.user));

        loginMessage.textContent = "Login successful. Opening dashboard...";

        window.location.replace("index.html");
    } catch (error) {
        loginMessage.textContent =
            error instanceof TypeError
                ? "Unable to connect to the server. Check that the backend is running."
                : error.message || "Something went wrong. Please try again.";

        loginButton.disabled = false;
        loginButton.textContent = "Log In";
    }
});
