window.LFI = window.LFI || {};
// --- 2. Application State Variables ---
let activeOS = 'linux';
let currentPath = []; 
let currentFS = LFI.linuxFS;
var expandedDirs = new Set();
let commandHistory = [];
let historyIndex = -1;
let webRootLinux = ["var", "www", "html"];
let webRootWindows = ["xampp", "htdocs"];
let currentWebRoot = webRootLinux;
let treeSearchQuery = "";
let cwCaptured = new Set();
const totalCW = 2;
let navHistory = [];
let navIndex = -1;

// UI DOM Elements
const treeContainer = document.getElementById('file-tree');
const browserContent = document.getElementById('browser-content');
const browserUrlInput = document.getElementById('browser-url');
const cmdInput = document.getElementById('cmd-input');
const outputLines = document.getElementById('output-lines');
const promptUser = document.getElementById('prompt-user');
const promptPath = document.getElementById('prompt-path');

// --- 3. Toast Notification Helper ---
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    
    let bgClass = "bg-cyber-900 border-cyan-500/50 text-cyan-300";
    let icon = "fa-circle-info";
    
    if (type === 'success') {
        bgClass = "bg-emerald-950 border-emerald-500/50 text-emerald-300";
        icon = "fa-circle-check";
    } else if (type === 'cw') {
        bgClass = "bg-amber-950 border-amber-500/80 text-amber-300 glow-amber";
        icon = "fa-graduation-cap";
    } else if (type === 'warning') {
        bgClass = "bg-rose-950 border-rose-500/50 text-rose-300";
        icon = "fa-triangle-exclamation";
    }

    toast.className = `px-4 py-3 rounded-lg border shadow-xl text-xs font-mono flex items-center gap-2.5 transition-all duration-300 opacity-0 translate-y-2 pointer-events-auto ${bgClass}`;
    toast.innerHTML = `<i class="fa-solid ${icon} text-sm"></i> <span>${message}</span>`;
    
    container.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.classList.remove('opacity-0', 'translate-y-2');
    }, 10);

    // Auto Remove
    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 3500);
    }, 3500);
}

// --- 4. LFI Core Logic (Engine-backed) ---

