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

We use Tauri 2 to package MindfulSound Local into a standalone native application.

**Development Commands:**
- `npm run tauri:dev`: Runs the Tauri application in development mode with a browser-like inspector.
- `npm run tauri:build`: Compiles the final production application (e.g. NSIS installer for Windows).

### Manual Windows Validation Checklist
Since packaging might occur on a non-Windows host (like Linux), please perform the following checks on a real Windows machine:
- [ ] Ensure the native standalone application launches successfully.
- [ ] Verify that Kokoro voice generation successfully completes via WebView2.
- [ ] Confirm second load uses cached model files correctly offline.
- [ ] Verify background audio import and WAV mix export works through the native file dialogs.
- [ ] Check that the installer correctly creates a desktop shortcut and a Start Menu entry that launches the app (not PowerShell/Browser).
- [ ] Ensure upgrades preserve stored projects/settings.
- [ ] Verify MP3 export works correctly.
- [ ] Check that the installer is a normal NSIS installer.
- [ ] Check that project persistence correctly saves and restores data inside WebView2.
- [ ] Ensure the application uninstalls correctly without leaving behind extraneous user data unless intended.
