document.addEventListener("DOMContentLoaded", function () {
    const storageKey = "havenlyne-theme";
    const root = document.documentElement;
    const toggle = document.querySelector("[data-theme-toggle]");

    function applyTheme(theme) {
        root.setAttribute("data-theme", theme);
        if (toggle) {
            toggle.setAttribute("aria-pressed", String(theme === "dark"));
            toggle.title = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
            toggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
        }
    }

    const savedTheme = localStorage.getItem(storageKey);
    const preferredTheme = savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    applyTheme(preferredTheme);

    if (toggle) {
        toggle.addEventListener("click", function () {
            const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
            localStorage.setItem(storageKey, nextTheme);
            applyTheme(nextTheme);
        });
    }
});
