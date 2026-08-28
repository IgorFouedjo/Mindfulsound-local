export function ExportWorkspace({
    audioUrl,
    encodedMp3Url,
    mp3Bitrate,
    setMp3Bitrate,
    isEncoding
}: {
    audioUrl: string | null,
    encodedMp3Url: string | null,
    mp3Bitrate: number,
    setMp3Bitrate: (v: number) => void,
    isEncoding: boolean
}) {
    return (
        <div className="workspace-panel export-workspace">
            <h2>Export</h2>

            <div className="mix-grid">
                <div className="card-panel">
                    <h3>MP3 Settings</h3>
                    <div className="control-row">
                        <label>Bitrate:</label>
                        <select value={mp3Bitrate} onChange={e => setMp3Bitrate(parseInt(e.target.value))}>
                            <option value={128}>128 kbps</option>
                            <option value={192}>192 kbps (Default)</option>
                            <option value={256}>256 kbps</option>
                            <option value={320}>320 kbps</option>
                        </select>
                    </div>
                    {isEncoding && <p>Encoding MP3...</p>}
                </div>

                <div className="card-panel">
                    <h3>Downloads</h3>
                    <div className="export-actions">
                        {audioUrl && (
                            <a href={audioUrl} download="mindfulsound-master.wav" className="btn-primary" style={{marginRight: '1rem'}}>
                                Download Master (WAV)
                            </a>
                        )}
                        {encodedMp3Url && (
                            <a href={encodedMp3Url} download="mindfulsound-master.mp3" className="btn-primary">
                                Download Master (MP3)
                            </a>
                        )}
                        {!audioUrl && !encodedMp3Url && <p>No audio available to export.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}
