import { VOICES } from '../voices';

interface Props {
  voice: string;
  setVoice: (v: string) => void;
  isGenerating: boolean;
}

export function VoiceWorkspace({ voice, setVoice, isGenerating }: Props) {
  return (
    <div className="workspace">
      <h2>Voice Selection</h2>

      <div className="voice-grid">
        {Object.entries(VOICES).map(([key, info]) => {
          const isSelected = voice === key;
          return (
            <div
              key={key}
              className={`voice-card ${isSelected ? 'selected' : ''} ${isGenerating ? 'disabled' : ''}`}
              onClick={() => !isGenerating && setVoice(key)}
            >
              <div className="voice-card-header">
                <h3>{info.name}</h3>
                <span className="lang-badge">{info.language}</span>
              </div>
              <div className="voice-card-details">
                <span>{info.gender}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
