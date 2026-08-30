// ═══════════════════════════════════════════════════════════════
// jav.js — galvenā loģika ar statistikas paneli
// ═══════════════════════════════════════════════════════════════

const passwordEl    = document.getElementById('password');
const userInput     = document.getElementById('userInput');
const improveBtn    = document.getElementById('improvebtn');
const checkBtn      = document.getElementById('checkbtn');
const copyBtn       = document.getElementById('copybtn');
const clearBtn      = document.getElementById('clearbtn');
const lengthEl      = document.getElementById('length');
const lengthDisplay = document.getElementById('lengthDisplay');
const bar           = document.getElementById('bar');
const notification  = document.getElementById('notification');
const statsPanel    = document.getElementById('statsPanel');

// Izseko kā parole tika iegūta — vajadzīgs "viegli atcerēties?" novērtējumam
let lastGenMode = 'random'; // 'phrase' | 'random' | 'improved' | 'checked'

function secureRandom(max) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % max;
}

function getOpts() {
    return {
        useUpper:    document.getElementById('useUpper')?.checked    ?? true,
        useLower:    document.getElementById('useLower')?.checked    ?? true,
        useNumbers:  document.getElementById('useNumbers')?.checked  ?? true,
        useSymbols:  document.getElementById('useSymbols')?.checked  ?? true,
        autoCheck:   document.getElementById('autoCheck')?.checked   ?? true,
        showStats:   document.getElementById('showStats')?.checked   ?? true,
        forceSimple: document.getElementById('forceSimple')?.checked ?? false,
        expertMode:  document.getElementById('expertMode')?.checked  ?? false,
    };
}

// ── Paroles ģenerēšana ──────────────────────────────────────────
const CHARS = {
    upper:   'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower:   'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*_+-='
};

function generatePassword() {
    const opts   = getOpts();
    const length = +lengthEl.value;
    let pool = '';
    let guaranteed = '';

    if (opts.useUpper)   { pool += CHARS.upper;   guaranteed += CHARS.upper[secureRandom(CHARS.upper.length)]; }
    if (opts.useLower)   { pool += CHARS.lower;   guaranteed += CHARS.lower[secureRandom(CHARS.lower.length)]; }
    if (opts.useNumbers) { pool += CHARS.numbers; guaranteed += CHARS.numbers[secureRandom(CHARS.numbers.length)]; }
    if (opts.useSymbols) { pool += CHARS.symbols; guaranteed += CHARS.symbols[secureRandom(CHARS.symbols.length)]; }

    if (!pool) pool = CHARS.lower;

    let pwd = guaranteed;
    while (pwd.length < length) pwd += pool[secureRandom(pool.length)];

    // Sajauc rakstzīmes
    return pwd.split('').sort(() => secureRandom(3) - 1).join('').substring(0, length);
}

// ── Teksta uzlabošana ───────────────────────────────────────────
function improveUserPassword(text) {
    if (!text || !text.trim()) return null;
    const opts = getOpts();
    let imp = text.trim();

    const lvMap = {
        'ā':'a','č':'c','ē':'e','ģ':'g','ī':'i','ķ':'k',
        'ļ':'l','ņ':'n','š':'s','ū':'u','ž':'z',
        'Ā':'A','Č':'C','Ē':'E','Ģ':'G','Ī':'I','Ķ':'K',
        'Ļ':'L','Ņ':'N','Š':'S','Ū':'U','Ž':'Z'
    };
    imp = imp.split('').map(c => lvMap[c] || c).join('');

    if (opts.useSymbols) {
        const leet = { 'a':'@','e':'3','i':'1','o':'0','s':'$' };
        imp = imp.split('').map((c,i) => {
            const l = c.toLowerCase();
            return (leet[l] && i % 3 === 0) ? leet[l] : c;
        }).join('');
    }

    if (opts.useUpper && imp.length > 0) imp = imp[0].toUpperCase() + imp.slice(1);
    if (opts.useNumbers && !/[0-9]/.test(imp)) imp += secureRandom(90) + 10;
    if (opts.useSymbols) imp += '!@#$%^&*'[secureRandom(8)];

    const pool = (opts.useLower ? CHARS.lower : '') +
                 (opts.useUpper ? CHARS.upper : '') +
                 (opts.useNumbers ? CHARS.numbers : '') +
                 (opts.useSymbols ? CHARS.symbols : '') || CHARS.lower;

    const len = +lengthEl.value;
    while (imp.length < len) imp += pool[secureRandom(pool.length)];
    return imp.substring(0, len);
}

