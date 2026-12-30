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
        parts.push(wordCase(randomFrom(pool), opts));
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
    renderHibp();
    if (dictateOpen() && dict.pwd === pwd) renderDictate();
    return opts;
}

// Platā ekrānā pogas ir kreisajā kolonnā un rezultāts labajā. Šaurā ekrānā parole un pogas paliek redzamas augšā
const wideLayout = () => window.matchMedia('(min-width: 1000px)').matches;

function showResults(show) {
    $('genMain').classList.toggle('has-result', show);
    $('genResults').style.display = show ? 'flex' : 'none';
    updateButtons();
}

// Rāda tikai tās pogas, kas dotajā brīdī noder
function updateButtons() {
    const result = passwordEl.style.display !== 'none';
    const typed  = userInput.value.trim() !== '';
    $('checkbtn').style.display   = result ? 'none' : '';
    $('againbtn').style.display   = result ? '' : 'none';
    $('improvebtn').style.display = typed ? '' : 'none';
    $('inputHint').style.display  = result ? 'none' : '';
}

function scrollToResult() {
    if (wideLayout()) window.scrollTo({ top: 0, behavior: 'smooth' });
    else $('passwordBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showPassword(pwd) {
    closeDictate();
    userInput.style.display  = 'none';
    passwordEl.style.display = 'block';
    passwordEl.textContent   = pwd;
    clearBtn.style.display   = 'flex';
    showResults(true);
    startBreachCheck(pwd);
    scrollToResult();
}

function clearPassword() {
    passwordEl.style.display = 'none';
    passwordEl.textContent   = '';
    userInput.style.display  = 'block';
    userInput.value = '';
    closeDictate();
    lastBreach = { pwd: null, count: 0 };
    for (const el of [statsPanel, clearBtn, $('expertPanel'), $('memoryBox')]) el.style.display = 'none';
    showResults(false);
    dict.pwd = '';
    for (const id of ['printCard', 'whyList', 'memoryText']) $(id).innerHTML = '';
}

function hidePassword() {
    clearPassword();
    userInput.focus();
}

// Aizejot no lapas, viss ievadītais tiek izdzēsts, lai to neredzētu nākamais datora lietotājs
function forgetAll() {
    clearPassword();
    $('customWords').value = '';
}
window.addEventListener('pagehide', forgetAll);
window.addEventListener('pageshow', e => { if (e.persisted) forgetAll(); });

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
            `<br><span class="memory-sub">${[lastPhraseInfo.symbols && t.memHintSym, lastPhraseInfo.upper && t.memHintUpper].filter(Boolean).join(' ')}</span>`;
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
    const hint  = lastGenMode === 'phrase' && lastPhraseInfo ? `<p class="pc-hint">${phraseHint(t, s => s, '.')}</p>` : '';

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
            say:   `${upper ? t.dictSayUpper : t.dictSayLower} ${t.letterNames[low] || c}` + (word ? `, ${t.dictAs} ${word}.` : '.')
        };
    }
    const label = /[0-9]/.test(c) ? t.dictDigit : t.symbolNames[c] || t.dictSymbol;
    return { label, say: /[0-9]/.test(c) ? `${label} ${c}.` : `${label}.` };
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
    if (!dict.pwd) return;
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
    $('dictateBox').scrollIntoView({ behavior: 'smooth', block: wideLayout() ? 'nearest' : 'start' });
}

function closeDictate() {
    stopAuto();
    $('dictateBox').style.display = 'none';
}

const dictateOpen = () => $('dictateBox').style.display !== 'none';

// Statistika. Rakstzīmju kopas lielums R un entropija E = L × log2(R)
const CHAR_TYPES = [
    { re: /[a-z]/g,         size: 26 },
    { re: /[A-Z]/g,         size: 26 },
    { re: /[0-9]/g,         size: 10 },
    { re: /[^A-Za-z0-9]/g,  size: 32 },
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

    applyPatternCap(pwd, entropy);
    applyBreachOverride(pwd);
    renderWhy(pwd);
}

