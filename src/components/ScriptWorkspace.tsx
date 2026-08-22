import { type ScriptStats } from '../parser';

interface Props {
  text: string;
  setText: (v: string) => void;
  isGenerating: boolean;
  scriptStats: ScriptStats;
  naturalPacing: boolean;
  setNaturalPacing: (v: boolean) => void;
  basePacingMs: number;
  setBasePacingMs: (v: number) => void;
  handleGenerate: () => void;
}

export function ScriptWorkspace({
  text, setText, isGenerating, scriptStats,
  naturalPacing, setNaturalPacing,
  basePacingMs, setBasePacingMs,
  handleGenerate
}: Props) {
  return (
    <div className="workspace">
      <h2>Script Assembly</h2>
      <p className="help-text">
        Enter your narration script. Use <code>[pause 2.5]</code> or <code>[breath]</code> to insert explicit silences.
      </p>

      <div className="script-editor-container">
        <textarea
          className="script-editor"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isGenerating}
          placeholder="Paste your meditation or narration script here..."
        />
      </div>

      <div className="settings-panel script-settings">
        <div className="setting-row">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={naturalPacing}
              onChange={(e) => setNaturalPacing(e.target.checked)}
            />
            Enable Natural Sentence Pacing
          </label>
        </div>

        {naturalPacing && (
          <div className="setting-row inline">
            <label>Base Pacing (ms):</label>
            <input
              type="number"
              min="0"
              max="2000"
              step="10"
              value={basePacingMs}
              onChange={(e) => setBasePacingMs(parseInt(e.target.value) || 0)}
              disabled={!naturalPacing}
            />
          </div>
        )}
      </div>

      <div className="workspace-footer">
        <div className="stats-bar">
          <span>{scriptStats.wordCount} words</span>
          <span>{scriptStats.speechBlocksCount} block{scriptStats.speechBlocksCount !== 1 && 's'}</span>
          <span>{scriptStats.pauseDuration.toFixed(1)}s explicit pauses</span>
          <span>~{Math.round(scriptStats.estimatedDuration)}s est. duration</span>
        </div>

        <button
          className="btn btn-primary btn-generate"
          onClick={handleGenerate}
          disabled={isGenerating || !text.trim()}
        >
          {isGenerating ? 'Generating...' : 'Generate Voice Track'}
        </button>
      </div>
    </div>
  );
}
