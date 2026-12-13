const $ = id => document.getElementById(id);

const passwordEl   = $('password');
const userInput    = $('userInput');
const lengthEl     = $('length');
const statsPanel   = $('statsPanel');
const copyBtn      = $('copybtn');
const clearBtn     = $('clearbtn');
const bar          = $('bar');

// Krāsas no CSS, lai teksts salasāms abos režīmos
const RED = 'var(--red-text)', ORANGE = 'var(--orange-text)', GREEN = 'var(--green-text)';

// Kā parole iegūta (random, phrase, improved vai checked)
let lastGenMode = 'random';

// Ja true, frāzes stiprumu rēķina pēc vārdu skaita
const USE_WORD_ENTROPY = false;

function secureRandom(max) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % max;
}

function fisherYatesShuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = secureRandom(i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

const OPT_DEFAULTS = {
    useUpper: true, useLower: true, useNumbers: true, useSymbols: true,
    noAmbiguous: false, autoCheck: true, showStats: true, forceSimple: false, expertMode: false
};

function getOpts() {
    const opts = {};
    for (const [id, def] of Object.entries(OPT_DEFAULTS)) opts[id] = $(id)?.checked ?? def;
    return opts;
}

// Paroles ģenerēšana
const CHARS = {
    useUpper:   'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    useLower:   'abcdefghijklmnopqrstuvwxyz',
    useNumbers: '0123456789',
    useSymbols: '!@#$%^&*_+-='
};

const AMBIGUOUS_CHARS = '1lI0O';

function generatePassword() {
    const opts   = getOpts();
    const length = +lengthEl.value;
    const filt   = s => opts.noAmbiguous ? [...s].filter(c => !AMBIGUOUS_CHARS.includes(c)).join('') : s;

    let pool = '', pwd = '';
    for (const [opt, chars] of Object.entries(CHARS)) {
        if (!opts[opt]) continue;
        const c = filt(chars);
        pool += c;
        pwd  += c[secureRandom(c.length)];
    }
    if (!pool) pool = filt(CHARS.useLower);

    while (pwd.length < length) pwd += pool[secureRandom(pool.length)];
    return fisherYatesShuffle([...pwd]).join('').substring(0, length);
}

// Teksta uzlabošana. Teksts paliek atpazīstams, klāt nāk viegli atcerami vārdi (NIST)
function improveUserPassword(text) {
    if (!text || !text.trim()) return null;
    const opts = getOpts();

    let base = cleanLatvian(text.trim().replace(/\s+/g, ''));
    if (opts.useUpper) base = base[0].toUpperCase() + base.slice(1);

    const parts = [base];
    const pool  = getWordPool(currentLang);
    while (phraseLength(parts, opts) < +lengthEl.value && parts.length < 5) {
        parts.push(capitalize(randomFrom(pool)));
    }
    return joinPhrase(parts, opts).phrase;
}

// Paroles attēlošana un analīze
function analyse(pwd) {
    const opts = getOpts();
    statsPanel.style.display = opts.showStats ? 'flex' : 'none';
    if (opts.showStats) updateStats(pwd);
    updateExpertPanel(pwd, opts.expertMode);
    renderMemoryBox(pwd);
    if (dictateOpen() && dict.pwd === pwd) renderDictate();
    return opts;
}

function showPassword(pwd) {
    closeDictate();
    userInput.style.display  = 'none';
    passwordEl.style.display = 'block';
    passwordEl.textContent   = pwd;
    clearBtn.style.display   = 'flex';
    if (analyse(pwd).autoCheck) checkHIBP(pwd);
}

function hidePassword() {
    passwordEl.style.display = 'none';
    userInput.style.display  = 'block';
    userInput.value = '';
    userInput.focus();
    closeDictate();
    for (const el of [statsPanel, clearBtn, $('expertPanel'), $('memoryBox')]) el.style.display = 'none';
}

function getCurrentPasswordText() {
    return passwordEl.style.display !== 'none' && passwordEl.textContent || null;
}

function refreshStrength() {
    const pwd = getCurrentPasswordText();
    if (pwd) analyse(pwd);
}

// Atcerēšanās palīgs un drukājamā kartīte (Ray et al., 2021)
function escapeHTML(str) {
    return str.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// Frāzes vārdi un beigu daļa palīgam un kartītei
function phraseHint(t, wrap, dot) {
    const { words, digits, endSym } = lastPhraseInfo;
    const end = digits + endSym;
    return `${t.memHintIntro} ${words.map(w => wrap(escapeHTML(w))).join(', ')}${dot}` +
        (end ? ` ${t.memHintEnd} ${wrap(escapeHTML(end))}` : '');
}

function renderMemoryBox(pwd) {
    const box = $('memoryBox'), text = $('memoryText');
    const t = getCurrentTranslations();

    if (lastGenMode === 'phrase' && lastPhraseInfo) {
        text.innerHTML = phraseHint(t, s => `<strong>${s}</strong>`, '.') +
            `<br><span class="memory-sub">${t.memHintSep}</span>`;
    } else {
        text.textContent = lastGenMode === 'improved' ? t.memHintImproved : t.memHintOther;
    }
    box.style.display = 'flex';
}

function printPasswordCard() {
    const pwd = getCurrentPasswordText();
    if (!pwd) return;
    const t = getCurrentTranslations();
    const today = new Date().toLocaleDateString(currentLang === 'en' ? 'en-GB' : 'lv-LV');
    const hint  = lastGenMode === 'phrase' && lastPhraseInfo ? `<p class="pc-hint">${phraseHint(t, s => s, '')}</p>` : '';

    $('printCard').innerHTML = `
        <h2>${t.printTitle}</h2>
        <p class="pc-label">${t.printWhere}</p>
        <div class="pc-line"></div>
        <p class="pc-label">${t.printPassword}</p>
        <div class="pc-password">${escapeHTML(pwd)}</div>
        ${hint}
        <p class="pc-label">${t.printDate} ${today}</p>
        <ul class="pc-tips"><li>${t.printTip1}</li><li>${t.printTip2}</li><li>${t.printTip3}</li></ul>`;
    window.print();
}

// Diktēšana pa burtiem senioriem bez printera. Balsi veido balss.js pašā pārlūkā
const dict = { pwd: '', i: 0, auto: false, timer: null, token: null, gap: +localStorage.getItem('dictGap') || 3000,
               voiceLang: null, status: '', progress: 0 };
const player = new Audio();
const sayText = c => describeChar(c, getCurrentTranslations()).say;

// Balss ielāde ar progresu. Pēc tam fonā sagatavo visas paroles zīmes, lai šķiršana būtu bez aiztures
function startVoice() {
    const lang = dict.voiceLang = currentLang;
    dict.status = 'loading';
    Balss.load(lang, p => { dict.progress = p; if (dictateOpen()) renderDictate(); })
        .then(async () => {
            dict.status = 'ready';
            renderDictate();
            for (const c of new Set(dict.pwd)) await Balss.clip(lang, sayText(c)).catch(() => {});
        })
        .catch(() => { dict.status = 'error'; renderDictate(); });
}

// Paskaidrojums ekrānā un ieraksta teksts (say), punkti dod pauzes
function describeChar(c, t) {
    const low = c.toLowerCase();
    if (low !== c.toUpperCase()) {
        const upper = c !== low;
        const word  = t.letterWords[low];
        return {
            label: (upper ? t.dictUpper : t.dictLower) + (word ? `, ${t.dictAs} ${word}` : ''),
            say:   `${upper ? t.dictSayUpper : t.dictSayLower}. ${t.letterNames[low] || c}.` + (word ? ` ${t.dictAs} ${word}.` : '')
        };
    }
    const label = /[0-9]/.test(c) ? t.dictDigit : t.symbolNames[c] || t.dictSymbol;
    return { label, say: /[0-9]/.test(c) ? `${label}. ${c}.` : label };
}

function speak(c, onEnd) {
    clearTimeout(dict.timer);
    const token = dict.token = {};
    player.pause();
    if (c == null) return;
    const next = delay => { if (dict.token === token && onEnd) dict.timer = setTimeout(onEnd, delay); };
    if (dict.status === 'error') return next(dict.gap + 1000);
    Balss.clip(currentLang, sayText(c)).then(url => {
        if (dict.token !== token) return;
        player.src = url;
        player.onended = () => next(dict.gap);
        return player.play();
    }).catch(() => next(dict.gap + 1000));
}

function stopAuto() {
    dict.auto = false;
    speak(null);
}

function renderDictate(note) {
    const t = getCurrentTranslations();
    const c = dict.pwd[dict.i];
    if (dict.voiceLang !== currentLang) startVoice();
    $('dictChar').textContent = c === ' ' ? '␣' : c;
    $('dictLabel').textContent = describeChar(c, t).label;
    $('dictCount').textContent = `${dict.i + 1} ${t.dictOf} ${dict.pwd.length}`;
    $('dictTiles').innerHTML = [...dict.pwd].map((ch, i) =>
        `<span class="dictate-tile${i < dict.i ? ' done' : i === dict.i ? ' current' : ''}">${escapeHTML(ch)}</span>`).join('');
    $('dictPrev').disabled = dict.i === 0;
    $('dictNext').disabled = dict.i === dict.pwd.length - 1;
    const midway = dict.i > 0 && dict.i < dict.pwd.length - 1;
    $('dictAuto').textContent = dict.auto ? t.dictStop : midway ? t.dictResume : t.dictAuto;
    document.querySelectorAll('.dict-speed-btn').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.gap === dict.gap)));
    $('dictNote').textContent = note ||
        (dict.status === 'loading' ? `${t.dictLoading} ${Math.round(dict.progress * 100)}%` : dict.status === 'error' ? t.dictVoiceError : '');
}

