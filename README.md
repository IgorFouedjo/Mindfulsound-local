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

## Production Verification Checklist
- [ ] Verify script parsing works across standard blocks and explicit pauses.
- [ ] Confirm Kokoro voice generation offloads properly to the worker and completes successfully.
- [ ] Check that background audio mixing (ducking, fades, volume) works correctly and doesn't clip excessively.
- [ ] Validate that the transparent final mastering soft-limiter correctly restricts peaks to -1.0 dBFS without introducing distortion.
- [ ] Verify that disabling the soft-limiter allows peaks to pass freely.
- [ ] Export audio to WAV and confirm playback and length.
- [ ] Export audio to MP3 at each supported bitrate (128, 192, 256, 320 kbps) and ensure the resulting file is valid.
