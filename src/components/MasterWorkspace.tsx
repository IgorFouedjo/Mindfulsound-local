import { type MasterStats } from '../mixer';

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
            <h2>Mastering Settings</h2>

            <div className="mix-grid">
                <div className="card-panel">
                    <h3>Master Meter</h3>
                    {masterStats ? (
                        <div className="meter-info">
                            <p><strong>Duration:</strong> {masterStats.durationSec.toFixed(2)}s</p>
                            <p><strong>Actual Peak:</strong> {masterStats.peakLinear.toFixed(4)}</p>
                            <p><strong>Peak (dBFS):</strong> {masterStats.peakDbFs === -Infinity ? '-Infinity' : masterStats.peakDbFs.toFixed(2)} dB</p>
                            <p><strong>Limiter Status:</strong> {masterStats.limiterStatus}</p>
                            {masterStats.clippingWarning && (
                                <p className="error-text"><strong>Warning: Audio is clipping!</strong></p>
                            )}
                        </div>
                    ) : (
                        <p>No audio mastered yet.</p>
                    )}
                </div>

                <div className="card-panel">
                    <h3>Limiter</h3>
                    <div className="control-row checkbox-row">
                        <label className="toggle-label">
                            <input type="checkbox" checked={limiterEnabled} onChange={e => setLimiterEnabled(e.target.checked)} />
                            Enable Soft Limiter
                        </label>
                    </div>
                    <div className="control-row">
                        <label>Ceiling (dBFS): {limiterCeilingDb.toFixed(1)} dB</label>
                        <input
                            type="range"
                            min="-12"
                            max="0"
                            step="0.1"
                            value={limiterCeilingDb}
                            onChange={e => setLimiterCeilingDb(parseFloat(e.target.value))}
                            disabled={!limiterEnabled}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