function goTo(i) {
    stopAuto();
    dict.i = Math.max(0, Math.min(dict.pwd.length - 1, i));
    renderDictate();
    speak(dict.pwd[dict.i]);
}

function autoStep() {
    speak(dict.pwd[dict.i], () => {
        if (!dict.auto) return;
        if (dict.i === dict.pwd.length - 1) {
            dict.auto = false;
            return renderDictate(getCurrentTranslations().dictDone);
        }
        dict.i++;
        renderDictate();
        autoStep();
    });
}

// Automātiska nolasīšana izvēlētajā tempā. Pēc apturēšanas turpina no tās pašas zīmes
function toggleAuto() {
    if (dict.auto) { stopAuto(); return renderDictate(); }
    if (dict.i === dict.pwd.length - 1) dict.i = 0;
    dict.auto = true;
    renderDictate();
    autoStep();
}

function setGap(gap) {
    dict.gap = gap;
    localStorage.setItem('dictGap', gap);
    renderDictate();
}

function openDictate() {
    const pwd = getCurrentPasswordText();
    if (!pwd) return;
    dict.pwd = pwd;
    if (dict.status === 'error') dict.voiceLang = null;
    $('dictateBox').style.display = 'flex';
    goTo(0);
    $('dictateBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeDictate() {
    stopAuto();
    $('dictateBox').style.display = 'none';
}

const dictateOpen = () => $('dictateBox').style.display !== 'none';

// Statistika. Rakstzīmju kopas lielums R un entropija E = L × log2(R)
const CHAR_TYPES = [
    { re: /[a-z]/g,         size: 26, key: 'charLower',   color: '#5865F2' },
    { re: /[A-Z]/g,         size: 26, key: 'charUpper',   color: GREEN },
    { re: /[0-9]/g,         size: 10, key: 'charNumbers', color: ORANGE },
    { re: /[^A-Za-z0-9]/g,  size: 32, key: 'charSymbols', color: RED },
];

function charCounts(pwd) {
    return CHAR_TYPES.map(c => (pwd.match(c.re) || []).length);
}

function poolSize(pwd) {
    return charCounts(pwd).reduce((R, n, i) => R + (n ? CHAR_TYPES[i].size : 0), 0);
}

function calcEntropy(R, length) {
    return R > 0 && length > 0 ? length * Math.log2(R) : 0;
}

// Stipruma robežas pēc entropijas bitiem
const STRENGTH = [
    { max: 40,       key: 'Weak',   color: RED,    pct: '20%'  },
    { max: 60,       key: 'Medium', color: ORANGE, pct: '50%'  },
    { max: 80,       key: 'Good',   color: GREEN,  pct: '75%'  },
    { max: Infinity, key: 'Strong', color: GREEN,  pct: '100%' },
];

const MEMORY = {
    phrase:   ['memEasy',    GREEN],
    improved: ['memMedium',  ORANGE],
    checked:  ['memUnknown', 'var(--text)'],
    random:   ['memHard',    RED],
};

function setText(id, text, color) {
    const el = $(id);
    el.textContent = text;
    if (color) el.style.color = color;
}

function setStrength(label, color, time, timeColor, explain, width) {
    $('statsIcon').style.color = color;
    setText('statsStrengthVal', label, color);
    setText('statsTimeVal', time, timeColor);
    setText('statsExplain', explain);
    bar.style.width = width;
    bar.style.backgroundColor = color;
}

function updateStats(pwd) {
    const t = getCurrentTranslations();
    const counts = charCounts(pwd);
    let entropy = calcEntropy(poolSize(pwd) || 26, pwd.length);

    if (USE_WORD_ENTROPY && lastGenMode === 'phrase' && typeof lastPhraseEntropy === 'number') {
        entropy = Math.min(entropy, lastPhraseEntropy);
    }

    // Uzlaušanas laiks pie 10 miljardiem minējumu sekundē
    const secs = Math.pow(2, entropy) / 1e10;
    const s = STRENGTH.find(x => entropy < x.max);
    setStrength(t['strength' + s.key], s.color, `⏱ ${formatTime(secs, t)}`,
        secs < 3600 ? RED : secs < 31536000 ? ORANGE : GREEN, t['explain' + s.key], s.pct);

    $('statsLen').textContent = `${pwd.length} ${t.charsUnit}`;
    const [memKey, memColor] = MEMORY[lastGenMode];
    setText('statsMemory', t[memKey], memColor);

    const filled = Math.min(5, Math.max(1, Math.round(entropy / 20)));
    const tone   = entropy < 40 ? 'weak' : entropy < 70 ? 'medium' : 'strong';
    $('randomScale').querySelectorAll('.randomness-dot').forEach((dot, i) => {
        dot.className = 'randomness-dot' + (i < filled ? ` filled ${tone}` : '');
    });

    $('charBreakdown').innerHTML = CHAR_TYPES.map((c, i) => counts[i] ? `<div class="char-pill">
            <span class="char-pill-dot" style="background:${c.color}"></span>
            <span>${t[c.key]}</span>
            <span class="char-pill-count">${counts[i]}</span>
        </div>` : '').join('');

    applyBreachOverride(pwd);
}

// Noplūdēs atrasta parole vienmēr ir vāja
let lastBreach = { pwd: null, count: 0 };

function applyBreachOverride(pwd) {
    if (lastBreach.pwd !== pwd || lastBreach.count <= 0) return;
    const t = getCurrentTranslations();
    setStrength(t.strengthWeak, RED, t.breachTime, RED, t.explainBreached, '10%');
}

const TIME_UNITS = [
    [60,         1,          'timeSec',  ''],
    [3600,       60,         'timeMin',  ''],
    [86400,      3600,       'timeHrs',  ''],
    [31536000,   86400,      'timeDays', ''],
    [3153600000, 31536000,   'timeYrs',  ' ✓'],
    [3.15e13,    3153600000, 'timeCent', ' ✓'],
    [3.15e16,    3.15e13,    'timeMil',  ' ✓'],
];

function formatTime(s, t) {
    if (s < 1) return `< 1 ${t.timeSec}`;
    const u = TIME_UNITS.find(([max]) => s < max);
    return u ? `~${Math.round(s / u[1])} ${t[u[2]]}${u[3]}` : t.timeTril;
}

async function sha1Hex(text) {
    const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('').toUpperCase();
}

// Eksperta panelis
async function updateExpertPanel(pwd, isEnabled) {
    const panel = $('expertPanel');
    panel.style.display = isEnabled ? 'flex' : 'none';
    if (!isEnabled) return;

    const t = getCurrentTranslations();
    const R = poolSize(pwd);
    const entropy = calcEntropy(R, pwd.length);
    const log10 = R > 0 && pwd.length > 0 ? pwd.length * Math.log10(R) : 0;
    const exp = Math.floor(log10);

    $('expEntropy').textContent = entropy.toFixed(2) + ' bitu';
    $('expPoolSize').textContent = `${R} ${t.expCharsUnit}`;
    $('expCombinations').textContent = log10 <= 0 ? '1' : `${Math.pow(10, log10 - exp).toFixed(3)}e+${exp}`;

    const speeds = [['expSpeedOnline', 10], ['expSpeedOffline', 1e10], ['expSpeedCluster', 1e12]];
    $('expSpeedList').innerHTML = speeds.map(([key, rate]) => {
        const l = log10 - Math.log10(rate);
        const seconds = l < 250 ? Math.pow(10, l) : Infinity;
        return `<div class="expert-speed-row"><span class="expert-speed-label">${t[key]}</span><span class="expert-speed-val">${formatTime(seconds, t)}</span></div>`;
    }).join('');

    try {
        const hex = await sha1Hex(pwd);
        $('expHash').textContent = hex;
        $('expHashPrefix').textContent = hex.slice(0, 5);
        $('expHashSuffix').textContent = hex.slice(5);
    } catch {
        $('expHash').textContent = 'Nav pieejams';
    }
}

// Noplūžu pārbaude ar k anonimitāti (Have I Been Pwned)
function debounce(fn, delay) {
    let timer = null;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

async function checkHIBPRaw(pwd) {
    const hibpEl = $('hibpText');
    const t = getCurrentTranslations();
    hibpEl.textContent = '...';
    hibpEl.style.color = 'var(--text)';

    try {
        const buf    = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pwd));
        const hex    = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('').toUpperCase();
        const prefix = hex.slice(0, 5);
        const suffix = hex.slice(5);

        const res  = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
        if (!res.ok) throw new Error();
        const text = await res.text();

        let found = 0;
        for (const line of text.split('\n')) {
            const [ls, cnt] = line.trim().split(':');
            if (ls === suffix) { found = parseInt(cnt, 10); break; }
        }

        lastBreach = { pwd, count: found };
        if (found > 0) applyBreachOverride(pwd);
        hibpEl.textContent = found > 0 ? `${t.hibpFound} (${found.toLocaleString()}×)` : t.hibpSafe;
        hibpEl.style.color = found > 0 ? RED : GREEN;
    } catch {
        hibpEl.textContent = t.hibpError;
        hibpEl.style.color = ORANGE;
    }
}