// Paredzami elementi paroles pārbaudē. Ģenerētās paroles ir nejaušas, tāpēc tās nepārbauda
const COMMON_WORDS = ['password', 'parole', 'parol', 'passw', 'qwerty', 'admin', 'welcome', 'iloveyou', 'letmein',
    'sveiki', 'labdien', 'latvija', 'riga', 'mila', 'test', 'login', 'user', 'abc', 'monkey', 'dragon', 'football', 'sunshine'];
const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890'];

function findPatterns(pwd) {
    const low = pwd.toLowerCase();
    const found = [];
    const year = pwd.match(/(19[3-9]\d|20[0-3]\d)/);
    if (year) found.push(['patYear', year[0]]);
    const word = COMMON_WORDS.find(w => low.includes(w));
    if (word) found.push(['patCommon', word]);
    for (let i = 0; i + 3 <= low.length; i++) {
        const a = low.charCodeAt(i), b = low.charCodeAt(i + 1), c = low.charCodeAt(i + 2);
        const part = low.slice(i, i + 3);
        const alnum = /^[a-z0-9]{3}$/.test(part);
        if (alnum && ((b - a === 1 && c - b === 1) || (a - b === 1 && b - c === 1)) || KEYBOARD_ROWS.some(r => r.includes(part) && /^[a-z]{3}$/.test(part))) {
            if (!year || !year[0].includes(part)) { found.push(['patSequence', pwd.slice(i, i + 3)]); break; }
        }
    }
    const rep = pwd.match(/(.)\1\1/);
    if (rep) found.push(['patRepeat', rep[0]]);
    if (/^[A-Za-zĀ-žĀČĒĢĪĶĻŅŠŪŽāčēģīķļņšūž]{3,}[0-9]{1,6}[^A-Za-z0-9]{0,2}$/.test(pwd)) found.push(['patWordDigits', '']);
    return found;
}

// Ja parolē ir paredzami elementi, tā nevar būt stiprāka par vidēju
function applyPatternCap(pwd, entropy) {
    if (lastGenMode !== 'checked' || !findPatterns(pwd).length || entropy < 40) return;
    const t = getCurrentTranslations();
    const weak = pwd.length < 12;
    setStrength(weak ? t.strengthWeak : t.strengthMedium, weak ? RED : ORANGE, t.patternTime, weak ? RED : ORANGE,
        t.explainPattern, weak ? '20%' : '50%');
    $('randomScale').querySelectorAll('.randomness-dot').forEach((dot, i) => {
        dot.className = 'randomness-dot' + (i < (weak ? 1 : 2) ? ` filled ${weak ? 'weak' : 'medium'}` : '');
    });
}

function whyReasons(pwd, t) {
    const list = [];
    const add = (kind, text) => list.push({ kind, text });
    const fill = (s, v) => s.replace('{n}', v);
    const len = pwd.length;
    const counts = charCounts(pwd);
    const types = counts.filter(Boolean).length;

    if (lastGenMode === 'phrase') lastPhraseInfo?.own ? add('warn', t.whyPhraseOwn) : add('good', t.whyPhrase);
    if (lastGenMode === 'random') add('good', t.whyRandom);
    if (lastGenMode === 'improved') add('good', t.whyImproved);

    if (len >= 15) add('good', fill(t.whyLongOk, len));
    else if (len >= 12) add('warn', fill(t.whyLongMid, len));
    else add('bad', fill(t.whyShort, len));

    if (types >= 3) add('good', t.whyMixOk);
    else if (types === 2) add('warn', t.whyMixTwo);
    else add('bad', t.whyMixOne[counts.findIndex(Boolean)]);

    if (lastGenMode === 'checked') {
        for (const [key, v] of findPatterns(pwd)) add('bad', fill(t[key], escapeHTML(v)));
    }

    if (lastBreach.pwd === pwd) {
        if (lastBreach.count > 0) add('bad', fill(t.whyBreached, lastBreach.count.toLocaleString()));
        else add('good', t.whyNotBreached);
    }

    if (lastGenMode === 'checked') add('tip', t.whyTipPersonal);
    add('tip', t.whyTipUnique);
    return list;
}

