export interface MixOptions {
    narration: Float32Array;
    background: Float32Array;
    sampleRate: number;
    narrationVolume: number;
    backgroundVolume: number;
    duckingEnabled: boolean;
    duckingAttackMs: number;
    duckingReleaseMs: number;
    duckingReductionDb: number;
    fadeInMs: number;
    fadeOutMs: number;
}

export function loopAndTrimBackground(
    background: Float32Array,
    targetLength: number,
    sampleRate: number
): Float32Array {
    if (background.length === 0) return new Float32Array(targetLength);
    const out = new Float32Array(targetLength);
    if (background.length >= targetLength) {
        out.set(background.subarray(0, targetLength));
        return out;
    }

    const crossfadeSamples = Math.min(Math.floor(0.1 * sampleRate), Math.floor(background.length / 2));
    const step = background.length - crossfadeSamples;

    let writePos = 0;
    while (writePos < targetLength) {
        if (writePos === 0) {
            const copyLen = Math.min(background.length, targetLength);
            out.set(background.subarray(0, copyLen));
            writePos += step;
        } else {
            for (let i = 0; i < crossfadeSamples; i++) {
                const outIdx = writePos + i;
                if (outIdx >= targetLength) break;
                const fadeOutGain = 1 - (i / crossfadeSamples);
                const fadeInGain = i / crossfadeSamples;
                out[outIdx] = out[outIdx] * fadeOutGain + background[i] * fadeInGain;
            }

            const copyStart = writePos + crossfadeSamples;
            if (copyStart < targetLength) {
                const remaining = background.length - crossfadeSamples;
                const copyLen = Math.min(remaining, targetLength - copyStart);
                if (copyLen > 0) {
                    out.set(background.subarray(crossfadeSamples, crossfadeSamples + copyLen), copyStart);
                }
            }
            writePos += step;
        }
    }

    return out;
}

export function applyFades(
    audio: Float32Array,
    fadeInMs: number,
    fadeOutMs: number,
    sampleRate: number
) {
    const fadeInSamples = Math.floor((fadeInMs / 1000) * sampleRate);
    const fadeOutSamples = Math.floor((fadeOutMs / 1000) * sampleRate);

    for (let i = 0; i < fadeInSamples && i < audio.length; i++) {
        audio[i] *= (i / fadeInSamples);
    }

    const endFadeStart = Math.max(0, audio.length - fadeOutSamples);
    for (let i = endFadeStart; i < audio.length; i++) {
        const fadeOutIdx = i - endFadeStart;
        audio[i] *= (1 - (fadeOutIdx / fadeOutSamples));
    }
}

export function mixAudio(options: MixOptions): Float32Array {
    const {
        narration,
        background,
        sampleRate,
        narrationVolume,
        backgroundVolume,
        duckingEnabled,
        duckingAttackMs,
        duckingReleaseMs,
        duckingReductionDb,
        fadeInMs,
        fadeOutMs
    } = options;

    if (background.length === 0) {
        const out = new Float32Array(narration.length);
        for (let i = 0; i < narration.length; i++) {
            let nSample = narration[i] * narrationVolume;
            if (nSample > 1.0) nSample = 1.0;
            if (nSample < -1.0) nSample = -1.0;
            out[i] = nSample;
        }
        return out;
    }

    const loopedBg = loopAndTrimBackground(background, narration.length, sampleRate);
    applyFades(loopedBg, fadeInMs, fadeOutMs, sampleRate);

    const bgGain = new Float32Array(narration.length);
    const threshold = 0.02;
    let env = 0;
    const envAttack = Math.exp(-1.0 / (sampleRate * 0.01));
    const envRelease = Math.exp(-1.0 / (sampleRate * 0.1));

    const targetGainDucked = Math.pow(10, -duckingReductionDb / 20);
    const gainAttackCoef = Math.exp(-1.0 / (sampleRate * (duckingAttackMs / 1000.0)));
    const gainReleaseCoef = Math.exp(-1.0 / (sampleRate * (duckingReleaseMs / 1000.0)));

    let currentGain = 1.0;

    for (let i = 0; i < narration.length; i++) {
        const absIn = Math.abs(narration[i]);
        env = absIn > env ? envAttack * env + (1 - envAttack) * absIn : envRelease * env + (1 - envRelease) * absIn;

        let targetGain = 1.0;
        if (duckingEnabled && env > threshold) {
            targetGain = targetGainDucked;
        }

        if (targetGain < currentGain) {
            currentGain = gainAttackCoef * currentGain + (1 - gainAttackCoef) * targetGain;
        } else {
            currentGain = gainReleaseCoef * currentGain + (1 - gainReleaseCoef) * targetGain;
        }
        bgGain[i] = currentGain;
    }

    const out = new Float32Array(narration.length);
    for (let i = 0; i < narration.length; i++) {
        const nSample = narration[i] * narrationVolume;
        const bSample = loopedBg[i] * backgroundVolume * bgGain[i];
        let mixed = nSample + bSample;

        if (mixed > 1.0) mixed = 1.0;
        if (mixed < -1.0) mixed = -1.0;

        out[i] = mixed;
    }

    return out;
}

export interface MasterOptions {
    mixed: Float32Array;
    sampleRate: number;
    limiterEnabled: boolean;
    limiterCeilingDb: number;
}

export interface MasterMeter {
    duration: number;
    peak: number;
    peakDbFS: number;
    clipping: boolean;
    limiterStatus: boolean;
}

export function masterAudio(options: MasterOptions): { mastered: Float32Array, meter: MasterMeter } {
    const { mixed, sampleRate, limiterEnabled, limiterCeilingDb } = options;
    const mastered = new Float32Array(mixed.length);
    let peak = 0;

    // Convert ceiling from dBFS to linear
    const ceilingLinear = Math.pow(10, limiterCeilingDb / 20);

    for (let i = 0; i < mixed.length; i++) {
        let sample = mixed[i];

        // Prevent NaN/Infinity
        if (Number.isNaN(sample) || !Number.isFinite(sample)) {
            sample = 0;
        }

        if (limiterEnabled) {
            // Apply soft limiter using Math.tanh
            // Using a simple curve that engages smoothly
            // To ensure we don't exceed ceilingLinear:
            // Output = ceilingLinear * Math.tanh(sample / ceilingLinear)
            // This is completely transparent well below the ceiling, and softly limits at ceilingLinear
            if (sample > 0) {
                 sample = ceilingLinear * Math.tanh(sample / ceilingLinear);
            } else if (sample < 0) {
                 sample = -ceilingLinear * Math.tanh(-sample / ceilingLinear);
            }
        }

        // Hard clip just in case to absolutely prevent out of bounds
        if (sample > 1.0) sample = 1.0;
        if (sample < -1.0) sample = -1.0;

        mastered[i] = sample;

        const absSample = Math.abs(sample);
        if (absSample > peak) {
            peak = absSample;
        }
    }

    const peakDbFS = peak > 0 ? 20 * Math.log10(peak) : -Infinity;

    return {
        mastered,
        meter: {
            duration: mixed.length / sampleRate,
            peak,
            peakDbFS,
            clipping: peakDbFS >= 0,
            limiterStatus: limiterEnabled
        }
    };
}
