import { getDB } from './index';
import type { AssetData } from './index';
import { getProjectsByAssetId } from './projects';

export async function importAsset(asset: Omit<AssetData, 'id' | 'createdAt'>): Promise<AssetData> {
  const db = await getDB();
  const id = crypto.randomUUID();
  const newAsset: AssetData = {
    ...asset,
    id,
    createdAt: Date.now()
  };

  try {
    await db.put('assets', newAsset);
    return newAsset;
  } catch (err: any) {
    throw new Error(`Failed to save asset: ${err.message}`);
  }
}

export async function getAsset(id: string): Promise<AssetData | undefined> {
  const db = await getDB();
  return db.get('assets', id);
}

export async function listAssets(): Promise<AssetData[]> {
  const db = await getDB();
  return db.getAll('assets');
}

export async function updateAsset(id: string, updates: Partial<Pick<AssetData, 'displayName' | 'isFavorite'>>): Promise<AssetData> {
  const db = await getDB();
  const asset = await db.get('assets', id);
  if (!asset) {
    throw new Error('Asset not found');
  }

  const updatedAsset = { ...asset, ...updates };
  await db.put('assets', updatedAsset);
  return updatedAsset;
}

export async function deleteAsset(id: string): Promise<void> {
  const projectsRef = await getProjectsByAssetId(id);
  if (projectsRef.length > 0) {
    const projectNames = projectsRef.map(p => p.name).join(', ');
    throw new Error(`Cannot delete background. It is used by ${projectsRef.length} project(s): ${projectNames}`);
  }

  const db = await getDB();
  await db.delete('assets', id);
}
