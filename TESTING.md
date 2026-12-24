# Testing and release checklist
## Observed in development (2026-12-24)
- npm run check, npm test (16 passing) and npm run build: passed.
- Browser smoke in Chromium with a stubbed provider: passed.
- Live provider call: owner reports rewriting works with a real key. The other providers are untested.
## Before public release
- Load dist/ using Chrome Developer mode; inspect service worker errors and verify popup width, settings, sidepanel, keyboard navigation and dark mode.
- For each provider, enter a restricted personal key locally, choose a model available to the account, grant optional host permission, test connection, rewrite and test rejected key/quota failure. Test browser restart with session-only and remembered credentials.
- Select native textarea content on a test webpage. Click extension action and capture; rewrite, show removed words, copy, replace and undo. Repeat after modifying original text while waiting. Confirm password selection is rejected and no stale replacement occurs.
- Invoke right-click and Alt+Shift+R with selected text; verify side panel receives selection. Test unsupported editor and restricted page fallback.
- Check local history opt-in, clearing and key removal. Inspect network logs (redact keys) to confirm only the chosen fixed provider receives requests.
- Check permission revocation and provider switch. Confirm no provider requests are made before explicit Rewrite/Test.
- Run privacy/security review and obtain owner approval before public release.
