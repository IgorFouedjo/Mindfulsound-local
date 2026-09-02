export interface MasterStats {
    duration: number;
    peakDb: number;
    peak: number;
    clipping: boolean;
}

export function MasterWorkspace({
    limiterEnabled,
    setLimiterEnabled,
    stats
}: {
    limiterEnabled: boolean,
    setLimiterEnabled: (v: boolean) => void,
    stats: MasterStats | null
}) {
    return (
        <div className="workspace-panel master-workspace">
            <h2>Mastering</h2>

            <div className="mix-grid">
                <div className="card-panel">
                    <h3>Final Output Processing</h3>
                    <div className="control-row checkbox-row">
                        <label className="toggle-label">
                            <input type="checkbox" checked={limiterEnabled} onChange={e => setLimiterEnabled(e.target.checked)} />
                            Transparent Soft Limiter (-1.0 dBFS Ceiling)
                        </label>
                        <p style={{ fontSize: '0.8em', color: '#666', marginTop: '0.5rem' }}>
                            Operates only on final output to prevent clipping. Never affects pause durations.
                        </p>
                    </div>
                </div>

                <div className="card-panel">
                    <h3>Master Meter</h3>
                    {stats ? (
                        <div>
                            <div className="control-row">
                                <label>Final Duration:</label>
                                <span>{stats.duration.toFixed(2)}s</span>
                            </div>
                            <div className="control-row">
                                <label>Actual Peak:</label>
                                <span>{stats.peak.toFixed(4)}</span>
                            </div>
                            <div className="control-row">
                                <label>Peak in dBFS:</label>
                                <span style={{ color: stats.clipping ? '#d32f2f' : 'inherit' }}>
                                    {stats.peakDb === -Infinity ? '-Infinity dBFS' : `${stats.peakDb.toFixed(2)} dBFS`}
                                </span>
                            </div>
                            <div className="control-row">
                                <label>Clipping Warning:</label>
                                <span style={{ color: stats.clipping ? '#d32f2f' : '#2e7d32', fontWeight: 'bold' }}>
                                    {stats.clipping ? 'CLIPPING DETECTED' : 'None'}
                                </span>
                            </div>
                            <div className="control-row">
                                <label>Limiter Status:</label>
                                <span>{limiterEnabled ? 'Active (Ceiling: -1.0 dBFS)' : 'Bypassed'}</span>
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
