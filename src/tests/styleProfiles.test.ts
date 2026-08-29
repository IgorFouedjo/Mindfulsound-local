import { describe, it, expect } from 'vitest';
import { BUILT_IN_PROFILES } from '../store';

describe('Style Profiles', () => {
    it('should provide built-in profiles with valid defaults', () => {
        expect(BUILT_IN_PROFILES.length).toBeGreaterThan(0);

        const neutral = BUILT_IN_PROFILES.find(p => p.id === 'neutral');
        expect(neutral).toBeDefined();
        expect(neutral?.speed).toBe(1.0);
        expect(neutral?.warmth).toBe(0);
        expect(neutral?.presence).toBe(0);
        expect(neutral?.lowCut).toBe(false);
        expect(neutral?.isCustom).toBe(false);
    });

    it('should have a night profile with specific settings', () => {
        const night = BUILT_IN_PROFILES.find(p => p.id === 'night');
        expect(night).toBeDefined();
        expect(night?.speed).toBeLessThan(1.0);
        expect(night?.warmth).toBeGreaterThan(1.0);
        expect(night?.lowCut).toBe(true);
    });
});
