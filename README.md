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

## Desktop Application (Tauri 2)

MindfulSound Local can also be run as a native Windows desktop application via Tauri 2.

To run the application in a local Tauri development window:

```bash
pnpm tauri dev
```

To build the standalone NSIS installer for Windows:

```bash
pnpm tauri build
```

### Windows Manual Validation Checklist

If building on a Windows machine, manually verify the following:
- [ ] Tauri standalone window launches successfully.
- [ ] Kokoro voice generation successfully completes.
- [ ] A second generation correctly uses the cached model (faster startup).
- [ ] Offline generation is functional after model is initially cached.
- [ ] Application state/project persistence survives application restarts and updates.
- [ ] Background audio can be imported correctly.
- [ ] Final mix can be exported as WAV/MP3 properly via the native save dialog.
- [ ] Desktop shortcut correctly launches the application without browsers/PowerShell.
- [ ] Start Menu entry is created during installation.
- [ ] NSIS installer runs correctly, upgrades preserving project data, and uninstalls cleanly.

## Testing

You can use the built-in lint script to test for code issues:

```bash
npm run lint
```
