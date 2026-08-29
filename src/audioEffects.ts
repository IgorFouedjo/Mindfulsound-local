export interface AudioProcessingOptions {
    warmth: number; // Lowshelf gain in dB
    presence: number; // Peaking gain in dB
    lowCut: boolean; // Highpass filter at 80Hz
    bypass: boolean;
}

export async function processNarration(
    inputBuffer: Float32Array,
    sampleRate: number,
    options: AudioProcessingOptions
): Promise<Float32Array> {
    if (options.bypass || typeof OfflineAudioContext === 'undefined') {
        return inputBuffer; // Return unmodified if bypassed or in unsupported env
    }

    // Skip if all values are effectively neutral
    if (!options.lowCut && Math.abs(options.warmth) < 0.1 && Math.abs(options.presence) < 0.1) {
        return inputBuffer;
    }

    const offlineCtx = new OfflineAudioContext(1, inputBuffer.length, sampleRate);
    const audioBuffer = offlineCtx.createBuffer(1, inputBuffer.length, sampleRate);
    audioBuffer.getChannelData(0).set(inputBuffer);

    const source = offlineCtx.createBufferSource();
    source.buffer = audioBuffer;

    let currentNode: AudioNode = source;

    if (options.lowCut) {
        const lowCutFilter = offlineCtx.createBiquadFilter();
        lowCutFilter.type = 'highpass';
        lowCutFilter.frequency.value = 80;
        currentNode.connect(lowCutFilter);
        currentNode = lowCutFilter;
    }

    if (Math.abs(options.warmth) >= 0.1) {
        const warmthFilter = offlineCtx.createBiquadFilter();
        warmthFilter.type = 'lowshelf';
        warmthFilter.frequency.value = 250; // Warmth freq
        warmthFilter.gain.value = Math.max(-3, Math.min(3, options.warmth)); // Cap at +/- 3dB
        currentNode.connect(warmthFilter);
        currentNode = warmthFilter;
    }

    if (Math.abs(options.presence) >= 0.1) {
        const presenceFilter = offlineCtx.createBiquadFilter();
        presenceFilter.type = 'peaking';
        presenceFilter.frequency.value = 4000; // Presence freq
        presenceFilter.Q.value = 1.0;
        presenceFilter.gain.value = Math.max(-3, Math.min(3, options.presence)); // Cap at +/- 3dB
        currentNode.connect(presenceFilter);
        currentNode = presenceFilter;
    }

    currentNode.connect(offlineCtx.destination);
    source.start(0);

    const renderedBuffer = await offlineCtx.startRendering();
    return renderedBuffer.getChannelData(0);
}
