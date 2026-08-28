import { describe, it, expect } from 'vitest';
import { masterAudio } from '../mixer';

describe('Mastering Logic', () => {
    it('calculates stats properly and limits audio transparently', () => {
        const sampleRate = 24000;
        const dummyMix = new Float32Array(sampleRate);

        // generate a 1-second mix that peaks at 1.5 (which is over 1.0)
        for (let i = 0; i < sampleRate; i++) {
            if (i < 100) {
                dummyMix[i] = 1.5; // clipping sample
            } else if (i < 200) {
                dummyMix[i] = -1.2; // negative clipping sample
            } else {
                dummyMix[i] = 0.5 * Math.sin(2 * Math.PI * 440 * (i / sampleRate));
            }
        }

        // Test with limiter disabled
        const resultDisabled = masterAudio(dummyMix, sampleRate, false, -1.0);
        expect(resultDisabled.stats.durationSec).toBe(1.0);
        expect(resultDisabled.stats.peakLinear).toBe(1.5);
        expect(resultDisabled.stats.clippingWarning).toBe(true);
        expect(resultDisabled.stats.limiterStatus).toBe('Off');
        expect(resultDisabled.masteredBuffer[0]).toBe(1.5);

        // Test with limiter enabled, ceiling -1.0 dBFS
        const resultEnabled = masterAudio(dummyMix, sampleRate, true, -1.0);
        const ceilingLinear = Math.pow(10, -1.0 / 20); // ~0.891
        expect(resultEnabled.stats.durationSec).toBe(1.0);
        expect(resultEnabled.stats.peakLinear).toBeLessThanOrEqual(ceilingLinear + 0.001); // soft clipper might slightly round
        expect(resultEnabled.stats.clippingWarning).toBe(false);
        expect(resultEnabled.stats.limiterStatus).toBe('Active');

        // Ensure values below threshold are unmodified (or very close)
        // Check the sine wave part
        expect(resultEnabled.masteredBuffer[300]).toBeCloseTo(dummyMix[300], 5);

        // Test with zero signal
        const zeroMix = new Float32Array(sampleRate);
        const resultZero = masterAudio(zeroMix, sampleRate, true, -1.0);
        expect(resultZero.stats.peakLinear).toBe(0);
        expect(resultZero.stats.peakDbFs).toBe(-Infinity);
    });

    it('protects against NaN and Infinity values', () => {
        const mix = new Float32Array([0.5, NaN, Infinity, -Infinity, -0.5]);
        const result = masterAudio(mix, 24000, true, -1.0);

        expect(result.masteredBuffer[0]).toBe(0.5);
        expect(result.masteredBuffer[1]).toBe(0); // NaN converted to 0
        expect(result.masteredBuffer[2]).toBe(0); // Infinity converted to 0
        expect(result.masteredBuffer[3]).toBe(0); // -Infinity converted to 0
        expect(result.masteredBuffer[4]).toBe(-0.5);
    });
});
