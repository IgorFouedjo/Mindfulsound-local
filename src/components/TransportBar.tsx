
interface Props {
  audioUrl: string | null;
  narrationOnlyUrl: string | null;
  narrationDuration: number | null;
  bgFileName: string | null;
}

export function TransportBar({ audioUrl, narrationOnlyUrl, narrationDuration, bgFileName }: Props) {
  if (!audioUrl && !narrationOnlyUrl) return null;

  return (
    <div className="transport-bar">
      {audioUrl && (
        <div className="transport-section">
          <div className="transport-info">
            <h4>Final Mix</h4>
            {narrationDuration !== null && (
              <span className="duration-pill">{narrationDuration.toFixed(1)}s</span>
            )}
          </div>
          <audio controls src={audioUrl} className="primary-audio" />
          <a href={audioUrl} download="mindfulsound-mix.wav" className="btn btn-download">
            Download WAV
          </a>
        </div>
      )}

      {bgFileName && narrationOnlyUrl && (
        <div className="transport-section secondary">
          <h4>Narration Only (Preview)</h4>
          <audio controls src={narrationOnlyUrl} />
        </div>
      )}
    </div>
  );
}
