export interface MasterOptions {
    limiterEnabled: boolean;
}

export interface MasterStats {
    duration: number;
    peak: number;
    peakDb: number;
    clipping: boolean;
}

export function masterAudio(audio: Float32Array, sampleRate: number, options: MasterOptions): { mastered: Float32Array, stats: MasterStats } {
    const { limiterEnabled } = options;
    const ceilingDb = -1.0;
    const ceiling = Math.pow(10, ceilingDb / 20); // ~0.89125

    let peak = 0;
    const out = new Float32Array(audio.length);

    for (let i = 0; i < audio.length; i++) {
        let sample = audio[i];

        const absSample = Math.abs(sample);

        if (limiterEnabled) {
            // Transparent soft limiter using fixed curve like Math.tanh
            // Only affect samples that approach or exceed the ceiling.
            // A simple implementation: sample = Math.tanh(sample / ceiling) * ceiling
            // This prevents upward expansion since below ceiling it's mostly linear,
            // but wait, tanh(x) is near x for small x.
            // If x = 0.5, tanh(0.5 / 0.89) * 0.89 = tanh(0.56) * 0.89 = 0.508 * 0.89 = 0.45 (not transparent)
            // The memory mentions: "transparent soft-limiter (default -1.0 dBFS ceiling using a fixed curve like Math.tanh) that operates only on the final output to prevent upward expansion and NaN/Infinity values."
            // If it's a soft-limiter, maybe we only apply tanh *after* a certain threshold?
            // "utilizes a transparent soft-limiter ... using a fixed curve like Math.tanh"
            // Let's use a standard waveshaper approach that is linear up to a threshold, then tanh.
            // Let threshold = ceiling * 0.9.
            const threshold = ceiling * 0.8;
            if (absSample > threshold) {
                // soft clip above threshold
                const excess = absSample - threshold;
                // scale excess so that it asymptotically approaches (ceiling - threshold)
                // using tanh
                const softExcess = Math.tanh(excess / (ceiling - threshold)) * (ceiling - threshold);
                sample = Math.sign(sample) * (threshold + softExcess);
            }
        }

        // Hard clip to ceiling if limiter is on, else 1.0 (0 dBFS)
        const maxVal = limiterEnabled ? ceiling : 1.0;
        if (sample > maxVal) sample = maxVal;
        if (sample < -maxVal) sample = -maxVal;

        // Prevent NaN/Infinity
        if (isNaN(sample) || !isFinite(sample)) {
            sample = 0;
        }

        // Find absolute peak after processing
        const finalAbsSample = Math.abs(sample);
        if (finalAbsSample > peak) {
            peak = finalAbsSample;
        }

        out[i] = sample;
    }

    const duration = audio.length / sampleRate;
    const peakDb = peak === 0 ? -Infinity : 20 * Math.log10(peak);

    // Check clipping against 0 dBFS (1.0)
    const clipping = peak >= 1.0;

    return {
        mastered: out,
        stats: { duration, peak, peakDb, clipping }
    };
}