function simulateLFI() {
    const urlStr = browserUrlInput.value;
    const patch = LFI.patch || 'none';
    const r = LFI.engine.evaluate(urlStr, activeOS, patch);
    const paramValue = r.paramValue;
    const base64Resource = r.base64Resource;
    const resolvedFilename = r.resolvedSegments.length > 0
        ? r.resolvedSegments[r.resolvedSegments.length - 1]
        : '';

    // Class Work Task Detection
    if (r.flag) {
        if (!cwCaptured.has(r.flag)) {
            cwCaptured.add(r.flag);
            document.getElementById('cw-count').innerText = `${cwCaptured.size}/${totalCW}`;
            showToast(`🎓 Class Work Task Completed: ${r.flag}`, 'cw');
        }
        if (LFI.Progress) LFI.Progress.addFlag(r.flag);
    }

    // Render Results by Kind
    let mainContent = "";
    if (r.kind === 'blocked') {
        const isAllow = r.blockedBy === 'allowlist';
        const title = isAllow ? '400 Bad Request — invalid page' : '403 Forbidden — path outside web root';
        const desc = isAllow
            ? `Blocked by strict Allow-list policy: "${escapeHtml(paramValue)}" is not in the approved pages list.`
            : `Blocked by realpath() boundary check: "${escapeHtml(paramValue)}" resolves outside the allowed web root.`;
        mainContent = `
            <div class="p-6 bg-emerald-950/90 rounded-xl text-emerald-100 border border-emerald-500/50 shadow-xl space-y-3">
                <div class="flex items-center gap-3 border-b border-emerald-500/30 pb-3">
                    <div class="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center border border-emerald-500/40 text-lg">
                        <i class="fa-solid fa-shield-halved"></i>
                    </div>
                    <div>
                        <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Defense Worked</span>
                        <h2 class="text-base font-bold text-white mt-1 mb-0">${title}</h2>
                    </div>
                </div>
                <p class="text-xs text-emerald-200 leading-relaxed m-0 font-mono">${desc}</p>
            </div>
        `;
    } else if (r.kind === 'base64') {
        const content = r.content;
        const b64String = btoa(unescape(encodeURIComponent(content)));
        window.lastB64Source = content;
        mainContent = `
            <div class="p-6 bg-slate-900 rounded-xl text-white font-mono space-y-4 border border-blue-500/40 shadow-xl">
                <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span class="text-xs text-blue-400 font-bold uppercase tracking-wider flex items-center gap-2">
                        <i class="fa-solid fa-code"></i> PHP Base64 Stream Output
                    </span>
                    <span class="text-[11px] text-slate-400">Resource: ${escapeHtml(base64Resource)}</span>
                </div>
                <div class="p-4 bg-cyber-950 rounded-lg text-emerald-400 text-xs break-all border border-cyber-700 select-all font-mono">
                    ${b64String}
                </div>
                <div class="flex justify-between items-center text-xs pt-2">
                    <span class="text-slate-400">Base64 Encoded (${b64String.length} chars)</span>
                    <button onclick="toggleDecodeBase64()" class="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-sans font-semibold transition-colors">
                        Decode Base64 Source
                    </button>
                </div>
                <div id="b64-decoded-view" class="hidden mt-3 p-4 bg-cyber-900 border border-emerald-500/40 rounded-lg text-slate-200 text-xs whitespace-pre-wrap font-mono"></div>
            </div>
        `;
    } else if (r.kind === 'recursion') {
        mainContent = `
            <div class="p-6 border-l-4 border-rose-500 bg-rose-50 rounded-r-xl shadow-md space-y-2">
                <h2 class="text-rose-800 font-bold text-lg flex items-center gap-2">
                    <i class="fa-solid fa-triangle-exclamation"></i> Infinite Recursion Loop Warning
                </h2>
                <p class="text-rose-700 text-sm">Cannot include index.php within itself recursively. The server aborted the request to prevent memory exhaustion.</p>
            </div>
        `;
    } else if (r.kind === 'php_exec') {
        window.lastPhpHintTarget = paramValue;
        mainContent = `
            <div class="p-6 bg-slate-900 rounded-xl text-slate-200 border border-blue-500/40 shadow-xl space-y-4">
                <div class="flex items-center gap-3 border-b border-slate-800 pb-3">
                    <div class="w-9 h-9 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
                        <i class="fa-solid fa-server"></i>
                    </div>
                    <div>
                        <h2 class="text-base font-bold text-white m-0">PHP Executed on Server (Empty Output)</h2>
                        <span class="text-xs font-mono text-slate-400">Included file: ${escapeHtml(paramValue)}</span>
                    </div>
                </div>
                <p class="text-xs text-slate-300 leading-relaxed m-0">
                    PHP's <code class="text-pink-400 font-mono bg-slate-800 px-1.5 py-0.5 rounded">include()</code> executes PHP scripts on the server instead of displaying their raw source code. Because <code class="text-emerald-400 font-mono">${escapeHtml(resolvedFilename)}</code> only defines variables or config without echoing HTML, the HTTP response body is empty.
                </p>
                <div class="p-3 bg-blue-950/50 border border-blue-500/30 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span class="text-xs text-blue-200">
                        <i class="fa-solid fa-lightbulb text-amber-400 mr-1.5"></i>
                        Use <code class="font-mono text-blue-300">php://filter</code> to encode the source before PHP runs it.
                    </span>
                    <button onclick="injectPayload('php://filter/convert.base64-encode/resource=' + window.lastPhpHintTarget)" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors shrink-0">
                        Read Source via php://filter
                    </button>
                </div>
            </div>
        `;
    } else if (r.kind === 'html') {
        mainContent = r.content;
    } else if (r.kind === 'dump') {
        const content = r.content;
        const lines = content.split('\n');
        const lineHtml = lines.map((line, idx) => `
            <div class="code-line">
                <div class="line-number">${idx + 1}</div>
                <div class="line-text">${escapeHtml(line)}</div>
            </div>
        `).join('');

        let riskBadge = `<span class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] uppercase font-bold">CRITICAL EXPOSURE</span>`;
        if (paramValue.includes('win.ini') || paramValue.includes('hosts')) {
            riskBadge = `<span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] uppercase font-bold">HIGH EXPOSURE</span>`;
        }

        window.lastDumpContent = content;
        mainContent = `
            <div class="code-dump-container">
                <div class="px-4 py-2.5 bg-cyber-900 border-b border-cyber-700 flex items-center justify-between font-mono text-xs">
                    <div class="flex items-center gap-3">
                        <i class="fa-solid fa-file-code text-emerald-400"></i>
                        <span class="text-slate-200 font-bold">${escapeHtml(paramValue)}</span>
                        ${riskBadge}
                    </div>
                    <div class="flex items-center gap-3 text-slate-400 text-[11px]">
                        <span>${lines.length} Lines</span>
                        <button onclick="copyToClipboard(window.lastDumpContent)" class="px-2 py-1 bg-cyber-800 hover:bg-cyber-700 text-slate-200 rounded border border-cyber-700 transition-colors flex items-center gap-1">
                            <i class="fa-solid fa-copy"></i> Copy Content
                        </button>
                    </div>
                </div>
                <div class="p-2 overflow-x-auto max-h-[500px]">${lineHtml}</div>
            </div>
        `;
    } else {
        // PHP Inclusion Warning Block
        const pathStr = activeOS === 'linux' ? '/var/www/html/index.php' : 'C:\\xampp\\htdocs\\index.php';
        const includePath = activeOS === 'windows' ? '.;C:\\xampp\\php\\PEAR' : '.:/usr/share/php';
        mainContent = `
            <div class="p-4 bg-amber-50 text-amber-900 font-mono text-xs border-l-4 border-amber-500 rounded-r-lg shadow-sm space-y-1">
                <div class="font-bold flex items-center gap-1.5 text-amber-800">
                    <i class="fa-solid fa-triangle-exclamation"></i> PHP Warning: include(${escapeHtml(paramValue)})
                </div>
                <div>failed to open stream: No such file or directory in <b>${pathStr}</b> on line <b>4</b></div>
                <div class="text-amber-700/80"><b>Warning</b>: include(): Failed opening '${escapeHtml(paramValue)}' for inclusion (include_path='${includePath}') in <b>${pathStr}</b> on line <b>4</b></div>
            </div>
        `;
    }

    // Target Web App Navigation Header
    const navLinks = [
        {name: "Home", page: "home.php"},
        {name: "News", page: "news.php"},
        {name: "Services", page: "services.php"},
        {name: "Careers", page: "careers.php"},
        {name: "About", page: "about.php"},
        {name: "Contact", page: "contact.php"},
        {name: "Gallery", page: "gallery.php"}
    ];
    
    let navHtml = navLinks.map(link => 
        `<a onclick="navigateToPage('${link.page}')" class="${paramValue === link.page ? (activeOS === 'windows' ? 'text-cyan-600 font-bold border-b-2 border-cyan-600' : 'text-blue-600 font-bold border-b-2 border-blue-600') : 'text-slate-600 hover:text-blue-600'} mr-4 transition-all pb-1 no-underline border-b-transparent">${link.name}</a>`
    ).join('');

    // OS Specific Website Header
    const brandIcon = activeOS === 'windows' ? 'fa-brands fa-windows text-cyan-600' : 'fa-solid fa-shield-halved text-blue-600';
    const brandColor = activeOS === 'windows' ? 'bg-cyan-600' : 'bg-blue-600';

    browserContent.innerHTML = `
        <div class="sim-site min-h-full flex flex-col bg-slate-50">
            <nav class="bg-white border-b border-slate-200 px-8 py-3.5 flex items-center justify-between shadow-sm sticky top-0 z-10">
                <div class="flex items-center gap-2.5 font-extrabold text-xl text-slate-900 cursor-pointer tracking-tight" onclick="navigateToPage('home.php')">
                    <div class="w-8 h-8 rounded-lg ${brandColor} text-white flex items-center justify-center text-sm shadow">
                        <i class="${brandIcon}"></i>
                    </div>
                    ArenaWebSec ${activeOS === 'windows' ? '<span class="text-xs font-semibold px-2 py-0.5 rounded bg-cyan-100 text-cyan-800 border border-cyan-200">Windows IIS Portal</span>' : ''}
                </div>
                <div class="text-sm font-medium flex flex-wrap gap-y-2">${navHtml}</div>
            </nav>
            <main class="flex-1 p-8 max-w-5xl mx-auto w-full">${mainContent}</main>
            <footer class="bg-white border-t border-slate-200 p-6 text-center text-slate-400 text-xs font-mono">
                &copy; 2026 ArenaWebSec Global Inc. All rights reserved. <br>
                Server Stack: ${activeOS === 'linux' ? 'PHP/7.4.3 (Ubuntu 22.04 LTS) Apache/2.4.41' : 'PHP/8.0 (Windows Server 2019 Datacenter) IIS/10.0'}
            </footer>
        </div>
    `;

    window.dispatchEvent(new CustomEvent('lab:request', { detail: r }));
}