// ── Parādīt paroli ──────────────────────────────────────────────
function showPassword(pwd) {
    userInput.style.display = 'none';
    passwordEl.style.display = 'block';
    passwordEl.textContent = pwd;
    if (clearBtn) clearBtn.style.display = 'flex';

    const opts = getOpts();
    if (opts.showStats) {
        statsPanel.style.display = 'flex';
        updateStats(pwd);
    } else {
        statsPanel.style.display = 'none';
    }

    updateExpertPanel(pwd, opts.expertMode);

    if (opts.autoCheck) checkHIBP(pwd);
}

function hidePassword() {
    passwordEl.style.display = 'none';
    userInput.style.display = 'block';
    userInput.value = '';
    userInput.focus();
    statsPanel.style.display = 'none';
    if (clearBtn) clearBtn.style.display = 'none';
    const expertPanel = document.getElementById('expertPanel');
    if (expertPanel) expertPanel.style.display = 'none';
}

// ── Statistikas panelis ─────────────────────────────────────────
function updateStats(pwd) {
    const t = getCurrentTranslations();

    // Stiprums
    let score = 0;
    if (pwd.length >= 16) score += 30;
    else if (pwd.length >= 12) score += 20;
    else if (pwd.length >= 8)  score += 10;
    if (/[a-z]/.test(pwd)) score += 20;
    if (/[A-Z]/.test(pwd)) score += 20;
    if (/[0-9]/.test(pwd)) score += 15;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 15;

    let label, color, pct, explain;
    if (score < 40) {
        label = t.strengthWeak;   color = '#ED4245'; pct = '20%';  explain = t.explainWeak;
    } else if (score < 70) {
        label = t.strengthMedium; color = '#FAA81A'; pct = '50%';  explain = t.explainMedium;
    } else if (score < 90) {
        label = t.strengthGood;   color = '#3BA55D'; pct = '75%';  explain = t.explainGood;
    } else {
        label = t.strengthStrong; color = '#3BA55D'; pct = '100%'; explain = t.explainStrong;
    }

    // Brutāla spēka laiks
    let R = 0;
    if (/[a-z]/.test(pwd)) R += 26;
    if (/[A-Z]/.test(pwd)) R += 26;
    if (/[0-9]/.test(pwd)) R += 10;
    if (/[^A-Za-z0-9]/.test(pwd)) R += 32;
    const secs    = Math.pow(R, pwd.length) / 10_000_000_000;
    const entropy = Math.round(Math.log2(Math.pow(R || 26, pwd.length)));
    const timeStr = formatTime(secs, t);

    // Rakstzīmju skaits pēc veida
    const nLower   = (pwd.match(/[a-z]/g) || []).length;
    const nUpper   = (pwd.match(/[A-Z]/g) || []).length;
    const nNums    = (pwd.match(/[0-9]/g) || []).length;
    const nSymbols = (pwd.match(/[^A-Za-z0-9]/g) || []).length;
    const types    = [nLower, nUpper, nNums, nSymbols].filter(n => n > 0).length;

    // Atjaunina DOM
    document.getElementById('statsIcon').style.color        = color;
    document.getElementById('statsStrengthVal').textContent = label;
    document.getElementById('statsStrengthVal').style.color = color;
    document.getElementById('statsTimeVal').textContent    = `⏱ ${timeStr}`;
    document.getElementById('statsTimeVal').style.color    = secs < 3600 ? '#ED4245' : secs < 31536000 ? '#FAA81A' : '#3BA55D';
    document.getElementById('statsExplain').textContent    = explain || '';
    document.getElementById('statsLen').textContent        = pwd.length + ' ' + (t.charsUnit || 'zīmes');
    // Viegli atcerēties? — balstīts uz TO, KĀ parole tika iegūta, nevis uz uzminēšanu no teksta
    const memEl = document.getElementById('statsMemory');
    if (memEl) {
        let memLabel, memColor;
        if (lastGenMode === 'phrase') {
            memLabel = t.memEasy || 'Viegli'; memColor = '#3BA55D';
        } else if (lastGenMode === 'improved') {
            memLabel = t.memMedium || 'Vidēji'; memColor = '#FAA81A';
        } else if (lastGenMode === 'checked') {
            memLabel = t.memUnknown || 'Grūti pateikt'; memColor = 'var(--text)';
        } else {
            memLabel = t.memHard || 'Grūti'; memColor = '#ED4245';
        }
        memEl.textContent = memLabel;
        memEl.style.color = memColor;
    }

    // Nejaušības līmenis — vizuāla skala (1-5 punkti), NAV bitu skaitlis
    const scaleEl = document.getElementById('randomScale');
    if (scaleEl) {
        const dots = scaleEl.querySelectorAll('.randomness-dot');
        const filledCount = Math.min(5, Math.max(1, Math.round(entropy / 26)));
        const tone = entropy < 40 ? 'weak' : entropy < 70 ? 'medium' : 'strong';
        dots.forEach((dot, i) => {
            dot.className = 'randomness-dot';
            if (i < filledCount) dot.classList.add('filled', tone);
        });
    }

    bar.style.width           = pct;
    bar.style.backgroundColor = color;

    // Rakstzīmju sadalījums
    const breakdown = document.getElementById('charBreakdown');
    breakdown.innerHTML = '';
    const pills = [
        { label: t.charLower   || 'a–z', count: nLower,   color: '#5865F2' },
        { label: t.charUpper   || 'A–Z', count: nUpper,   color: '#3BA55D' },
        { label: t.charNumbers || '0–9', count: nNums,    color: '#FAA81A' },
        { label: t.charSymbols || '!@#', count: nSymbols, color: '#ED4245' },
    ].filter(p => p.count > 0);

    pills.forEach(p => {
        const pill = document.createElement('div');
        pill.className = 'char-pill';
        pill.innerHTML = `
            <span class="char-pill-dot" style="background:${p.color}"></span>
            <span>${p.label}</span>
            <span class="char-pill-count">${p.count}</span>
        `;
        breakdown.appendChild(pill);
    });
}

