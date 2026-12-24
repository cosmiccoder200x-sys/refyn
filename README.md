# PolishT

**Write better. Sound like yourself.**

PolishT is a bring-your-own-key Chrome writing assistant. Correct grammar, refine sentences, and rewrite with your preferred AI model. No PolishT account, developer-controlled proxy, or subscription is required. Your chosen API provider may charge for usage.

## Download and install (no coding required)

[![Download PolishT Beta](https://img.shields.io/badge/Download-PolishT%20Beta-blue?style=for-the-badge)](https://github.com/cosmiccoder200x-sys/refyn/releases/download/beta/PolishT-beta.zip)

1. Download the ZIP above and extract it to a permanent folder.
2. Open `chrome://extensions` in Chrome 116 or newer.
3. Enable **Developer mode** and click **Load unpacked**.
4. Select the extracted folder containing `manifest.json`.
5. Pin PolishT, open Settings, choose your AI provider and model, enter your own API key, accept the data notice, grant provider access and save. Test the connection.

No Node.js, npm or build commands are required. Keep the extracted folder after installation. This is a beta distributed outside the Chrome Web Store. If the download is not yet available, check the [beta packaging workflow](https://github.com/cosmiccoder200x-sys/refyn/actions/workflows/beta-download.yml) or [releases](https://github.com/cosmiccoder200x-sys/refyn/releases).

![Fix grammar in one click](store/screenshots/1-fix-grammar.png)

| Pick the tone | See what changed | Use your own key |
|---|---|---|
| ![Tone modes](store/screenshots/2-change-tone.png) | ![Removed words shown](store/screenshots/3-see-removed.png) | ![Settings](store/screenshots/4-your-own-key.png) |

_Screenshots use sample text and a stubbed AI reply._

## Install the development build

Requires Chrome 116+ and Node 20+ (for development only).

1. Clone this repository.
2. Run `npm test` and `npm run build`. No dependency installation is required.
3. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the generated `dist/` folder.
4. Pin PolishT. Open Settings, accept the data notice, choose a provider, enter an enabled model ID and your personal API key, grant access to that provider and save.
5. Use **Test connection** (sends a small AI request). Then type, paste or use selected text, pick a mode and click **Polish it**.
6. Review the highlighted changes, optionally show removed words, copy it or replace a supported editable selection. Undo restores the exact prior content if it has not changed.

## Features

- Gemini, OpenAI, Groq, OpenRouter and Anthropic adapters; model IDs are user-configurable.
- Grammar, professional, concise, academic, natural, confident, simplify, LinkedIn, email and custom modes.
- Optional output language, highlighted word-level changes, copy, guarded replace/undo.
- Popup and persistent Chrome side panel; selection access via toolbar action, right-click **Polish with PolishT**, or Alt+Shift+R (customizable in Chrome).
- Light/dark theme and opt-in local history (20 entries).
- Session-only credentials by default, optional device-local persistence, connection testing and key removal.
- Fixed provider endpoints, optional host permissions, no background scanning or analytics.

## Known limitations / beta release gate

- The default API key lives in browser session storage; persistent storage is encrypted, but someone controlling the browser profile could still recover it. Do not use privileged/shared production keys. Use provider restrictions and budgets when possible.
- Each provider needs an authenticated check with a real account before release. Model availability and provider access policies vary.
- The automated browser smoke test uses a stubbed provider. Verify the permission prompt, clipboard, side panel, shortcut and right-click flow in your own Chrome.
- Only main-frame selection and common native text inputs/textareas and single-text-node contenteditable are supported for replacement. Complex rich-text editors (including Google Docs), nested frames, restricted Chrome pages and password/sensitive fields may be unsupported. Copy is the fallback.
- A passive floating toolbar, richer grammar lessons/personal-style profiles and a server-side credential vault are future enhancements. PolishT intentionally avoids permanent all-site permission.
- This repository is a development beta, not a published Chrome Web Store listing.

## Development

```sh
npm run check
npm test
npm run build
# Optional: after installing Playwright and Chromium:
python tests/browser_smoke.py
# Regenerate the images in store/ (needs Playwright):
python store/make_screenshots.py
```

The implementation uses Manifest V3, browser-native ES modules, HTML and CSS, and Node's built-in test runner. This dependency-free approach replaces the proposed React/Vite/TypeScript stack to make the beta easier to audit, install and maintain. No backend is required for the direct-BYOK prototype.
See [AGENTS.md](AGENTS.md), [PRIVACY.md](PRIVACY.md), and [TESTING.md](TESTING.md).

MIT license.
