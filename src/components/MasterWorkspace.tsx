import type { MasterStats } from '../mixer';

export function MasterWorkspace({
    limiterEnabled,
    setLimiterEnabled,
    limiterCeilingDb,
    setLimiterCeilingDb,
    masterStats
}: {
    limiterEnabled: boolean,
    setLimiterEnabled: (v: boolean) => void,
    limiterCeilingDb: number,
    setLimiterCeilingDb: (v: number) => void,
    masterStats: MasterStats | null
}) {
    return (
        <div className="workspace-panel master-workspace">
            <h2>Mastering</h2>

            <div className="card-panel">
                <h3>Final Limiter</h3>
                <div className="control-row checkbox-row">
                    <label className="toggle-label">
                        <input type="checkbox" checked={limiterEnabled} onChange={e => setLimiterEnabled(e.target.checked)} />
                        Transparent Limiter
                    </label>
                </div>
                <div className="control-row">
                    <label>Ceiling (dBFS): {limiterCeilingDb.toFixed(1)}</label>
                    <input
                        type="range"
                        min="-6"
                        max="0"
                        step="0.1"
                        value={limiterCeilingDb}
                        onChange={e => setLimiterCeilingDb(parseFloat(e.target.value))}
                        disabled={!limiterEnabled}
                    />
                </div>
            </div>

            <div className="card-panel">
                <h3>Master Meter</h3>
                {masterStats ? (
                    <div className="meter-grid">
                        <div><strong>Final Duration:</strong> {masterStats.durationSec.toFixed(2)}s</div>
                        <div><strong>Actual Peak (linear):</strong> {masterStats.actualPeak.toFixed(4)}</div>
                        <div><strong>Peak (dBFS):</strong> {masterStats.peakDbFS === -Infinity ? '-Inf' : masterStats.peakDbFS.toFixed(2)} dB</div>
                        <div>
                            <strong>Status: </strong>
                            {masterStats.clippingWarning && <span className="error-text">Clipping Warning! </span>}
                            {masterStats.limiterActive ? <span style={{color: 'orange'}}>Limiter Active</span> : <span style={{color: 'green'}}>Clear</span>}
                        </div>
                    </div>
                ) : (
                    <p>No audio mastered yet.</p>
                )}
            </div>
        </div>
    );
}
