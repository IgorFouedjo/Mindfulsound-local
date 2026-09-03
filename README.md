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

Build the single-page application:

```bash
npm run build
```

This will generate a `dist` directory with production-ready static files.

## Desktop Application (Tauri 2 Windows Target)

MindfulSound Local can also be built as a native Windows desktop application using Tauri 2.

### Desktop Development

Run the Tauri application locally in development mode:

```bash
npm run tauri:dev
```

### Building for Production (Windows Desktop)

To build the native Windows installer (`.nsis` setup executable):

```bash
npm run tauri:build
```

**Note:** If you are building on a non-Windows environment, cross-compilation is required, or you can build it directly on a Windows machine.

### Windows Manual Validation Checklist

Since development and building can occur outside a native Windows environment, it is necessary to manually validate the application on Windows after building the installer:

* [ ] **Tauri Standalone Window:** Application opens in a normal resizable native window without a browser URL bar or console window.
* [ ] **Kokoro Voice Generation:** Voice generation successfully functions under WebView2.
* [ ] **Cached Second Load:** Verify that Kokoro loads properly and quickly from cache on a second run without needing a network request.
* [ ] **Offline Generation:** Disable the internet connection and ensure voice generation works using the cached model.
* [ ] **Project Persistence:** Ensure user script text, settings, and imported background tracks persist via IndexedDB after closing and reopening the application.
* [ ] **Background Import:** Verify that a WAV/MP3 track can be selected and loaded via the file input.
* [ ] **WAV Export:** Click "Download Final Mix" and verify that a native save dialog appears, and the audio file successfully saves directly to the specified folder.
* [ ] **Desktop Shortcut:** Verify that the setup installer creates a desktop shortcut that launches the installed application directly, without opening PowerShell or a browser.
* [ ] **Start Menu:** Verify that the application adds an entry to the Start Menu.
* [ ] **Installer Upgrade:** Install a new version over an existing installation and verify that previous IndexedDB projects/settings are preserved.
* [ ] **Uninstall:** Ensure the standard Windows uninstall removes the application correctly.

## Testing

You can use the built-in lint script to test for code issues:

```bash
npm run lint
```

Run platform-independent vitest tests:

```bash
npx vitest run
```