// Helper Functions for Browser
function navigateToPage(page) {
    const baseUrl = activeOS === 'linux' ? 'http://arenawebsec.lab/index.php' : 'http://win-server.local/index.php';
    const paramKey = activeOS === 'linux' ? 'page' : 'file';
    browserUrlInput.value = `${baseUrl}?${paramKey}=${page}`;
    reloadBrowser();
}

function injectPayload(payloadStr) {
    const baseUrl = activeOS === 'linux' ? 'http://arenawebsec.lab/index.php' : 'http://win-server.local/index.php';
    const paramKey = activeOS === 'linux' ? 'page' : 'file';
    browserUrlInput.value = `${baseUrl}?${paramKey}=${payloadStr}`;
    reloadBrowser();
    showToast(`Injected payload: ${payloadStr}`, 'info');
}

function injectFor(os, payloadStr) {
    if (activeOS !== os) {
        switchOS(os, true);
    }
    injectPayload(payloadStr);
}

function toggleQuickVectors() {
    const bar = document.getElementById('quick-vectors-bar');
    if (bar) {
        bar.classList.toggle('hidden');
    }
}

function updateNavButtons() {
    const btnBack = document.getElementById('btn-back');
    const btnForward = document.getElementById('btn-forward');
    if (btnBack) btnBack.classList.toggle('opacity-40', navIndex <= 0);
    if (btnForward) btnForward.classList.toggle('opacity-40', navIndex < 0 || navIndex >= navHistory.length - 1);
}