const checkHIBP = debounce(checkHIBPRaw, 400);

// Kopēšana
const CHECK_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

function copyPassword() {
    const pwd = getCurrentPasswordText();
    if (!pwd) return;
    navigator.clipboard.writeText(pwd).then(() => {
        const note = $('notification');
        const originalHTML = copyBtn.innerHTML;
        note.classList.add('show');
        copyBtn.innerHTML = CHECK_ICON;
        copyBtn.style.color = GREEN;
        setTimeout(() => {
            note.classList.remove('show');
            copyBtn.innerHTML = originalHTML;
            copyBtn.style.color = '';
        }, 2000);
    }).catch(() => alert(getCurrentTranslations().alertCopyFail));
}

// Iestatījumu panelis
function setDrawer(open) {
    $('drawer').classList.toggle('open', open);
    $('drawerOverlay').classList.toggle('open', open);
    $('settingsBtn').setAttribute('aria-expanded', String(open));
}

$('settingsBtn').addEventListener('click', () => setDrawer(true));
$('drawerClose').addEventListener('click', () => setDrawer(false));
$('drawerOverlay').addEventListener('click', () => setDrawer(false));
lengthEl.addEventListener('input', () => { $('lengthDisplay').textContent = lengthEl.value; });

// Pogas
$('improvebtn').addEventListener('click', () => {
    lastGenMode = 'improved';
    const pwd = improveUserPassword(userInput.value);
    if (pwd) showPassword(pwd);
    else alert(getCurrentTranslations().alertEmpty);
});

