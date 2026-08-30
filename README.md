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

## Development (Web)

Run the web application locally in development mode:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Building for Production (Web)

Build the single-page web application:

```bash
npm run build
```

This will generate a `dist` directory with production-ready static files.

## Desktop App Development (Tauri)

MindfulSound Local can be built as a native Windows desktop application using Tauri 2.

### Prerequisites for Windows Desktop Build
- [Rust](https://www.rust-lang.org/tools/install)
- Visual Studio C++ Build Tools

### Tauri Development
To run the application in a native desktop window for development:
```bash
npm run tauri:dev
```

### Tauri Build
To build the final NSIS Windows installer:
```bash
npm run tauri:build
```
The resulting installer will be located in `src-tauri/target/release/bundle/nsis/`.

## Manual Windows Validation Checklist
Since packaging can be configured outside of Windows, the following manual checks **must** be performed locally on a Windows machine to validate the desktop build:

- [ ] **Tauri standalone window:** Application opens in its own window (no browser UI).
- [ ] **Kokoro voice generation:** Text-to-speech inference succeeds locally within the WebView2 environment.
- [ ] **Cached second load:** The Kokoro model loads efficiently from cache on subsequent application starts.
- [ ] **Offline generation:** Generation functions correctly with the network disconnected after initial model caching.
- [ ] **Project persistence:** Saved projects persist in IndexedDB across application restarts.
- [ ] **Background import:** Uploading a background track via standard file input works normally.
- [ ] **WAV export:** Saving a final mix as a WAV file works (uses Tauri native dialog).
- [ ] **MP3 export:** Saving a final mix as an MP3 file works (uses Tauri native dialog).
- [ ] **Desktop shortcut:** Installing via NSIS creates a working Desktop shortcut that launches the app directly (not PowerShell/Browser).
- [ ] **Start Menu:** Installer creates a proper Start Menu entry.
- [ ] **Installer upgrade preserving projects:** Running the installer over an existing installation does not wipe the IndexedDB data.
- [ ] **Uninstall:** The standard Windows uninstaller completely and cleanly removes the application.

## Testing

You can use the built-in lint script to test for code issues:

```bash
npm run lint
```
