
import { type ScriptStats } from "../parser";
import { type AppSegment } from "../types";

export function ScriptWorkspace({
    text,
    setText,
    isGenerating,
    scriptStats,
    naturalPacing,
    setNaturalPacing,
    basePacingMs,
    setBasePacingMs,
    handleGenerate,
    segments,
    onRegenerateSegment
}: {
    text: string,
    setText: (t: string) => void,
    isGenerating: boolean,
    scriptStats: ScriptStats,
    naturalPacing: boolean,
    setNaturalPacing: (v: boolean) => void,
    basePacingMs: number,
    setBasePacingMs: (v: number) => void,
    handleGenerate: () => void,
    segments: AppSegment[],
    onRegenerateSegment: (id: string) => void
}) {
    const playSegment = (segment: AppSegment) => {
        if (segment.type === 'speech' && segment.audioBuffer && segment.sampleRate) {
            const ctx = new window.AudioContext({ sampleRate: segment.sampleRate });
            const buffer = ctx.createBuffer(1, segment.audioBuffer.length, segment.sampleRate);
            buffer.getChannelData(0).set(segment.audioBuffer);
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            source.start(0);
        }
    };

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

            {segments.length > 0 && (
                <div className="segments-view card-panel" style={{ marginTop: '20px' }}>
                    <h3>Generated Segments</h3>
                    <div className="segments-list" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {segments.map((seg) => (
                            <div key={seg.id} className="segment-item" style={{ border: '1px solid #ccc', padding: '10px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div className="segment-info" style={{ flex: 1, marginRight: '10px' }}>
                                    {seg.type === 'pause' ? (
                                        <span style={{ fontStyle: 'italic', color: '#666' }}>[ Pause: {seg.duration?.toFixed(2)}s ]</span>
                                    ) : (
                                        <span>"{seg.text}"</span>
                                    )}
                                </div>
                                <div className="segment-meta" style={{ display: 'flex', alignItems: 'center', gap: '15px', minWidth: '200px', justifyContent: 'flex-end' }}>
                                    {seg.type === 'speech' && seg.audioBuffer && (
                                        <span style={{ fontSize: '0.9em', color: '#555' }}>
                                            {(seg.audioBuffer.length / (seg.sampleRate || 24000)).toFixed(2)}s
                                        </span>
                                    )}
                                    <span style={{
                                        fontSize: '0.85em',
                                        padding: '2px 6px',
                                        borderRadius: '3px',
                                        background: seg.status === 'ready' ? '#d4edda' : seg.status === 'error' ? '#f8d7da' : '#fff3cd'
                                    }}>
                                        {seg.status}
                                    </span>
                                    {seg.type === 'speech' && (
                                        <div className="segment-actions" style={{ display: 'flex', gap: '5px' }}>
                                            <button
                                                onClick={() => playSegment(seg)}
                                                disabled={seg.status !== 'ready'}
                                                style={{ padding: '2px 8px', fontSize: '0.9em' }}
                                            >
                                                Play
                                            </button>
                                            <button
                                                onClick={() => onRegenerateSegment(seg.id)}
                                                disabled={isGenerating}
                                                style={{ padding: '2px 8px', fontSize: '0.9em' }}
                                            >
                                                Regenerate
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
