window.LFI = window.LFI || {};

(function () {
    const TOUR_STEPS = [
        {
            target: '#browser-url-wrap',
            title: { bn: '1. URL Address Bar', en: '1. URL Address Bar' },
            text: {
                bn: 'Ekhane ?page= ba ?file= parameter change kore server-er kache file request pathate paro.',
                en: 'Edit ?page= or ?file= here to send file inclusion requests to the simulated server.'
            }
        },
        {
            target: '#path-visualizer',
            title: { bn: '2. Path Resolution Visualizer', en: '2. Path Resolution Visualizer' },
            text: {
                bn: 'Protita "../" kivabe folder pop kore ar final path kothay jay ta ekhane live animated chip-e dekhabe.',
                en: 'See each "../" step pop folders from the web root and watch the final resolved path live.'
            }
        },
        {
            target: '#file-tree-aside',
            title: { bn: '3. Server View (File Tree)', en: '3. Server View (File Tree)' },
            text: {
                bn: 'Eta server-er internal file system. Tumi browser diye kono file hit korle ekhane highlight hobe!',
                en: 'This is the server\'s internal file system. Any file your request reaches highlights right here!'
            }
        },
        {
            target: '#mission-panel',
            title: { bn: '4. Rina Apu & Mission Panel', en: '4. Rina Apu & Mission Panel' },
            text: {
                bn: 'Ekhane tomar chapter objectives, 3-level hints, live Server Code, ar chapter quiz thakbe.',
                en: 'Track chapter objectives, reveal 3-level hints, inspect live Server Code, and take quizzes here.'
            }
        }
    ];

    let tourIdx = -1;
    let activeMobileTab = 'browser';

    function getLang() {
        return LFI.Lang ? LFI.Lang.get() : 'bn';
    }

    function positionSpotlight() {
        if (tourIdx < 0 || tourIdx >= TOUR_STEPS.length) return;
        const step = TOUR_STEPS[tourIdx];
        const target = document.querySelector(step.target);
        const overlay = document.getElementById('tour-overlay');
        const spot = document.getElementById('tour-spotlight');
        const card = document.getElementById('tour-card');
        if (!overlay || !spot || !card) return;

        if (!target || target.offsetParent === null) {
            spot.style.display = 'none';
            card.style.top = '50%';
            card.style.left = '50%';
            card.style.transform = 'translate(-50%, -50%)';
            return;
        }

        const rect = target.getBoundingClientRect();
        const pad = 6;
        spot.style.display = 'block';
        spot.style.top = `${Math.max(4, rect.top - pad)}px`;
        spot.style.left = `${Math.max(4, rect.left - pad)}px`;
        spot.style.width = `${rect.width + pad * 2}px`;
        spot.style.height = `${rect.height + pad * 2}px`;

        card.style.transform = 'none';
        const cardW = 300;
        const cardH = 180;
        let top = rect.bottom + 14;
        if (top + cardH > window.innerHeight - 16) {
            top = Math.max(16, rect.top - cardH - 14);
        }
        let left = rect.left;
        if (left + cardW > window.innerWidth - 16) {
            left = Math.max(16, window.innerWidth - cardW - 16);
        }
        card.style.top = `${top}px`;
        card.style.left = `${left}px`;
    }

    function renderTourStep() {
        const overlay = document.getElementById('tour-overlay');
        const titleEl = document.getElementById('tour-title');
        const bodyEl = document.getElementById('tour-text');
        const nextBtn = document.getElementById('tour-next-btn');
        const counterEl = document.getElementById('tour-step-counter');
        if (!overlay || tourIdx < 0 || tourIdx >= TOUR_STEPS.length) return;

        const lang = getLang();
        const step = TOUR_STEPS[tourIdx];
        if (titleEl) titleEl.textContent = step.title[lang];
        if (bodyEl) bodyEl.textContent = step.text[lang];
        if (counterEl) counterEl.textContent = `${tourIdx + 1} / ${TOUR_STEPS.length}`;
        if (nextBtn) {
            nextBtn.textContent = tourIdx === TOUR_STEPS.length - 1
                ? (LFI.t ? LFI.t('tourFinish') : 'Finish')
                : (LFI.t ? LFI.t('tourNext') : 'Next →');
        }

        overlay.classList.remove('hidden');
        positionSpotlight();
    }

    function startTour() {
        tourIdx = 0;
        renderTourStep();
    }

    function nextTourStep() {
        if (tourIdx < TOUR_STEPS.length - 1) {
            tourIdx++;
            renderTourStep();
        } else {
            endTour();
        }
    }

    function endTour() {
        tourIdx = -1;
        const overlay = document.getElementById('tour-overlay');
        if (overlay) overlay.classList.add('hidden');
        if (LFI.Progress) LFI.Progress.setTourDone(true);
    }

    // Glossary Tooltip
    function showGlossary(el) {
        const term = el.getAttribute('data-term');
        if (!term || !LFI.GLOSSARY || !LFI.GLOSSARY[term]) return;
        const tip = document.getElementById('glossary-tooltip');
        if (!tip) return;

        const lang = getLang();
        const entry = LFI.GLOSSARY[term];
        tip.innerHTML = `
            <div class="font-bold text-cyan-300 text-xs mb-1">${entry.title[lang]}</div>
            <div class="text-[11px] text-slate-200 leading-relaxed">${entry[lang]}</div>
        `;
        tip.classList.remove('hidden');

        const rect = el.getBoundingClientRect();
        const tipW = 260;
        let top = rect.bottom + 8;
        if (top + 110 > window.innerHeight) top = Math.max(8, rect.top - 105);
        let left = Math.min(window.innerWidth - tipW - 12, Math.max(12, rect.left));
        tip.style.top = `${top}px`;
        tip.style.left = `${left}px`;
    }

    function hideGlossary() {
        const tip = document.getElementById('glossary-tooltip');
        if (tip) tip.classList.add('hidden');
    }

    function bindGlossaryEvents() {
        document.addEventListener('mouseover', e => {
            const g = e.target.closest('.gloss');
            if (g) showGlossary(g);
        });
        document.addEventListener('mouseout', e => {
            if (e.target.closest('.gloss')) hideGlossary();
        });
        document.addEventListener('focusin', e => {
            const g = e.target.closest('.gloss');
            if (g) showGlossary(g);
        });
        document.addEventListener('focusout', e => {
            if (e.target.closest('.gloss')) hideGlossary();
        });
        document.addEventListener('click', e => {
            const g = e.target.closest('.gloss');
            if (g) {
                e.stopPropagation();
                showGlossary(g);
            } else {
                hideGlossary();
            }
        });
    }

    // Mobile Tabs (< md)
    function setMobileTab(tab) {
        activeMobileTab = tab;
        const isMobile = window.innerWidth < 768;
        const filesEl = document.getElementById('file-tree-aside');
        const browserEl = document.getElementById('browser-main');
        const missionEl = document.getElementById('mission-panel');
        const termEl = document.getElementById('terminal-panel');

        const map = {
            files: filesEl,
            browser: browserEl,
            mission: missionEl,
            terminal: termEl
        };

        Object.keys(map).forEach(key => {
            const el = map[key];
            if (!el) return;
            if (!isMobile) {
                el.classList.remove('mobile-hidden');
            } else {
                el.classList.toggle('mobile-hidden', key !== tab);
            }
        });

        document.querySelectorAll('[data-mobile-tab]').forEach(btn => {
            const k = btn.getAttribute('data-mobile-tab');
            if (k === tab) {
                btn.className = 'flex-1 py-2 text-xs font-bold text-emerald-400 border-t-2 border-emerald-400 bg-cyber-900 flex flex-col items-center gap-0.5';
            } else {
                btn.className = 'flex-1 py-2 text-xs font-medium text-slate-400 border-t-2 border-transparent hover:text-white flex flex-col items-center gap-0.5';
            }
        });
    }

    function bindGlobalKeys() {
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                if (tourIdx >= 0) endTour();
                if (typeof window.closeCheatSheet === 'function') window.closeCheatSheet();
                if (LFI.Mission) {
                    LFI.Mission.closeQuiz();
                    LFI.Mission.closeCertificate();
                    LFI.Mission.closeDefenderDrawer();
                }
                hideGlossary();
            }
        });
        window.addEventListener('resize', () => {
            if (tourIdx >= 0) positionSpotlight();
            setMobileTab(activeMobileTab);
        });
    }

    function init() {
        bindGlossaryEvents();
        bindGlobalKeys();
        setMobileTab('browser');

        const prog = LFI.Progress ? LFI.Progress.load() : { tourDone: true };
        if (!prog.tourDone && window.innerWidth >= 768) {
            setTimeout(startTour, 600);
        }
    }

    LFI.Tour = {
        init,
        start: startTour,
        next: nextTourStep,
        end: endTour,
        setMobileTab
    };
})();
