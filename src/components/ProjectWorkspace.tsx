import { useState, useEffect } from 'react';
import { getProjects, saveProject } from '../lib/db';

export function ProjectWorkspace({
    currentProjectState,
    onLoadProject
}: {
    currentProjectState: any;
    onLoadProject: (project: any) => void;
}) {
    const [projects, setProjects] = useState<any[]>([]);
    const [saveName, setSaveName] = useState('');

    useEffect(() => {
        const loadProjectsAsync = async () => {
            try {
                const list = await getProjects();
                setProjects(list);
            } catch (err) {
                console.error("Failed to load projects", err);
            }
        };
        loadProjectsAsync();
    }, []);

    const loadProjects = async () => {
        try {
            const list = await getProjects();
            setProjects(list);
        } catch (err) {
            console.error("Failed to load projects", err);
        }
    };

    const handleSave = async () => {
        if (!saveName.trim()) return;

        const id = saveName.trim().toLowerCase().replace(/\s+/g, '-');
        const projectToSave = {
            ...currentProjectState,
            id,
            name: saveName.trim(),
        };

        try {
            await saveProject(projectToSave);
            await loadProjects();
            setSaveName('');
        } catch (err) {
            console.error("Failed to save project", err);
        }
    };

    return (
        <div className="workspace-panel project-workspace">
            <h2>Projects</h2>

            <div className="card-panel">
                <h3>Save Current Project</h3>
                <div className="control-row">
                    <input
                        type="text"
                        placeholder="Project Name..."
                        value={saveName}
                        onChange={e => setSaveName(e.target.value)}
                    />
                    <button onClick={handleSave} className="btn-primary">Save Project</button>
                </div>
            </div>

            <div className="card-panel" style={{marginTop: '1rem'}}>
                <h3>Load Project</h3>
                {projects.length === 0 ? (
                    <p>No saved projects.</p>
                ) : (
                    <ul style={{listStyle: 'none', padding: 0}}>
                        {projects.map(p => (
                            <li key={p.id} style={{marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f5f5f5', padding: '0.5rem', borderRadius: '4px'}}>
                                <span>{p.name}</span>
                                <button onClick={() => onLoadProject(p)}>Load</button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
