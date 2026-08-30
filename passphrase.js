// ═══════════════════════════════════════════════════════════════
// passphrase.js — Frāžu ģenerators (GALVENAIS piedāvājums)
//
// Lieto GALVENO ievades lauku (#userInput):
//   • Tukšs lauks → pilnīgi nejauša frāze
//   • Ievadīts vārds → frāze veidota ap šo vārdu (kā "sēkla")
//
// Latviešu → lokāls vārdu saraksts (~150 vārdi, bez garumzīmēm)
// Angļu    → Datamuse API (bezmaksas, bez atslēgas, WordNet dati)
// ═══════════════════════════════════════════════════════════════

const LV_WORDS = [
    "suns","kaks","zivs","putns","lauva","laci","vilks","lapsa","zirgs",
    "govs","kaza","aita","zaits","ezis","bebrs","delfin","varna","zoss",
    "pile","gailis","vista","bite","skudra","taurins","musa",
    "maja","istaba","virtuve","durvis","logs","jumts","siena","grids",
    "pagalms","darzs","koks","zieds","zale","lapa","sakne","auglis",
    "oga","sene","priede","berzs","ozols","liepa","egle","krums","roze",
    "saule","meness","zvaigzne","debess","maks","lietus","sniegs","vejs",
    "ledus","upe","ezers","jura","kalns","mez","lauks","smiltis","akmens",
    "zeme","uguns","udens","gaiss","gaisma","siltums","aukstums",
    "sarkans","zils","zals","dzeltens","balts","melns","peleks","violets",
    "oranss","rozas","bruns","spozs","silts","auksts","liels","mazs",
    "garss","iss","stiprs","gudrs","jautrs","kluss","tirs","atrs","viegls",
    "maize","piens","ola","siers","sviests","medus","cukurs","sals",
    "zupa","salats","torte","kafija","teja","rieksts",
    "skriesana","peldesana","dejosana","dziedasana","spele","musika",
    "sports","futbols","basketbols","teniss",
    "draugs","gimene","berns","kolega","pilseta","laime","smiekli",
    "ekrans","dators","telefons","kamera","klaviatura","pele",
    "auto","velosipeds","autobus","vilciens","laiva",
    "skola","darbs","veikals","parks","restoran","biblioteka","stadions"
];

const FRASE_SYMBOLS = ['-', '_', '#', '@', '!', '*', '%'];

function randomFrom(arr) {
    return arr[secureRandom(arr.length)];
}

// ── Lasa lietotāja pašizvēlētos vārdus no iestatījumiem ──
function getCustomWords() {
    const el = document.getElementById('customWords');
    if (!el || !el.value.trim()) return [];

    return el.value
        .split(',')
        .map(w => w.trim())
        .filter(w => w.length > 0)
        .slice(0, 5); // maksimums 5 vārdi, lai parole nekļūtu pārāk gara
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

// ── Saliek gala frāzi no vārdu saraksta ──
function buildPhrase(words) {
    const opts = getOpts();

    const capitalized = words.map(w =>
        w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    );

    let parts = [];
    capitalized.forEach((w, i) => {
        parts.push(w);
        if (opts.useSymbols && i < capitalized.length - 1) {
            parts.push(randomFrom(FRASE_SYMBOLS));
        }
    });

    let phrase = parts.join('');

    if (opts.useNumbers) {
        phrase += String(secureRandom(90) + 10);
    }
    if (opts.useSymbols) {
        phrase += randomFrom(FRASE_SYMBOLS.filter(s => s !== '-' && s !== '_'));
    }

    const targetLen = +lengthEl.value;
    if (phrase.length > targetLen) {
        phrase = phrase.substring(0, targetLen);
    }
    // Ja par īsu — pievieno vēl vienu vārdu
    while (phrase.length < targetLen - 4 && words.length < 6) {
        const extra = randomFrom(LV_WORDS);
        if (!words.includes(extra)) {
            words.push(extra);
            return buildPhrase(words);
        }
        break;
    }

    return phrase;
}

// ── Latviešu frāze (lokāls saraksts) ──
function generatePhraseLV(seedWord) {
    let words = [];

    // Pašizvēlētie vārdi iestatījumos ir prioritāri
    const custom = getCustomWords();
    if (custom.length > 0) {
        words = custom.map(cleanLatvian);
    } else if (seedWord) {
        words.push(cleanLatvian(seedWord));
    }

    while (words.length < 3) {
        const w = randomFrom(LV_WORDS);
        if (!words.includes(w)) words.push(w);
    }

    return buildPhrase(words);
}

// ── Angļu frāze (Datamuse API) ──
async function generatePhraseEN(seedWord) {
    let words = [];
    const fallback = ['cloud','river','stone','light','forest','eagle','storm','brave','swift','calm'];

    // Pašizvēlētie vārdi — lieto tieši tos, bez API meklēšanas
    const custom = getCustomWords();
    if (custom.length > 0) {
        words = custom.map(w => w.toLowerCase());
    } else {
        try {
            const query = encodeURIComponent(seedWord ? seedWord.toLowerCase() : randomFrom(fallback));
            const response = await fetch(`https://api.datamuse.com/words?rel_syn=${query}&max=25`);
            if (!response.ok) throw new Error('API error');

            const data = await response.json();
            const suitable = data
                .filter(w => w.word.length >= 3 && w.word.length <= 9 && !w.word.includes(' '))
                .map(w => w.word);

            if (seedWord) words.push(seedWord.toLowerCase());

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
        const w = randomFrom(fallback);
        if (!words.includes(w)) words.push(w);
    }

    return buildPhrase(words);
}

// ── Galvenā funkcija — izsauc pareizo valodu ──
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