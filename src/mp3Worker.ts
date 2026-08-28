import * as lamejs from 'lamejs';

self.addEventListener('message', (e: MessageEvent) => {
    const { type, payload } = e.data;

    if (type === 'ENCODE_MP3') {
        const { buffer, sampleRate, bitrate } = payload;

        // Convert Float32Array to Int16Array
        const int16Buffer = new Int16Array(buffer.length);
        for (let i = 0; i < buffer.length; i++) {
            let s = Math.max(-1, Math.min(1, buffer[i]));
            int16Buffer[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        const mp3encoder = new lamejs.Mp3Encoder(1, sampleRate, bitrate);
        const mp3Data = [];

        // lamejs requires chunks of 1152 samples
        const sampleBlockSize = 1152;
        for (let i = 0; i < int16Buffer.length; i += sampleBlockSize) {
            const sampleChunk = int16Buffer.subarray(i, i + sampleBlockSize);
            const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
            if (mp3buf.length > 0) {
                mp3Data.push(mp3buf);
            }
        }

        const mp3buf = mp3encoder.flush();
        if (mp3buf.length > 0) {
            mp3Data.push(mp3buf);
        }

        const blob = new Blob(mp3Data, { type: 'audio/mp3' });

        self.postMessage({ type: 'ENCODE_COMPLETE', payload: { blob } });
    }
});
