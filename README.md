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

## Production Validation Checklist (Target: Windows Tauri Desktop Build)

When creating native builds for the Tauri platform on Windows, verify these critical functions manually:

- [ ] **Native Dialogs:** Verify that clicking download buttons launches the Tauri native file dialogs rather than standard browser downloads.
- [ ] **IndexedDB Persistence:** Save a project, close the app completely, reopen it, and ensure the project data successfully persists and is loadable.
- [ ] **Offline Execution:** Completely disconnect the machine from the internet and verify speech can still be generated locally.
- [ ] **Audio Export Fidelity:** Export a Master MP3, inspect it with external audio tools (like Audacity or ffmpeg), and ensure bitrate matches the selection and no NaN/Infinity clipping corruption occurred.
- [ ] **Local Path Resolving:** Check that background audio files load correctly from local disk directories via standard selection without CORS or filesystem capability errors.
