window.LFI = window.LFI || {};

(function () {
    const NAV_PAGES = [
        'home.php',
        'about.php',
        'services.php',
        'news.php',
        'contact.php',
        'careers.php',
        'gallery.php'
    ];

    const PATCH_SNIPPETS = {
        none: `<?php
// VULNERABLE: No input validation!
$page = $_GET['page'] ?? 'home.php';
include($page);
?>`,
        allowlist: `<?php
// SAFE: Strict Allow-list check
$allowed = ['home.php', 'about.php', 'services.php',
            'news.php', 'contact.php', 'careers.php', 'gallery.php'];
$page = $_GET['page'] ?? 'home.php';
if (!in_array($page, $allowed, true)) {
    http_response_code(400);
    exit('400 Bad Request — invalid page');
}
include($page);
?>`,
        basename: `<?php
// PARTIAL FIX: basename() strips ../ but same-folder files remain!
$page = basename($_GET['page'] ?? 'home.php');
include($page);
?>`,
        realpath: `<?php
// STRONG FIX: realpath() + Web-Root boundary check
$base = realpath('/var/www/html');
$target = realpath($base . '/' . ($_GET['page'] ?? 'home.php'));
if (!$target || strpos($target, $base . DIRECTORY_SEPARATOR) !== 0) {
    http_response_code(403);
    exit('403 Forbidden — path outside web root');
}
include($target);
?>`
    };

    function parseUrlInput(urlStr) {
        let paramValue = '';
        let isHome = false;
        let isBase64Filter = false;
        let base64Resource = '';

        if (urlStr.includes('php://filter') && urlStr.includes('base64-encode')) {
            isBase64Filter = true;
            const match = urlStr.match(/resource=([^&]+)/);
            if (match) base64Resource = match[1];
            paramValue = base64Resource;
        } else {
            try {
                const urlObj = new URL(urlStr);
                const params = new URLSearchParams(urlObj.search);
                if (params.has('page')) paramValue = params.get('page');
                else if (params.has('file')) paramValue = params.get('file');
                else isHome = true;
            } catch (e) {
                if (urlStr.includes('=')) paramValue = urlStr.split('=')[1];
                else isHome = true;
            }
        }

        if (isHome || !paramValue) paramValue = 'home.php';
        return { paramValue, isBase64Filter, base64Resource };
    }

    function resolveAgainstFS(rawValue, fsRoot, os, webRoot) {
        let searchPath = [...webRoot];
        const steps = [];
        const parts = rawValue.split(/[/\\]/);

        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            if (part === '.' || part === '') {
                if (part === '.') {
                    steps.push({ part: '.', action: 'skip', path: [...searchPath] });
                }
                continue;
            }
            if (part === '..') {
                if (searchPath.length > 0) {
                    const popped = searchPath.pop();
                    steps.push({ part: '..', popped, action: 'pop', path: [...searchPath] });
                } else {
                    steps.push({ part: '..', popped: null, action: 'root-stop', path: [] });
                }
            } else {
                searchPath.push(part);
                steps.push({ part, action: 'push', path: [...searchPath] });
            }
        }

        let ptr = fsRoot;
        let found = true;
        const resolvedSegments = [];

        for (let i = 0; i < searchPath.length; i++) {
            const folder = searchPath[i];
            let targetKey = folder;

            if (ptr && ptr.children) {
                if (os === 'windows') {
                    const match = Object.keys(ptr.children).find(
                        k => k.toLowerCase() === folder.toLowerCase()
                    );
                    if (match) targetKey = match;
                }
                if (ptr.children[targetKey]) {
                    resolvedSegments.push(targetKey);
                    ptr = ptr.children[targetKey];
                    continue;
                }
            }

            found = false;
            for (let j = i; j < searchPath.length; j++) {
                resolvedSegments.push(searchPath[j]);
            }
            ptr = null;
            break;
        }

        const resolvedPath = os === 'windows'
            ? 'C:\\' + resolvedSegments.join('\\')
            : '/' + resolvedSegments.join('/');

        const insideWebRoot = resolvedSegments.length >= webRoot.length &&
            webRoot.every((seg, idx) =>
                os === 'windows'
                    ? resolvedSegments[idx].toLowerCase() === seg.toLowerCase()
                    : resolvedSegments[idx] === seg
            );

        return { steps, resolvedSegments, resolvedPath, found, node: ptr, insideWebRoot };
    }

    function evaluate(url, os, patch) {
        const activeOS = os === 'windows' ? 'windows' : 'linux';
        const activePatch = patch || 'none';
        const fsRoot = activeOS === 'windows' ? LFI.windowsFS : LFI.linuxFS;
        const webRoot = activeOS === 'windows' ? ['xampp', 'htdocs'] : ['var', 'www', 'html'];

        const parsed = parseUrlInput(url || '');
        let paramValue = parsed.paramValue;
        let isBase64Filter = parsed.isBase64Filter;
        const base64Resource = parsed.base64Resource;

        // Patch: allowlist
        if (activePatch === 'allowlist') {
            if (isBase64Filter || !NAV_PAGES.includes(paramValue)) {
                return {
                    os: activeOS,
                    url,
                    paramValue: isBase64Filter ? ('php://filter/.../resource=' + base64Resource) : paramValue,
                    isBase64Filter: false,
                    base64Resource: '',
                    webRoot,
                    steps: [],
                    resolvedSegments: [],
                    resolvedPath: '',
                    found: false,
                    isDir: false,
                    node: null,
                    content: null,
                    kind: 'blocked',
                    blockedBy: 'allowlist',
                    flag: null,
                    insideWebRoot: false,
                    isNavPage: false
                };
            }
        }

        // Patch: basename (strips directory traversal & skips wrapper parsing)
        if (activePatch === 'basename') {
            if (isBase64Filter) {
                isBase64Filter = false;
                paramValue = 'php://filter/convert.base64-encode/resource=' + base64Resource;
            }
            const segs = paramValue.split(/[/\\]/);
            paramValue = segs[segs.length - 1] || 'home.php';
        }

        // Patch: realpath blocks wrappers immediately
        if (activePatch === 'realpath' && isBase64Filter) {
            return {
                os: activeOS,
                url,
                paramValue: 'php://filter/.../resource=' + base64Resource,
                isBase64Filter: false,
                base64Resource: '',
                webRoot,
                steps: [],
                resolvedSegments: [],
                resolvedPath: '',
                found: false,
                isDir: false,
                node: null,
                content: null,
                kind: 'blocked',
                blockedBy: 'realpath',
                flag: null,
                insideWebRoot: false,
                isNavPage: false
            };
        }

        const resolved = resolveAgainstFS(paramValue, fsRoot, activeOS, webRoot);

        // Patch: realpath blocks paths outside web root
        if (activePatch === 'realpath' && !resolved.insideWebRoot) {
            return {
                os: activeOS,
                url,
                paramValue,
                isBase64Filter: false,
                base64Resource,
                webRoot,
                steps: resolved.steps,
                resolvedSegments: resolved.resolvedSegments,
                resolvedPath: resolved.resolvedPath,
                found: false,
                isDir: false,
                node: null,
                content: null,
                kind: 'blocked',
                blockedBy: 'realpath',
                flag: null,
                insideWebRoot: false,
                isNavPage: false
            };
        }

        const foundFile = Boolean(resolved.found && resolved.node && resolved.node.type === 'file');
        const isDir = Boolean(resolved.found && resolved.node && resolved.node.type === 'dir');
        const content = foundFile ? (resolved.node.content || '[Empty File Content]') : null;
        const resolvedFilename = resolved.resolvedSegments.length > 0
            ? resolved.resolvedSegments[resolved.resolvedSegments.length - 1]
            : '';

        let kind = 'not_found';
        let flag = null;

        if (foundFile) {
            if (resolved.node.cw || (content && content.includes('cw{'))) {
                const cwMatch = content.match(/cw\{[^}]+\}/);
                if (cwMatch) flag = cwMatch[0];
            }

            if (isBase64Filter) {
                kind = 'base64';
            } else if (
                content.includes('VULNERABLE CODE') ||
                (content.includes('$_GET') && /include\s*\(\s*\$\w+\s*\)/.test(content))
            ) {
                kind = 'recursion';
            } else if (content.trim().startsWith('<?php')) {
                kind = 'php_exec';
            } else if (/\.(php|htm|html)$/i.test(resolvedFilename) && content.trim().startsWith('<')) {
                kind = 'html';
            } else {
                kind = 'dump';
            }
        }

        const isNavPage = Boolean(
            foundFile &&
            resolved.insideWebRoot &&
            NAV_PAGES.includes(resolvedFilename.toLowerCase()) &&
            kind === 'html'
        );

        return {
            os: activeOS,
            url,
            paramValue,
            isBase64Filter,
            base64Resource,
            webRoot,
            steps: resolved.steps,
            resolvedSegments: resolved.resolvedSegments,
            resolvedPath: resolved.resolvedPath,
            found: foundFile,
            isDir,
            node: resolved.node,
            content,
            kind,
            blockedBy: null,
            flag,
            insideWebRoot: resolved.insideWebRoot,
            isNavPage
        };
    }

    function classify(r) {
        if (!r) return 'blocked';
        if (r.kind === 'blocked' || r.kind === 'not_found') return 'blocked';
        if (r.kind === 'php_exec') return 'executed';
        if (r.found && (!r.insideWebRoot || r.kind === 'base64')) return 'leak';
        return 'ok';
    }

    LFI.engine = {
        NAV_PAGES,
        PATCH_SNIPPETS,
        evaluate,
        classify
    };
})();
