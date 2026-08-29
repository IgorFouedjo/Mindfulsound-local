import { KokoroTTS } from 'kokoro-js';
import { parseScript } from './parser';

let tts: KokoroTTS | null = null;

// Handle messages from the main thread
self.addEventListener('message', async (e: MessageEvent) => {
  const { type, payload } = e.data;

  try {
    if (type === 'LOAD_MODEL') {
      const { model_id = 'onnx-community/Kokoro-82M-v1.0-ONNX' } = payload;

      self.postMessage({ type: 'STATUS', payload: 'Initializing model...' });

      // Try webgpu first, fallback to wasm
      let isWebGPU = false;
      try {
        if (navigator.gpu) {
            const adapter = await navigator.gpu.requestAdapter();
            if (adapter) isWebGPU = true;
        }
      } catch {
        // Ignored
      }
      const device = isWebGPU ? 'webgpu' : 'wasm';
      const dtype = isWebGPU ? 'fp32' : 'q8'; // fp32 recommended for webgpu, q8 for wasm

      tts = await KokoroTTS.from_pretrained(model_id, {
        dtype: dtype,
        device: device,
        progress_callback: (progressInfo: any) => {
          self.postMessage({ type: 'PROGRESS', payload: progressInfo });
        },
      });

      self.postMessage({ type: 'READY', payload: { device, dtype } });
    } else if (type === 'GENERATE') {
      if (!tts) {
        throw new Error('Model is not loaded yet.');
      }

      const { text, voice, naturalPacing, basePacingMs } = payload;

      self.postMessage({ type: 'STATUS', payload: 'Parsing script...' });
      const blocks = parseScript(text, { naturalPacing, basePacingMs });

      self.postMessage({ type: 'STATUS', payload: 'Generating speech...' });

      const audioChunks: Float32Array[] = [];
      let commonSampleRate = 24000; // Kokoro default

      for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];

        if (block.type === 'speech') {
          self.postMessage({ type: 'STATUS', payload: `Generating block ${i + 1} of ${blocks.length}...` });
          const audio = await tts.generate(block.text, { voice });

          if (audio.audio && audio.sampling_rate) {
            audioChunks.push(audio.audio);
            commonSampleRate = audio.sampling_rate;
          } else {
            throw new Error('Unexpected audio format from KokoroTTS');
          }
        } else if (block.type === 'pause') {
           const numSamples = Math.floor(block.duration * commonSampleRate);
           const silenceChunk = new Float32Array(numSamples); // Filled with 0s by default
           audioChunks.push(silenceChunk);
        }
      }

      self.postMessage({ type: 'STATUS', payload: 'Assembling audio...' });

      const totalLength = audioChunks.reduce((acc, chunk) => acc + chunk.length, 0);
      const combinedBuffer = new Float32Array(totalLength);
      let offset = 0;
      for (const chunk of audioChunks) {
        combinedBuffer.set(chunk, offset);
        offset += chunk.length;
      }

      self.postMessage({ type: 'GENERATED', payload: { buffer: combinedBuffer, sampleRate: commonSampleRate } });
    } else if (type === 'GENERATE_SEGMENT') {
      if (!tts) {
        throw new Error('Model is not loaded yet.');
      }

      const { id, text, voice, speed = 1.0 } = payload;

      try {
        const audio = await tts.generate(text, { voice, speed });
        if (audio.audio && audio.sampling_rate) {
          self.postMessage({
            type: 'SEGMENT_GENERATED',
            payload: {
              id,
              buffer: audio.audio,
              sampleRate: audio.sampling_rate
            }
          });
        } else {
          throw new Error('Unexpected audio format from KokoroTTS');
        }
      } catch (err: any) {
        self.postMessage({
          type: 'SEGMENT_ERROR',
          payload: { id, error: err.message || err.toString() }
        });
      }
    } else if (type === 'GET_VOICES') {
      // The VOICES object is exported by kokoro-js, we can also import it in the main thread
      // but for now we'll just let the main thread do it if possible, or send it from here
    }
  } catch (error: any) {
    self.postMessage({ type: 'ERROR', payload: error.message || error.toString() });
  }
});

