import { openDB } from 'idb';
import type { DBSchema } from 'idb';

export interface MindfulState {
    text: string;
    voice: string;
    naturalPacing: boolean;
    basePacingMs: number;
    narrationVolume: number;
    backgroundVolume: number;
    duckingEnabled: boolean;
    fadeInMs: number;
    fadeOutMs: number;
    limiterEnabled: boolean;
    limiterCeilingDb: number;
    mp3Bitrate: number;
}

export interface ProjectData {
    id: string;
    name: string;
    state: MindfulState;
    updatedAt: number;
}

interface MindfulDB extends DBSchema {
    projects: {
        value: ProjectData;
        key: string;
    };
    presets: {
        value: ProjectData;
        key: string;
    };
}

export async function getDB() {
    return openDB<MindfulDB>('mindfulsound-db', 1, {
        upgrade(db) {
            if (!db.objectStoreNames.contains('projects')) {
                db.createObjectStore('projects', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('presets')) {
                db.createObjectStore('presets', { keyPath: 'id' });
            }
        },
    });
}

export async function saveProject(project: ProjectData): Promise<void> {
    const db = await getDB();
    await db.put('projects', project);
}

export async function loadProject(id: string): Promise<ProjectData | undefined> {
    const db = await getDB();
    return await db.get('projects', id);
}

export async function listProjects(): Promise<ProjectData[]> {
    const db = await getDB();
    return await db.getAll('projects');
}

export async function deleteProject(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('projects', id);
}

export async function savePreset(preset: ProjectData): Promise<void> {
    const db = await getDB();
    await db.put('presets', preset);
}

export async function loadPreset(id: string): Promise<ProjectData | undefined> {
    const db = await getDB();
    return await db.get('presets', id);
}

export async function listPresets(): Promise<ProjectData[]> {
    const db = await getDB();
    return await db.getAll('presets');
}

export async function deletePreset(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('presets', id);
}