function goBack() {
    if (navIndex > 0) {
        navIndex--;
        browserUrlInput.value = navHistory[navIndex];
        updateNavButtons();
        reloadBrowser(true);
    }
}

function goForward() {
    if (navIndex < navHistory.length - 1) {
        navIndex++;
        browserUrlInput.value = navHistory[navIndex];
        updateNavButtons();
        reloadBrowser(true);
    }
}

function reloadBrowser(fromHistory = false) {
    const currentUrl = browserUrlInput.value.trim();
    if (!fromHistory && currentUrl && currentUrl !== navHistory[navIndex]) {
        navHistory = navHistory.slice(0, navIndex + 1);
        navHistory.push(currentUrl);
        navIndex = navHistory.length - 1;
    }
    updateNavButtons();
    browserContent.innerHTML = `
        <div class="flex flex-col items-center justify-center h-full text-slate-400 bg-white">
            <i class="fa-solid fa-circle-notch fa-spin text-4xl mb-3 ${activeOS === 'windows' ? 'text-cyan-500' : 'text-emerald-500'}"></i>
            <span class="font-mono text-xs">Requesting resource via include()...</span>
        </div>
    `;
    setTimeout(simulateLFI, 250);
}

function toggleDecodeBase64() {
    const container = document.getElementById('b64-decoded-view');
    if (container) {
        if (container.classList.contains('hidden')) {
            container.textContent = window.lastB64Source || '';
            container.classList.remove('hidden');
            window.dispatchEvent(new CustomEvent('lab:decode'));
        } else {
            container.classList.add('hidden');
        }
    }
}

function safeWriteClipboard(text, successMsg) {
    const fallback = () => {
        try {
            const ta = document.createElement('textarea');
            ta.value = text || '';
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            showToast(successMsg, "success");
        } catch (e) {
            showToast("Copy unavailable in this browser context", "warning");
        }
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(() => {
            showToast(successMsg, "success");
        }).catch(fallback);
    } else {
        fallback();
    }
}

function copyToClipboard(text) {
    safeWriteClipboard(text, "Copied to clipboard!");
}

function copyBrowserUrl() {
    safeWriteClipboard(browserUrlInput.value, "URL copied to clipboard!");
}

