import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface ProjectState {
    id: string;
    text: string;
    voice: string;
    naturalPacing: boolean;
    basePacingMs: number;
    narrationVolume: number;
    backgroundVolume: number;
    duckingEnabled: boolean;
    fadeInMs: number;
    fadeOutMs: number;
    // Mastering & Export
    limiterEnabled?: boolean;
    mp3Bitrate?: number;
    updatedAt: number;
}

interface AppDB extends DBSchema {
    projects: {
        key: string;
        value: ProjectState;
    };
}

let dbPromise: Promise<IDBPDatabase<AppDB>> | null = null;

export function getDB() {
    if (!dbPromise) {
        dbPromise = openDB<AppDB>('mindfulsound-db', 2, {
            upgrade(db, oldVersion, _newVersion, transaction) {
                if (oldVersion < 1) {
                    db.createObjectStore('projects', { keyPath: 'id' });
                }
                if (oldVersion < 2) {
                    // Migration to add mastering settings if missing
                    const store = transaction.objectStore('projects');
                    store.getAll().then(projects => {
                        for (const p of projects) {
                            if (p.limiterEnabled === undefined) p.limiterEnabled = true;
                            if (p.mp3Bitrate === undefined) p.mp3Bitrate = 192;
                            store.put(p);
                        }
                    });
                }
            }
        });
    }
    return dbPromise;
}

export async function saveProject(project: ProjectState) {
    const db = await getDB();
    project.updatedAt = Date.now();
    await db.put('projects', project);
}

export async function loadProject(id: string): Promise<ProjectState | undefined> {
    const db = await getDB();
    return db.get('projects', id);
}
