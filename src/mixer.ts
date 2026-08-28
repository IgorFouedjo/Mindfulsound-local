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

export interface MasterStats {
    durationSec: number;
    peakLinear: number;
    peakDbFs: number;
    clippingWarning: boolean;
    limiterStatus: string;
}

export interface MasterResult {
    masteredBuffer: Float32Array;
    stats: MasterStats;
}

export function masterAudio(
    mixBuffer: Float32Array,
    sampleRate: number,
    limiterEnabled: boolean,
    limiterCeilingDb: number
): MasterResult {
    let peak = 0;

    // First pass: find actual peak and handle NaN/Infinity
    const cleanBuffer = new Float32Array(mixBuffer.length);
    for (let i = 0; i < mixBuffer.length; i++) {
        let sample = mixBuffer[i];
        if (!isFinite(sample)) {
            sample = 0; // Prevent NaN/Infinity
        }
        cleanBuffer[i] = sample;
        const absSample = Math.abs(sample);
        if (absSample > peak) {
            peak = absSample;
        }
    }

    let outBuffer = cleanBuffer;
    let finalPeak = peak;
    let limiterStatus = "Off";

    const ceilingLinear = Math.pow(10, limiterCeilingDb / 20);

    if (limiterEnabled) {
        if (peak > ceilingLinear) {
            limiterStatus = "Active";
            outBuffer = new Float32Array(cleanBuffer.length);

            // Soft-clipping/limiting logic
            // We use a simple ratio to scale down everything above a threshold,
            // but a basic soft clipper will round off the peaks.
            // For a transparent limiter, we can use a simple smooth curve for values above the threshold.
            // Actually, a simpler approach that "operates only on final master, avoid unnecessary modification below ceiling"
            // is to just scale the whole signal or just clip softly.
            // "transparent soft-limiter (default -1.0 dBFS ceiling) that operates only on the final output, carefully avoiding unnecessary modification below the ceiling and preventing NaN/Infinity values."

            const threshold = ceilingLinear * 0.8;
            const headRoom = ceilingLinear - threshold;
            let maxOut = 0;

            for (let i = 0; i < cleanBuffer.length; i++) {
                const sample = cleanBuffer[i];
                const absSample = Math.abs(sample);
                let outSample = sample;

                if (absSample > threshold) {
                    const over = absSample - threshold;
                    // Fixed transparent soft clip: mapping the excess 'over' cleanly into 'headRoom'
                    // Math.tanh(over / headRoom) asymptotes to 1.
                    // So compressedOver asymptotes to headRoom.
                    // This ensures outSample asymptotes to threshold + headRoom = ceilingLinear.
                    const compressedOver = headRoom * Math.tanh(over / headRoom);
                    outSample = Math.sign(sample) * (threshold + compressedOver);
                }

                outBuffer[i] = outSample;
                if (Math.abs(outSample) > maxOut) {
                    maxOut = Math.abs(outSample);
                }
            }
            finalPeak = maxOut;
        } else {
            limiterStatus = "Inactive (Below Ceiling)";
        }
    }

    const peakDbFs = finalPeak === 0 ? -Infinity : 20 * Math.log10(finalPeak);

    return {
        masteredBuffer: outBuffer,
        stats: {
            durationSec: outBuffer.length / sampleRate,
            peakLinear: finalPeak,
            peakDbFs: peakDbFs,
            clippingWarning: finalPeak >= 1.0,
            limiterStatus: limiterStatus
        }
    };
}