$('checkbtn').addEventListener('click', () => {
    lastGenMode = 'checked';
    const text = userInput.value.trim();
    if (text) showPassword(text);
    else alert(getCurrentTranslations().alertEmpty);
});

$('phrasebtn').addEventListener('click', () => {
    if (getOpts().forceSimple) {
        lastGenMode = 'random';
        showPassword(generatePassword());
    } else {
        generatePassphrase();
    }
});

userInput.addEventListener('keypress', e => { if (e.key === 'Enter') $('checkbtn').click(); });
copyBtn.addEventListener('click', copyPassword);
$('printBtn').addEventListener('click', printPasswordCard);
$('dictateBtn').addEventListener('click', openDictate);
$('dictClose').addEventListener('click', closeDictate);
$('dictPrev').addEventListener('click', () => goTo(dict.i - 1));
$('dictNext').addEventListener('click', () => goTo(dict.i + 1));
$('dictRepeat').addEventListener('click', () => goTo(dict.i));
$('dictAuto').addEventListener('click', toggleAuto);
document.querySelectorAll('.dict-speed-btn').forEach(b => b.addEventListener('click', () => setGap(+b.dataset.gap)));
clearBtn.addEventListener('click', hidePassword);
['showStats', 'expertMode'].forEach(id => $(id).addEventListener('change', refreshStrength));
