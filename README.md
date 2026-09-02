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

## Production Verification Checklist (Windows Tauri Target)
When building the platform-specific Tauri 2 application for Windows, complete this manual validation checklist to ensure the native behavior functions exactly as expected:
- [ ] Verify that IndexedDB project states (`mindfulsound-db`) successfully persist after an application reload or upgrade.
- [ ] Confirm that modifying mastering configuration (e.g. enabling limiter) does not falsely trigger a voice generation remix.
- [ ] Verify that the MP3 and WAV file exports use the native Windows filesystem dialog rather than HTML browser anchors.
- [ ] Ensure that native export correctly encodes with the requested bitrate and successfully saves file properties.
- [ ] Make sure that large MP3 exports process via Web Worker and do not freeze the main application UI thread.
