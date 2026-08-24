# MindfulSound Local

MindfulSound Local is a privacy-first web application that generates high-quality text-to-speech entirely in your browser using the Kokoro model (`onnx-community/Kokoro-82M-v1.0-ONNX`).

**Privacy Guarantee:** Speech generation runs locally on your device. No cloud APIs (like Gemini, OpenAI, ElevenLabs, or Google Cloud TTS) are used. The model files are downloaded to your browser's cache on the first load and processed directly on your machine.

## Features

- Local text-to-speech generation.
- Uses WebGPU acceleration when available (falling back to WASM).
- Generates speech without blocking the UI thread (via Web Worker).
- Multiple voice selection options available from Kokoro.
- Listen to generated audio directly in the browser or download as a WAV file.

## Requirements

- Node.js (v16 or higher recommended)
- A modern web browser (Chrome/Edge with WebGPU support is highly recommended for best performance)

## Setup and Installation

1. Clone or download the repository.
2. Install dependencies:
   ```bash
   npm install
   ```

## Development

Run the application locally in development mode:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Building for Production

Build the single-page application:

```bash
npm run build
```

This will generate a `dist` directory with production-ready static files.

## Testing

You can use the built-in lint script to test for code issues:

```bash
npm run lint
```

## Desktop Application (Tauri)

This project can also be built as a native Windows desktop application using Tauri 2.

### Tauri Development

Run the application as a native desktop window:

```bash
pnpm tauri dev
```

### Tauri Production Build

Build the final NSIS installer for Windows:

```bash
pnpm tauri build
```

This will output the `setup.exe` in the `src-tauri/target/release/bundle/nsis/` directory.

### Windows Manual Validation Checklist

As the build environment used during the configuration of Tauri might not be Windows, please follow this strict manual validation checklist when testing the resulting Windows installer and application:

- [ ] **Tauri Standalone Window:** Application opens as a standalone native window, not within a browser, and without a background terminal/console window.
- [ ] **Kokoro Voice Generation:** Voice generation completes successfully using the WebGPU (or WASM) engine under WebView2.
- [ ] **Cached Second Load:** Generating voice after closing and reopening the app uses the cached model.
- [ ] **Offline Generation:** Generating voice works flawlessly while disconnected from the internet (after the initial model cache).
- [ ] **Project Persistence:** Projects/scripts are preserved in IndexedDB when the app is restarted.
- [ ] **Background Import:** Loading a local background `.wav` or `.mp3` track works.
- [ ] **WAV Export:** Downloading the final mix successfully triggers a native file save dialog and writes the `.wav` file locally without issues.
- [ ] **Desktop Shortcut:** The desktop shortcut directly opens the app correctly.
- [ ] **Start Menu:** The Start Menu entry successfully opens the app correctly.
- [ ] **Installer Upgrade Preserving Projects:** Installing a new version via the setup over an existing installation does not wipe the IndexedDB data.
- [ ] **Uninstall:** The standard Windows uninstall cleanly removes the application.
