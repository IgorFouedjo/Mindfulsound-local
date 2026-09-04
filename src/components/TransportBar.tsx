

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
        if (!audioUrl) return;

        // @ts-ignore
        if (window.__TAURI_INTERNALS__) {
            e.preventDefault();
            try {
                const filePath = await save({
                    filters: [{
                        name: 'Audio',
                        extensions: ['wav']
                    }],
                    defaultPath: 'mindfulsound-final-mix.wav'
                });
                if (filePath) {
                    const response = await fetch(audioUrl);
                    const blob = await response.blob();
                    const arrayBuffer = await blob.arrayBuffer();
                    const uint8Array = new Uint8Array(arrayBuffer);
                    await writeFile(filePath, uint8Array);
                }
            } catch (err) {
                console.error("Failed to save file in Tauri:", err);
            }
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
                    <a href={audioUrl} download="mindfulsound-final-mix.wav" className="btn-primary" onClick={handleDownload}>
                        Download Final Mix
                    </a>
                )}
            </div>
        </div>
    );
}
