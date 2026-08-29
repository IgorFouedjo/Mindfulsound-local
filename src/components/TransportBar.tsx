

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
    const isTauri = '__TAURI_INTERNALS__' in window;

    const handleTauriDownload = async () => {
        if (!audioUrl) return;
        try {
            const filePath = await save({
                filters: [{ name: 'WAV Audio', extensions: ['wav'] }],
                defaultPath: 'mindfulsound-final-mix.wav',
            });
            if (filePath) {
                const response = await fetch(audioUrl);
                const blob = await response.blob();
                const buffer = await blob.arrayBuffer();
                await writeFile(filePath, new Uint8Array(buffer));
            }
        } catch (error) {
            console.error('Failed to save file:', error);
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
                    isTauri ? (
                        <button onClick={handleTauriDownload} className="btn-primary">
                            Download Final Mix
                        </button>
                    ) : (
                        <a href={audioUrl} download="mindfulsound-final-mix.wav" className="btn-primary">
                            Download Final Mix
                        </a>
                    )
                )}
            </div>
        </div>
    );
}
