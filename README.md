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

Run the application locally in standard web development mode:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

To run the application locally as a Tauri 2 desktop app:

```bash
npm run tauri:dev
```

## Building for Production

Build the standard web application:

```bash
npm run build
```

This will generate a `dist` directory with production-ready static files.

To build the Tauri 2 Windows desktop installer (NSIS):

```bash
npm run tauri:build
```

## Testing

You can use the built-in lint script to test for code issues:

```bash
npm run lint
```

## Windows Manual Validation Checklist

When deploying to or testing on Windows, manually verify the following behaviors specific to the Tauri desktop environment:

- [ ] **Tauri Standalone Window:** Application opens in a normal, resizable native window without a browser UI or console window (for release builds).
- [ ] **Kokoro Voice Generation:** Voice generation successfully completes in the native app. WebGPU should be utilized if available, cleanly falling back to WASM if not.
- [ ] **Cached Second Load:** The application correctly uses the cached model on subsequent generations.
- [ ] **Offline Generation:** The app works offline once the model is cached.
- [ ] **Project Persistence:** Projects and background library data stored in IndexedDB persist correctly across application restarts.
- [ ] **Background Import:** Importing WAV/audio files as backgrounds correctly works within the app.
- [ ] **Export MP3/WAV:** File exporting correctly triggers native Tauri save dialogs and saves the file properly.
- [ ] **Desktop Shortcut:** The desktop shortcut properly launches the native application directly without invoking a browser or shell.
- [ ] **Start Menu:** Application appears properly in the Start Menu.
- [ ] **Installer Upgrade Preserving Projects:** Updating the application via the NSIS installer preserves IndexedDB user state.
- [ ] **Uninstall:** The standard Windows uninstall cleanly removes the application.
