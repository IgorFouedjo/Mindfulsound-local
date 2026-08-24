import { useState } from 'react';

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
    const [isSaving, setIsSaving] = useState(false);

    const handleDownload = async (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (!audioUrl) return;

        // Check if we are running in Tauri context
        const isTauri = '__TAURI_INTERNALS__' in window;
        if (!isTauri) {
             // Not in Tauri. Let the default browser behavior handle it.
             return;
        }

        try {
            const { save } = await import('@tauri-apps/plugin-dialog');
            const { writeFile } = await import('@tauri-apps/plugin-fs');

            // We are in Tauri! Prevent default link behavior.
            e.preventDefault();

            if (isSaving) return;
            setIsSaving(true);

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
                    const buffer = await blob.arrayBuffer();
                    await writeFile(filePath, new Uint8Array(buffer));
                }
            } catch (err) {
                console.error("Failed to save file in Tauri:", err);
            } finally {
                setIsSaving(false);
            }
        } catch (err) {
            console.error("Failed to import Tauri modules:", err);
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
                        style={{ pointerEvents: isSaving ? 'none' : 'auto', opacity: isSaving ? 0.6 : 1 }}
                    >
                        {isSaving ? 'Saving...' : 'Download Final Mix'}
                    </a>
                )}
            </div>
        </div>
    );
}
