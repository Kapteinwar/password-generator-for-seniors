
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

// Izseko kā parole tika iegūta 
let lastGenMode = 'random';

// true = frāzēm stiprumu rēķina pēc vārdu skaita (godīgāk, bet frāzes izskatās vājākas)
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

// Droši aprēķini garām parolēm 
function calcEntropySafe(R, length) {
    if (R <= 0 || length <= 0) return 0;
    return length * Math.log2(R); 
}

function calcLog10CombinationsSafe(R, length) {
    if (R <= 0 || length <= 0) return 0;
    return length * Math.log10(R);
}

function formatCombinationsFromLog10(log10Value) {
    if (log10Value <= 0) return '1';
    const exponent = Math.floor(log10Value);
    const mantissa = Math.pow(10, log10Value - exponent); 
    return `${mantissa.toFixed(3)}e+${exponent}`;
}

function getOpts() {
    return {
        useUpper:    document.getElementById('useUpper')?.checked    ?? true,
        useLower:    document.getElementById('useLower')?.checked    ?? true,
        useNumbers:  document.getElementById('useNumbers')?.checked  ?? true,
        useSymbols:  document.getElementById('useSymbols')?.checked  ?? true,
        noAmbiguous: document.getElementById('noAmbiguous')?.checked  ?? false,
        autoCheck:   document.getElementById('autoCheck')?.checked   ?? true,
        showStats:   document.getElementById('showStats')?.checked   ?? true,
        forceSimple: document.getElementById('forceSimple')?.checked ?? false,
        expertMode:  document.getElementById('expertMode')?.checked  ?? false,
    };
}

// Paroles ģenerēšana
const CHARS = {
    upper:   'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower:   'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*_+-='
};

const AMBIGUOUS_CHARS = '1lI0O';

function removeAmbiguous(str) {
    return str.split('').filter(c => !AMBIGUOUS_CHARS.includes(c)).join('');
}

function generatePassword() {
    const opts   = getOpts();
    const length = +lengthEl.value;

    const filt = s => opts.noAmbiguous ? removeAmbiguous(s) : s;

    let pool = '';
    let guaranteed = '';

    if (opts.useUpper)   { const c = filt(CHARS.upper);   pool += c; guaranteed += c[secureRandom(c.length)]; }
    if (opts.useLower)   { const c = filt(CHARS.lower);   pool += c; guaranteed += c[secureRandom(c.length)]; }
    if (opts.useNumbers) { const c = filt(CHARS.numbers); pool += c; guaranteed += c[secureRandom(c.length)]; }
    if (opts.useSymbols) { const c = filt(CHARS.symbols); pool += c; guaranteed += c[secureRandom(c.length)]; }

    if (!pool) pool = filt(CHARS.lower);

    let pwd = guaranteed;
    while (pwd.length < length) pwd += pool[secureRandom(pool.length)];

    return fisherYatesShuffle(pwd.split('')).join('').substring(0, length);
}

// Teksta uzlabošana
// Lietotāja teksts paliek atpazīstams: netiek nogriezts un netiek aizstāti burti
// (NIST norāda, ka aizstāšana "a" -> "@" ir paredzama). Ja teksts ir par īsu,
// tiek pievienoti viegli atcerami vārdi, nevis nejaušas rakstzīmes.
function improveUserPassword(text) {
    if (!text || !text.trim()) return null;
    const opts = getOpts();
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'lv';

    let base = cleanLatvian(text.trim().replace(/\s+/g, ''));
    if (opts.useUpper && base.length > 0) base = base[0].toUpperCase() + base.slice(1);

    const parts = [base];
    const suffixLen = (opts.useNumbers ? 2 : 0) + (opts.useSymbols ? 1 : 0);
    const curLen = () => parts.join('').length + (opts.useSymbols ? parts.length - 1 : 0) + suffixLen;
    const pool = getWordPool(lang);

    while (curLen() < +lengthEl.value && parts.length < 5) {
        parts.push(capitalize(randomFrom(pool)));
    }

    let imp = '';
    parts.forEach((p, i) => {
        imp += p;
        if (opts.useSymbols && i < parts.length - 1) imp += randomFrom(FRASE_SYMBOLS);
    });
    if (opts.useNumbers) imp += String(secureRandom(90) + 10);
    if (opts.useSymbols) imp += randomFrom(END_SYMBOLS);
    return imp;
}

// Parādīt paroli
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
    renderMemoryBox(pwd);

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
    const memoryBox = document.getElementById('memoryBox');
    if (memoryBox) memoryBox.style.display = 'none';
}

