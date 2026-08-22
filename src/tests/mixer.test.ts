import { describe, it, expect } from 'vitest';
import { loopAndTrimBackground, mixAudio } from '../mixer';

describe('mixer', () => {
    it('should correctly loop and trim background shorter than narration', () => {
        const bg = new Float32Array(100);
        bg.fill(0.5);

        const res = loopAndTrimBackground(bg, 250, 1000);
        expect(res.length).toBe(250);
        // check that values are not NaN
        expect(res.every(v => !Number.isNaN(v))).toBe(true);
    });

    it('should correctly trim background longer than narration', () => {
        const bg = new Float32Array(500);
        bg.fill(0.5);

        const res = loopAndTrimBackground(bg, 250, 1000);
        expect(res.length).toBe(250);
    });

    it('mixes audio correctly without nan or infinity', () => {
        const narration = new Float32Array(1000);
        narration.fill(0.1);
        const background = new Float32Array(500);
        background.fill(0.1);

        const res = mixAudio({
            narration,
            background,
            sampleRate: 24000,
            narrationVolume: 1.0,
            backgroundVolume: 0.15,
            duckingEnabled: true,
            duckingAttackMs: 400,
            duckingReleaseMs: 1000,
            duckingReductionDb: 10,
            fadeInMs: 2000,
            fadeOutMs: 3000
        });

        expect(res.length).toBe(narration.length);
        expect(res.every(v => !Number.isNaN(v) && Number.isFinite(v))).toBe(true);
        // values remain within -1 and 1
        expect(res.every(v => v >= -1 && v <= 1)).toBe(true);
    });
});
