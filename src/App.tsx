import { useState, useEffect, useRef, useMemo } from 'react';
import { VOICES } from "./voices";
import { parseScript, getScriptStats } from './parser';

import './App.css';

function App() {
  const [status, setStatus] = useState<string>('Ready to load model.');
  const [isReady, setIsReady] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [text, setText] = useState<string>('Life is like a box of chocolates. You never know what you\'re gonna get.');
  const [voice, setVoice] = useState<string>('af_heart');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [progressInfo, setProgressInfo] = useState<any>(null);

  const worker = useRef<Worker | null>(null);

  useEffect(() => {
    // Initialize worker
    worker.current = new Worker(new URL('./worker.ts', import.meta.url), {
      type: 'module'
    });

    worker.current.onmessage = (e: MessageEvent) => {
      const { type, payload } = e.data;

      switch (type) {
        case 'STATUS':
          setStatus(payload);
          break;
        case 'PROGRESS':
          setProgressInfo(payload);
          break;
        case 'READY':
          setIsReady(true);
          setStatus(`Model loaded on ${payload.device} (${payload.dtype}). Ready to generate.`);
          break;
        case 'GENERATED':
          setAudioUrl(payload.audioUrl);
          setIsGenerating(false);
          setStatus('Speech generated successfully.');
          break;
        case 'ERROR':
          setStatus(`Error: ${payload}`);
          setIsGenerating(false);
          break;
      }
    };

    return () => {
      worker.current?.terminate();
    };
  }, []);

  const handleLoadModel = () => {
    setStatus('Requesting model load...');
    worker.current?.postMessage({
      type: 'LOAD_MODEL',
      payload: { model_id: 'onnx-community/Kokoro-82M-v1.0-ONNX' }
    });
  };

  const scriptStats = useMemo(() => {
    const blocks = parseScript(text);
    return getScriptStats(blocks);
  }, [text]);

  const handleGenerate = () => {
    if (!text.trim()) return;

    setIsGenerating(true);
    setAudioUrl(null);
    setStatus('Requesting generation...');

    worker.current?.postMessage({
      type: 'GENERATE',
      payload: { text, voice }
    });
  };

  const renderProgress = () => {
    if (!progressInfo) return null;
    if (progressInfo.status === 'init') {
      return <div>Loading {progressInfo.file}...</div>;
    }
    if (progressInfo.status === 'progress') {
      const percent = Math.round((progressInfo.loaded / progressInfo.total) * 100);
      return <div>Downloading {progressInfo.file}: {percent}%</div>;
    }
    if (progressInfo.status === 'done') {
      return <div>Downloaded {progressInfo.file}.</div>;
    }
    if (progressInfo.status === 'ready') {
      return null;
    }
    return null;
  };

  return (
    <div className="container">
      <h1>MindfulSound Local</h1>
      <p className="privacy-notice">
        <strong>Privacy Notice:</strong> Speech generation runs locally on this device. No data is sent to any server.
      </p>

      <div className="status-panel">
        <strong>Status:</strong> {status}
        <div className="progress-container">
          {renderProgress()}
        </div>
      </div>

      {!isReady && (
        <button className="load-btn" onClick={handleLoadModel}>
          Load Voice Engine
        </button>
      )}

      {isReady && (
        <div className="generator-panel">
          <div className="controls">
            <label htmlFor="voice-select">Voice:</label>
            <select
              id="voice-select"
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              disabled={isGenerating}
            >
              {Object.entries(VOICES).map(([key, info]) => (
                <option key={key} value={key}>
                  {info.name} ({info.gender}, {info.language})
                </option>
              ))}
            </select>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={isGenerating}
            rows={10}
            placeholder="Paste your meditation or narration script here..."
          />

          <div className="script-stats" style={{ fontSize: '0.9em', color: '#555', margin: '10px 0' }}>
            <strong>Script Stats:</strong> {scriptStats.wordCount} words, {scriptStats.speechBlocksCount} speech block{scriptStats.speechBlocksCount !== 1 && 's'}, {scriptStats.pauseDuration}s explicit pauses. Est. duration: {Math.round(scriptStats.estimatedDuration)}s.
          </div>

          <button
            className="generate-btn"
            onClick={handleGenerate}
            disabled={isGenerating || !text.trim()}
          >
            {isGenerating ? 'Generating...' : 'Generate Speech'}
          </button>
        </div>
      )}

      {audioUrl && (
        <div className="audio-panel">
          <h3>Generated Audio</h3>
          <audio controls src={audioUrl} className="audio-player" />
          <a href={audioUrl} download="mindfulsound-speech.wav" className="download-btn">
            Download WAV
          </a>
        </div>
      )}
    </div>
  );
}

export default App;
