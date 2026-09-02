import { describe, it, expect } from 'vitest';
import { masterAudio } from '../mastering';

describe('Mastering Logic', () => {
    it('safely calculates 0 to -Infinity dBFS', () => {
        const audio = new Float32Array([0, 0, 0, 0]);
        const result = masterAudio(audio, 24000, { limiterEnabled: true });

        expect(result.stats.peak).toBe(0);
        expect(result.stats.peakDb).toBe(-Infinity);
        expect(result.stats.clipping).toBe(false);
    });

    it('calculates correct dBFS for full scale', () => {
        const audio = new Float32Array([0, 1.0, 0, -1.0]);
        const result = masterAudio(audio, 24000, { limiterEnabled: false });

        expect(result.stats.peak).toBe(1.0);
        expect(result.stats.peakDb).toBe(0);
        expect(result.stats.clipping).toBe(true); // 1.0 is considered clipping against 0 dBFS
    });

    it('applies transparent soft limiter', () => {
        const audio = new Float32Array([0.5, 0.95, -0.95, 1.5, -1.5]);
        const result = masterAudio(audio, 24000, { limiterEnabled: true });

        // Ceiling is -1.0 dBFS, approx 0.891
        const ceiling = Math.pow(10, -1.0 / 20);

        // At 0.5 (below threshold 0.8 * ceiling ~ 0.71), it should be transparent
        expect(result.mastered[0]).toBeCloseTo(0.5, 3);

        // At 1.5 (above ceiling), it should be capped to ceiling
        expect(result.mastered[3]).toBeLessThanOrEqual(ceiling);
        expect(result.mastered[4]).toBeGreaterThanOrEqual(-ceiling);
    });

    it('keeps pause durations completely unaffected', () => {
        const audio = new Float32Array(24000); // 1 second of silence
        const result = masterAudio(audio, 24000, { limiterEnabled: true });

        expect(result.mastered.length).toBe(audio.length);
        expect(result.stats.duration).toBe(1.0);
    });
});
