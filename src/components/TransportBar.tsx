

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
        if ('__TAURI_INTERNALS__' in window) {
            e.preventDefault();
            try {
                const response = await fetch(audioUrl!);
                const buffer = await response.arrayBuffer();

                const path = await save({
                    defaultPath: 'mindfulsound-final-mix.wav',
                    filters: [{ name: 'WAV', extensions: ['wav'] }]
                });

                if (path) {
                    await writeFile(path, new Uint8Array(buffer));
                }
            } catch (error) {
                console.error("Failed to save file", error);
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
                    <a href={audioUrl} onClick={handleDownload} download="mindfulsound-final-mix.wav" className="btn-primary">
                        Download Final Mix
                    </a>
                )}
            </div>
        </div>
    );
}
