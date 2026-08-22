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

      const { text, voice } = payload;

      self.postMessage({ type: 'STATUS', payload: 'Parsing script...' });
      const blocks = parseScript(text);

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

      // Convert Float32Array to WAV blob for easy playback and download
      const wavBlob = encodeWAV(combinedBuffer, commonSampleRate);

      self.postMessage({ type: 'GENERATED', payload: { audioUrl: URL.createObjectURL(wavBlob) } });
    } else if (type === 'GET_VOICES') {
      // The VOICES object is exported by kokoro-js, we can also import it in the main thread
      // but for now we'll just let the main thread do it if possible, or send it from here
    }
  } catch (error: any) {
    self.postMessage({ type: 'ERROR', payload: error.message || error.toString() });
  }
});

// Helper function to encode Float32Array to WAV format
function encodeWAV(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');

  // FMT sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, 1, true); // NumChannels (1 channel)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
  view.setUint16(32, 2, true); // BlockAlign (NumChannels * BitsPerSample/8)
  view.setUint16(34, 16, true); // BitsPerSample

  // Data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true); // Subchunk2Size

  // Write PCM samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return new Blob([view], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
