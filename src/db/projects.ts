import { getDB } from './index';
import type { ProjectData } from './index';

export async function createProject(data: Omit<ProjectData, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProjectData> {
  const db = await getDB();
  const id = crypto.randomUUID();
  const now = Date.now();
  const newProject: ProjectData = {
    ...data,
    id,
    createdAt: now,
    updatedAt: now
  };
  await db.put('projects', newProject);
  return newProject;
}

export async function getProject(id: string): Promise<ProjectData | undefined> {
  const db = await getDB();
  return db.get('projects', id);
}

export async function listProjects(): Promise<ProjectData[]> {
  const db = await getDB();
  return db.getAll('projects');
}

export async function saveProject(project: ProjectData): Promise<ProjectData> {
  const db = await getDB();
  const updatedProject = { ...project, updatedAt: Date.now() };
  await db.put('projects', updatedProject);
  return updatedProject;
}

export async function saveAsProject(project: ProjectData, newName: string): Promise<ProjectData> {
  const db = await getDB();
  const id = crypto.randomUUID();
  const now = Date.now();
  const newProject = {
    ...project,
    id,
    name: newName,
    createdAt: now,
    updatedAt: now
  };
  await db.put('projects', newProject);
  return newProject;
}

export async function duplicateProject(project: ProjectData): Promise<ProjectData> {
  return saveAsProject(project, `${project.name} (Copy)`);
}

export async function renameProject(id: string, newName: string): Promise<ProjectData> {
  const db = await getDB();
  const project = await db.get('projects', id);
  if (!project) throw new Error('Project not found');

  const updatedProject = { ...project, name: newName, updatedAt: Date.now() };
  await db.put('projects', updatedProject);
  return updatedProject;
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('projects', id);
}

export async function getProjectsByAssetId(assetId: string): Promise<ProjectData[]> {
  const db = await getDB();
  const projects = await db.getAll('projects');
  return projects.filter(p => p.backgroundId === assetId);
}
