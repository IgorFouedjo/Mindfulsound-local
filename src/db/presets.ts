import { getDB } from './index';
import type { PresetData } from './index';

export const BUILT_IN_PRESETS: PresetData[] = [
  {
    id: 'builtin-directive',
    name: 'Directive',
    isBuiltIn: true,
    narrationVolume: 1.0,
    backgroundVolume: 0.1,
    duckingEnabled: false,
    fadeInMs: 500,
    fadeOutMs: 1000,
    createdAt: 0,
  },
  {
    id: 'builtin-morning',
    name: 'Morning / Grounded',
    isBuiltIn: true,
    narrationVolume: 1.0,
    backgroundVolume: 0.2,
    duckingEnabled: true,
    fadeInMs: 2000,
    fadeOutMs: 3000,
    createdAt: 0,
  },
  {
    id: 'builtin-deep',
    name: 'Deep / Meditative',
    isBuiltIn: true,
    narrationVolume: 0.9,
    backgroundVolume: 0.3,
    duckingEnabled: true,
    fadeInMs: 5000,
    fadeOutMs: 8000,
    createdAt: 0,
  },
  {
    id: 'builtin-night',
    name: 'Night / Calm',
    isBuiltIn: true,
    narrationVolume: 0.85,
    backgroundVolume: 0.25,
    duckingEnabled: true,
    fadeInMs: 3000,
    fadeOutMs: 5000,
    createdAt: 0,
  },
  {
    id: 'builtin-reset',
    name: 'Reset / Neutral',
    isBuiltIn: true,
    narrationVolume: 1.0,
    backgroundVolume: 0.15,
    duckingEnabled: false,
    fadeInMs: 1000,
    fadeOutMs: 1000,
    createdAt: 0,
  }
];

export async function initializeBuiltInPresets() {
  const db = await getDB();
  for (const preset of BUILT_IN_PRESETS) {
    const existing = await db.get('presets', preset.id);
    if (!existing) {
      await db.put('presets', preset);
    }
  }
}

export async function listPresets(): Promise<PresetData[]> {
  const db = await getDB();
  return db.getAll('presets');
}

export async function createCustomPreset(name: string, data: Omit<PresetData, 'id' | 'name' | 'isBuiltIn' | 'createdAt'>): Promise<PresetData> {
  const db = await getDB();
  const id = crypto.randomUUID();
  const newPreset: PresetData = {
    ...data,
    id,
    name,
    isBuiltIn: false,
    createdAt: Date.now()
  };
  await db.put('presets', newPreset);
  return newPreset;
}

export async function updateCustomPreset(id: string, name: string): Promise<PresetData> {
  const db = await getDB();
  const preset = await db.get('presets', id);
  if (!preset) throw new Error('Preset not found');
  if (preset.isBuiltIn) throw new Error('Cannot rename built-in presets');

  const updated = { ...preset, name };
  await db.put('presets', updated);
  return updated;
}

export async function duplicatePreset(id: string, newName: string): Promise<PresetData> {
  const db = await getDB();
  const preset = await db.get('presets', id);
  if (!preset) throw new Error('Preset not found');

  const newPreset: PresetData = {
    ...preset,
    id: crypto.randomUUID(),
    name: newName,
    isBuiltIn: false,
    createdAt: Date.now()
  };

  await db.put('presets', newPreset);
  return newPreset;
}

export async function deleteCustomPreset(id: string): Promise<void> {
  const db = await getDB();
  const preset = await db.get('presets', id);
  if (preset && preset.isBuiltIn) {
    throw new Error('Cannot delete built-in presets');
  }
  await db.delete('presets', id);
}
