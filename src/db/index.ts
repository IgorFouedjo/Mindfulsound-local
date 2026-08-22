import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';

export interface MindfulSoundDB extends DBSchema {
  projects: {
    key: string;
    value: ProjectData;
  };
  presets: {
    key: string;
    value: PresetData;
  };
  assets: {
    key: string;
    value: AssetData;
  };
}

export interface ProjectData {
  id: string;
  name: string;
  script: string;
  voice: string;

  // Mix settings
  narrationVolume: number;
  backgroundVolume: number;
  duckingEnabled: boolean;
  fadeInMs: number;
  fadeOutMs: number;

  // References
  presetId: string | null;
  backgroundId: string | null;

  // Future fields / compat
  breathDuration?: number;
  naturalPacing?: boolean;
  basePacingMs?: number;

  createdAt: number;
  updatedAt: number;
}

export interface PresetData {
  id: string;
  name: string;
  isBuiltIn: boolean;

  narrationVolume: number;
  backgroundVolume: number;
  duckingEnabled: boolean;
  fadeInMs: number;
  fadeOutMs: number;

  createdAt: number;
}

export interface AssetData {
  id: string;
  displayName: string;
  originalFilename: string;
  mimeType: string;
  duration: number;
  isFavorite: boolean;
  audioBlob: Blob;

  createdAt: number;
}

const DB_NAME = 'mindfulsound-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<MindfulSoundDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<MindfulSoundDB>> {
  if (!dbPromise) {
    dbPromise = openDB<MindfulSoundDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, _newVersion, _transaction) {
        if (oldVersion < 1) {
          db.createObjectStore('projects', { keyPath: 'id' });
          db.createObjectStore('presets', { keyPath: 'id' });
          db.createObjectStore('assets', { keyPath: 'id' });
        }
      },
      blocked(_currentVersion, _blockedVersion, event) {
         console.warn('IndexedDB blocked', event);
      },
      blocking(_currentVersion, _blockedVersion, event) {
         console.warn('IndexedDB blocking', event);
      },
      terminated() {
         console.error('IndexedDB terminated randomly');
      }
    });
  }
  return dbPromise;
}

export async function clearDB() {
    if (dbPromise) {
        const db = await dbPromise;
        db.close();
        dbPromise = null;
    }
    // Delete database doesn't seem directly supported without internal access,
    // but in tests we can use fake-indexeddb resetting or just clear stores
}
