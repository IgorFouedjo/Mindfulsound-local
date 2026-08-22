
import { VOICES } from "../voices";

export function VoiceWorkspace({
    voice,
    setVoice,
    isGenerating
}: {
    voice: string,
    setVoice: (v: string) => void,
    isGenerating: boolean
}) {
    return (
        <div className="workspace-panel voice-workspace">
            <h2>Voice Settings</h2>

            <div className="card-panel">
                <label htmlFor="voice-select"><strong>Select Voice:</strong></label>
                <div className="custom-select-wrapper">
                    <select
                        id="voice-select"
                        value={voice}
                        onChange={(e) => setVoice(e.target.value)}
                        disabled={isGenerating}
                        className="custom-select"
                    >
                        {Object.entries(VOICES).map(([key, info]: [string, any]) => (
                            <option key={key} value={key}>
                                {info.name} ({info.gender}, {info.language})
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </div>
    );
}