function renderWhy(pwd) {
    const t = getCurrentTranslations();
    const reasons = whyReasons(pwd, t);
    const bad = reasons.some(r => r.kind === 'bad');
    $('whyTitle').textContent = bad ? t.whyTitleBad : t.whyTitleGood;
    const icon = { good: '✓', bad: '✕', warn: '!', tip: 'i' };
    $('whyList').innerHTML = reasons.map(r =>
        `<li class="why-item ${r.kind}"><span class="why-icon" aria-hidden="true">${icon[r.kind]}</span><span>${r.text}</span></li>`).join('');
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

// Noplūžu lauciņš vienmēr rāda tikai šīs paroles stāvokli (off, wait, done vai error)
let hibpState = 'off';

function renderHibp() {
    const t = getCurrentTranslations();
    const n = lastBreach.count;
    const [text, color] = {
        off:   [t.hibpOff, 'var(--text)'],
        wait:  ['...', 'var(--text)'],
        done:  n > 0 ? [`${t.hibpFound} (${n.toLocaleString()}×)`, RED] : [t.hibpSafe, GREEN],
        error: [t.hibpError, ORANGE],
    }[hibpState];
    $('hibpText').textContent = text;
    $('hibpText').style.color = color;
}

async function checkHIBPRaw(pwd) {
    // Ja pa to laiku parole nomainīta vai pārbaude izslēgta, atbildi neizmanto
    const current = () => getCurrentPasswordText() === pwd && getOpts().autoCheck;
    if (!current()) return;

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
        if (!current()) return;

        lastBreach = { pwd, count: found };
        hibpState = 'done';
        if (found > 0) applyBreachOverride(pwd);
        if (getOpts().showStats) renderWhy(pwd);
    } catch {
        if (!current()) return;
        hibpState = 'error';
    }
    renderHibp();
}

const checkHIBP = debounce(checkHIBPRaw, 400);

function startBreachCheck(pwd) {
    const on = getOpts().autoCheck;
    lastBreach = { pwd: null, count: 0 };
    hibpState = on ? 'wait' : 'off';
    analyse(pwd);
    if (on) checkHIBP(pwd);
}

// Slēdzis iedarbojas uzreiz arī uz jau redzamo paroli
$('autoCheck').addEventListener('change', () => {
    if (passwordEl.style.display !== 'none' && passwordEl.textContent) startBreachCheck(passwordEl.textContent);
});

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

// Iestatījumi, kas izvēlētajam paroles veidam neko nemaina, ir izslēgti, un blakus ir paskaidrojums
const CHAR_KINDS = ['useUpper', 'useLower', 'useNumbers', 'useSymbols'];

function setLocked(id, locked) {
    $(id).disabled = locked;
    ($(id).closest('.toggle-row') || $(id)).classList.toggle('locked', locked);
    $(`note_${id}`).style.display = locked ? 'block' : 'none';
}

function syncSettings() {
    const words = !$('forceSimple').checked;
    $('wordsSection').style.display  = words ? 'flex' : 'none';
    $('lengthSection').style.display = words ? 'none' : 'flex';
    $('wordsDisplay').textContent  = $('wordCount').value;
    $('lengthDisplay').textContent = lengthEl.value;
    if (words) $('useLower').checked = true;
    setLocked('useLower', words);
    setLocked('noAmbiguous', words);
    setLocked('customWords', !words);
    $('note_useSymbols').style.display = 'none';
}

['typeWords', 'forceSimple'].forEach(id => $(id).addEventListener('change', syncSettings));
[lengthEl, $('wordCount')].forEach(el => el.addEventListener('input', syncSettings));
CHAR_KINDS.forEach(id => $(id).addEventListener('change', e => {
    const last = !CHAR_KINDS.some(k => $(k).checked);
    if (last) e.target.checked = true;
    $('note_useSymbols').style.display = last ? 'block' : 'none';
}));
window.addEventListener('pageshow', syncSettings);
syncSettings();

$('drawerCreate').addEventListener('click', () => {
    setDrawer(false);
    $('phrasebtn').click();
});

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
    userInput.value = '';
    if (getOpts().forceSimple) {
        lastGenMode = 'random';
        showPassword(generatePassword());
    } else {
        generatePassphrase();
    }
});

userInput.addEventListener('input', updateButtons);
$('againbtn').addEventListener('click', hidePassword);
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
