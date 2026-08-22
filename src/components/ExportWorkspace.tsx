export function ExportWorkspace({
    mp3Bitrate,
    setMp3Bitrate,
    handleExportMp3,
    audioUrl,
    isExporting,
    exportStatus
}: {
    mp3Bitrate: number,
    setMp3Bitrate: (v: number) => void,
    handleExportMp3: () => void,
    audioUrl: string | null,
    isExporting: boolean,
    exportStatus: string
}) {
    return (
        <div className="workspace-panel export-workspace">
            <h2>Export</h2>

            <div className="card-panel">
                <h3>MP3 Export</h3>
                <div className="control-row">
                    <label>Bitrate:</label>
                    <select value={mp3Bitrate} onChange={e => setMp3Bitrate(parseInt(e.target.value))}>
                        <option value="128">128 kbps</option>
                        <option value="192">192 kbps (Default)</option>
                        <option value="256">256 kbps</option>
                        <option value="320">320 kbps</option>
                    </select>
                </div>

                <div className="control-row" style={{ marginTop: '16px' }}>
                    <button
                        onClick={handleExportMp3}
                        disabled={!audioUrl || isExporting}
                        className="btn-primary"
                    >
                        {isExporting ? 'Encoding MP3...' : 'Export MP3'}
                    </button>
                </div>
                {exportStatus && <p style={{marginTop: '8px'}}>{exportStatus}</p>}
            </div>

            <div className="card-panel">
                <h3>WAV Export</h3>
                <p>Lossless 24kHz Mono WAV file from the final master.</p>
                <div className="control-row" style={{ marginTop: '16px' }}>
                    {audioUrl ? (
                        <a href={audioUrl} download="mindfulsound-final-master.wav" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block' }}>
                            Download WAV
                        </a>
                    ) : (
                        <button disabled className="btn-primary">Download WAV</button>
                    )}
                </div>
            </div>
        </div>
    );
}