function escapeHtml(text) {
    if (!text) return "";
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

browserUrlInput.addEventListener('keydown', function(e) { if (e.key === 'Enter') reloadBrowser(); });

// --- 5. OS Switcher & Initialization ---

function init() {
    navHistory = [];
    navIndex = -1;
    switchOS('linux', true);
    cmdInput.focus();
}

function hardReset() { 
    cwCaptured.clear();
    document.getElementById('cw-count').innerText = `0/${totalCW}`;
    const searchInput = document.getElementById('tree-search');
    if (searchInput) searchInput.value = '';
    treeSearchQuery = '';
    clearTerminal();
    navHistory = [];
    navIndex = -1;
    switchOS('linux', true);
    showToast("Environment Reset to Default State", "warning");
}

function switchOS(os, silent = false) {
    activeOS = os; 
    currentPath = []; 
    expandedDirs.clear();
    navHistory = [];
    navIndex = -1;
    const btnLinux = document.getElementById('btn-linux');
    const btnWindows = document.getElementById('btn-windows');
    const statusText = document.getElementById('os-status-text');
    const rootLabel = document.getElementById('os-root-label');

    if (os === 'linux') {
        currentFS = LFI.linuxFS; 
        currentWebRoot = webRootLinux; 
        expandedDirs.add('root');
        promptUser.innerText = 'root@box:';
        browserUrlInput.value = "http://arenawebsec.lab/index.php?page=home.php";
        document.getElementById('server-signature').innerText = "Apache/2.4.41 (Ubuntu 22.04) PHP/7.4.3";
        statusText.innerText = "Ubuntu 22.04 LTS (EXT4)";
        rootLabel.innerText = "/";

        btnLinux.className = "px-3 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-md transition-all flex items-center gap-1.5 shadow";
        btnWindows.className = "px-3 py-1 text-xs font-semibold text-slate-400 hover:text-white rounded-md transition-all flex items-center gap-1.5";
    } else {
        currentFS = LFI.windowsFS; 
        currentWebRoot = webRootWindows; 
        expandedDirs.add('C:');
        promptUser.innerText = 'C:\\>';
        browserUrlInput.value = "http://win-server.local/index.php?file=home.php";
        document.getElementById('server-signature').innerText = "IIS/10.0 (Windows Server 2019)";
        statusText.innerText = "Windows Server 2019 (NTFS)";
        rootLabel.innerText = "C:\\";

        btnWindows.className = "px-3 py-1 text-xs font-semibold bg-cyan-600 text-white rounded-md transition-all flex items-center gap-1.5 shadow";
        btnLinux.className = "px-3 py-1 text-xs font-semibold text-slate-400 hover:text-white rounded-md transition-all flex items-center gap-1.5";
    }
    reloadBrowser(); 
    updatePrompt();
    window.dispatchEvent(new CustomEvent('lab:os', { detail: { os } }));
    if (!silent) {
        showToast(`Switched OS to ${os.toUpperCase()}`, 'info');
    }
}

// --- 6. File System Tree Explorer ---

function collapseAll() { 
    expandedDirs.clear(); 
    if (activeOS === 'linux') expandedDirs.add('root'); else expandedDirs.add('C:'); 
    renderTree(); 
}

function handleTreeSearch(query) {
    treeSearchQuery = query.toLowerCase().trim();
    renderTree();
}

function renderTree() {
    treeContainer.innerHTML = buildTreeHTML(currentFS, [], activeOS === 'linux' ? '/' : 'C:\\', activeOS === 'linux' ? 'root' : 'C:');
}

function buildTreeHTML(node, pathArr, label, uniqueKey) {
    // Search Filtering Logic
    if (treeSearchQuery && node.type === 'file' && !label.toLowerCase().includes(treeSearchQuery)) {
        return '';
    }

    const isCurrentDir = JSON.stringify(pathArr) === JSON.stringify(currentPath);
    const isTarget = LFI.highlightKey === uniqueKey;
    const isExpanded = expandedDirs.has(uniqueKey) || treeSearchQuery.length > 0;
    const hasChildren = node.type === 'dir' && node.children && Object.keys(node.children).length > 0;
    const depth = pathArr.length;
    const paddingLeft = depth * 14 + 4;
    
    // Icon Determination
    let icon = 'fa-folder'; 
    let iconColor = 'text-amber-400';
    
    if (node.type === 'file') {
        icon = 'fa-file-code'; 
        iconColor = 'text-slate-400';
        if (label.endsWith('.php')) iconColor = 'text-purple-400';
        if (label.endsWith('.txt')) iconColor = 'text-emerald-400';
        if (label.endsWith('.ini') || label.endsWith('.conf') || label.endsWith('.config')) iconColor = 'text-amber-300';
        if (label.endsWith('.log')) iconColor = 'text-rose-400';
        if (label.endsWith('.sql')) iconColor = 'text-cyan-400';
        if (label.includes('id_rsa') || label.includes('shadow') || label.includes('SAM')) iconColor = 'text-yellow-400';
        if (node.cw) iconColor = 'text-amber-400 font-bold animate-bounce';
    } else { 
        if (isCurrentDir) iconColor = 'text-emerald-400'; 
    }

    let toggleHtml = hasChildren && node.type === 'dir'
        ? `<i onclick="toggleExpand('${uniqueKey}', event)" class="fa-solid ${isExpanded ? 'fa-caret-down' : 'fa-caret-right'} w-4 text-center text-slate-500 hover:text-white transition-colors mr-1 cursor-pointer"></i>`
        : `<span class="w-4 mr-1 inline-block"></span>`;

    const separator = activeOS === 'linux' ? '/' : '\\\\'; 
    const pathStr = pathArr.join(separator); 

    let cwBadge = node.cw ? `<i class="fa-solid fa-graduation-cap text-amber-400 ml-1.5 text-[10px]" title="Class Work File"></i>` : '';
    let permTag = node.perms ? `<span class="text-[10px] text-slate-500 font-mono ml-auto mr-2">${node.perms}</span>` : '';
    
    let html = `
        <div class="tree-item flex items-center py-1 cursor-pointer rounded transition-colors ${isCurrentDir ? 'active' : ''} ${isTarget ? 'tree-target' : ''}">
            <div style="padding-left: ${paddingLeft}px" class="flex items-center w-full min-w-0 pr-2">
                ${toggleHtml}
                <div class="flex items-center flex-1 min-w-0" onclick="handleNameClick('${uniqueKey}', '${pathStr}', '${node.type}')">
                    <i class="fa-solid ${icon} ${iconColor} mr-2 text-[11px] shrink-0"></i>
                    <span class="truncate ${isCurrentDir ? 'text-white font-bold' : 'text-slate-300'}">${label}</span>
                    ${cwBadge}
                </div>
                ${permTag}
            </div>
        </div>
    `;

    if (node.type === 'dir' && hasChildren && isExpanded) {
        const keys = Object.keys(node.children).sort((a, b) => {
            const typeA = node.children[a].type === 'dir' ? 0 : 1;
            const typeB = node.children[b].type === 'dir' ? 0 : 1;
            if (typeA !== typeB) return typeA - typeB;
            return a.localeCompare(b);
        });
        keys.forEach(key => { 
            html += buildTreeHTML(node.children[key], [...pathArr, key], key, uniqueKey + '|' + key); 
        });
    }
    return html;
}

window.toggleExpand = function(key, event) { 
    event.stopPropagation(); 
    if (expandedDirs.has(key)) expandedDirs.delete(key); 
    else expandedDirs.add(key); 
    renderTree(); 
}

window.handleNameClick = function(key, pathStr, type) {
    if (type === 'dir') {
        const separator = activeOS === 'linux' ? '/' : '\\';
        currentPath = pathStr.split(separator).filter(p => p !== "");
        if (!expandedDirs.has(key)) expandedDirs.add(key);
        updatePrompt();
    } else { 
        printLine(`Selected file: <span class="text-cyan-400">${pathStr}</span>`, "text-slate-400 italic"); 
    }
}

function getCurrentDirObj() {
    let ptr = currentFS;
    for (const folder of currentPath) {
        if (ptr.children && ptr.children[folder]) ptr = ptr.children[folder]; else return null;
    }
    return ptr;
}

// CD Path Resolver
function resolvePath(pathStr) {
    let tempPath = [...currentPath];
    if (activeOS === 'linux' && pathStr.startsWith('/')) { tempPath = []; pathStr = pathStr.substring(1); }
    else if (activeOS === 'windows' && (pathStr.startsWith('C:') || pathStr.startsWith('\\'))) { tempPath = []; pathStr = pathStr.replace(/^C:\\|^C:|^\\/i, ''); }
    
    if (!pathStr) return tempPath;

    const parts = pathStr.split(/[/\\]/); 

    for (let part of parts) {
        if (part === '.' || part === '') continue;
        if (part === '..') { if (tempPath.length > 0) tempPath.pop(); } 
        else {
            let ptr = currentFS;
            for (let p of tempPath) ptr = ptr.children[p];
            if (ptr && ptr.type === 'dir' && ptr.children) {
                let targetKey = part;
                if (activeOS === 'windows') {
                    const match = Object.keys(ptr.children).find(k => k.toLowerCase() === part.toLowerCase());
                    if (match) targetKey = match;
                }
                if (ptr.children[targetKey]) { tempPath.push(targetKey); }
                else { return null; }
            } else { return null; }
        }
    }
    return tempPath;
}

function updatePrompt() {
    let pathStr = activeOS === 'linux' ? '/' + currentPath.join('/') : 'C:\\' + currentPath.join('\\');
    promptPath.innerText = pathStr;
    renderTree();
}

// --- 7. Terminal Operations ---

function printLine(text, className = "text-slate-300") {
    const div = document.createElement('div');
    div.className = className + " whitespace-pre-wrap break-words font-mono";
    div.innerHTML = text;
    outputLines.appendChild(div);
}

function clearTerminal() {
    outputLines.innerHTML = '';
}

cmdInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        const val = this.value.trim();
        if (val) { 
            processCommand(val); 
            commandHistory.push(val); 
            historyIndex = commandHistory.length; 
        }
        this.value = ''; 
        const terminalOutput = document.getElementById('terminal-output'); 
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
    } else if (e.key === 'ArrowUp') {
        e.preventDefault(); 
        if (historyIndex > 0) { historyIndex--; this.value = commandHistory[historyIndex]; }
    } else if (e.key === 'ArrowDown') {
        e.preventDefault(); 
        if (historyIndex < commandHistory.length - 1) { historyIndex++; this.value = commandHistory[historyIndex]; } 
        else { historyIndex = commandHistory.length; this.value = ''; }
    }
});