// Atcerēšanās palīgs
// Frāzei parāda vārdus ar garumzīmēm, lai senioram būtu vieglāk iztēloties ainu.
// Ray et al. (2021): seniori paroles bieži pieraksta, tāpēc ir arī drukājama kartīte.
function escapeHTML(str) {
    return str.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function renderMemoryBox(pwd) {
    const box  = document.getElementById('memoryBox');
    const text = document.getElementById('memoryText');
    if (!box || !text) return;
    const t = getCurrentTranslations();

    if (lastGenMode === 'phrase' && typeof lastPhraseInfo !== 'undefined' && lastPhraseInfo) {
        const words = lastPhraseInfo.words.map(w => `<strong>${escapeHTML(w)}</strong>`).join(', ');
        let end = '';
        if (lastPhraseInfo.digits || lastPhraseInfo.endSym) {
            end = ` ${t.memHintEnd} <strong>${escapeHTML(lastPhraseInfo.digits + lastPhraseInfo.endSym)}</strong>`;
        }
        text.innerHTML = `${t.memHintIntro} ${words}.${end}<br><span class="memory-sub">${t.memHintSep}</span>`;
    } else if (lastGenMode === 'improved') {
        text.textContent = t.memHintImproved;
    } else {
        text.textContent = t.memHintOther;
    }
    box.style.display = 'flex';
}

function printPasswordCard() {
    const pwd = getCurrentPasswordText();
    if (!pwd) return;
    const t = getCurrentTranslations();
    const card = document.getElementById('printCard');
    const today = new Date().toLocaleDateString(currentLang === 'en' ? 'en-GB' : 'lv-LV');

    let hint = '';
    if (lastGenMode === 'phrase' && lastPhraseInfo) {
        hint = `<p class="pc-hint">${t.memHintIntro} ${lastPhraseInfo.words.map(escapeHTML).join(', ')}` +
               (lastPhraseInfo.digits || lastPhraseInfo.endSym ? ` ${t.memHintEnd} ${escapeHTML(lastPhraseInfo.digits + lastPhraseInfo.endSym)}` : '') + '</p>';
    }

    card.innerHTML = `
        <h2>${t.printTitle}</h2>
        <p class="pc-label">${t.printWhere}</p>
        <div class="pc-line"></div>
        <p class="pc-label">${t.printPassword}</p>
        <div class="pc-password">${escapeHTML(pwd)}</div>
        ${hint}
        <p class="pc-label">${t.printDate} ${today}</p>
        <ul class="pc-tips">
            <li>${t.printTip1}</li>
            <li>${t.printTip2}</li>
            <li>${t.printTip3}</li>
        </ul>`;
    window.print();
}

// Statistikas panelis
function updateStats(pwd) {
    const t = getCurrentTranslations();

    // Rakstzīmju kopas lielums R un entropija E = L * log2(R)
    let R = 0;
    if (/[a-z]/.test(pwd)) R += 26;
    if (/[A-Z]/.test(pwd)) R += 26;
    if (/[0-9]/.test(pwd)) R += 10;
    if (/[^A-Za-z0-9]/.test(pwd)) R += 32;
    let entropy = calcEntropySafe(R || 26, pwd.length);

    // Frāzei uzbrucējs min vārdus, nevis atsevišķas rakstzīmes,
    // tāpēc izmanto vārdu entropiju (aprēķināta passphrase.js)
    if (USE_WORD_ENTROPY && lastGenMode === 'phrase' && typeof lastPhraseEntropy === 'number') {
        entropy = Math.min(entropy, lastPhraseEntropy);
    }

    // Uzlaušanas laiks pie 10 miljardiem minējumu sekundē
    const secs    = Math.pow(2, entropy) / 10_000_000_000;
    const timeStr = formatTime(secs, t);

    // Stipruma vērtējums balstīts uz to pašu entropiju, tāpēc tas
    // vienmēr sakrīt ar parādīto uzlaušanas laiku
    let label, color, pct, explain;
    if (entropy < 40) {
        label = t.strengthWeak;   color = '#ED4245'; pct = '20%';  explain = t.explainWeak;
    } else if (entropy < 60) {
        label = t.strengthMedium; color = '#FAA81A'; pct = '50%';  explain = t.explainMedium;
    } else if (entropy < 80) {
        label = t.strengthGood;   color = '#3BA55D'; pct = '75%';  explain = t.explainGood;
    } else {
        label = t.strengthStrong; color = '#3BA55D'; pct = '100%'; explain = t.explainStrong;
    }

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
    // Viegli atcerēties iestatijumi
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

    // Nejaušības līmenis 
    const scaleEl = document.getElementById('randomScale');
    if (scaleEl) {
        const dots = scaleEl.querySelectorAll('.randomness-dot');
        const filledCount = Math.min(5, Math.max(1, Math.round(entropy / 20)));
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

    // Ja parole jau atrasta noplūdēs, tā vienmēr ir vāja
    applyBreachOverride(pwd);
}

// Noplūdēs atrasta parole: vērtējums vienmēr "Vāja", neatkarīgi no garuma
let lastBreach = { pwd: null, count: 0 };

function applyBreachOverride(pwd) {
    if (lastBreach.pwd !== pwd || lastBreach.count <= 0) return;
    const t = getCurrentTranslations();
    const red = '#ED4245';
    document.getElementById('statsIcon').style.color        = red;
    document.getElementById('statsStrengthVal').textContent = t.strengthWeak;
    document.getElementById('statsStrengthVal').style.color = red;
    document.getElementById('statsTimeVal').textContent     = t.breachTime || 'Var uzminēt uzreiz';
    document.getElementById('statsTimeVal').style.color     = red;
    document.getElementById('statsExplain').textContent     = t.explainBreached;
    bar.style.width = '10%';
    bar.style.backgroundColor = red;
}

function formatTime(s, t) {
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

//Eksperta panelis tehniskās detaļas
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

    // Droši aprēķins
    const entropy = calcEntropySafe(R, pwd.length);
    const log10Combinations = calcLog10CombinationsSafe(R, pwd.length);

    // Precīza entropija un kombinācijas
    document.getElementById('expEntropy').textContent = entropy.toFixed(2) + ' bitu';
    document.getElementById('expPoolSize').textContent = R + ' ' + (t.expCharsUnit || 'iespējamās rakstzīmes');
    document.getElementById('expCombinations').textContent = formatCombinationsFromLog10(log10Combinations);

    // Uzlaušanas laiks pie dažādiem ātrumiem
    const speeds = [
        { label: t.expSpeedOnline  || 'Tiešsaistes uzbrukums (~10/sek)',       rate: 10 },
        { label: t.expSpeedOffline || 'Bezsaistes GPU (~10 mljrd/sek)',        rate: 10_000_000_000 },
        { label: t.expSpeedCluster || 'Superdatoru klasteris (~1 trilj/sek)',  rate: 1_000_000_000_000 },
    ];

    const speedList = document.getElementById('expSpeedList');
    speedList.innerHTML = '';
    speeds.forEach(s => {
        const log10Seconds = log10Combinations - Math.log10(s.rate);
        const seconds = log10Seconds < 250 ? Math.pow(10, log10Seconds) : Infinity;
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

// HIBP pārbaude
function debounce(fn, delay) {
    let timer = null;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

async function checkHIBPRaw(pwd) {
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

        lastBreach = { pwd, count: found };
        if (found > 0) {
            applyBreachOverride(pwd);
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

const checkHIBP = debounce(checkHIBPRaw, 400);

// Kopēšana
function copyPassword() {
    const pwd = passwordEl.textContent;
    if (!pwd || passwordEl.style.display === 'none') return;
    navigator.clipboard.writeText(pwd).then(() => {
        notification.classList.add('show');
        setTimeout(() => notification.classList.remove('show'), 2000);
        const originalHTML = copyBtn.innerHTML;
        copyBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        copyBtn.style.color = '#3BA55D';
        setTimeout(() => {
            copyBtn.innerHTML = originalHTML;
            copyBtn.style.color = '';
        }, 2000);
    }).catch(() => alert(getCurrentTranslations().alertCopyFail));
}

// Atgriež pašreiz redzamo ievadīto paroli, vai null, ja nav nekā
function getCurrentPasswordText() {
    if (passwordEl.style.display !== 'none' && passwordEl.textContent) {
        return passwordEl.textContent;
    }
    return null;
}

// Pārzīmes statistika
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
    renderMemoryBox(pwd);
}

// Sānu panelis 
const drawer        = document.getElementById('drawer');
const overlay       = document.getElementById('drawerOverlay');
const settingsBtn   = document.getElementById('settingsBtn');
const drawerClose   = document.getElementById('drawerClose');

function openDrawer() {
    drawer.classList.add('open');
    overlay.classList.add('open');
    settingsBtn?.setAttribute('aria-expanded', 'true');
}

function closeDrawer() {
    drawer.classList.remove('open');
    overlay.classList.remove('open');
    settingsBtn?.setAttribute('aria-expanded', 'false');
}

settingsBtn.addEventListener('click', openDrawer);
drawerClose.addEventListener('click', closeDrawer);
overlay.addEventListener('click', closeDrawer);

// Slīdnis 
lengthEl.addEventListener('input', () => {
    lengthDisplay.textContent = lengthEl.value;
});

// Pogas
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
document.getElementById('printBtn')?.addEventListener('click', printPasswordCard);
clearBtn?.addEventListener('click', hidePassword);

['showStats', 'expertMode'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', refreshStrength);
});