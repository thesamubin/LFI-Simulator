window.LFI = window.LFI || {};

(function () {
    const LANG_KEY = 'lfi.lang';

    const I18N = {
        bn: {
            appSubtitle: 'LFI Story Lab',
            chapterMap: 'Chapter Map',
            quickVectors: 'Quick Vectors',
            concept3d: '3D Concept',
            cheatSheet: 'Cheat Sheet',
            tourBtn: 'Tour',
            defenderBtn: 'Defender',
            modeStory: 'Story Mode',
            modeSandbox: 'Sandbox Mode',
            attackerView: 'Attacker View (Browser)',
            serverViewTree: 'Server View (File Tree)',
            serverViewTerminal: 'Server View — Admin Console',
            liveSession: 'Live Session',
            clear: 'Clear',
            hintBtn: 'Hint',
            quizBtn: 'Quiz Dao',
            nextChapterBtn: 'Next Chapter →',
            serverCodeTitle: 'Server Code: index.php',
            sandboxTitle: 'Sandbox — Free Practice',
            sandboxDesc: 'Ekhane kono mission limitation nai. Quick Vectors, Terminal ar Defender panel icchemoto try koro!',
            objectivesTitle: 'Mission Objectives',
            completedLabel: 'Completed',
            heroTitle: 'Operation Paper Trail',
            heroTag: 'Interactive LFI Security Lab',
            heroSetup: 'Tumi ArenaWebSec-e ekjon notun Security Intern. Tomar mentor Rina Apu tomake ekta live web app audit korte diyechen — jekhane receptionist-er moto server-o bhul folder-er file ene dey!',
            startContinue: 'Start / Continue',
            sandboxModeBtn: 'Sandbox Mode',
            concept3dBtn: '3D Concept (Ch 0)',
            resetProgressBtn: 'Reset All Progress',
            answerKeyTitle: 'Instructor Answer Key (Spoiler!)',
            tabBrowser: 'Browser',
            tabMission: 'Mission',
            tabFiles: 'Files',
            tabTerminal: 'Terminal',
            tourNext: 'Poroborti →',
            tourFinish: 'Shuru Koro ✓',
            tourSkip: 'Skip',
            quizSubmit: 'Answer Check Koro',
            quizNext: 'Continue',
            certOpen: 'Certificate Dekho'
        },
        en: {
            appSubtitle: 'LFI Story Lab',
            chapterMap: 'Chapter Map',
            quickVectors: 'Quick Vectors',
            concept3d: '3D Concept',
            cheatSheet: 'Cheat Sheet',
            tourBtn: 'Tour',
            defenderBtn: 'Defender',
            modeStory: 'Story Mode',
            modeSandbox: 'Sandbox Mode',
            attackerView: 'Attacker View (Browser)',
            serverViewTree: 'Server View (File Tree)',
            serverViewTerminal: 'Server View — Admin Console',
            liveSession: 'Live Session',
            clear: 'Clear',
            hintBtn: 'Hint',
            quizBtn: 'Take Quiz',
            nextChapterBtn: 'Next Chapter →',
            serverCodeTitle: 'Server Code: index.php',
            sandboxTitle: 'Sandbox — Free Practice',
            sandboxDesc: 'No mission restrictions here. Freely test Quick Vectors, the Admin Console, and Defender patches!',
            objectivesTitle: 'Mission Objectives',
            completedLabel: 'Completed',
            heroTitle: 'Operation Paper Trail',
            heroTag: 'Interactive LFI Security Lab',
            heroSetup: 'You just joined ArenaWebSec as a Security Intern. Your mentor Rina Apu asked you to audit a web portal whose server blindly fetches files like an unguarded receptionist!',
            startContinue: 'Start / Continue',
            sandboxModeBtn: 'Sandbox Mode',
            concept3dBtn: '3D Concept (Ch 0)',
            resetProgressBtn: 'Reset All Progress',
            answerKeyTitle: 'Instructor Answer Key (Spoiler!)',
            tabBrowser: 'Browser',
            tabMission: 'Mission',
            tabFiles: 'Files',
            tabTerminal: 'Terminal',
            tourNext: 'Next →',
            tourFinish: 'Get Started ✓',
            tourSkip: 'Skip',
            quizSubmit: 'Check Answer',
            quizNext: 'Continue',
            certOpen: 'View Certificate'
        }
    };

    const GLOSSARY = {
        include: {
            title: { bn: 'PHP include()', en: 'PHP include()' },
            bn: 'PHP-r ekta function ja onno kono file-er code ba content niye eshe run kore. User input check na korle etai LFI toiri kore.',
            en: 'A PHP function that loads and executes another file. Passing unsanitized user input into it causes LFI.'
        },
        traversal: {
            title: { bn: 'Directory Traversal (../)', en: 'Directory Traversal (../)' },
            bn: '"../" mane parent (ek dhap uporer) folder-e jaowa. Library-r ek shelf pichone jowar moto!',
            en: '"../" moves one directory up to the parent folder, letting input escape the intended web folder.'
        },
        webroot: {
            title: { bn: 'Web Root', en: 'Web Root' },
            bn: 'Server-er shei folder jekhan theke website-er public page-gulo serve hoy (jemn /var/www/html ba C:\\xampp\\htdocs).',
            en: 'The base folder where public website files live (e.g., /var/www/html or C:\\xampp\\htdocs).'
        },
        wrapper: {
            title: { bn: 'PHP Wrapper (php://filter)', en: 'PHP Wrapper (php://filter)' },
            bn: 'PHP-r built-in stream wrapper ja file execute howar agei data transform (jemn Base64 encode) korte pare.',
            en: 'A built-in PHP stream protocol that can transform a file (e.g., Base64 encode) before PHP executes it.'
        },
        base64: {
            title: { bn: 'Base64 Encoding', en: 'Base64 Encoding' },
            bn: 'Text ba binary data-ke safe ASCII character-e convert korar poddhoti — encryption noy, decode korlei original code dekha jay.',
            en: 'A text encoding format (not encryption!) used here so PHP source code prints safely instead of running.'
        },
        allowlist: {
            title: { bn: 'Allow-list', en: 'Allow-list' },
            bn: 'Sudhu age theke fixed kora safe file name-gulo (e.g. home.php, about.php) allow kora — LFI bondho korar sobcheye safe upay.',
            en: 'Accepting only an explicit list of known safe filenames — the safest defense against LFI.'
        },
        basename: {
            title: { bn: 'basename()', en: 'basename()' },
            bn: 'Path theke folder part kete sudhu shesher file name rakhe. Directory traversal atkay, kintu same folder-er config.php risk theke jay.',
            en: 'Strips directory parts and keeps only the filename. Stops ../, though files in the same folder remain reachable.'
        },
        realpath: {
            title: { bn: 'realpath() + Boundary Check', en: 'realpath() + Boundary Check' },
            bn: 'Sob "../" resolve kore real path ber kore, tarpor check kore path-ta web root-er bhetore ache kina.',
            en: 'Resolves all "../" segments into a canonical path and verifies it stays inside the web root directory.'
        }
    };

    function getLang() {
        try {
            const saved = localStorage.getItem(LANG_KEY);
            return saved === 'en' ? 'en' : 'bn';
        } catch (e) {
            return 'bn';
        }
    }

    function applyToDOM(lang) {
        document.documentElement.lang = lang;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (key) el.textContent = t(key, lang);
        });
        document.querySelectorAll('[data-lang-btn]').forEach(btn => {
            const btnLang = btn.getAttribute('data-lang-btn');
            if (btnLang === lang) {
                btn.className = 'px-2 py-0.5 text-[11px] font-bold rounded bg-emerald-600 text-white shadow';
            } else {
                btn.className = 'px-2 py-0.5 text-[11px] font-semibold rounded text-slate-400 hover:text-white';
            }
        });
    }

    function setLang(lang) {
        const normalized = lang === 'en' ? 'en' : 'bn';
        try {
            localStorage.setItem(LANG_KEY, normalized);
        } catch (e) {
            // Ignore
        }
        applyToDOM(normalized);
        window.dispatchEvent(new CustomEvent('lang:change', { detail: { lang: normalized } }));
        return normalized;
    }

    function t(key, langOverride) {
        const lang = langOverride || getLang();
        return (I18N[lang] && I18N[lang][key]) || I18N.bn[key] || key;
    }

    LFI.I18N = I18N;
    LFI.GLOSSARY = GLOSSARY;
    LFI.t = t;
    LFI.Lang = {
        get: getLang,
        set: setLang,
        apply: () => applyToDOM(getLang())
    };
})();
