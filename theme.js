
(function () {
    const saved = localStorage.getItem('theme');
    const theme = (saved === 'light' || saved === 'dark') ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);

    // Teksta lielums: 0 = parasts, 1 = liels, 2 = ļoti liels
    const size = localStorage.getItem('textSize');
    document.documentElement.setAttribute('data-textsize', ['0','1','2'].includes(size) ? size : '0');
})();

// Teksta palielināšana senioriem (Kurniawan & Zaphiris, 2005)
function setTextSize(level) {
    level = Math.max(0, Math.min(2, level));
    document.documentElement.setAttribute('data-textsize', String(level));
    localStorage.setItem('textSize', String(level));
    document.querySelectorAll('.text-size-minus').forEach(b => b.disabled = (level === 0));
    document.querySelectorAll('.text-size-plus').forEach(b => b.disabled = (level === 2));
}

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
    const lvl = +(document.documentElement.getAttribute('data-textsize') || 0);
    setTextSize(lvl);
    document.querySelectorAll('.text-size-minus').forEach(b =>
        b.addEventListener('click', () => setTextSize(+document.documentElement.getAttribute('data-textsize') - 1)));
    document.querySelectorAll('.text-size-plus').forEach(b =>
        b.addEventListener('click', () => setTextSize(+document.documentElement.getAttribute('data-textsize') + 1)));

    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    document.querySelectorAll('.theme-toggle-input').forEach(el => {
        el.checked = (current === 'light');
        el.addEventListener('change', () => {
            setTheme(el.checked ? 'light' : 'dark');
        });
    });
});
