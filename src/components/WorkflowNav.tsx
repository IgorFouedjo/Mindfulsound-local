

export type WorkflowSection = 'script' | 'voice' | 'background' | 'mix';

export function WorkflowNav({ activeSection, onSelect }: { activeSection: WorkflowSection, onSelect: (section: WorkflowSection) => void }) {
    const sections: { id: WorkflowSection, label: string }[] = [
        { id: 'script', label: 'Script' },
        { id: 'voice', label: 'Voice' },
        { id: 'background', label: 'Background' },
        { id: 'mix', label: 'Mix & Export' }
    ];

    return (
        <nav className="workflow-nav">
            <ul>
                {sections.map(s => (
                    <li key={s.id}>
                        <button
                            className={activeSection === s.id ? 'active' : ''}
                            onClick={() => onSelect(s.id)}
                        >
                            {s.label}
                        </button>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
