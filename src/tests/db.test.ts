import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { clearDB, getDB } from '../db/index';
import { createProject, saveAsProject, duplicateProject, renameProject, listProjects, getProject } from '../db/projects';
import { importAsset, deleteAsset, getAsset } from '../db/assets';
import { BUILT_IN_PRESETS, initializeBuiltInPresets, deleteCustomPreset, createCustomPreset } from '../db/presets';

describe('Database Logic', () => {
  beforeEach(async () => {
    // We clear DB in memory between tests
    await clearDB();
    // Re-initialize for fake-indexeddb
    indexedDB = new IDBFactory();
  });

  it('Project round-trip and unique IDs for Save As and Duplicate', async () => {
    const data = {
      name: 'Test Project',
      script: 'Test script',
      voice: 'test_voice',
      narrationVolume: 1.0,
      backgroundVolume: 0.5,
      duckingEnabled: false,
      fadeInMs: 0,
      fadeOutMs: 0,
      presetId: null,
      backgroundId: null,
    };

    // Create
    const p1 = await createProject(data);
    expect(p1.id).toBeDefined();
    expect(p1.name).toBe('Test Project');

    // Save As
    const p2 = await saveAsProject(p1, 'Test Project 2');
    expect(p2.id).toBeDefined();
    expect(p2.id).not.toBe(p1.id);
    expect(p2.name).toBe('Test Project 2');

    // Duplicate
    const p3 = await duplicateProject(p1);
    expect(p3.id).toBeDefined();
    expect(p3.id).not.toBe(p1.id);
    expect(p3.id).not.toBe(p2.id);
    expect(p3.name).toBe('Test Project (Copy)');

    // Rename
    const p4 = await renameProject(p1.id, 'Renamed');
    expect(p4.id).toBe(p1.id);
    expect(p4.name).toBe('Renamed');

    const all = await listProjects();
    expect(all.length).toBe(3);
  });

  it('Shared background safety (deletion protection)', async () => {
    const blob = new Blob(['test'], { type: 'audio/wav' });
    const asset = await importAsset({
      displayName: 'Test Asset',
      originalFilename: 'test.wav',
      mimeType: 'audio/wav',
      duration: 10,
      isFavorite: false,
      audioBlob: blob
    });

    // Reference asset in project
    await createProject({
      name: 'Test Project',
      script: 'Test script',
      voice: 'test_voice',
      narrationVolume: 1.0,
      backgroundVolume: 0.5,
      duckingEnabled: false,
      fadeInMs: 0,
      fadeOutMs: 0,
      presetId: null,
      backgroundId: asset.id,
    });

    // Try delete
    await expect(deleteAsset(asset.id)).rejects.toThrow(/Cannot delete background. It is used by/);

    // Check it's still there
    const stillThere = await getAsset(asset.id);
    expect(stillThere).toBeDefined();
  });

  it('Preset logic protection of built-ins', async () => {
    await initializeBuiltInPresets();

    const builtIn = BUILT_IN_PRESETS[0];
    await expect(deleteCustomPreset(builtIn.id)).rejects.toThrow(/Cannot delete built-in presets/);

    const custom = await createCustomPreset('Custom', {
      narrationVolume: 1.0,
      backgroundVolume: 0.5,
      duckingEnabled: false,
      fadeInMs: 0,
      fadeOutMs: 0,
    });

    await expect(deleteCustomPreset(custom.id)).resolves.not.toThrow();
  });

  it('Blob persistence', async () => {
    const blob = new Blob(['audio data'], { type: 'audio/wav' });
    const asset = await importAsset({
      displayName: 'Blob Asset',
      originalFilename: 'blob.wav',
      mimeType: 'audio/wav',
      duration: 5,
      isFavorite: true,
      audioBlob: blob
    });

    const fetched = await getAsset(asset.id);
    expect(fetched).toBeDefined();
    expect(fetched?.audioBlob).toBeInstanceOf(Blob);

    const text = await fetched?.audioBlob.text();
    expect(text).toBe('audio data');
  });

  it('Preset does not modify script text (only mix settings)', async () => {
    // In actual implementation, preset logic is in React App.tsx.
    // Here we ensure the DB doesn't have a way to save text inside preset.
    const custom = await createCustomPreset('No Script', {
      narrationVolume: 1.0,
      backgroundVolume: 0.5,
      duckingEnabled: false,
      fadeInMs: 0,
      fadeOutMs: 0,
    });
    // @ts-expect-error Checking that TS prevents this
    expect(custom.script).toBeUndefined();
  });

  it('Favorite toggle on background asset', async () => {
    const blob = new Blob(['audio'], { type: 'audio/wav' });
    const asset = await importAsset({
      displayName: 'To Fav',
      originalFilename: 'fav.wav',
      mimeType: 'audio/wav',
      duration: 5,
      isFavorite: false,
      audioBlob: blob
    });

    // Toggle true
    const db = await getDB();
    const updated1 = { ...asset, isFavorite: true };
    await db.put('assets', updated1);

    const fetch1 = await getAsset(asset.id);
    expect(fetch1?.isFavorite).toBe(true);
  });

  it('Missing background reference handling (simulate deleted asset ID in project)', async () => {
      const p = await createProject({
          name: 'Missing Bg',
          script: 'test',
          voice: 'af_heart',
          narrationVolume: 1.0,
          backgroundVolume: 0.5,
          duckingEnabled: false,
          fadeInMs: 0,
          fadeOutMs: 0,
          presetId: null,
          backgroundId: 'deleted-id',
      });

      const fetch = await getAsset(p.backgroundId!);
      expect(fetch).toBeUndefined();
  });

  it('Corrupt data handling gracefully handles missing fields', async () => {
      const db = await getDB();
      // Write corrupted structure missing required fields
      await db.put('projects', { id: 'corrupt1', name: 'Bad' } as any);

      const corrupt = await getProject('corrupt1');
      expect(corrupt).toBeDefined();
      expect(corrupt?.script).toBeUndefined();
  });
});
