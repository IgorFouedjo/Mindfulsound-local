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

## Tauri 2 Desktop Application

This project can be built as a standalone Windows desktop application using Tauri 2.

### Local Development

To run the Tauri app in development mode:

```bash
npm run tauri:dev
```

### Building for Production

To build the standalone executable and installer:

```bash
npm run tauri:build
```

**Note:** If building for Windows from a non-Windows environment, you will need to cross-compile or run the build on a Windows machine.

### Windows Manual Validation Checklist

Since automatic validation of native Windows features is not always possible in non-Windows environments, please verify the following manually on a Windows system:
- [ ] **Tauri standalone window:** App launches in a native, resizable window without a browser URL or console window.
- [ ] **Kokoro voice generation:** Voices generate successfully using WebGPU (or WASM fallback) within the WebView2 environment.
- [ ] **Cached second load:** Models load from cache upon reopening the app.
- [ ] **Offline generation:** Voices generate successfully when disconnected from the internet (after the initial model cache).
- [ ] **Project persistence:** Saved projects persist between application restarts.
- [ ] **Background import / WAV export:** File import and native WAV export dialogs function correctly.
- [ ] **MP3 export (if applicable):** MP3 generation completes and saves via the native dialog.
- [ ] **Desktop shortcut & Start Menu:** The NSIS installer creates correct shortcuts that launch the app directly, not via PowerShell.
- [ ] **Installer upgrade:** Running the installer again preserves user projects and background data.
- [ ] **Uninstall:** The uninstaller cleanly removes the application.
