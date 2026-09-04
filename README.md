# MindfulSound Local

MindfulSound Local is a privacy-first web application that generates high-quality text-to-speech entirely in your browser using the Kokoro model (`onnx-community/Kokoro-82M-v1.0-ONNX`).

**Privacy Guarantee:** Speech generation runs locally on your device. No cloud APIs (like Gemini, OpenAI, ElevenLabs, or Google Cloud TTS) are used. The model files are downloaded to your browser's cache on the first load and processed directly on your machine.

## Windows Desktop Development

MindfulSound Local can be compiled as a standalone native Windows desktop application using Tauri 2.

### Tauri 2 Windows Build

This project includes configuration for an NSIS-based Windows installer targeting native OS integration without shell/powershell spawning. Because local build development occurs on Linux, the Windows packaging is configured but *not validated natively* on Windows.

To build on a Windows machine:
1. Ensure Rust, MSVC C++ build tools, and WebView2 are installed.
2. Run standard installation:
   ```bash
   pnpm install
   ```
3. Run Tauri Build:
   ```bash
   pnpm run tauri:build
   ```

### Manual Validation Checklist (Windows)

If you are running the built Windows executable, you must manually verify the following behaviors (as automated tests cannot confirm them in a non-native environment):

- [ ] **Tauri standalone window:** Application opens in its own resizable native window (no browser URL bar).
- [ ] **Kokoro voice generation:** Audio generates correctly under the WebView2 environment (check WebGPU vs WASM fallback).
- [ ] **Cached second load:** Re-opening the app does not re-download the model, utilizing cache instead.
- [ ] **Offline generation:** Generation functions completely while the system network is disabled (after model cache).
- [ ] **Project persistence:** Custom projects, presets, and background audio save properly to IndexedDB and survive app closure.
- [ ] **Background import & WAV export:** Adding a background track works. File exports utilize native Save-As dialogs correctly without triggering browser behavior.
- [ ] **Desktop shortcut:** Installing the app creates a shortcut on the Desktop.
- [ ] **Start Menu:** A proper "MindfulSound Local" entry is added to the Start menu.
- [ ] **Installer upgrade:** Running the installer again preserves all IndexedDB projects and background states.
- [ ] **Uninstall:** Normal uninstallation via Windows Control Panel removes the application properly.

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
