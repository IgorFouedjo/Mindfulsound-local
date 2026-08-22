

export function TransportBar({
        audioUrl,
    narrationOnlyUrl,
    narrationDuration,
    bgFileName
}: {

    audioUrl: string | null,
    narrationOnlyUrl: string | null,
    narrationDuration: number | null,
    bgFileName: string | null
}) {
    return (
        <div className="transport-bar">
            <div className="transport-info">
                {narrationDuration !== null ? (
                    <span><strong>Duration:</strong> {narrationDuration.toFixed(1)}s</span>
                ) : (
                    <span><strong>Duration:</strong> --</span>
                )}
            </div>

            <div className="transport-controls">
                {narrationOnlyUrl && bgFileName && (
                    <div className="preview-player">
                        <label>Narration Only:</label>
                        <audio controls src={narrationOnlyUrl} />
                    </div>
                )}
                {audioUrl && (
                    <div className="final-player">
                        <label>Final Mix:</label>
                        <audio controls src={audioUrl} />
                    </div>
                )}
            </div>

            <div className="transport-actions">
                {audioUrl && (
                    <a href={audioUrl} download="mindfulsound-final-mix.wav" className="btn-primary">
                        Download Final Mix
                    </a>
                )}
            </div>
        </div>
    );
}
