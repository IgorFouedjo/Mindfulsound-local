import { describe, it, expect } from 'vitest';
import { masterAudio } from '../mixer';

describe('masterAudio soft limiter', () => {
    it('does not alter signal significantly below ceiling', () => {
        const mixed = new Float32Array([0.1, -0.1, 0.05, -0.05]);
        const res = masterAudio({ mixed, sampleRate: 24000, limiterEnabled: true, limiterCeilingDb: -1.0 });

        // Ceiling -1.0 dB is about 0.89 linear
        for (let i = 0; i < mixed.length; i++) {
            expect(Math.abs(res.mastered[i] - mixed[i])).toBeLessThan(0.01);
        }
    });

    it('limits signal that exceeds ceiling cleanly', () => {
        const mixed = new Float32Array([2.0, -2.0, 1.5, -1.5]);
        const res = masterAudio({ mixed, sampleRate: 24000, limiterEnabled: true, limiterCeilingDb: -1.0 });

        const ceilingLinear = Math.pow(10, -1.0 / 20);
        for (let i = 0; i < mixed.length; i++) {
            expect(Math.abs(res.mastered[i])).toBeLessThanOrEqual(ceilingLinear);
        }
    });

    it('handles NaN or Infinity correctly', () => {
        const mixed = new Float32Array([NaN, Infinity, -Infinity]);
        const res = masterAudio({ mixed, sampleRate: 24000, limiterEnabled: true, limiterCeilingDb: -1.0 });

        for (let i = 0; i < mixed.length; i++) {
            expect(res.mastered[i]).toBe(0);
        }
    });
});
