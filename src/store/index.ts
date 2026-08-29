import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface StyleProfile {
    id: string;
    name: string;
    speed: number;
    warmth: number;
    presence: number;
    lowCut: boolean;
    basePacingMs: number;
    isCustom: boolean; // false for built-in, true for user-created
}

export const BUILT_IN_PROFILES: StyleProfile[] = [
    { id: 'neutral', name: 'Reset / Neutral', speed: 1.00, warmth: 0, presence: 0, lowCut: false, basePacingMs: 280, isCustom: false },
    { id: 'directive', name: 'Directive', speed: 1.05, warmth: 1, presence: 2, lowCut: false, basePacingMs: 250, isCustom: false },
    { id: 'morning', name: 'Morning / Grounded', speed: 0.99, warmth: 1.5, presence: 1, lowCut: true, basePacingMs: 280, isCustom: false },
    { id: 'deep', name: 'Deep / Meditative', speed: 0.90, warmth: 2, presence: -1, lowCut: false, basePacingMs: 340, isCustom: false },
    { id: 'night', name: 'Night / Calm', speed: 0.88, warmth: 2.5, presence: -2, lowCut: true, basePacingMs: 360, isCustom: false },
];

interface MindfulDB extends DBSchema {
    profiles: {
        key: string;
        value: StyleProfile;
    };
    // Future tables: projects, etc
}

let dbPromise: Promise<IDBPDatabase<MindfulDB>> | null = null;

export function getDB() {
    if (!dbPromise) {
        dbPromise = openDB<MindfulDB>('mindfulsound-db', 1, {
            upgrade(db) {
                if (!db.objectStoreNames.contains('profiles')) {
                    db.createObjectStore('profiles', { keyPath: 'id' });
                }
            },
        });
    }
    return dbPromise;
}

export async function getUserProfiles(): Promise<StyleProfile[]> {
    const db = await getDB();
    const profiles = await db.getAll('profiles');
    return profiles.filter(p => p.isCustom);
}

export async function saveProfile(profile: StyleProfile): Promise<void> {
    const db = await getDB();
    await db.put('profiles', profile);
}

export async function deleteProfile(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('profiles', id);
}