function formatTime(s, t) {
    // Vienmēr rāda konkrētu skaitli — nevis vispārīgus formulējumus
    if (s < 1)          return `< 1 ${t.timeSec || 'sekunde'}`;
    if (s < 60)         return `~${Math.round(s)} ${t.timeSec || 'sekundes'}`;
    if (s < 3600)       return `~${Math.round(s/60)} ${t.timeMin || 'minūtes'}`;
    if (s < 86400)      return `~${Math.round(s/3600)} ${t.timeHrs || 'stundas'}`;
    if (s < 31536000)   return `~${Math.round(s/86400)} ${t.timeDays || 'dienas'}`;
    if (s < 3153600000) return `~${Math.round(s/31536000)} ${t.timeYrs || 'gadi'} ✓`;
    if (s < 3.15e13)    return `~${Math.round(s/3153600000)} ${t.timeCent || 'gadsimti'} ✓`;
    if (s < 3.15e16)    return `~${Math.round(s/3.15e13)} ${t.timeMil || 'miljoni gadu'} ✓`;
    return t.timeTril || 'Vairāk nekā triljoni gadu ✓✓';
}

// ── Eksperta panelis — tehniskās detaļas ────────────────────────
async function updateExpertPanel(pwd, isEnabled) {
    const panel = document.getElementById('expertPanel');
    if (!panel) return;

    if (!isEnabled) {
        panel.style.display = 'none';
        return;
    }

    panel.style.display = 'flex';
    const t = getCurrentTranslations();

    let R = 0;
    if (/[a-z]/.test(pwd)) R += 26;
    if (/[A-Z]/.test(pwd)) R += 26;
    if (/[0-9]/.test(pwd)) R += 10;
    if (/[^A-Za-z0-9]/.test(pwd)) R += 32;

    const entropy = Math.log2(Math.pow(R, pwd.length));
    const combinations = Math.pow(R, pwd.length);

    // Precīza entropija un kombinācijas
    document.getElementById('expEntropy').textContent = entropy.toFixed(2) + ' bitu';
    document.getElementById('expPoolSize').textContent = R + ' ' + (t.expCharsUnit || 'iespējamās rakstzīmes');
    document.getElementById('expCombinations').textContent = combinations.toExponential(3);

    // Uzlaušanas laiks pie dažādiem ātrumiem
    const speeds = [
        { label: t.expSpeedOnline  || 'Tiešsaistes uzbrukums (~10/sek)',       rate: 10 },
        { label: t.expSpeedOffline || 'Bezsaistes GPU (~10 mljrd/sek)',        rate: 10_000_000_000 },
        { label: t.expSpeedCluster || 'Superdatoru klasteris (~1 trilj/sek)',  rate: 1_000_000_000_000 },
    ];

    const speedList = document.getElementById('expSpeedList');
    speedList.innerHTML = '';
    speeds.forEach(s => {
        const seconds = combinations / s.rate;
        const row = document.createElement('div');
        row.className = 'expert-speed-row';
        row.innerHTML = `<span class="expert-speed-label">${s.label}</span><span class="expert-speed-val">${formatTime(seconds, t)}</span>`;
        speedList.appendChild(row);
    });

    // SHA-1 jaucējkods — lokāli aprēķināts
    try {
        const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pwd));
        const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('').toUpperCase();
        document.getElementById('expHash').textContent = hex;
        document.getElementById('expHashPrefix').textContent = hex.substring(0, 5);
        document.getElementById('expHashSuffix').textContent = hex.substring(5);
    } catch {
        document.getElementById('expHash').textContent = 'Nav pieejams';
    }
}

