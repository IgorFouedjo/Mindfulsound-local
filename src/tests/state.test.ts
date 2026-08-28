import { describe, it, expect, beforeEach } from 'vitest';
import { getProjects, saveProject } from '../lib/db';
import 'fake-indexeddb/auto';

describe('Project State IDB', () => {
    beforeEach(() => {
        // Clear DB for each test is tricky with indexeddb,
        // fake-indexeddb auto works, but state can persist between it blocks.
        // We will just use unique IDs.
    });

    it('saves and loads a project correctly, including new mastering fields', async () => {
        const mockProject = {
            id: 'test-project-1',
            name: 'Test Project 1',
            text: 'Hello world',
            voice: 'af_bella',
            naturalPacing: true,
            basePacingMs: 300,
            bgFileName: null,
            bgDuration: null,
            narrationVolume: 0.8,
            backgroundVolume: 0.2,
            duckingEnabled: false,
            fadeInMs: 1000,
            fadeOutMs: 1000,
            limiterEnabled: false,
            limiterCeilingDb: -2.0,
            mp3Bitrate: 320
        };

        await saveProject(mockProject);

        const projects = await getProjects();
        const found = projects.find(p => p.id === 'test-project-1');

        expect(found).toBeDefined();
        expect(found?.limiterEnabled).toBe(false);
        expect(found?.limiterCeilingDb).toBe(-2.0);
        expect(found?.mp3Bitrate).toBe(320);
    });

    it('applies backward-compatible defaults when loading old schema data', async () => {
        // To simulate old data, we manually save an object without the new fields
        const oldProject = {
            id: 'old-project',
            name: 'Old Project',
            text: 'Old data',
            voice: 'af_bella',
            naturalPacing: true,
            basePacingMs: 300,
            bgFileName: null,
            bgDuration: null,
            narrationVolume: 0.8,
            backgroundVolume: 0.2,
            duckingEnabled: true,
            fadeInMs: 1000,
            fadeOutMs: 1000,
        };

        const { openDB } = await import('idb');
        const db = await openDB('mindfulsound-db', 2);
        await db.put('projects', oldProject);

        // Now use our getProjects which should apply defaults
        const projects = await getProjects();
        const found = projects.find(p => p.id === 'old-project');

        expect(found).toBeDefined();
        expect(found?.limiterEnabled).toBe(true); // default
        expect(found?.limiterCeilingDb).toBe(-1.0); // default
        expect(found?.mp3Bitrate).toBe(192); // default
    });
});
