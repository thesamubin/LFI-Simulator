window.LFI = window.LFI || {};

(function () {
    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function renderPathVisualizer(r) {
        const el = document.getElementById('path-visualizer');
        if (!el || !r) return;

        const lang = LFI.Lang ? LFI.Lang.get() : 'bn';
        const baseLabel = r.os === 'windows' ? 'C:\\xampp\\htdocs' : '/var/www/html';

        if (r.kind === 'blocked') {
            const shieldMsg = r.blockedBy === 'allowlist'
                ? (lang === 'bn' ? 'Allow-list e blocked' : 'Blocked by allow-list')
                : (lang === 'bn' ? 'Web root-er baire jawa blocked' : 'Blocked outside web root');
            el.innerHTML = `
                <span class="text-[11px] font-mono text-slate-400 shrink-0">Path:</span>
                <span class="viz-chip px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono text-[11px] flex items-center gap-1.5">
                    <i class="fa-solid fa-shield-halved"></i> ${esc(shieldMsg)} (${esc(r.paramValue)})
                </span>
            `;
            return;
        }

        const chips = [];
        let delayIdx = 0;

        chips.push(
            `<span class="viz-chip px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700 font-mono text-[11px]" style="animation-delay:${delayIdx * 60}ms">${esc(baseLabel)}</span>`
        );
        delayIdx++;

        if (r.isBase64Filter) {
            chips.push(
                `<span class="viz-chip px-2 py-0.5 rounded bg-blue-900/50 text-blue-300 border border-blue-500/40 font-mono text-[11px]" style="animation-delay:${delayIdx * 60}ms"><i class="fa-solid fa-filter mr-1"></i>php://filter &rarr; base64(${esc(r.base64Resource)})</span>`
            );
            delayIdx++;
        }

        (r.steps || []).forEach(step => {
            const d = delayIdx * 60;
            if (step.action === 'pop') {
                chips.push(
                    `<span class="viz-chip px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-mono text-[11px]" style="animation-delay:${d}ms" title="Moved up one folder">&uarr; ${esc(step.popped)}</span>`
                );
                delayIdx++;
            } else if (step.action === 'root-stop') {
                chips.push(
                    `<span class="viz-chip px-2 py-0.5 rounded bg-slate-700/60 text-slate-300 border border-slate-600 font-mono text-[11px]" style="animation-delay:${d}ms" title="Already at root">.. (root-stop)</span>`
                );
                delayIdx++;
            } else if (step.action === 'push') {
                chips.push(
                    `<span class="viz-chip px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-mono text-[11px]" style="animation-delay:${d}ms">+ ${esc(step.part)}</span>`
                );
                delayIdx++;
            }
        });

        const arrow = `<span class="text-slate-400 font-mono text-xs">&rarr;</span>`;
        const finalClass = r.found
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
            : 'bg-amber-500/20 text-amber-300 border-amber-500/40';
        const finalMark = r.found ? '&#10003;' : '&#10007;';

        chips.push(arrow);
        chips.push(
            `<span class="viz-chip px-2 py-0.5 rounded border font-mono text-[11px] font-bold ${finalClass}" style="animation-delay:${delayIdx * 60}ms">${esc(r.resolvedPath || baseLabel)} ${finalMark}</span>`
        );

        el.innerHTML = `<span class="text-[11px] font-mono text-slate-400 shrink-0">Path:</span>` + chips.join('');
    }

    function updateTreeHighlight(r) {
        if (!r || !r.found || !r.resolvedSegments || r.resolvedSegments.length === 0) {
            LFI.highlightKey = null;
            if (typeof window.renderTree === 'function') window.renderTree();
            return;
        }

        const rootKey = r.os === 'windows' ? 'C:' : 'root';
        let key = rootKey;
        if (window.expandedDirs) window.expandedDirs.add(rootKey);

        for (let i = 0; i < r.resolvedSegments.length; i++) {
            key += '|' + r.resolvedSegments[i];
            if (i < r.resolvedSegments.length - 1 && window.expandedDirs) {
                window.expandedDirs.add(key);
            }
        }

        LFI.highlightKey = key;
        if (typeof window.renderTree === 'function') window.renderTree();

        setTimeout(() => {
            const targetEl = document.querySelector('#file-tree .tree-target');
            if (targetEl && typeof targetEl.scrollIntoView === 'function') {
                targetEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
        }, 40);
    }

    function renderServerCode(r) {
        const patch = LFI.patch || 'none';
        const snippets = LFI.engine ? LFI.engine.PATCH_SNIPPETS : {};
        const code = snippets[patch] || snippets.none || '';
        const paramVal = r ? r.paramValue : 'home.php';
        const rawInput = r && r.isBase64Filter
            ? ('php://filter/convert.base64-encode/resource=' + r.base64Resource)
            : paramVal;

        document.querySelectorAll('[data-server-code-box]').forEach(box => {
            const pre = box.querySelector('[data-server-code-pre]');
            const live = box.querySelector('[data-server-code-live]');
            if (pre) pre.textContent = code;
            if (live) {
                live.innerHTML = `<span class="text-amber-300">// include("${esc(rawInput)}")</span>`;
                live.classList.remove('server-live-flash');
                void live.offsetWidth;
                live.classList.add('server-live-flash');
            }
        });
    }

    window.addEventListener('lab:request', e => {
        const r = e.detail;
        LFI.lastRequest = r;
        renderPathVisualizer(r);
        updateTreeHighlight(r);
        renderServerCode(r);
    });

    window.addEventListener('lab:patch', () => {
        renderServerCode(LFI.lastRequest || null);
    });

    window.addEventListener('lang:change', () => {
        if (LFI.lastRequest) renderPathVisualizer(LFI.lastRequest);
    });

    LFI.Visualizer = {
        renderPathVisualizer,
        updateTreeHighlight,
        renderServerCode
    };
})();
