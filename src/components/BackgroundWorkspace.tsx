

export function BackgroundWorkspace({
    bgFileName,
    bgDuration,
    bgAudioUrl,
    handleBgUpload,
    handleBgRemove
}: {
    bgFileName: string | null,
    bgDuration: number | null,
    bgAudioUrl: string | null,
    handleBgUpload: (e: React.ChangeEvent<HTMLInputElement>) => void,
    handleBgRemove: () => void
}) {
    return (
        <div className="workspace-panel background-workspace">
            <h2>Background Audio</h2>

            <div className="card-panel">
                <div className="upload-controls">
                    <label className="btn-secondary file-upload-label">
                        Upload Background Track
                        <input
                            type="file"
                            accept="audio/wav, audio/mpeg, audio/aac, audio/ogg, audio/mp4"
                            onChange={handleBgUpload}
                            className="hidden-file-input"
                        />
                    </label>
                </div>

                {bgFileName && (
                    <div className="track-info">
                        <div className="track-details">
                            <strong>Current Track:</strong> {bgFileName}
                            <span className="track-duration">({bgDuration?.toFixed(1)}s)</span>
                        </div>

                        {bgAudioUrl && (
                            <div className="track-preview">
                                <strong>Preview:</strong>
                                <audio controls src={bgAudioUrl} />
                            </div>
                        )}

                        <div className="track-actions">
                            <button className="btn-destructive" onClick={handleBgRemove}>Remove Track</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
