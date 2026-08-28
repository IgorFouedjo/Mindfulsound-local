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

Run the web application locally in development mode:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

Run the Tauri Windows desktop application in development mode:

```bash
npm run tauri:dev
```

## Building for Production

Build the single-page web application:

```bash
npm run build
```

This will generate a `dist` directory with production-ready static files.

Build the Tauri Windows Desktop Installer (NSIS):

```bash
npm run tauri:build
```

**Note:** To build the Windows installer natively, run this command from a Windows host machine with Rust, Node.js, and Visual Studio Build Tools installed.

## Testing

You can use the built-in lint script to test for code issues:

```bash
npm run lint
```

## Windows Desktop Application Manual Validation Checklist

Because parts of the application have been developed on non-Windows platforms, manual validation on a Windows host is strictly required for the Tauri packaging release. When validating on Windows, ensure the following behave as expected:

1. **Installation:** Run the NSIS setup executable (`.exe`). It should install correctly, place an entry in the Start Menu, and create a Desktop shortcut.
2. **Launch:** Click the Desktop shortcut. It should open a standalone native Windows application (not a browser tab or PowerShell window).
3. **Voice Generation (First Load):** Try generating a script. The Kokoro model should download/load properly. Check that WebGPU is used if the hardware supports it (falling back to WASM otherwise).
4. **Voice Generation (Offline Cache):** Close the app, disconnect from the internet, reopen, and generate speech. It must succeed using the cached model.
5. **Persistence Across Upgrades:** Create a user project and import a background track. Re-run the installer to upgrade the application. The project and background track must remain accessible via IndexedDB.
6. **File Export:** Try saving a final mixed audio track as a WAV file. The native Windows Save Dialog should appear (not a standard browser download), and the file should write securely to the designated path.
7. **Uninstallation:** Perform a normal Windows uninstall. The application should be removed completely.
