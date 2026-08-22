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
    limiterEnabled: boolean;
    limiterCeilingDb: number;
    sampleRate: number;
}

export interface MasterStats {
    durationSec: number;
    actualPeak: number;
    peakDbFS: number;
    clippingWarning: boolean;
    limiterActive: boolean;
}

export function masterAudio(
    mixBuffer: Float32Array,
    options: MasterOptions
): { buffer: Float32Array; stats: MasterStats } {
    let peak = 0;

    // Find initial peak
    for (let i = 0; i < mixBuffer.length; i++) {
        const absVal = Math.abs(mixBuffer[i]);
        if (absVal > peak) {
            peak = absVal;
        }
    }

    const durationSec = mixBuffer.length / options.sampleRate;
    // let peakDbFS = peak > 0 ? 20 * Math.log10(peak) : -Infinity;

    // The prompt: explicit pause durations must never change during mastering.
    // The buffer passed to mastering already has the pauses concatenated in the exact length
    // We are just processing the audio buffer linearly. That does not change the sample length.

    const ceilingLinear = Math.pow(10, options.limiterCeilingDb / 20);

    let limiterActive = false;
    let clippingWarning = peak > 1.0;

    const outBuffer = new Float32Array(mixBuffer.length);

    if (!options.limiterEnabled) {
        outBuffer.set(mixBuffer);
    } else {
        // Simple transparent soft-knee limiter style mapping for values above threshold.
        // We'll use a very simple wave-shaper style limiting if peak > ceilingLinear.

        // Let's implement a straightforward fast attack limiter by looking ahead,
        // or a simpler instantaneous soft clip to avoid changing pause length or logic complexity.
        // The prompt says "avoid unnecessary modification below ceiling", "not pump aggressively",
        // "operate only on final master", "never create NaN/Infinity".

        // If the peak is below ceiling, no limiting needed.
        if (peak <= ceilingLinear) {
            outBuffer.set(mixBuffer);
        } else {
            limiterActive = true;
            // Let's apply a smooth soft clipping for values exceeding the ceiling.
            // If |x| < ceilingLinear, f(x) = x
            // If |x| > ceilingLinear, we squash it into [ceilingLinear, 1.0] if we want, or just hard clip at ceiling.
            // "transparent final limiter... default ON... ceiling -1.0 dBFS... avoid unnecessary modification below ceiling".
            // A simple approach is: if abs(x) > ceiling, just cap it, but they said "transparent" not "hard clip".
            // Let's use a soft clip above a threshold (ceiling - 1dB) maybe?
            // Actually, limiting just scales it down. Let's do a fast attack (e.g. 5ms), slow release (e.g. 100ms) peak limiter.
            const attackTime = 0.005;
            const releaseTime = 0.100;
            const attackCoef = Math.exp(-1.0 / (options.sampleRate * attackTime));
            const releaseCoef = Math.exp(-1.0 / (options.sampleRate * releaseTime));

            let env = 0;
            for (let i = 0; i < mixBuffer.length; i++) {
                const absIn = Math.abs(mixBuffer[i]);

                // Track envelope
                if (absIn > env) {
                    env = attackCoef * env + (1 - attackCoef) * absIn;
                } else {
                    env = releaseCoef * env + (1 - releaseCoef) * absIn;
                }

                let gain = 1.0;
                if (env > ceilingLinear) {
                    gain = ceilingLinear / env;
                }

                let out = mixBuffer[i] * gain;
                if (out > ceilingLinear) out = ceilingLinear;
                if (out < -ceilingLinear) out = -ceilingLinear;

                if (Number.isNaN(out) || !Number.isFinite(out)) {
                    out = 0;
                }
                outBuffer[i] = out;
            }
        }
    }

    // Recalculate stats on output
    let finalPeak = 0;
    for (let i = 0; i < outBuffer.length; i++) {
        const absVal = Math.abs(outBuffer[i]);
        if (absVal > finalPeak) {
            finalPeak = absVal;
        }
    }

    let finalPeakDbFS = finalPeak > 0 ? 20 * Math.log10(finalPeak) : -Infinity;

    return {
        buffer: outBuffer,
        stats: {
            durationSec,
            actualPeak: finalPeak,
            peakDbFS: finalPeakDbFS,
            clippingWarning: finalPeak > 1.0 || clippingWarning,
            limiterActive
        }
    };
}
