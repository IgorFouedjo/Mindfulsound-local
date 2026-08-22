import type { PresetData } from '../db/index';

interface Props {
  narrationVolume: number;
  setNarrationVolume: (v: number) => void;
  backgroundVolume: number;
  setBackgroundVolume: (v: number) => void;
  fadeInMs: number;
  setFadeInMs: (v: number) => void;
  fadeOutMs: number;
  setFadeOutMs: (v: number) => void;
  duckingEnabled: boolean;
  setDuckingEnabled: (v: boolean) => void;

  presets: PresetData[];
  selectedPresetId: string;
  applyPreset: (id: string) => void;
  handleSavePreset: () => void;
  handleDuplicatePreset: () => void;
  handleRenamePreset: () => void;
  handleDeletePreset: () => void;
}

export function MixWorkspace({
  narrationVolume, setNarrationVolume,
  backgroundVolume, setBackgroundVolume,
  fadeInMs, setFadeInMs,
  fadeOutMs, setFadeOutMs,
  duckingEnabled, setDuckingEnabled,
  presets, selectedPresetId, applyPreset,
  handleSavePreset, handleDuplicatePreset, handleRenamePreset, handleDeletePreset
}: Props) {
  return (
    <div className="workspace">
      <h2>Mixing & Presets</h2>

      <div className="settings-panel">
          <h3>Production Preset</h3>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '15px' }}>
              <select value={selectedPresetId} onChange={(e) => applyPreset(e.target.value)} style={{ flexGrow: 1, padding: '8px' }}>
                  <option value="" disabled>Select a preset...</option>
                  {presets.map(p => (
                      <option key={p.id} value={p.id}>{p.name} {p.isBuiltIn ? '(Built-in)' : ''}</option>
                  ))}
              </select>
              <button className="btn" onClick={handleSavePreset}>Save Current</button>
          </div>
          {selectedPresetId && (
              <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="btn" onClick={handleDuplicatePreset}>Duplicate</button>
                  <button className="btn" onClick={handleRenamePreset}>Rename</button>
                  <button className="btn btn-danger" onClick={handleDeletePreset}>Delete</button>
              </div>
          )}
      </div>

      <div className="settings-panel">
        <h3>Levels</h3>
        <div className="setting-row">
          <label>
            Narration Volume <span className="value-badge">{Math.round(narrationVolume * 100)}%</span>
          </label>
          <input
            type="range"
            min="0"
            max="2"
            step="0.05"
            value={narrationVolume}
            onChange={(e) => setNarrationVolume(parseFloat(e.target.value))}
          />
        </div>

        <div className="setting-row">
          <label>
            Background Volume <span className="value-badge">{Math.round(backgroundVolume * 100)}%</span>
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={backgroundVolume}
            onChange={(e) => setBackgroundVolume(parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="settings-panel">
        <h3>Dynamics & Fades</h3>
        <div className="setting-row">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={duckingEnabled}
              onChange={(e) => setDuckingEnabled(e.target.checked)}
            />
            Automatic Ducking (lower bg when speaking)
          </label>
        </div>

        <div className="setting-row inline">
          <label>Master Fade In (ms):</label>
          <input
            type="number"
            min="0"
            max="10000"
            step="100"
            value={fadeInMs}
            onChange={(e) => setFadeInMs(parseInt(e.target.value) || 0)}
          />
        </div>

        <div className="setting-row inline">
          <label>Master Fade Out (ms):</label>
          <input
            type="number"
            min="0"
            max="10000"
            step="100"
            value={fadeOutMs}
            onChange={(e) => setFadeOutMs(parseInt(e.target.value) || 0)}
          />
        </div>
      </div>
    </div>
  );
}
