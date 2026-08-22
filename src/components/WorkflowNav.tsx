
export type WorkflowSection = 'script' | 'voice' | 'background' | 'mix';

interface Props {
  activeSection: WorkflowSection;
  onSelect: (section: WorkflowSection) => void;
}

export function WorkflowNav({ activeSection, onSelect }: Props) {
  const sections: { id: WorkflowSection; label: string }[] = [
    { id: 'script', label: '1. Script' },
    { id: 'voice', label: '2. Voice' },
    { id: 'background', label: '3. Background' },
    { id: 'mix', label: '4. Mix & Export' },
  ];

  return (
    <nav className="workflow-nav">
      <ul>
        {sections.map((sec) => (
          <li key={sec.id}>
            <button
              className={activeSection === sec.id ? 'active' : ''}
              onClick={() => onSelect(sec.id)}
            >
              {sec.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
