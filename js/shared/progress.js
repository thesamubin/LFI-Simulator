window.LFI = window.LFI || {};

(function () {
    const STORAGE_KEY = 'lfi.progress.v1';
    const CHAPTER_ORDER = ['ch0', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8'];

    function defaultState() {
        return {
            completed: {},
            quiz: {},
            current: 'ch1',
            flags: [],
            name: '',
            tourDone: false
        };
    }

    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return defaultState();
            const parsed = JSON.parse(raw);
            const def = defaultState();
            return {
                completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
                quiz: parsed.quiz && typeof parsed.quiz === 'object' ? parsed.quiz : {},
                current: CHAPTER_ORDER.includes(parsed.current) ? parsed.current : def.current,
                flags: Array.isArray(parsed.flags) ? parsed.flags : [],
                name: typeof parsed.name === 'string' ? parsed.name : '',
                tourDone: Boolean(parsed.tourDone)
            };
        } catch (e) {
            return defaultState();
        }
    }

    function save(data) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            // Ignore storage errors in restricted contexts
        }
        window.dispatchEvent(new CustomEvent('progress:change', { detail: data }));
        return data;
    }

    function isUnlocked(id, dataOverride) {
        const data = dataOverride || load();
        if (id === 'ch0' || id === 'ch1') return true;
        const idx = CHAPTER_ORDER.indexOf(id);
        if (idx <= 1) return true;
        const prevId = CHAPTER_ORDER[idx - 1];
        return Boolean(data.completed[prevId]);
    }

    function highestUnlocked(dataOverride) {
        const data = dataOverride || load();
        let highest = 'ch1';
        for (let i = 1; i < CHAPTER_ORDER.length; i++) {
            if (isUnlocked(CHAPTER_ORDER[i], data)) {
                highest = CHAPTER_ORDER[i];
            }
        }
        return highest;
    }

    function completeChapter(id) {
        const data = load();
        data.completed[id] = true;
        const idx = CHAPTER_ORDER.indexOf(id);
        if (idx >= 0 && idx < CHAPTER_ORDER.length - 1) {
            const nextId = CHAPTER_ORDER[idx + 1];
            if (data.current === id || id === 'ch0' && data.current === 'ch1') {
                data.current = nextId === 'ch0' ? 'ch1' : nextId;
            }
        }
        return save(data);
    }

    function passQuiz(id) {
        const data = load();
        data.quiz[id] = true;
        return save(data);
    }

    function addFlag(flag) {
        if (!flag) return load();
        const data = load();
        if (!data.flags.includes(flag)) {
            data.flags.push(flag);
            save(data);
        }
        return data;
    }

    function setCurrent(id) {
        if (!CHAPTER_ORDER.includes(id)) return load();
        const data = load();
        data.current = id;
        return save(data);
    }

    function setName(name) {
        const data = load();
        data.name = (name || '').trim();
        return save(data);
    }

    function setTourDone(done) {
        const data = load();
        data.tourDone = done !== false;
        return save(data);
    }

    function resetAll() {
        const fresh = defaultState();
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (e) {
            // Ignore
        }
        return save(fresh);
    }

    LFI.Progress = {
        CHAPTER_ORDER,
        load,
        save,
        completeChapter,
        passQuiz,
        isUnlocked,
        highestUnlocked,
        addFlag,
        setCurrent,
        setName,
        setTourDone,
        resetAll
    };
})();
