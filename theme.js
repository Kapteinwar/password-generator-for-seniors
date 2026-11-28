// Tēma un teksta lielums tiek iestatīti pirms lapas zīmēšanas, lai tā nemirgo
const root = document.documentElement;
root.dataset.theme    = localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
root.dataset.textsize = ['0', '1', '2'].includes(localStorage.getItem('textSize')) ? localStorage.getItem('textSize') : '0';

// Teksta lielums 0, 1 vai 2 (Kurniawan & Zaphiris, 2005)
function setTextSize(level) {
    level = Math.max(0, Math.min(2, level));
    root.dataset.textsize = level;
    localStorage.setItem('textSize', level);
    document.querySelectorAll('.text-size-minus').forEach(b => b.disabled = level === 0);
    document.querySelectorAll('.text-size-plus').forEach(b => b.disabled = level === 2);
}

function setTheme(theme) {
    root.dataset.theme = theme;
    localStorage.setItem('theme', theme);
}

document.addEventListener('DOMContentLoaded', () => {
    setTextSize(+root.dataset.textsize);
    document.querySelectorAll('.text-size-minus').forEach(b => b.addEventListener('click', () => setTextSize(+root.dataset.textsize - 1)));
    document.querySelectorAll('.text-size-plus').forEach(b => b.addEventListener('click', () => setTextSize(+root.dataset.textsize + 1)));

    document.querySelectorAll('.theme-toggle-input').forEach(el => {
        el.checked = root.dataset.theme === 'light';
        el.addEventListener('change', () => setTheme(el.checked ? 'light' : 'dark'));
    });
});
