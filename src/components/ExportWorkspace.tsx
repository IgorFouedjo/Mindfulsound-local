export function ExportWorkspace({
    mp3Bitrate,
    setMp3Bitrate,
    audioUrl,
    mp3Url
}: {
    mp3Bitrate: number,
    setMp3Bitrate: (v: number) => void,
    audioUrl: string | null,
    mp3Url: string | null
}) {
    return (
        <div className="workspace-panel export-workspace">
            <h2>Export Project</h2>

            <div className="export-grid">
                <div className="card-panel">
                    <h3>WAV Export</h3>
                    <p className="help-text">Uncompressed format. Best quality.</p>
                    {audioUrl ? (
                        <a href={audioUrl} download="project_master.wav" className="export-btn">
                            Download WAV
                        </a>
                    ) : (
                        <p>No audio available to export.</p>
                    )}
                </div>

                <div className="card-panel">
                    <h3>MP3 Export</h3>
                    <p className="help-text">Compressed format for smaller file size.</p>

                    <div className="control-row">
                        <label>Bitrate:</label>
                        <select value={mp3Bitrate} onChange={e => setMp3Bitrate(parseInt(e.target.value))}>
                            <option value={128}>128 kbps</option>
                            <option value={192}>192 kbps (Default)</option>
                            <option value={256}>256 kbps</option>
                            <option value={320}>320 kbps</option>
                        </select>
                    </div>

                    {mp3Url ? (
                        <a href={mp3Url} download="project_master.mp3" className="export-btn">
                            Download MP3
                        </a>
                    ) : (
                        <p>{audioUrl ? "Encoding MP3..." : "No audio available to export."}</p>
                    )}
                </div>
            </div>
        </div>
    );
}
