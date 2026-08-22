
import { type ScriptStats } from "../parser";

export function ScriptWorkspace({
    text,
    setText,
    isGenerating,
    scriptStats,
    naturalPacing,
    setNaturalPacing,
    basePacingMs,
    setBasePacingMs,
    handleGenerate
}: {
    text: string,
    setText: (t: string) => void,
    isGenerating: boolean,
    scriptStats: ScriptStats,
    naturalPacing: boolean,
    setNaturalPacing: (v: boolean) => void,
    basePacingMs: number,
    setBasePacingMs: (v: number) => void,
    handleGenerate: () => void
}) {
    return (
        <div className="workspace-panel script-workspace">
            <h2>Script Editor</h2>
            <div className="script-container">
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    disabled={isGenerating}
                    placeholder="Paste your script here... Use [pause 2] or [breath] for explicit pauses."
                    className="script-textarea"
                />
            </div>

            <div className="script-controls">
                <div className="pacing-settings card-panel">
                    <h3>Natural Sentence Spacing</h3>
                    <div className="control-row">
                        <label className="toggle-label">
                            <input type="checkbox" checked={naturalPacing} onChange={e => setNaturalPacing(e.target.checked)} />
                            Enable Pacing
                        </label>
                    </div>
                    {naturalPacing && (
                        <div className="control-row">
                            <label>Base Spacing: {basePacingMs} ms</label>
                            <input
                                type="range"
                                min="150" max="500" step="10"
                                value={basePacingMs}
                                onChange={e => setBasePacingMs(parseInt(e.target.value))}
                            />
                            <small className="help-text">Adjusts standard pause between sentences. (Default: 280ms)</small>
                        </div>
                    )}
                </div>

                <div className="script-stats card-panel">
                    <h3>Statistics</h3>
                    <ul>
                        <li><strong>Words:</strong> {scriptStats.wordCount}</li>
                        <li><strong>Speech Blocks:</strong> {scriptStats.speechBlocksCount}</li>
                        <li><strong>Explicit Pause Time:</strong> {scriptStats.pauseDuration.toFixed(1)}s</li>
                        <li><strong>Estimated Duration:</strong> ~{Math.round(scriptStats.estimatedDuration)}s</li>
                    </ul>
                </div>
            </div>

            <div className="action-row">
                <button
                    className="btn-primary"
                    onClick={handleGenerate}
                    disabled={isGenerating || !text.trim()}
                >
                    {isGenerating ? 'Assembling...' : 'Generate Narration'}
                </button>
            </div>
        </div>
    );
}
