// ═══════════════════════════════════════════════════════════════
// theme.js — gaišā/tumšā režīma pārslēgs
// Pievienot <head> PIRMS CSS <link> tagiem, lai izvairītos no
// "zibšņa" (flash) nepareizajā tēmā ielādes laikā.
// ═══════════════════════════════════════════════════════════════

(function () {
    const saved = localStorage.getItem('theme');
    const theme = (saved === 'light' || saved === 'dark') ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
})();

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);

    document.querySelectorAll('.theme-toggle-input').forEach(el => {
        el.checked = (theme === 'light');
    });
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    setTheme(current === 'light' ? 'dark' : 'light');
}

document.addEventListener('DOMContentLoaded', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    document.querySelectorAll('.theme-toggle-input').forEach(el => {
        el.checked = (current === 'light');
        el.addEventListener('change', () => {
            setTheme(el.checked ? 'light' : 'dark');
        });
    });
});
