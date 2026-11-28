// LV_WORDS (4096 vārdi no LLVV) tiek ielādēts no vardi_lv.js

const EN_WORDS = [
    "cloud","river","stone","light","forest","eagle","storm","brave","swift","calm",
    "apple","bridge","castle","garden","harbor","island","lemon","mirror","orange","pillow",
    "rabbit","silver","tiger","violet","basket","candle","engine","falcon","lantern","marble",
    "ocean","palace","rocket","valley","winter","honey","piano","sunset","summer","meadow"
];

const FRASE_SYMBOLS = ['-', '_', '#', '@', '!', '*', '%'];
const END_SYMBOLS   = ['#', '@', '!', '*', '%'];

// Frāzes entropija pēc vārdu skaita un dati atcerēšanās palīgam
let lastPhraseEntropy = null;
let lastPhraseInfo = null;

function randomFrom(arr) {
    return arr[secureRandom(arr.length)];
}

function getCustomWords() {
    return $('customWords').value.split(',').map(w => w.trim()).filter(Boolean).slice(0, 5);
}

// Garumzīmes tiek noņemtas, lai paroli varētu ievadīt jebkurā tastatūrā
const LV_MAP = { 'ā':'a','č':'c','ē':'e','ģ':'g','ī':'i','ķ':'k','ļ':'l','ņ':'n','š':'s','ū':'u','ž':'z' };

function cleanLatvian(word) {
    return word.replace(/[āčēģīķļņšūžĀČĒĢĪĶĻŅŠŪŽ]/g, c => {
        const r = LV_MAP[c.toLowerCase()];
        return c === c.toLowerCase() ? r : r.toUpperCase();
    });
}

function getWordPool(lang) {
    return lang === 'en' ? EN_WORDS : LV_WORDS.map(cleanLatvian);
}

function capitalize(w) {
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
}

function addUnique(words, pool, limit) {
    while (words.length < limit) {
        const w = randomFrom(pool);
        if (!words.includes(w)) words.push(w);
    }
}

// Frāzes garums ar simboliem starp vārdiem, cipariem un beigu simbolu
function phraseLength(parts, opts) {
    return parts.join('').length + (opts.useSymbols ? parts.length - 1 : 0) +
        (opts.useNumbers ? 2 : 0) + (opts.useSymbols ? 1 : 0);
}

function joinPhrase(parts, opts) {
    let phrase = parts.map((p, i) => i < parts.length - 1 && opts.useSymbols ? p + randomFrom(FRASE_SYMBOLS) : p).join('');
    const digits = opts.useNumbers ? String(secureRandom(90) + 10) : '';
    const endSym = opts.useSymbols ? randomFrom(END_SYMBOLS) : '';
    return { phrase: phrase + digits + endSym, digits, endSym };
}

// Vārdi netiek nogriezti. Ja frāze ir par īsu, pievieno vārdus (līdz 6).
// fixedCount ir lietotāja izvēlēto vārdu skaits, tie nedod nejaušību
function buildPhrase(words, pool, fixedCount) {
    const opts = getOpts();
    const ws = words.slice();

    while (phraseLength(ws, opts) < +lengthEl.value && ws.length < 6) {
        const w = randomFrom(pool);
        if (!ws.includes(w)) ws.push(w);
    }

    const { phrase, digits, endSym } = joinPhrase(ws.map(w => capitalize(cleanLatvian(w))), opts);
    lastPhraseInfo = { words: ws.map(w => w.toLowerCase()), digits, endSym };

    let bits = Math.max(0, ws.length - fixedCount) * Math.log2(pool.length);
    if (opts.useSymbols) bits += (ws.length - 1) * Math.log2(FRASE_SYMBOLS.length) + Math.log2(END_SYMBOLS.length);
    if (opts.useNumbers) bits += Math.log2(90);
    lastPhraseEntropy = bits;

    return phrase;
}

// Latviešu frāze no lokālā saraksta. Pašu vārdi iestatījumos ir prioritāri
function generatePhraseLV(seedWord) {
    const custom = getCustomWords();
    const words = custom.length ? custom : seedWord ? [seedWord] : [];
    const fixedCount = words.length;
    addUnique(words, LV_WORDS, 3);
    return buildPhrase(words, LV_WORDS, fixedCount);
}

// Angļu frāze ar Datamuse API sinonīmiem. Ja API nav pieejams, lieto rezerves vārdus
async function generatePhraseEN(seedWord) {
    let words = getCustomWords().map(w => w.toLowerCase());
    let fixedCount = words.length;

    if (!words.length) {
        try {
            const query = encodeURIComponent(seedWord ? seedWord.toLowerCase() : randomFrom(EN_WORDS));
            const response = await fetch(`https://api.datamuse.com/words?rel_syn=${query}&max=25`);
            if (!response.ok) throw new Error('API error');

            const suitable = (await response.json())
                .map(w => w.word)
                .filter(w => w.length >= 3 && w.length <= 9 && !w.includes(' '));

            if (seedWord) { words.push(seedWord.toLowerCase()); fixedCount = 1; }

            while (words.length < 3 && suitable.length > 0) {
                const w = suitable.splice(secureRandom(suitable.length), 1)[0];
                if (!words.includes(w)) words.push(w);
            }
        } catch (error) {
            console.error('Datamuse kļūda:', error);
        }
    }

    addUnique(words, EN_WORDS, 3);
    return buildPhrase(words, EN_WORDS, fixedCount);
}

async function generatePassphrase() {
    lastGenMode = 'phrase';
    const seedWord = userInput.value.trim() || null;

    if (currentLang === 'en') {
        userInput.style.display = 'none';
        passwordEl.style.display = 'block';
        passwordEl.textContent = '⏳ ...';
    }

    showPassword(currentLang === 'en' ? await generatePhraseEN(seedWord) : generatePhraseLV(seedWord));
}
