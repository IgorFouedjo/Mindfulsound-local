import lamejs from 'lamejs';

self.addEventListener('message', (e: MessageEvent) => {
    const { type, payload } = e.data;

    if (type === 'ENCODE_MP3') {
        try {
            const { buffer, sampleRate, kbps } = payload;

            // convert float32 to int16
            const int16Buffer = new Int16Array(buffer.length);
            for (let i = 0; i < buffer.length; i++) {
                let s = Math.max(-1, Math.min(1, buffer[i]));
                s = s < 0 ? s * 0x8000 : s * 0x7FFF;
                int16Buffer[i] = s;
            }

            const encoder = new lamejs.Mp3Encoder(1, sampleRate, kbps);
            const mp3Data: Int8Array[] = [];

            // Encode in chunks
            const sampleBlockSize = 1152;
            for (let i = 0; i < int16Buffer.length; i += sampleBlockSize) {
                const sampleChunk = int16Buffer.subarray(i, i + sampleBlockSize);
                const mp3buf = encoder.encodeBuffer(sampleChunk);
                if (mp3buf.length > 0) {
                    mp3Data.push(mp3buf);
                }
            }

            const mp3buf = encoder.flush();
            if (mp3buf.length > 0) {
                mp3Data.push(mp3buf);
            }

            const totalLength = mp3Data.reduce((acc, chunk) => acc + chunk.length, 0);
            const combinedBuffer = new Uint8Array(totalLength);
            let offset = 0;
            for (const chunk of mp3Data) {
                combinedBuffer.set(new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength), offset);
                offset += chunk.length;
            }

            self.postMessage({ type: 'MP3_ENCODED', payload: { buffer: combinedBuffer.buffer } }, { transfer: [combinedBuffer.buffer] });
        } catch (error: any) {
            self.postMessage({ type: 'ERROR', payload: error.message || error.toString() });
        }
    }
});
