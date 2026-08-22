import { useState, useEffect } from 'react';
import { listProjects, saveProject, deleteProject, loadProject } from '../store/db';
import type { ProjectData } from '../store/db';

export function ProjectWorkspace({
    onLoadState,
    getCurrentState
}: {
    onLoadState: (state: any) => void,
    getCurrentState: () => any
}) {
    const [projects, setProjects] = useState<ProjectData[]>([]);
    const [projectName, setProjectName] = useState('');

    const refreshProjects = async () => {
        const p = await listProjects();
        setProjects(p);
    };

    useEffect(() => {
        refreshProjects();
    }, []);

    const handleSave = async () => {
        if (!projectName.trim()) return;
        const state = getCurrentState();

        await saveProject({
            id: projectName.trim(),
            name: projectName.trim(),
            state,
            updatedAt: Date.now()
        });
        await refreshProjects();
        setProjectName('');
    };

    const handleLoad = async (id: string) => {
        const project = await loadProject(id);
        if (project) {
            onLoadState(project.state);
        }
    };

    const handleDelete = async (id: string) => {
        await deleteProject(id);
        await refreshProjects();
    };

    return (
        <div className="workspace-panel project-workspace">
            <h2>Project</h2>

            <div className="card-panel">
                <h3>Save Current State</h3>
                <div className="control-row">
                    <input
                        type="text"
                        placeholder="Project Name"
                        value={projectName}
                        onChange={e => setProjectName(e.target.value)}
                    />
                    <button onClick={handleSave}>Save Project</button>
                </div>
            </div>

            <div className="card-panel">
                <h3>Saved Projects</h3>
                {projects.length === 0 ? (
                    <p>No projects saved yet.</p>
                ) : (
                    <ul>
                        {projects.map(p => (
                            <li key={p.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <span>{p.name} (Last updated: {new Date(p.updatedAt).toLocaleString()})</span>
                                <div>
                                    <button onClick={() => handleLoad(p.id)} style={{ marginRight: '8px' }}>Load</button>
                                    <button onClick={() => handleDelete(p.id)}>Delete</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
