# ArenaWebSec • LFI Security Simulator & Story Lab

A **100% client-side, safe, simulated training environment** for learning how **Local File Inclusion (LFI)** works, how directory traversal resolves paths against a filesystem, and how to properly patch vulnerable PHP `include()` logic.

> **Disclaimer:** All filesystems (`linuxFS`, `windowsFS`), credentials, server logs, and HTTP responses are simulated in-memory inside the browser. No real servers or files are accessed.

---

## Pages

| Page | Purpose |
| :--- | :--- |
| [index.html](index.html) | **Landing Page & Chapter Map** — Introduces *"Operation Paper Trail"*, tracks progress (`localStorage`), provides Sandbox access, and includes a collapsible Instructor Answer Key. |
| [LFI_Concept.html](LFI_Concept.html) | **Chapter 0 (3D Visual Analogy)** — Three.js + GSAP 3D diorama showing how `../` climbs over a security divider wall, plus a checkpoint quiz. |
| [lab.html](lab.html) | **Interactive LFI Lab** — Supports **Story Mode** (`?chapter=1..8`) with mentor Rina Apu, Path Resolution Visualizer, Server Code panel, and **Sandbox Mode** (`?mode=sandbox`) with Quick Vectors and Defender Drawer. |

---

## How to Run

- **Local:** Open `index.html` directly in any modern browser (`file://` compatible — zero build step or backend server required).
- **GitHub Pages:** Static deployment via `.github/workflows/static.yml` automatically serves all HTML, CSS, and JS folders.

---

## Story Curriculum ("Operation Paper Trail")

- **Ch 0:** *The Wall with a Gap* — 3D visual analogy (`LFI_Concept.html`)
- **Ch 1:** *Welcome, Intern!* — Observing `?page=` navigation
- **Ch 2:** *Error Message Leaks Everything* — Discovering `/var/www/html` from PHP warnings
- **Ch 3:** *Climbing Out with `../`* — Traversing out to `/etc/passwd`
- **Ch 4:** *Treasure Hunt* — Finding `user.txt` (`cw{...}`) and `/proc/self/environ`
- **Ch 5:** *Why is `config.php` Empty?* — Reading PHP source via `php://filter` + Base64 decode
- **Ch 6:** *Crossing Over to Windows* — Case-insensitive paths & `..\` (`C:\Windows\win.ini`)
- **Ch 7:** *Final Boss: `root.txt`* — Understanding misconfigured permissions
- **Ch 8:** *Defender Mode* — Comparing `basename()`, `realpath()`, and strict **Allow-list** patches via live payload replay + printable completion certificate

---

## Modes

- **Story Mode (`lab.html` or `lab.html?chapter=N`):** Guided objectives, 3-level progressive hints, checkpoint quizzes, BN/EN toggle, and terminal flag-shortcut lock (`cat` on `cw` flags requires browser LFI).
- **Sandbox Mode (`lab.html?mode=sandbox`):** Unrestricted exploration, Quick Vectors bar, unrestricted Server Console, and slide-over Defender Patch Drawer.

---

## Folder Structure

```text
index.html                  Landing page + chapter map + answer key
lab.html                    Main LFI simulator (Story & Sandbox modes)
LFI_Concept.html            Chapter 0 3D analogy & quiz
css/lab.css                 Custom styles, animations, mobile & print rules
js/data/fs-linux.js         Simulated Linux filesystem
js/data/fs-windows.js       Simulated Windows filesystem
js/shared/progress.js       localStorage progress API (lfi.progress.v1)
js/shared/i18n.js           Bilingual dictionary (BN/EN) & interactive glossary
js/lab/engine.js            Pure LFI evaluator, path steps & Defender patches
js/lab/visualizer.js        Path Resolution Visualizer, Server Code & tree highlight
js/lab/app.js               Browser UI, File Tree, Admin Console & mode boot
js/story/chapters.js        Chapter definitions, objectives, hints & quizzes
js/story/mission.js         Mission sidebar, Rina Apu chat, Defender UI & certificate
js/ui/tour.js               4-step onboarding tour, glossary tooltips & mobile tabs
```

---

## Instructor Note

- Expand **"Instructor Answer Key (Spoiler!)"** at the bottom of `index.html` for all chapter payloads and quiz solutions.
- Use **"Reset All Progress"** on `index.html` to clear `localStorage` between student sessions.
