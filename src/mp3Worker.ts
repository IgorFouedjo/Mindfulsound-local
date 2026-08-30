import { Mp3Encoder } from 'lamejs';

self.onmessage = function(e) {
    const { type, payload } = e.data;
    if (type === 'ENCODE_MP3') {
        try {
            const { buffer, sampleRate, bitrate } = payload;

            // buffer is Float32Array
            // convert to Int16Array
            const samples = new Int16Array(buffer.length);
            for (let i = 0; i < buffer.length; i++) {
                let s = Math.max(-1, Math.min(1, buffer[i]));
                samples[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
            }

            const channels = 1; // we use mono
            const kbps = bitrate || 192;
            const mp3encoder = new Mp3Encoder(channels, sampleRate, kbps);
            const mp3Data: ArrayBuffer[] = [];

            const sampleBlockSize = 1152;

            for (let i = 0; i < samples.length; i += sampleBlockSize) {
                const sampleChunk = samples.subarray(i, i + sampleBlockSize);
                const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
                if (mp3buf.length > 0) {
                    mp3Data.push(mp3buf.buffer as ArrayBuffer);
                }
            }

            const mp3buf = mp3encoder.flush();
            if (mp3buf.length > 0) {
                mp3Data.push(mp3buf.buffer as ArrayBuffer);
            }

            const blob = new Blob(mp3Data, { type: 'audio/mp3' });

            self.postMessage({
                type: 'MP3_READY',
                payload: {
                    blob,
                    bitrate: kbps
                }
            });
        } catch (err: any) {
            self.postMessage({
                type: 'MP3_ERROR',
                payload: err.message
            });
        }
    }
};
