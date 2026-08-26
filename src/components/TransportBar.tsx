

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
    const handleDownload = async () => {
        if (!audioUrl) return;

        if ('__TAURI_INTERNALS__' in window) {
            try {
                const path = await save({
                    filters: [{ name: 'Audio', extensions: ['wav'] }],
                    defaultPath: 'mindfulsound-final-mix.wav'
                });

                if (path) {
                    const response = await fetch(audioUrl);
                    const buffer = await response.arrayBuffer();
                    await writeFile(path, new Uint8Array(buffer));
                }
            } catch (err) {
                console.error("Failed to save file in Tauri:", err);
            }
        } else {
            const a = document.createElement('a');
            a.href = audioUrl;
            a.download = 'mindfulsound-final-mix.wav';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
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
                    <button onClick={handleDownload} className="btn-primary">
                        Download Final Mix
                    </button>
                )}
            </div>
        </div>
    );
}
