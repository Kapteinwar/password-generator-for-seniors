
// LV_WORDS (4096 latviešu vārdi no LLVV) tiek ielādēts no faila vardi_lv.js.
// Garumzīmes tiek noņemtas ar cleanLatvian(), lai paroli varētu ievadīt jebkurā tastatūrā.

const EN_WORDS = [
    "cloud","river","stone","light","forest","eagle","storm","brave","swift","calm",
    "apple","bridge","castle","garden","harbor","island","lemon","mirror","orange","pillow",
    "rabbit","silver","tiger","violet","basket","candle","engine","falcon","lantern","marble",
    "ocean","palace","rocket","valley","winter","honey","piano","sunset","summer","meadow"
];

const FRASE_SYMBOLS = ['-', '_', '#', '@', '!', '*', '%'];
const END_SYMBOLS   = ['#', '@', '!', '*', '%'];

// Frāzes entropija pēc vārdu skaita (aprēķina buildPhrase, izmanto jav.js)
let lastPhraseEntropy = null;

// Frāzes daļas atcerēšanās palīgam: vārdi ar garumzīmēm, cipari un beigu simbols
let lastPhraseInfo = null;

function randomFrom(arr) {
    return arr[secureRandom(arr.length)];
}

// Lasa lietotāja pašizvēlētos vārdus no iestatījumiem
function getCustomWords() {
    const el = document.getElementById('customWords');
    if (!el || !el.value.trim()) return [];

    return el.value
        .split(',')
        .map(w => w.trim())
        .filter(w => w.length > 0)
        .slice(0, 5);
}

function cleanLatvian(word) {
    const map = {
        'ā':'a','č':'c','ē':'e','ģ':'g','ī':'i','ķ':'k',
        'ļ':'l','ņ':'n','š':'s','ū':'u','ž':'z',
        'Ā':'A','Č':'C','Ē':'E','Ģ':'G','Ī':'I','Ķ':'K',
        'Ļ':'L','Ņ':'N','Š':'S','Ū':'U','Ž':'Z'
    };
    return word.split('').map(c => map[c] || c).join('');
}

// Vārdu krātuve pēc valodas (izmanto arī "Uzlabot ievadīto")
function getWordPool(lang) {
    return lang === 'en' ? EN_WORDS : LV_WORDS.map(cleanLatvian);
}

// Vārdi ar garumzīmēm (frāzēm, lai atcerēšanās palīgs rādītu īstos vārdus)
function getDisplayPool(lang) {
    return lang === 'en' ? EN_WORDS : LV_WORDS;
}

function capitalize(w) {
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
}

/* Saliek gala frāzi. Vārdi NETIEK nogriezti: ja frāze ir īsāka par
   izvēlēto garumu, tiek pievienoti vēl vārdi (maks. 6).
   fixedCount = cik vārdus izvēlējās lietotājs (tie neienes nejaušību). */
function buildPhrase(words, pool, fixedCount) {
    const opts   = getOpts();
    const target = +lengthEl.value;
    const ws     = words.slice();

    const suffixLen = (opts.useNumbers ? 2 : 0) + (opts.useSymbols ? 1 : 0);
    const curLen = () => ws.join('').length + (opts.useSymbols ? ws.length - 1 : 0) + suffixLen;

    while (curLen() < target && ws.length < 6) {
        const w = randomFrom(pool);
        if (!ws.includes(w)) ws.push(w);
    }

    let phrase = '';
    ws.forEach((w, i) => {
        phrase += capitalize(cleanLatvian(w));
        if (opts.useSymbols && i < ws.length - 1) phrase += randomFrom(FRASE_SYMBOLS);
    });
    const digits = opts.useNumbers ? String(secureRandom(90) + 10) : '';
    const endSym = opts.useSymbols ? randomFrom(END_SYMBOLS) : '';
    phrase += digits + endSym;
    lastPhraseInfo = { words: ws.map(w => w.toLowerCase()), digits, endSym };

    // Godīga entropija: tikai nejauši izvēlētie elementi
    const randomWords = Math.max(0, ws.length - fixedCount);
    let bits = randomWords * Math.log2(pool.length);
    if (opts.useSymbols) bits += (ws.length - 1) * Math.log2(FRASE_SYMBOLS.length) + Math.log2(END_SYMBOLS.length);
    if (opts.useNumbers) bits += Math.log2(90);
    lastPhraseEntropy = bits;

    return phrase;
}

// Latviešu frāze (lokāls saraksts)
function generatePhraseLV(seedWord) {
    const pool = getDisplayPool('lv');
    let words = [];

    // Pašizvēlētie vārdi iestatījumos ir prioritāri
    const custom = getCustomWords();
    if (custom.length > 0) {
        words = custom.slice();
    } else if (seedWord) {
        words.push(seedWord);
    }
    const fixedCount = words.length;

    while (words.length < 3) {
        const w = randomFrom(pool);
        if (!words.includes(w)) words.push(w);
    }

    return buildPhrase(words, pool, fixedCount);
}

// Angļu frāze (Datamuse API)
async function generatePhraseEN(seedWord) {
    let words = [];
    let fixedCount = 0;

    // Pašizvēlētie vārdi: lieto tieši tos, bez API meklēšanas
    const custom = getCustomWords();
    if (custom.length > 0) {
        words = custom.map(w => w.toLowerCase());
        fixedCount = words.length;
    } else {
        try {
            const query = encodeURIComponent(seedWord ? seedWord.toLowerCase() : randomFrom(EN_WORDS));
            const response = await fetch(`https://api.datamuse.com/words?rel_syn=${query}&max=25`);
            if (!response.ok) throw new Error('API error');

            const data = await response.json();
            const suitable = data
                .filter(w => w.word.length >= 3 && w.word.length <= 9 && !w.word.includes(' '))
                .map(w => w.word);

            if (seedWord) { words.push(seedWord.toLowerCase()); fixedCount = 1; }

            while (words.length < 3 && suitable.length > 0) {
                const idx = secureRandom(suitable.length);
                const w = suitable.splice(idx, 1)[0];
                if (!words.includes(w)) words.push(w);
            }
        } catch (error) {
            console.error('Datamuse kļūda:', error);
        }
    }

    // Ja vēl nepietiek vārdu, papildina ar rezerves vārdiem
    while (words.length < 3) {
        const w = randomFrom(EN_WORDS);
        if (!words.includes(w)) words.push(w);
    }

    return buildPhrase(words, EN_WORDS, fixedCount);
}

async function generatePassphrase() {
    lastGenMode = 'phrase';
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'lv';
    const seedWord = userInput.value.trim() || null;

    // Rāda ielādes stāvokli angļu API gadījumā
    if (lang === 'en') {
        userInput.style.display = 'none';
        passwordEl.style.display = 'block';
        passwordEl.textContent = '⏳ ...';
    }

    let phrase;
    if (lang === 'lv') {
        phrase = generatePhraseLV(seedWord);
    } else {
        phrase = await generatePhraseEN(seedWord);
    }

    showPassword(phrase);
}
