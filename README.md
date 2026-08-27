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

## Desktop Build (Windows)

We use Tauri 2 to package MindfulSound Local into a standalone Windows desktop app using the NSIS installer.

### Exact Windows-local build steps

1. Ensure you have Rust and Node.js installed, along with Windows build tools (Visual Studio C++ Build Tools).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development environment to test desktop integration:
   ```bash
   npm run tauri:dev
   ```
4. Build the production NSIS installer:
   ```bash
   npm run tauri:build
   ```
5. The final `.exe` installer will be output in `src-tauri/target/release/bundle/nsis/`.

### Windows Manual Validation Checklist

After building the desktop application, verify the following manually on a Windows machine:
- [ ] Tauri standalone window launches correctly.
- [ ] Kokoro voice generation completes successfully.
- [ ] The Kokoro model loads efficiently from cache on a second run.
- [ ] Voice generation works while offline (after model cache).
- [ ] Projects and configurations persist across app restarts (IndexedDB persistence).
- [ ] Background audio files can be successfully imported.
- [ ] Generated audio can be exported to WAV.
- [ ] Generated audio can be exported to MP3.
- [ ] The desktop shortcut launches the application properly (without browser/PowerShell).
- [ ] The Start Menu entry is created correctly.
- [ ] The NSIS installer successfully upgrades the application while preserving IndexedDB projects.
- [ ] Application uninstalls cleanly via standard Windows settings.
