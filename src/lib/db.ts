import { openDB, type DBSchema } from 'idb';

interface ProjectState {
    id: string;
    name: string;
    text: string;
    voice: string;
    naturalPacing: boolean;
    basePacingMs: number;
    bgFileName: string | null;
    bgDuration: number | null;
    narrationVolume: number;
    backgroundVolume: number;
    duckingEnabled: boolean;
    fadeInMs: number;
    fadeOutMs: number;

    // Mastering and Export
    limiterEnabled?: boolean;
    limiterCeilingDb?: number;
    mp3Bitrate?: number;
}

interface MindfulDB extends DBSchema {
    projects: {
        key: string;
        value: ProjectState;
    };
}

export async function initDB() {
    return openDB<MindfulDB>('mindfulsound-db', 2, {
        upgrade(db, oldVersion, _newVersion, _transaction) {
            if (oldVersion < 1) {
                db.createObjectStore('projects', { keyPath: 'id' });
            }
            if (oldVersion < 2) {
                // Ensure migration to mastering settings if they didn't exist
                // const store = transaction.objectStore('projects');
                // We can't iterate and put in upgrade without careful cursor handling,
                // but IDB will let the new fields be undefined.
                // We will handle defaulting on read.
            }
        }
    });
}

export async function getProjects(): Promise<ProjectState[]> {
    const db = await initDB();
    const projects = await db.getAll('projects');
    return projects.map(p => ({
        ...p,
        limiterEnabled: p.limiterEnabled ?? true,
        limiterCeilingDb: p.limiterCeilingDb ?? -1.0,
        mp3Bitrate: p.mp3Bitrate ?? 192,
    }));
}

export async function saveProject(project: ProjectState): Promise<void> {
    const db = await initDB();
    await db.put('projects', project);
}
