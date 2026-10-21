const translations = {
    lv: {
        navHome: 'Sākums', navAbout: 'Par lapu',
        logoText: 'DrošaParole',
        mainTitle: 'Tava digitālā drošība ir svarīga',
        cardTitle: 'Paroļu Ģenerators',
        cardDescription: 'Izveido drošas paroles vai uzlabo savu paroli vienā klikšķī!',
        cardButton: 'Sākt ģenerēt',
        aboutTitle: 'Par šo lapu:',
        aboutText: 'Šī mājaslapa izveidota, lai palīdzētu ikvienam, arī tiem, kam tehnoloģijas nešķiet vienkāršas, izveidot drošas un viegli atceramas paroles bez sarežģītiem terminiem vai liekas piepūles.',
        aboutText2: 'Īpaša uzmanība pievērsta vecāka gājuma lietotājiem: skaidri paskaidrojumi, liels teksts un iespēja izvēlēties starp nejaušu paroli vai viegli iegaumējamu frāzi. Visas paroles tiek izveidotas tieši jūsu pārlūkā, un mēs tās nekad neredzam vai nesaglabājam.',

        demoLabel: 'Izmēģini pats, cik droša ir tava ideja?',
        demoPlaceholder: 'Sāc rakstīt šeit...',
        demoIdle: 'Sāc rakstīt, lai redzētu...',
        demoWeak: 'Vāja. Pievieno vairāk rakstzīmju',
        demoMedium: 'Vidēja. Mēģini pievienot ciparu vai simbolu',
        demoGood: 'Laba! Turpini šādā garā',
        demoStrong: 'Ļoti droša!',

        featuresTitle: 'Kāpēc izvēlēties mūs?',
        featuresSubtitle: 'Veidots ar domu par vienkāršību un drošību',
        feature1Title: 'Droša ģenerēšana',
        feature1Text: 'Jūsu paroles tiek izveidotas tieši jūsu ierīcē. Mēs nekad tās nesaglabājam.',
        feature2Title: 'Viegli iegaumēt',
        feature2Text: 'Izvēlieties starp vārdiem vai simboliem, atkarībā no tā, kā jums ērtāk atcerēties.',
        feature3Title: 'Ātri un vienkārši',
        feature3Text: 'Viena poga, un jūsu jaunā drošā parole ir gatava lietošanai.',
        feature4Title: 'Pārbaude pret noplūdēm',
        feature4Text: 'Rīks pārbauda, vai parole nav atrasta zināmās datu noplūdēs, un pašu paroli nekur nenosūta.',

        genTitle: 'Paroļu Ģenerators',
        genSubtitle: 'Izveido drošu paroli vai pārbaudi savu esošo',
        inputPlaceholder: 'Ievadi savu paroli vai izveido jaunu...',

        inputHint: 'Ievadi vārdu vai savu esošo paroli, vai atstāj tukšu pilnīgai nejaušībai.',
        btnPhraseBadge: 'ieteicams',
        btnSettings: 'Papildu iestatījumi (garums, simboli...)',
        statsRandomness: 'Nejaušības līmenis',
        statsMemory: 'Viegli atcerēties?',
        memEasy: 'Viegli',
        memMedium: 'Vidēji',
        memHard: 'Grūti',
        memUnknown: 'Grūti pateikt',

        drawerCustomWords: 'Pielāgoti vārdi frāzei',
        customWordsHint: 'Ieraksti vienu vai vairākus vārdus, kurus vēlies iekļaut savā frāzē (atdali ar komatu).',
        customWordsPlaceholder: 'Piem. suns, saule, māja',
        optForceSimple: 'Parasta parole (bez frāzēm)',
        optNoAmbiguous: 'Izslēgt līdzīgas rakstzīmes (1, l, I, 0, O)',

        drawerAppearance: 'Izskats',
        optLightTheme: 'Gaišs noformējums',

        drawerExpert: 'Eksperta režīms',
        expertHint: 'Rāda pilnas tehniskās detaļas, tai skaitā entropiju, jaucējkodu, kombināciju skaitu un uzlaušanas laiku pie dažādiem uzbrukumu ātrumiem.',
        optExpertMode: 'Ieslēgt eksperta režīmu',

        expertPanelTitle: 'Tehniskās detaļas',
        expEntropyLabel: 'Precīza entropija',
        expPoolLabel: 'Rakstzīmju kopas lielums',
        expCombLabel: 'Iespējamās kombinācijas',
        expCharsUnit: 'iespējamās rakstzīmes',
        expSpeedTitle: 'Uzlaušanas laiks pie dažādiem ātrumiem',
        expSpeedOnline: 'Tiešsaistes uzbrukums (~10/sek)',
        expSpeedOffline: 'Bezsaistes GPU (~10 mljrd/sek)',
        expSpeedCluster: 'Superdatoru klasteris (~1 trilj/sek)',
        expHashTitle: 'SHA-1 jaucējkods (aprēķināts lokāli)',
        expHashNote: 'HaveIBeenPwned pārbaudei tiek nosūtīti tikai pirmie 5 simboli (k-anonimitāte):',

        randomEasy: 'Viegli',
        randomHard: 'Ļoti grūti',

        drawerTitle: 'Iestatījumi',
        drawerLength: 'Paroles garums',
        drawerChars: 'Rakstzīmes',
        drawerPhrase: 'Frāžu palīgs',
        drawerOther: 'Citi iestatījumi',
        optUpper: 'Lielie burti', optLower: 'Mazie burti',
        optNumbers: 'Cipari', optSymbols: 'Simboli',
        optAutoCheck: 'Automātiska noplūžu pārbaude',
        optShowStats: 'Rādīt statistiku',
        phraseHint: 'Ievadi vārdu, lai frāze to iekļautu, vai atstāj tukšu pilnīgi nejaušai frāzei.',
        phrasePlaceholder: 'Piem. suns, māja, saule...',
        btnPhrase: 'Ģenerēt frāzi',

        btnGenerate: 'Ģenerēt jaunu paroli',
        btnImprove: 'Uzlabot ievadīto',
        btnCheck: 'Pārbaudīt',

        statsStrength: 'Paroles stiprums',
        statsLength: 'Garums', statsEntropy: 'Entropija', statsChars: 'Rakstzīmju veidi',
        charsUnit: 'zīmes',
        charLower: 'a–z', charUpper: 'A–Z', charNumbers: '0–9', charSymbols: '!@#',

        strengthWeak: 'Vāja', strengthMedium: 'Vidēja',
        strengthGood: 'Laba', strengthStrong: 'Ļoti stipra',

        explainWeak:   'Šī parole ir vāja. To var uzlauzt dažās sekundēs. Lūdzu, izvēlies garāku paroli vai pievieno simbolus.',
        explainMedium: 'Vidēja parole. Labāka, bet vēl var uzlabot. Mēģini pievienot lielākos burtus vai simbolus.',
        explainGood:   'Laba parole! Uzbrucējam vajadzētu daudzus gadus, lai to uzlauztu.',
        explainStrong: 'Lieliski! Šī parole ir ļoti droša. To uzlauzt praktiski nav iespējams.',
        explainBreached: 'Šī parole jau ir atrasta datu noplūdēs, tāpēc uzbrucēji to var uzminēt uzreiz. Lūdzu, neizmanto to!',
        breachTime: 'Var uzminēt uzreiz',

        timeLess1sec: 'Mazāk par sekundi',
        timeSec: 'sekundes', timeMin: 'minūtes', timeHrs: 'stundas',
        timeDays: 'dienas', timeYrs: 'gadi', timeCent: 'gadsimti',
        timeMil: 'miljoni gadu', timeBil: 'miljardi gadu', timeTril: 'Vairāk nekā triljoni gadu',

        hibpLabel: 'Noplūdes',
        hibpChecking: 'Pārbauda...',
        hibpFound: '⚠ Atrasta',
        hibpSafe: '✓ Nav atrasta',
        hibpError: '⚠ Kļūda',

        memTitle: 'Kā to atcerēties?',
        memHintIntro: 'Iedomājies ainu ar šiem vārdiem:',
        memHintEnd: 'Beigās pievieno',
        memHintSep: 'Starp vārdiem ir simboli, un katrs vārds sākas ar lielo burtu.',
        memHintImproved: 'Parole veidota no tava teksta, tāpēc to ir vieglāk atcerēties. Ja vēlies, to var pierakstīt un glabāt drošā vietā mājās.',
        memHintOther: 'Šādu paroli grūti iegaumēt. To var pierakstīt un glabāt drošā vietā mājās.',
        btnPrint: 'Drukāt paroles kartīti',
        printTitle: 'Mana parole',
        printWhere: 'Kur to izmantoju (piemēram, e-pasts):',
        printPassword: 'Parole:',
        printDate: 'Izveidota:',
        printTip1: 'Glabā šo lapu drošā vietā mājās, nevis blakus datoram.',
        printTip2: 'Katrai vietnei izmanto citu paroli.',
        printTip3: 'Nekad nevienam nesaki savu paroli, arī ja zvana "no bankas".',
        textSmaller: 'Samazināt tekstu',
        textLarger: 'Palielināt tekstu',

        notificationCopied: 'Nokopēts!',
        clearBtnTitle: 'Notīrīt un rakstīt no jauna',
        alertEmpty: 'Ievadi tekstu augšējā laukā!',
        alertCopyFail: 'Neizdevās nokopēt!'
    },
    en: {
        navHome: 'Home', navAbout: 'About',
        logoText: 'SafePassword',
        mainTitle: 'Your digital security matters',
        cardTitle: 'Password Generator',
        cardDescription: 'Create secure passwords or improve your existing one in one click!',
        cardButton: 'Start generating',
        aboutTitle: 'About this site:',
        aboutText: 'This website was built to help everyone, including those who find technology intimidating, create secure, memorable passwords without complicated terms or unnecessary effort.',
        aboutText2: 'Special attention was given to older users: clear explanations, large text, and the choice between a random password or an easy-to-remember phrase. Every password is created right in your browser, and we never see or store it.',

        demoLabel: 'Try it yourself, how secure is your idea?',
        demoPlaceholder: 'Start typing here...',
        demoIdle: 'Start typing to see...',
        demoWeak: 'Weak. Add more characters',
        demoMedium: 'Medium. Try adding a number or symbol',
        demoGood: 'Good! Keep going like this',
        demoStrong: 'Very secure!',

        featuresTitle: 'Why choose us?',
        featuresSubtitle: 'Built with simplicity and security in mind',
        feature1Title: 'Secure generation',
        feature1Text: 'Your passwords are created right on your device. We never store them.',
        feature2Title: 'Easy to remember',
        feature2Text: 'Choose between words or symbols, whatever is easier for you to recall.',
        feature3Title: 'Fast and simple',
        feature3Text: 'One button, and your new secure password is ready to use.',
        feature4Title: 'Breach check',
        feature4Text: 'The tool checks whether a password appears in known data breaches without ever sending the password itself.',

        genTitle: 'Password Generator',
        genSubtitle: 'Create a secure password or check your existing one',
        inputPlaceholder: 'Enter your password or create a new one...',

        inputHint: 'Enter a word or your existing password, or leave blank for full randomness.',
        btnPhraseBadge: 'recommended',
        btnSettings: 'More settings (length, symbols...)',
        statsRandomness: 'Randomness level',
        statsMemory: 'Easy to remember?',
        memEasy: 'Easy',
        memMedium: 'Medium',
        memHard: 'Hard',
        memUnknown: 'Hard to say',

        drawerCustomWords: 'Custom words for phrase',
        customWordsHint: 'Enter one or more words you want included in your phrase (separate with commas).',
        customWordsPlaceholder: 'E.g. dog, sun, house',
        optForceSimple: 'Regular password (no phrases)',
        optNoAmbiguous: 'Exclude similar characters (1, l, I, 0, O)',

        drawerAppearance: 'Appearance',
        optLightTheme: 'Light theme',

        drawerExpert: 'Expert mode',
        expertHint: 'Shows full technical details, including entropy, hash, combination count, and crack time at different attack speeds.',
        optExpertMode: 'Enable expert mode',

        expertPanelTitle: 'Technical details',
        expEntropyLabel: 'Precise entropy',
        expPoolLabel: 'Character pool size',
        expCombLabel: 'Possible combinations',
        expCharsUnit: 'possible characters',
        expSpeedTitle: 'Crack time at different speeds',
        expSpeedOnline: 'Online attack (~10/sec)',
        expSpeedOffline: 'Offline GPU (~10 billion/sec)',
        expSpeedCluster: 'Supercomputer cluster (~1 trillion/sec)',
        expHashTitle: 'SHA-1 hash (computed locally)',
        expHashNote: 'Only the first 5 characters are sent to HaveIBeenPwned (k-anonymity):',

        randomEasy: 'Easy',
        randomHard: 'Very hard',

        drawerTitle: 'Settings',
        drawerLength: 'Password length',
        drawerChars: 'Characters',
        drawerPhrase: 'Phrase helper',
        drawerOther: 'Other settings',
        optUpper: 'Uppercase', optLower: 'Lowercase',
        optNumbers: 'Numbers', optSymbols: 'Symbols',
        optAutoCheck: 'Auto breach check',
        optShowStats: 'Show statistics',
        phraseHint: 'Enter a word to include it in the phrase, or leave empty for a random phrase.',
        phrasePlaceholder: 'E.g. dog, house, sun...',
        btnPhrase: 'Generate phrase',

        btnGenerate: 'Generate new password',
        btnImprove: 'Improve entered text',
        btnCheck: 'Check',

        statsStrength: 'Password strength',
        statsLength: 'Length', statsEntropy: 'Entropy', statsChars: 'Character types',
        charsUnit: 'chars',
        charLower: 'a–z', charUpper: 'A–Z', charNumbers: '0–9', charSymbols: '!@#',

        strengthWeak: 'Weak', strengthMedium: 'Medium',
        strengthGood: 'Good', strengthStrong: 'Very strong',

        explainWeak:   'This password is weak. It can be cracked in seconds. Please choose a longer password or add symbols.',
        explainMedium: 'Medium password. Better, but can still be improved. Try adding uppercase letters or symbols.',
        explainGood:   'Good password! An attacker would need many years to crack it.',
        explainStrong: 'Excellent! This password is very strong. Practically impossible to crack.',
        explainBreached: 'This password has already appeared in data breaches, so attackers can guess it instantly. Please do not use it!',
        breachTime: 'Can be guessed instantly',

        timeLess1sec: 'Less than a second',
        timeSec: 'seconds', timeMin: 'minutes', timeHrs: 'hours',
        timeDays: 'days', timeYrs: 'years', timeCent: 'centuries',
        timeMil: 'million years', timeBil: 'billion years', timeTril: 'More than trillions of years',

        hibpLabel: 'Breaches',
        hibpChecking: 'Checking...',
        hibpFound: '⚠ Found',
        hibpSafe: '✓ Not found',
        hibpError: '⚠ Error',

        memTitle: 'How to remember it?',
        memHintIntro: 'Picture a scene with these words:',
        memHintEnd: 'At the end add',
        memHintSep: 'There are symbols between the words, and each word starts with a capital letter.',
        memHintImproved: 'This password is based on your own text, so it is easier to remember. If you like, you can write it down and keep it in a safe place at home.',
        memHintOther: 'This password is hard to memorise. You can write it down and keep it in a safe place at home.',
        btnPrint: 'Print password card',
        printTitle: 'My password',
        printWhere: 'Where I use it (e.g. e-mail):',
        printPassword: 'Password:',
        printDate: 'Created:',
        printTip1: 'Keep this page in a safe place at home, not next to the computer.',
        printTip2: 'Use a different password for every website.',
        printTip3: 'Never tell anyone your password, even if they call "from the bank".',
        textSmaller: 'Smaller text',
        textLarger: 'Larger text',

        notificationCopied: 'Copied!',
        clearBtnTitle: 'Clear and type again',
        alertEmpty: 'Please enter text in the field above!',
        alertCopyFail: 'Failed to copy!'
    }
};

let currentLang = 'lv';

function loadLanguage() {
    const saved = localStorage.getItem('language');
    if (saved === 'lv' || saved === 'en') currentLang = saved;
    updateLanguage();
}

function changeLanguage(lang) {
    if (lang === currentLang) return;
    currentLang = lang;
    localStorage.setItem('language', lang);
    updateLanguage();
}

function updateLanguage() {
    const t = translations[currentLang];
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.dataset.i18n;
        if (t[key]) el.textContent = t[key];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.dataset.i18nPlaceholder;
        if (t[key]) el.placeholder = t[key];
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.dataset.i18nTitle;
        if (t[key]) { el.title = t[key]; el.setAttribute('aria-label', t[key]); }
    });
    document.documentElement.lang = currentLang;
    if (typeof refreshStrength === 'function') refreshStrength();
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => changeLanguage(btn.dataset.lang));
    });
    loadLanguage();
});

function getCurrentTranslations() { return translations[currentLang]; }