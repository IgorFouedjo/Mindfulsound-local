

import { save } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';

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

    const handleDownload = async (e: React.MouseEvent<HTMLAnchorElement>) => {
        // If we're not inside Tauri, let the browser handle the standard <a> download
        if (!('__TAURI_INTERNALS__' in window)) {
            return;
        }

        e.preventDefault();

        if (!audioUrl) return;

        try {
            // Request native save dialog
            const filePath = await save({
                filters: [{
                    name: 'Audio',
                    extensions: ['wav']
                }],
                defaultPath: 'mindfulsound-final-mix.wav'
            });

            if (filePath) {
                // Fetch blob data from local Object URL
                const response = await fetch(audioUrl);
                const blob = await response.blob();
                const arrayBuffer = await blob.arrayBuffer();
                const uint8Array = new Uint8Array(arrayBuffer);

                // Write directly to file system natively
                await writeFile(filePath, uint8Array);
            }
        } catch (error) {
            console.error("Failed to save native file:", error);
        }
    };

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
                    <a
                        href={audioUrl}
                        download="mindfulsound-final-mix.wav"
                        className="btn-primary"
                        onClick={handleDownload}
                    >
                        Download Final Mix
                    </a>
                )}
            </div>
        </div>
    );
}
