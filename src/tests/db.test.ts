import { describe, it, expect } from 'vitest';
import { saveProject, loadProject, type ProjectState } from '../db';
// Need a setup for indexeddb if in node env, vitest + idb might require fake-indexeddb
// So let's mock the indexedDB since idb relies on window.indexedDB
import "fake-indexeddb/auto";

describe('Database State Management', () => {
    it('saves and loads a project backwards-compatibly', async () => {
        const p: ProjectState = {
            id: 'test-proj',
            text: 'Hello',
            voice: 'voice_1',
            naturalPacing: true,
            basePacingMs: 300,
            narrationVolume: 1,
            backgroundVolume: 0.5,
            duckingEnabled: true,
            fadeInMs: 1000,
            fadeOutMs: 1000,
            updatedAt: 0,
            // purposely omitting limiterEnabled and mp3Bitrate to simulate older schema
        };

        await saveProject(p);
        const loaded = await loadProject('test-proj');

        expect(loaded).toBeDefined();
        expect(loaded?.text).toBe('Hello');
    });
});
