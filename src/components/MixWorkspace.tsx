

export function MixWorkspace({
    narrationVolume,
    setNarrationVolume,
    backgroundVolume,
    setBackgroundVolume,
    fadeInMs,
    setFadeInMs,
    fadeOutMs,
    setFadeOutMs,
    duckingEnabled,
    setDuckingEnabled
}: {
    narrationVolume: number,
    setNarrationVolume: (v: number) => void,
    backgroundVolume: number,
    setBackgroundVolume: (v: number) => void,
    fadeInMs: number,
    setFadeInMs: (v: number) => void,
    fadeOutMs: number,
    setFadeOutMs: (v: number) => void,
    duckingEnabled: boolean,
    setDuckingEnabled: (v: boolean) => void
}) {
    return (
        <div className="workspace-panel mix-workspace">
            <h2>Mix & Export Settings</h2>

            <div className="mix-grid">
                <div className="card-panel">
                    <h3>Volume Levels</h3>
                    <div className="control-row">
                        <label>Narration Volume: {Math.round(narrationVolume * 100)}%</label>
                        <input type="range" min="0" max="2" step="0.05" value={narrationVolume} onChange={e => setNarrationVolume(parseFloat(e.target.value))} />
                    </div>
                    <div className="control-row">
                        <label>Background Volume: {Math.round(backgroundVolume * 100)}%</label>
                        <input type="range" min="0" max="1" step="0.01" value={backgroundVolume} onChange={e => setBackgroundVolume(parseFloat(e.target.value))} />
                    </div>
                </div>

                <div className="card-panel">
                    <h3>Fades & Ducking</h3>
                    <div className="control-row">
                        <label>Fade In (ms): {fadeInMs}</label>
                        <input type="range" min="0" max="10000" step="100" value={fadeInMs} onChange={e => setFadeInMs(parseInt(e.target.value))} />
                    </div>
                    <div className="control-row">
                        <label>Fade Out (ms): {fadeOutMs}</label>
                        <input type="range" min="0" max="10000" step="100" value={fadeOutMs} onChange={e => setFadeOutMs(parseInt(e.target.value))} />
                    </div>
                    <div className="control-row checkbox-row">
                        <label className="toggle-label">
                            <input type="checkbox" checked={duckingEnabled} onChange={e => setDuckingEnabled(e.target.checked)} />
                            Automatic Ducking
                        </label>
                    </div>
                </div>
            </div>
        </div>
    );
}