function processCommand(rawCmd) {
    const promptSymbol = activeOS === 'linux' ? '$' : '>';
    printLine(`${promptUser.innerText} ${promptPath.innerText} ${promptSymbol} ${escapeHtml(rawCmd)}`, "text-slate-400 font-bold opacity-80 mt-1");

    const args = rawCmd.split(' ').filter(a => a !== "");
    const cmd = args[0]?.toLowerCase();

    if (cmd === 'clear' || cmd === 'cls') { clearTerminal(); return; }
    if (cmd === 'help') { 
        printLine("ArenaWebSec CLI Utility Commands:", "text-amber-400 font-bold"); 
        printLine("  ls, dir         - List contents of current directory", "text-slate-300");
        printLine("  cd <path>       - Change working directory", "text-slate-300");
        printLine("  cat <file>      - Display file content", "text-slate-300");
        printLine("  whoami          - Display current user privilege level", "text-slate-300");
        printLine("  pwd             - Print working directory", "text-slate-300");
        printLine("  cw, classwork   - Show completed Class Work task progress", "text-slate-300");
        printLine("  sysinfo         - Display operating system specs", "text-slate-300");
        printLine("  history         - Display executed command history", "text-slate-300");
        printLine("  clear           - Clear terminal screen", "text-slate-300");
        return; 
    }
    if (cmd === 'whoami') { printLine(activeOS === 'linux' ? "root (uid=0, gid=0)" : "NT AUTHORITY\\SYSTEM", "text-emerald-400 font-bold"); return; }
    if (cmd === 'pwd') { printLine(activeOS === 'linux' ? '/' + currentPath.join('/') : 'C:\\' + currentPath.join('\\'), "text-emerald-400 font-bold"); return; }
    
    if (cmd === 'cw' || cmd === 'classwork') {
        printLine(`Class Work Completed: ${cwCaptured.size}/${totalCW}`, "text-amber-400 font-bold");
        cwCaptured.forEach(c => printLine(`  - ${c}`, "text-emerald-400 font-mono"));
        if (cwCaptured.size === 0) printLine("  No Class Work tasks completed yet. Try accessing user.txt or root.txt via LFI!", "text-slate-400 italic");
        return;
    }

    if (cmd === 'sysinfo') {
        printLine(`OS Host: ${activeOS === 'linux' ? 'Ubuntu 22.04 LTS (EXT4)' : 'Windows Server 2019 (NTFS)'}`, "text-cyan-400");
        printLine(`Web Server: ${activeOS === 'linux' ? 'Apache/2.4.41 (Ubuntu) PHP/7.4.3' : 'Microsoft-IIS/10.0 PHP/8.0'}`, "text-cyan-400");
        printLine("Target Domain: arenawebsec.lab", "text-cyan-400");
        return;
    }

    if (cmd === 'history') {
        printLine("Command History:", "text-slate-400 font-bold");
        commandHistory.forEach((c, idx) => printLine(` ${idx + 1}  ${escapeHtml(c)}`, "text-slate-300"));
        return;
    }

    if (cmd === 'ls' || cmd === 'dir') {
        const dir = getCurrentDirObj();
        if (!dir || dir.type !== 'dir') { printLine("Error: Directory not found", "text-rose-400"); return; }
        const items = Object.keys(dir.children || {}).map(k => {
            const isDir = dir.children[k].type === 'dir';
            return isDir ? `<span class='text-blue-400 font-bold'>${k}/</span>` : `<span class='text-slate-200'>${k}</span>`;
        });
        printLine(items.join('   ') || "(empty directory)", "");
        return;
    }

    if (cmd === 'cd') {
        const cdArg = args.slice(1).join(' ').replace(/^["']|["']$/g, '');
        if (!cdArg) return;
        const newPath = resolvePath(cdArg);
        if (newPath) {
            currentPath = newPath;
            let key = activeOS === 'linux' ? 'root' : 'C:';
            expandedDirs.add(key); for(let p of newPath) { key += '|' + p; expandedDirs.add(key); }
            updatePrompt();
        } else { printLine("Error: Path not found", "text-rose-400"); }
        return;
    }

    if (cmd === 'cat' || cmd === 'type') {
        const catArg = args.slice(1).join(' ').replace(/^["']|["']$/g, '');
        if (!catArg) { printLine("Usage: cat <file_name>", "text-amber-400"); return; }
        let targetPath = resolvePath(catArg);
        if (!targetPath) {
            let dir = getCurrentDirObj();
            if (dir && dir.children) {
                let matchKey = dir.children[catArg] ? catArg : (activeOS === 'windows' ? Object.keys(dir.children).find(k => k.toLowerCase() === catArg.toLowerCase()) : null);
                if (matchKey && dir.children[matchKey].type === 'file') {
                    if (LFI.mode === 'story' && dir.children[matchKey].cw) {
                        printLine("[Story Mode] 🔒 Ei flag ta browser theke read koro — terminal shortcut off. Sandbox mode-e allowed.", "text-amber-400 font-bold");
                        return;
                    }
                    printLine(escapeHtml(dir.children[matchKey].content || "[Empty]"), "text-slate-200"); return;
                }
            }
            printLine("Error: File not found", "text-rose-400"); return;
        }
        let ptr = currentFS;
        for (let p of targetPath) {
            if (!ptr || !ptr.children) { ptr = null; break; }
            ptr = ptr.children[p];
        }
        if (ptr && ptr.type === 'file') {
            if (LFI.mode === 'story' && ptr.cw) {
                printLine("[Story Mode] 🔒 Ei flag ta browser theke read koro — terminal shortcut off. Sandbox mode-e allowed.", "text-amber-400 font-bold");
                return;
            }
            printLine(escapeHtml(ptr.content || "[Empty]"), "text-slate-200");
        }
        else if (ptr && ptr.type === 'dir') { printLine("Error: Target is a directory", "text-rose-400"); }
        else { printLine("Error: File not found", "text-rose-400"); }
        return;
    }
    printLine(`Command not found: ${escapeHtml(cmd)}. Type 'help' for commands.`, "text-rose-400");
}

// Modal Controls
function openCheatSheet() {
    const modal = document.getElementById('cheatsheet-modal');
    if (modal) {
        modal.classList.remove('hidden');
        const btn = modal.querySelector('button');
        if (btn) btn.focus();
    }
}
function closeCheatSheet() { document.getElementById('cheatsheet-modal').classList.add('hidden'); }
function showCWStatus() { processCommand('cw'); }

function setActivePatch(patchName) {
    LFI.patch = patchName || 'none';
    const badge = document.getElementById('patch-badge');
    const badgeLabel = document.getElementById('patch-badge-name');
    if (badge && badgeLabel) {
        if (LFI.patch === 'none') {
            badge.classList.add('hidden');
        } else {
            badge.classList.remove('hidden');
            badgeLabel.textContent = LFI.patch;
        }
    }
    window.dispatchEvent(new CustomEvent('lab:patch', { detail: { patch: LFI.patch } }));
    reloadBrowser(true);
}
window.setActivePatch = setActivePatch;

// Start App
LFI.boot = function () {
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode');
    LFI.patch = 'none';

    if (modeParam === 'sandbox') {
        LFI.mode = 'sandbox';
        LFI.currentChapter = null;
    } else {
        LFI.mode = 'story';
        let reqCh = params.get('chapter');
        if (reqCh && /^\d+$/.test(reqCh)) reqCh = 'ch' + reqCh;
        const prog = LFI.Progress ? LFI.Progress.load() : { current: 'ch1' };
        let chId = reqCh || prog.current || 'ch1';
        if (chId === 'ch0') chId = 'ch1';
        if (LFI.Progress && !LFI.Progress.isUnlocked(chId)) {
            chId = LFI.Progress.highestUnlocked();
        }
        LFI.currentChapter = chId;
    }

    // Apply mode UI visibility
    const qvBtn = document.getElementById('btn-quick-vectors');
    const defBtn = document.getElementById('btn-defender-drawer');
    const modeBadge = document.getElementById('mode-badge');
    if (qvBtn) qvBtn.classList.toggle('hidden', LFI.mode === 'story');
    if (defBtn) defBtn.classList.toggle('hidden', LFI.mode !== 'sandbox');
    if (modeBadge) {
        modeBadge.setAttribute('data-i18n', LFI.mode === 'sandbox' ? 'modeSandbox' : 'modeStory');
        modeBadge.className = LFI.mode === 'sandbox'
            ? 'text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/40'
            : 'text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/40';
    }

    if (LFI.Lang) LFI.Lang.apply();

    if (LFI.mode === 'story' && LFI.Mission) {
        LFI.Mission.start(LFI.currentChapter);
    } else {
        init();
        if (LFI.Mission) LFI.Mission.renderSandbox();
    }

    if (LFI.Visualizer) LFI.Visualizer.renderServerCode(null);
    if (LFI.Tour) LFI.Tour.init();
};
