
(() => {
    const root = document.documentElement;
    const buttons = document.querySelectorAll("[data-theme-toggle]");

    function getSavedTheme() {
        try {
            return localStorage.getItem("vcd_theme");
        } catch {
            return null;
        }
    }

    function saveTheme(theme) {
        try {
            localStorage.setItem("vcd_theme", theme);
        } catch {
            // The theme still works for the current page.
        }
    }

    function applyTheme(theme) {
        const selectedTheme = theme === "dark" ? "dark" : "light";

        root.setAttribute("data-theme", selectedTheme);

        buttons.forEach((button) => {
            const icon = button.querySelector("[data-theme-icon]");
            const label = button.querySelector("[data-theme-label]");

            const darkMode = selectedTheme === "dark";

            if (icon) icon.textContent = darkMode ? "☀️" : "🌙";
            if (label) label.textContent = darkMode ? "Light mode" : "Dark mode";

            button.setAttribute(
                "aria-label",
                darkMode ? "Switch to light theme" : "Switch to dark theme"
            );

            button.setAttribute("aria-pressed", String(darkMode));
        });
    }

    applyTheme(getSavedTheme() || "light");

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            const nextTheme =
                root.getAttribute("data-theme") === "dark" ? "light" : "dark";

            applyTheme(nextTheme);
            saveTheme(nextTheme);
        });
    });
})();