// ── HIBP pārbaude ───────────────────────────────────────────────
async function checkHIBP(pwd) {
    const hibpEl = document.getElementById('hibpText');
    const hibpItem = document.getElementById('hibpItem');
    if (!hibpEl) return;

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

        if (found > 0) {
            hibpEl.textContent = `${t.hibpFound || '⚠ Atrasta'} (${found.toLocaleString()}×)`;
            hibpEl.style.color = '#ED4245';
        } else {
            hibpEl.textContent = t.hibpSafe || '✓ Droša';
            hibpEl.style.color = '#3BA55D';
        }
    } catch {
        hibpEl.textContent = t.hibpError || '⚠ Kļūda';
        hibpEl.style.color = '#FAA81A';
    }
}

// ── Kopēšana ────────────────────────────────────────────────────
function copyPassword() {
    const pwd = passwordEl.textContent;
    if (!pwd || passwordEl.style.display === 'none') return;
    navigator.clipboard.writeText(pwd).then(() => {
        notification.classList.add('show');
        setTimeout(() => notification.classList.remove('show'), 2000);
    });
}

// ── Atgriež pašreiz redzamo/ievadīto paroli, vai null, ja nav ──
function getCurrentPasswordText() {
    if (passwordEl.style.display !== 'none' && passwordEl.textContent) {
        return passwordEl.textContent;
    }
    return null;
}

// ── Pārzīmē statistiku, ja parole jau tiek rādīta —
//    izsauc pēc valodas maiņas vai iestatījumu maiņas ──
function refreshStrength() {
    const pwd = getCurrentPasswordText();
    if (!pwd) return;

    const opts = getOpts();
    if (opts.showStats) {
        statsPanel.style.display = 'flex';
        updateStats(pwd);
    } else {
        statsPanel.style.display = 'none';
    }

    if (typeof updateExpertPanel === 'function') {
        updateExpertPanel(pwd, opts.expertMode);
    }
}

// ── Sānu panelis ────────────────────────────────────────────────
const drawer        = document.getElementById('drawer');
const overlay       = document.getElementById('drawerOverlay');
const settingsBtn   = document.getElementById('settingsBtn');
const drawerClose   = document.getElementById('drawerClose');

function openDrawer()  { drawer.classList.add('open'); overlay.classList.add('open'); }
function closeDrawer() { drawer.classList.remove('open'); overlay.classList.remove('open'); }

settingsBtn.addEventListener('click', openDrawer);
drawerClose.addEventListener('click', closeDrawer);
overlay.addEventListener('click', closeDrawer);

// ── Slīdnis ─────────────────────────────────────────────────────
lengthEl.addEventListener('input', () => {
    lengthDisplay.textContent = lengthEl.value;
});

// ── Pogas ────────────────────────────────────────────────────────
improveBtn.addEventListener('click', () => {
    lastGenMode = 'improved';
    const pwd = improveUserPassword(userInput.value);
    if (pwd) showPassword(pwd);
    else alert(getCurrentTranslations().alertEmpty);
});

checkBtn.addEventListener('click', () => {
    lastGenMode = 'checked';
    const text = userInput.value.trim();
    if (!text) { alert(getCurrentTranslations().alertEmpty); return; }
    showPassword(text);
});

document.getElementById('phrasebtn')?.addEventListener('click', () => {
    const opts = getOpts();
    if (opts.forceSimple) {
        // Lietotājs izvēlējies parastu paroli — ignorē frāžu loģiku
        lastGenMode = 'random';
        showPassword(generatePassword());
    } else if (typeof generatePassphrase === 'function') {
        generatePassphrase();
    }
});

userInput.addEventListener('keypress', e => {
    if (e.key === 'Enter') checkBtn.click();
});

copyBtn.addEventListener('click', copyPassword);
clearBtn?.addEventListener('click', hidePassword);
passwordEl.addEventListener('click', hidePassword);

// ── Reāllaika reakcija uz iestatījumu maiņām ──
// Ja parole jau tiek rādīta, iestatījumu maiņa uzreiz atjaunina skatu,
// nevis prasa vēlreiz ģenerēt/pārbaudīt paroli.
['showStats', 'expertMode'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', refreshStrength);
});