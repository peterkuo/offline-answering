# Offline Answering

Live site: [https://peterkuo.github.io/offline-answering/](https://peterkuo.github.io/offline-answering/) · [All apps by TaiOne](https://peterkuo.github.io/webApps/)

A quiet, zero-retention answering machine running **100% locally** in your browser for iPhone, iPad, Android phones and tablets, and desktop browsers. Current release: **`v001 · Beta`**.

Dial a number in your heart (optional — visual and synthesized DTMF tone only, nothing is ever called), wait for the beep, and choose either:

1. **Typing tape mode (default):** No microphone permission required. As you type, the cassette reels turn gently.
2. **Live waveform mode (optional):** Visualizes a real-time microphone waveform on canvas without recording, buffering, storing, or uploading any audio.

Press **Hang up** to hear one crisp mechanical click and immediately wipe the dialed number, typed text (including undo history), waveform canvas, and microphone stream from memory — leaving only a single sentence: *Already hung up.*

## Privacy and zero retention

- **No accounts, no backend, no uploads.** Everything runs locally in browser memory.
- **No `MediaRecorder`, no audio files, no `sessionStorage`, no `IndexedDB`, no cookies.**
- **Only two small preferences** are stored in `localStorage` (`offline-answering.prefs`): your selected language and whether synthesized keypad/tone sounds are on or off.
- **Share link (`?` dialog):** Shares only the clean app URL — never numbers, text, or session state.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/offline-answering/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy; use **? → Check for updates and install** to upgrade it. Updates never interrupt an active call. Both modes work offline using their last complete copy.

With the page focused, press `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`). That saved file stays fixed on its version even when online — download again for newer versions.

- **iPhone / iPad:** Open in Safari, tap **Share → Add to Home Screen → Add**.
- **Android:** Open in Chrome, open the **⋮** menu, choose **Install** or **Add to Home screen**, and follow the prompts.

Supports 18 languages (`en`, `zh-TW`, `zh-CN`, `ja`, `ko`, `es`, `pt`, `fr`, `de`, `it`, `ru`, `tr`, `ar`, `hi`, `bn`, `id`, `vi`, `th`). Automatic mode follows the browser’s primary language and falls back to English if unsupported.

## Known limitations

- **Live waveform mode** requires a secure context (`https://` or `localhost`) and user-granted microphone permission. If unavailable or denied, the app smoothly switches to Typing tape mode.
- **Synthesized audio** (DTMF keypad, ring/beep, hang-up click) may be muted on phones when the hardware silent switch is enabled. Turn tones off anytime in **? → Preferences**.
- **Tab closed or hidden:** Switching away from the tab automatically pauses and releases the microphone stream for privacy.

## Version history

Open **? → Version history** while online to inspect or download earlier fixed releases (the initial `v001 · Beta` release has an empty archive).

## Development

Requires Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

From the sibling `webapp-kit` directory, run static and headless browser smoke checks:

```sh
node ../webapp-kit/tools/stability-lint.mjs offline-answering
node ../webapp-kit/tools/stability-smoke.mjs offline-answering
```

Fill all 18 localized names in `tools/directory-names.json` before publishing (included in `v001`). Release via `node ../webapp-kit/tools/publish-app.mjs offline-answering --publish --auto-queue` on clean `main` after confirming the GitHub repository and Pages configuration.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Knowledge](docs/KNOWLEDGE.md) · [Rights](docs/RIGHTS.md)
