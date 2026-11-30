window.LFI = window.LFI || {};

(function () {
    const REPLAY_PAYLOADS = [
        '../../../etc/passwd',
        '../../../proc/self/environ',
        'php://filter/convert.base64-encode/resource=config.php',
        'config.php',
        'about.php'
    ];

    const PATCH_OPTIONS = [
        {
            id: 'none',
            label: { bn: 'No Patch (Vulnerable)', en: 'No Patch (Vulnerable)' },
            desc: {
                bn: 'Kono validation nei — je kono file ar traversal chole.',
                en: 'No validation — arbitrary traversal and wrappers work.'
            }
        },
        {
            id: 'basename',
            label: { bn: 'basename() Only', en: 'basename() Only' },
            desc: {
                bn: '../ strip kore, kintu same folder-er config.php ekhono include hoy.',
                en: 'Strips ../, but files inside the web folder (config.php) still execute.'
            }
        },
        {
            id: 'realpath',
            label: { bn: 'realpath() + Web-Root Check', en: 'realpath() + Web-Root Check' },
            desc: {
                bn: 'Web root-er baire jawa ar wrapper block kore, kintu config.php allow kore.',
                en: 'Blocks traversal outside web root and wrappers; config.php still executes.'
            }
        },
        {
            id: 'allowlist',
            label: { bn: 'Strict Allow-list (Recommended)', en: 'Strict Allow-list (Recommended)' },
            desc: {
                bn: 'Sudhu approved 7-ta page allow kore — baki sob 400 Bad Request!',
                en: 'Allows only the 7 approved pages — everything else is blocked!'
            }
        }
    ];

    let activeState = {};
    let objDone = {};
    let hintLevel = 0;
    let chatTimers = [];
    let lastReplayResults = null;
    let quizSelections = {};
    let quizSubmitted = false;

    function getLang() {
        return LFI.Lang ? LFI.Lang.get() : 'bn';
    }

    function clearChatTimers() {
        chatTimers.forEach(t => clearTimeout(t));
        chatTimers = [];
    }

    function getChapter() {
        if (!LFI.Chapters || !LFI.currentChapter) return null;
        return LFI.Chapters.getById(LFI.currentChapter);
    }

    function allObjectivesDone(ch) {
        if (!ch) return false;
        return ch.objectives.every(o => Boolean(objDone[o.id]));
    }

    function renderServerCodeCardHTML() {
        const title = LFI.t ? LFI.t('serverCodeTitle') : 'Server Code: index.php';
        return `
            <div class="bg-cyber-950/90 border border-cyber-700/80 rounded-lg overflow-hidden" data-server-code-box>
                <button type="button" onclick="LFI.Mission.toggleServerCode(this)" class="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-cyan-300 hover:bg-cyber-800/60 transition-colors focus-visible:ring-2 ring-emerald-400">
                    <span class="flex items-center gap-2">
                        <i class="fa-solid fa-code text-cyan-400"></i>
                        <span data-i18n="serverCodeTitle">${title}</span>
                    </span>
                    <i class="fa-solid fa-chevron-down text-[10px] transition-transform" data-chevron></i>
                </button>
                <div class="border-t border-cyber-800" data-server-code-body>
                    <pre class="p-2.5 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed m-0" data-server-code-pre></pre>
                    <div class="px-2.5 py-1.5 bg-amber-500/10 border-t border-cyber-800 text-[11px] font-mono" data-server-code-live>
                        <span class="text-amber-300">// include("home.php")</span>
                    </div>
                </div>
            </div>
        `;
    }

    function renderDefenderHTML(containerId) {
        const lang = getLang();
        const currentPatch = LFI.patch || 'none';

        const cardsHtml = PATCH_OPTIONS.map(opt => {
            const checked = currentPatch === opt.id;
            const ring = checked ? 'border-emerald-500 bg-emerald-500/10' : 'border-cyber-700 bg-cyber-950/70 hover:border-cyber-600';
            return `
                <label class="flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${ring}">
                    <input type="radio" name="defender-patch-${containerId}" value="${opt.id}" ${checked ? 'checked' : ''} onchange="setActivePatch('${opt.id}')" class="mt-0.5 accent-emerald-500">
                    <div class="min-w-0">
                        <div class="text-xs font-bold text-slate-100">${opt.label[lang]}</div>
                        <div class="text-[11px] text-slate-300 leading-snug mt-0.5">${opt.desc[lang]}</div>
                    </div>
                </label>
            `;
        }).join('');

        let tableHtml = '';
        if (lastReplayResults) {
            const rows = lastReplayResults.map(item => {
                let badge = 'bg-slate-700 text-slate-200';
                let label = item.status.toUpperCase();
                if (item.status === 'leak') badge = 'bg-rose-500/20 text-rose-300 border border-rose-500/40';
                else if (item.status === 'executed') badge = 'bg-amber-500/20 text-amber-300 border border-amber-500/40';
                else if (item.status === 'blocked') badge = 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
                else if (item.status === 'ok') badge = 'bg-blue-500/20 text-blue-300 border border-blue-500/40';
                return `
                    <tr class="border-t border-cyber-800">
                        <td class="py-1.5 pr-2 font-mono text-[10px] text-slate-300 break-all">${item.payload}</td>
                        <td class="py-1.5 text-right shrink-0">
                            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${badge}">${label}</span>
                        </td>
                    </tr>
                `;
            }).join('');

            tableHtml = `
                <div class="mt-2.5 bg-cyber-950 rounded-lg border border-cyber-800 p-2 overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="text-[10px] uppercase text-slate-400">
                                <th class="pb-1">Payload</th>
                                <th class="pb-1 text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            `;
        }

        const replayBtnText = lang === 'bn' ? 'Replay Attacks (5 Payloads)' : 'Replay Attacks (5 Payloads)';

        return `
            <div class="space-y-2.5 bg-cyber-900/80 border border-emerald-500/30 rounded-lg p-3">
                <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                        <i class="fa-solid fa-shield-halved"></i> Defender Patch Selector
                    </span>
                    <span class="text-[10px] font-mono text-slate-400">Patch: ${currentPatch}</span>
                </div>
                <div class="space-y-1.5">${cardsHtml}</div>
                <button type="button" onclick="LFI.Mission.runReplay()" class="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow focus-visible:ring-2 ring-emerald-400">
                    <i class="fa-solid fa-play"></i> ${replayBtnText}
                </button>
                ${tableHtml}
            </div>
        `;
    }

    function renderMissionPanel() {
        const panel = document.getElementById('mission-body');
        if (!panel) return;
        const lang = getLang();

        if (LFI.mode === 'sandbox') {
            renderSandbox();
            return;
        }

        const ch = getChapter();
        if (!ch) return;

        const prog = LFI.Progress ? LFI.Progress.load() : { completed: {}, quiz: {} };
        const completedCount = Object.keys(prog.completed).filter(k => prog.completed[k]).length;
        const pct = Math.round((completedCount / 9) * 100);
        const quizPassed = Boolean(prog.quiz[ch.id]);
        const objsDone = allObjectivesDone(ch);

        // Objectives HTML
        const objHtml = ch.objectives.map(o => {
            const done = Boolean(objDone[o.id]);
            return `
                <li class="flex items-start gap-2 text-xs p-2 rounded-lg border ${done ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-cyber-950/60 border-cyber-800 text-slate-300'}">
                    <i class="fa-solid ${done ? 'fa-circle-check text-emerald-400' : 'fa-regular fa-circle text-slate-500'} mt-0.5 shrink-0"></i>
                    <span>${o.text[lang]}</span>
                </li>
            `;
        }).join('');

        // Hints HTML
        const totalHints = ch.hints[lang].length;
        let hintsHtml = '';
        for (let i = 0; i < hintLevel && i < totalHints; i++) {
            hintsHtml += `
                <div class="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                    <strong class="text-amber-300">Hint ${i + 1}:</strong> ${ch.hints[lang][i]}
                </div>
            `;
        }

        // Next chapter or Certificate button
        const nextNum = ch.num + 1;
        let nextActionHtml = '';
        if (quizPassed) {
            if (ch.id === 'ch8') {
                nextActionHtml = `
                    <button type="button" onclick="LFI.Mission.openCertificate()" class="w-full py-2.5 px-3 rounded-lg bg-gradient-to-r from-amber-500 to-emerald-500 hover:opacity-95 text-slate-950 text-xs font-extrabold transition-all flex items-center justify-center gap-2 shadow-lg">
                        <i class="fa-solid fa-award"></i> ${LFI.t('certOpen')}
                    </button>
                `;
            } else {
                nextActionHtml = `
                    <button type="button" onclick="LFI.Mission.start('ch${nextNum}')" class="w-full py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg">
                        ${LFI.t('nextChapterBtn')}
                    </button>
                `;
            }
        }

        const defenderSlot = ch.id === 'ch8' ? `<div id="mission-defender-slot">${renderDefenderHTML('mission')}</div>` : '';

        panel.innerHTML = `
            <div class="space-y-4">
                <!-- Chapter Header -->
                <div class="space-y-2">
                    <div class="flex items-center justify-between text-[11px] font-mono text-emerald-400">
                        <span class="font-bold uppercase tracking-wider">Chapter ${ch.num} / 8</span>
                        <span class="text-slate-400">${completedCount}/9 ${LFI.t('completedLabel')}</span>
                    </div>
                    <h2 class="text-sm font-extrabold text-white m-0">${ch.title[lang]}</h2>
                    <div class="w-full h-1.5 bg-cyber-950 rounded-full overflow-hidden border border-cyber-800">
                        <div class="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500" style="width:${pct}%"></div>
                    </div>
                </div>

                <!-- Server Code Card -->
                ${renderServerCodeCardHTML()}

                <!-- Rina Apu Chat -->
                <div class="space-y-2">
                    <div class="flex items-center gap-2 text-xs font-bold text-slate-200">
                        <span class="w-6 h-6 rounded-full bg-gradient-to-tr from-emerald-500 to-cyan-500 text-white flex items-center justify-center text-[11px] font-extrabold shadow">R</span>
                        <span>Rina Apu <span class="text-[10px] font-normal text-emerald-400">(Mentor)</span></span>
                    </div>
                    <div id="rina-chat-bubbles" class="space-y-2"></div>
                </div>

                <!-- Defender Panel (Chapter 8 only) -->
                ${defenderSlot}

                <!-- Objectives Checklist -->
                <div class="space-y-2">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">${LFI.t('objectivesTitle')}</div>
                    <ul class="space-y-1.5 m-0 p-0 list-none">${objHtml}</ul>
                </div>

                <!-- Hints & Quiz Actions -->
                <div class="space-y-2 pt-1">
                    <div class="flex gap-2">
                        <button type="button" onclick="LFI.Mission.nextHint()" ${hintLevel >= totalHints ? 'disabled' : ''} class="flex-1 py-2 px-3 rounded-lg bg-cyber-800 hover:bg-cyber-700 disabled:opacity-40 text-amber-300 border border-amber-500/30 text-xs font-semibold transition-colors">
                            <i class="fa-solid fa-lightbulb mr-1"></i> ${LFI.t('hintBtn')} ${hintLevel}/${totalHints}
                        </button>
                        <button type="button" onclick="LFI.Mission.openQuiz()" ${objsDone ? '' : 'disabled'} class="flex-1 py-2 px-3 rounded-lg ${objsDone ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow' : 'bg-cyber-800 text-slate-500 border border-cyber-700 cursor-not-allowed'} text-xs font-bold transition-all">
                            <i class="fa-solid fa-clipboard-check mr-1"></i> ${quizPassed ? 'Quiz ✓' : LFI.t('quizBtn')}
                        </button>
                    </div>
                    ${hintsHtml ? `<div class="space-y-1.5">${hintsHtml}</div>` : ''}
                    ${nextActionHtml}
                </div>
            </div>
        `;

        // Render chat bubbles (staggered on initial chapter render, immediate on re-renders)
        renderChatBubbles(ch, quizPassed);

        if (LFI.Visualizer) LFI.Visualizer.renderServerCode(LFI.lastRequest || null);
    }

    let chatAnimatedForChapter = null;

    function renderChatBubbles(ch, quizPassed) {
        const container = document.getElementById('rina-chat-bubbles');
        if (!container) return;
        const lang = getLang();
        const messages = ch.intro[lang] || [];
        const shouldAnimate = chatAnimatedForChapter !== ch.id;
        chatAnimatedForChapter = ch.id;

        clearChatTimers();
        container.innerHTML = '';

        function appendBubble(htmlText, isSuccess) {
            const div = document.createElement('div');
            div.className = isSuccess
                ? 'p-2.5 rounded-xl rounded-tl-sm bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200 leading-relaxed'
                : 'p-2.5 rounded-xl rounded-tl-sm bg-cyber-950/90 border border-cyber-800 text-xs text-slate-200 leading-relaxed';
            div.innerHTML = htmlText;
            div.querySelectorAll('.gloss').forEach(g => g.setAttribute('tabindex', '0'));
            container.appendChild(div);
        }

        if (shouldAnimate) {
            messages.forEach((msg, idx) => {
                const timer = setTimeout(() => appendBubble(msg, false), idx * 450);
                chatTimers.push(timer);
            });
        } else {
            messages.forEach(msg => appendBubble(msg, false));
        }

        if (quizPassed && ch.success) {
            appendBubble(`<strong class="text-emerald-300">Rina Apu:</strong> ${ch.success[lang]}`, true);
        }
    }

    function renderSandbox() {
        const panel = document.getElementById('mission-body');
        if (!panel) return;
        panel.innerHTML = `
            <div class="space-y-4">
                <div class="p-3 rounded-lg bg-purple-500/10 border border-purple-500/30 space-y-1.5">
                    <div class="text-xs font-extrabold text-purple-300 flex items-center gap-2">
                        <i class="fa-solid fa-flask"></i>
                        <span>${LFI.t('sandboxTitle')}</span>
                    </div>
                    <p class="text-xs text-slate-300 leading-relaxed m-0">${LFI.t('sandboxDesc')}</p>
                </div>
                ${renderServerCodeCardHTML()}
                <button type="button" onclick="LFI.Mission.openDefenderDrawer()" class="w-full py-2 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition-colors flex items-center justify-center gap-2">
                    <i class="fa-solid fa-shield-halved"></i> Open Defender Drawer
                </button>
            </div>
        `;
        if (LFI.Visualizer) LFI.Visualizer.renderServerCode(LFI.lastRequest || null);
        renderDefenderDrawerBody();
    }

    function renderDefenderDrawerBody() {
        const body = document.getElementById('defender-drawer-body');
        if (!body) return;
        body.innerHTML = `
            ${renderServerCodeCardHTML()}
            <div class="mt-3">${renderDefenderHTML('drawer')}</div>
        `;
        if (LFI.Visualizer) LFI.Visualizer.renderServerCode(LFI.lastRequest || null);
    }

    function start(chId) {
        if (!LFI.Chapters) return;
        const ch = LFI.Chapters.getById(chId);
        LFI.currentChapter = ch.id;
        activeState = {};
        objDone = {};
        hintLevel = 0;
        lastReplayResults = null;
        chatAnimatedForChapter = null;

        if (LFI.Progress) LFI.Progress.setCurrent(ch.id);

        if (ch.id !== 'ch8') {
            LFI.patch = 'none';
            const badge = document.getElementById('patch-badge');
            if (badge) badge.classList.add('hidden');
        }

        if (typeof window.switchOS === 'function') {
            window.switchOS(ch.os, true);
        }

        try {
            const url = new URL(window.location.href);
            url.searchParams.delete('mode');
            url.searchParams.set('chapter', String(ch.num));
            window.history.replaceState({}, '', url.toString());
        } catch (e) {
            // file:// replaceState fallback
        }

        renderMissionPanel();
    }

    function evaluateEvent(evt) {
        if (LFI.mode !== 'story') return;
        const ch = getChapter();
        if (!ch) return;

        let changed = false;
        ch.objectives.forEach(o => {
            if (!objDone[o.id]) {
                try {
                    if (o.check(evt, activeState)) {
                        objDone[o.id] = true;
                        changed = true;
                        if (typeof window.showToast === 'function') {
                            const lang = getLang();
                            window.showToast(`✓ ${o.text[lang]}`, 'success');
                        }
                    }
                } catch (e) {
                    // Ignore objective check errors
                }
            }
        });

        if (changed) {
            renderMissionPanel();
        }
    }

    function nextHint() {
        const ch = getChapter();
        if (!ch) return;
        const lang = getLang();
        if (hintLevel < ch.hints[lang].length) {
            hintLevel++;
            renderMissionPanel();
        }
    }

    function openQuiz() {
        const ch = getChapter();
        if (!ch || !allObjectivesDone(ch)) return;
        quizSelections = {};
        quizSubmitted = false;
        renderQuizModal();
        const modal = document.getElementById('quiz-modal');
        if (modal) {
            modal.classList.remove('hidden');
            const firstBtn = modal.querySelector('button');
            if (firstBtn) firstBtn.focus();
        }
    }

    function closeQuiz() {
        const modal = document.getElementById('quiz-modal');
        if (modal) modal.classList.add('hidden');
    }

    function selectQuizOption(qIdx, optIdx) {
        quizSelections[qIdx] = optIdx;
        quizSubmitted = false;
        renderQuizModal();
    }

    function submitQuiz() {
        const ch = getChapter();
        if (!ch) return;
        quizSubmitted = true;
        const allRight = ch.quiz.every((q, idx) => quizSelections[idx] === q.answer);
        renderQuizModal();
        if (allRight) {
            if (LFI.Progress) {
                LFI.Progress.passQuiz(ch.id);
                LFI.Progress.completeChapter(ch.id);
            }
            renderMissionPanel();
        }
    }

    function renderQuizModal() {
        const ch = getChapter();
        const body = document.getElementById('quiz-modal-body');
        if (!ch || !body) return;
        const lang = getLang();
        const allRight = quizSubmitted && ch.quiz.every((q, idx) => quizSelections[idx] === q.answer);

        const qsHtml = ch.quiz.map((q, qIdx) => {
            const picked = quizSelections[qIdx];
            const isCorrect = picked === q.answer;
            const optsHtml = q.options[lang].map((opt, oIdx) => {
                let cls = 'bg-cyber-950 border-cyber-700 text-slate-200 hover:border-cyan-500';
                if (picked === oIdx) {
                    if (!quizSubmitted) cls = 'bg-cyan-500/20 border-cyan-400 text-white';
                    else if (oIdx === q.answer) cls = 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
                    else cls = 'bg-rose-500/20 border-rose-400 text-rose-200';
                }
                return `
                    <button type="button" onclick="LFI.Mission.selectQuizOption(${qIdx}, ${oIdx})" class="w-full text-left p-2.5 rounded-lg border text-xs transition-all ${cls}">
                        ${opt}
                    </button>
                `;
            }).join('');

            let feedback = '';
            if (quizSubmitted && picked !== undefined) {
                feedback = isCorrect
                    ? `<div class="mt-2 p-2 rounded bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200">✓ ${q.explain[lang]}</div>`
                    : `<div class="mt-2 p-2 rounded bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">✗ ${q.explain[lang]}</div>`;
            } else if (quizSubmitted && picked === undefined) {
                feedback = `<div class="mt-2 p-2 rounded bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200">${lang === 'bn' ? 'Ekta option select koro!' : 'Please select an option!'}</div>`;
            }

            return `
                <div class="space-y-2 p-3 rounded-xl bg-cyber-950/60 border border-cyber-800">
                    <div class="text-xs font-bold text-white">${qIdx + 1}. ${q.q[lang]}</div>
                    <div class="space-y-1.5">${optsHtml}</div>
                    ${feedback}
                </div>
            `;
        }).join('');

        let footerBtn = `<button type="button" onclick="LFI.Mission.submitQuiz()" class="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold">${LFI.t('quizSubmit')}</button>`;
        if (allRight) {
            if (ch.id === 'ch8') {
                footerBtn = `<button type="button" onclick="LFI.Mission.closeQuiz(); LFI.Mission.openCertificate();" class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">${LFI.t('certOpen')}</button>`;
            } else {
                footerBtn = `<button type="button" onclick="LFI.Mission.closeQuiz(); LFI.Mission.start('ch${ch.num + 1}');" class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">${LFI.t('nextChapterBtn')}</button>`;
            }
        }

        body.innerHTML = `
            <div class="space-y-3">${qsHtml}</div>
            <div class="mt-4 flex justify-end gap-2">
                <button type="button" onclick="LFI.Mission.closeQuiz()" class="px-3 py-2 rounded-lg bg-cyber-800 text-slate-300 hover:text-white text-xs">Close</button>
                ${footerBtn}
            </div>
        `;
    }

    function runReplay() {
        const patch = LFI.patch || 'none';
        const results = REPLAY_PAYLOADS.map(payload => {
            const url = 'http://arenawebsec.lab/index.php?page=' + payload;
            const r = LFI.engine.evaluate(url, 'linux', patch);
            const status = LFI.engine.classify(r);
            return { payload, status, kind: r.kind };
        });
        lastReplayResults = results;

        if (LFI.mode === 'story') {
            renderMissionPanel();
        } else {
            renderDefenderDrawerBody();
        }

        window.dispatchEvent(new CustomEvent('lab:replay', { detail: { patch, results } }));
    }

    function openDefenderDrawer() {
        renderDefenderDrawerBody();
        const drawer = document.getElementById('defender-drawer');
        if (drawer) drawer.classList.remove('hidden');
    }

    function closeDefenderDrawer() {
        const drawer = document.getElementById('defender-drawer');
        if (drawer) drawer.classList.add('hidden');
    }

    function openCertificate() {
        const modal = document.getElementById('certificate-modal');
        if (!modal) return;
        const prog = LFI.Progress ? LFI.Progress.load() : { name: '', flags: [], completed: {} };
        const nameInput = document.getElementById('cert-name-input');
        const nameDisplay = document.getElementById('cert-name-display');
        const dateEl = document.getElementById('cert-date');
        const flagsEl = document.getElementById('cert-flags');
        const chaptersEl = document.getElementById('cert-chapters');

        if (nameInput) nameInput.value = prog.name || '';
        if (nameDisplay) nameDisplay.textContent = prog.name || 'Security Intern';
        if (dateEl) dateEl.textContent = new Date().toLocaleDateString();
        if (flagsEl) flagsEl.textContent = prog.flags.length ? prog.flags.join(', ') : 'cw{user_access_level_1}, cw{root_privilege_escalation_master}';
        if (chaptersEl) {
            const count = Object.keys(prog.completed).filter(k => prog.completed[k]).length;
            chaptersEl.textContent = `${Math.max(count, 9)} / 9`;
        }
        modal.classList.remove('hidden');
        if (nameInput) nameInput.focus();
    }

    function closeCertificate() {
        const modal = document.getElementById('certificate-modal');
        if (modal) modal.classList.add('hidden');
    }

    function updateCertificateName(val) {
        if (LFI.Progress) LFI.Progress.setName(val);
        const nameDisplay = document.getElementById('cert-name-display');
        if (nameDisplay) nameDisplay.textContent = (val || '').trim() || 'Security Intern';
    }

    function toggleServerCode(btn) {
        const box = btn.closest('[data-server-code-box]');
        if (!box) return;
        const body = box.querySelector('[data-server-code-body]');
        const chev = box.querySelector('[data-chevron]');
        if (body) body.classList.toggle('hidden');
        if (chev) chev.classList.toggle('rotate-180');
    }

    function toggleCollapse() {
        const aside = document.getElementById('mission-panel');
        if (!aside) return;
        aside.classList.toggle('mission-collapsed');
    }

    // Event listeners
    window.addEventListener('lab:request', e => evaluateEvent({ type: 'request', r: e.detail }));
    window.addEventListener('lab:decode', () => evaluateEvent({ type: 'decode' }));
    window.addEventListener('lab:patch', e => {
        evaluateEvent({ type: 'patch', patch: e.detail.patch });
        if (LFI.mode === 'story' && LFI.currentChapter === 'ch8') renderMissionPanel();
        if (LFI.mode === 'sandbox') renderDefenderDrawerBody();
    });
    window.addEventListener('lab:replay', e => evaluateEvent({ type: 'replay', patch: e.detail.patch, results: e.detail.results }));
    window.addEventListener('lang:change', () => {
        if (LFI.mode === 'story') renderMissionPanel();
        else renderSandbox();
    });

    LFI.Mission = {
        start,
        renderSandbox,
        nextHint,
        openQuiz,
        closeQuiz,
        selectQuizOption,
        submitQuiz,
        runReplay,
        openDefenderDrawer,
        closeDefenderDrawer,
        openCertificate,
        closeCertificate,
        updateCertificateName,
        toggleServerCode,
        toggleCollapse
    };
})();
