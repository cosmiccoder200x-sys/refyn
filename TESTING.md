# Testing and release checklist
## Observed in development
- npm run check: passed (JavaScript syntax).
- npm test: 13 passing, 0 failing — mocked provider requests, input and provider validation, response parsing, quota/network errors, diff, selection capture/replace/undo, stale-text protection, sensitive-field rejection, worker sender checks and credential management.
- npm run build: passed.
- Browser smoke: attempted, blocked by missing Chromium executable in this environment. Test harness included for rerun.
- Live provider calls: not run; no personal user key entered.
## Before public release
- Load dist/ using Chrome Developer mode; inspect service worker errors and verify popup width, settings, sidepanel, keyboard navigation and dark mode.
- For each provider, enter a restricted personal key locally, choose a model available to the account, grant optional host permission, test connection, rewrite and test rejected key/quota failure. Test browser restart with session-only and remembered credentials.
- Select native textarea content on a test webpage. Click extension action and capture; rewrite, show diff, copy, replace and undo. Repeat after modifying original text while waiting. Confirm password selection is rejected and no stale replacement occurs.
- Invoke right-click and Alt+Shift+R with selected text; verify side panel receives selection. Test unsupported editor and restricted page fallback.
- Check local history opt-in, clearing and key removal. Inspect network logs (redact keys) to confirm only the chosen fixed provider receives requests.
- Check permission revocation and provider switch. Confirm no provider requests are made before explicit Rewrite/Test.
- Run privacy/security review and obtain owner approval before public release.
