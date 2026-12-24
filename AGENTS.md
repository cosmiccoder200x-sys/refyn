# PolishT engineering instructions
## Product goal
Build an original privacy-conscious Chrome extension that makes writing clearer, supports personal AI provider keys and preserves user intent. Use explicit user actions; never silently send a page's content. Minimize installation permissions.
## Architecture
- manifest.json: MV3, optional fixed provider host grants, activeTab, scripting, contextMenus, sidePanel and storage.
- src/core.js: pure validation, modes, prompt construction, request/response adapters, errors and word diff. Every provider must use a fixed HTTPS endpoint, header credentials, redirect:error and timeouts.
- src/worker.js: privileged messaging and credential storage. Accept messages only from trusted extension pages, not the host website/content script. Never return API keys in status or requests to content scripts.
- src/content.js: on-demand main-frame selection capture, token-based replace and guarded undo. Never capture passwords or detectable sensitive fields; use input events to notify editors. Do not overwrite edited/stale selections.
- popup.html, panel.html, options.html and src/editor.js, src/settings.js: explicit submission, accessible keyboard navigation, readable error and loading states, copy, preview, diff, undo, provider settings, opt-in history.
- src/style.css: Highlighter design: light default, dark optional, ink outlines, pill buttons, yellow #FFE14D change marks, bundled Nunito font.
## Privacy and security
Session-only API key by default. Persistent local keys are optional; they and history are AES-GCM encrypted at rest. Require accepted data notice before capture, save or provider requests. Restrict local storage to trusted contexts. No sync, logging credentials, analytics, automatic text uploads, arbitrary provider URLs or remote executable code. History off by default and deletable. Never include real keys in repository, fixtures, screenshots or logs.
## Implementation phases
1. Core prompt engine and provider adapters; mock unit tests.
2. Privileged storage and messaging; permission and sender tests.
3. Selection capture, replace/undo, stale-value and sensitive-field tests.
4. Popup and sidebar; full states and accessible controls.
5. Settings, optional history, local theme, provider permission test.
6. Build, automated tests and manual browser verification.
7. Private beta; live-provider test with owner-provided keys entered locally; publish only after approval and privacy review.
## Commands
Run npm run check, npm test, npm run build before each delivery. Use python tests/browser_smoke.py with Playwright Chromium available. Keep actual results distinct from pending tests. Do not mark a provider or browser flow live-tested on mock results.
## Future work
Passive optional floating toolbar (request site-specific grants only with informed user action), grammar explanations and personal writing profiles, richer editor adapters and optional user-operated server gateway. Do not change data handling silently.
