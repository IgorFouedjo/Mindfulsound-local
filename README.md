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

## Tauri Windows Desktop Build

MindfulSound Local can be built as a native Windows desktop application using Tauri 2.

### Windows-Local Build Steps

To package the application on a Windows machine:
1. Ensure Rust, Node.js, and the Tauri prerequisites (like MSVC and WebView2) are installed.
2. Install dependencies via `pnpm install`
3. Run the Tauri build command:
   ```bash
   pnpm run tauri:build
   ```
4. Once completed, the NSIS installer will be located in `src-tauri/target/release/bundle/nsis/`.

### Windows Manual Validation Checklist

Since the primary development environment might not be Windows, ensure the following are verified manually on a target Windows machine:
- [ ] **Tauri Standalone Window:** Application opens in a normal resizable native window.
- [ ] **Kokoro Voice Generation:** Voice generation completes successfully using WebGPU (or WASM fallback).
- [ ] **Model Cache:** Caching works; second load of the application loads the model without re-downloading.
- [ ] **Offline Generation:** Generating speech works entirely offline after the initial model cache.
- [ ] **Project Persistence:** IndexedDB saves and restores state across application closes/upgrades.
- [ ] **Background Audio Import:** User can import local audio files as a background track.
- [ ] **Audio Export:** WAV/MP3 final mix and narration-only exports successfully using the native file save dialog.
- [ ] **Start Menu & Desktop Shortcut:** The NSIS installer properly creates a desktop shortcut and a Start Menu entry, both launching the executable directly.
- [ ] **Upgrade Preservation:** Running a new installer over an old version preserves IndexedDB state.
- [ ] **Uninstall:** The Windows uninstaller cleanly removes the application without issues.

## Testing

You can use the built-in lint script to test for code issues:

```bash
npm run lint
```
