export function ExportWorkspace({
    audioUrl,
    mp3Bitrate,
    setMp3Bitrate,
    handleExportMp3,
    isExporting,
    exportProgress
}: {
    audioUrl: string | null,
    mp3Bitrate: number,
    setMp3Bitrate: (v: number) => void,
    handleExportMp3: () => void,
    isExporting: boolean,
    exportProgress: string | null
}) {
    return (
        <div className="workspace-panel export-workspace">
            <h2>Export</h2>

            <div className="mix-grid">
                <div className="card-panel">
                    <h3>MP3 Export</h3>
                    <div className="control-row">
                        <label>Bitrate:</label>
                        <select value={mp3Bitrate} onChange={e => setMp3Bitrate(parseInt(e.target.value))}>
                            <option value={128}>128 kbps</option>
                            <option value={192}>192 kbps (Default)</option>
                            <option value={256}>256 kbps</option>
                            <option value={320}>320 kbps</option>
                        </select>
                    </div>
                    <div className="control-row">
                        <button
                            className="primary-button"
                            disabled={!audioUrl || isExporting}
                            onClick={handleExportMp3}
                        >
                            {isExporting ? 'Exporting MP3...' : 'Export MP3'}
                        </button>
                    </div>
                    {exportProgress && <p className="status-message">{exportProgress}</p>}
                </div>

                <div className="card-panel">
                    <h3>WAV Export</h3>
                    <p>Uncompressed, lossless format.</p>
                    <div className="control-row">
                        {audioUrl ? (
                            <a href={audioUrl} download="mindfulsound_export.wav" className="button" style={{ display: 'inline-block', textDecoration: 'none', textAlign: 'center' }}>
                                Download WAV
                            </a>
                        ) : (
                            <button disabled>Download WAV (Not Ready)</button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
