import type { MasterMeter } from '../mixer';

export function MasterWorkspace({
    limiterEnabled,
    setLimiterEnabled,
    masterMeter
}: {
    limiterEnabled: boolean,
    setLimiterEnabled: (v: boolean) => void,
    masterMeter: MasterMeter | null
}) {
    return (
        <div className="workspace-panel master-workspace">
            <h2>Mastering</h2>

            <div className="master-grid">
                <div className="card-panel">
                    <h3>Soft Limiter</h3>
                    <p className="help-text">Prevents audio clipping. Operates only on final output.</p>
                    <div className="control-row checkbox-row">
                        <label className="toggle-label">
                            <input type="checkbox" checked={limiterEnabled} onChange={e => setLimiterEnabled(e.target.checked)} />
                            Enable Soft Limiter (Ceiling: -1.0 dBFS)
                        </label>
                    </div>
                </div>

                <div className="card-panel">
                    <h3>Master Meter</h3>
                    {masterMeter ? (
                        <div className="meter-stats">
                            <div className="stat-row">
                                <span>Duration:</span>
                                <span>{masterMeter.duration.toFixed(2)}s</span>
                            </div>
                            <div className="stat-row">
                                <span>Peak dBFS:</span>
                                <span>{masterMeter.peakDbFS === -Infinity ? '-Inf' : masterMeter.peakDbFS.toFixed(2)} dB</span>
                            </div>
                            <div className="stat-row">
                                <span>Status:</span>
                                <span style={{ color: masterMeter.clipping && !masterMeter.limiterStatus ? 'red' : 'green' }}>
                                    {masterMeter.clipping && !masterMeter.limiterStatus ? 'Clipping' : 'Safe'}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <p>No audio generated yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
