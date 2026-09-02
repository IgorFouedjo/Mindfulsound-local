import { Mp3Encoder } from 'lamejs';

self.onmessage = (e) => {
    const { type, payload } = e.data;

    if (type === 'ENCODE_MP3') {
        const { buffer, sampleRate, bitrate } = payload;

        try {
            // Encode mono channel
            const encoder = new Mp3Encoder(1, sampleRate, bitrate);
            const mp3Data: any[] = [];

            // Convert Float32Array to Int16Array
            const samples = new Int16Array(buffer.length);
            for (let i = 0; i < buffer.length; i++) {
                let s = Math.max(-1, Math.min(1, buffer[i]));
                samples[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
            }

            const sampleBlockSize = 1152;
            for (let i = 0; i < samples.length; i += sampleBlockSize) {
                const sampleChunk = samples.subarray(i, i + sampleBlockSize);
                const mp3buf = encoder.encodeBuffer(sampleChunk);
                if (mp3buf.length > 0) {
                    mp3Data.push(mp3buf);
                }

                // Report progress every 100 blocks
                if (i % (sampleBlockSize * 100) === 0) {
                    self.postMessage({
                        type: 'PROGRESS',
                        payload: `Encoding... ${Math.round((i / samples.length) * 100)}%`
                    });
                }
            }

            const mp3buf = encoder.flush();
            if (mp3buf.length > 0) {
                mp3Data.push(mp3buf);
            }

            const blob = new Blob(mp3Data, { type: 'audio/mp3' });
            self.postMessage({ type: 'DONE', payload: blob });

        } catch (err: any) {
            self.postMessage({ type: 'ERROR', payload: err.message });
        }
    }
};
