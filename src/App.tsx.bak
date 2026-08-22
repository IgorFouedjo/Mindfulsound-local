import { useState, useEffect, useRef, useMemo } from 'react';
import React from 'react';
import { VOICES } from "./voices";
import { parseScript, getScriptStats } from './parser';
import { mixAudio } from './mixer';

import './App.css';

// Helper to encode Float32Array to WAV format
function encodeWAV(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return new Blob([view], { type: 'audio/wav' });
}

function App() {
  const [status, setStatus] = useState<string>('Ready to load model.');
  const [isReady, setIsReady] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [text, setText] = useState<string>('Life is like a box of chocolates. You never know what you\'re gonna get.');
  const [voice, setVoice] = useState<string>('af_heart');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [progressInfo, setProgressInfo] = useState<any>(null);

  const [narrationVolume, setNarrationVolume] = useState<number>(1.0);
  const [backgroundVolume, setBackgroundVolume] = useState<number>(0.15);
  const [duckingEnabled, setDuckingEnabled] = useState<boolean>(true);
  const [fadeInMs, setFadeInMs] = useState<number>(2000);
  const [fadeOutMs, setFadeOutMs] = useState<number>(3000);

  const [bgFileName, setBgFileName] = useState<string | null>(null);
  const [bgDuration, setBgDuration] = useState<number | null>(null);
  const [bgAudioUrl, setBgAudioUrl] = useState<string | null>(null);
  const [narrationDuration, setNarrationDuration] = useState<number | null>(null);
  const bgAudioContext = useRef<AudioContext | null>(null);
  const bgAudioBufferRef = useRef<Float32Array | null>(null);

  const narrationBufferRef = useRef<{buffer: Float32Array, sampleRate: number} | null>(null);
  const [narrationOnlyUrl, setNarrationOnlyUrl] = useState<string | null>(null);

  const worker = useRef<Worker | null>(null);

  const handleRemix = React.useCallback(() => {
    if (!narrationBufferRef.current) return;
    const { buffer: narration, sampleRate } = narrationBufferRef.current;

    const background = bgAudioBufferRef.current || new Float32Array(0);

    const mixed = mixAudio({
      narration,
      background,
      sampleRate,
      narrationVolume,
      backgroundVolume,
      duckingEnabled,
      duckingAttackMs: 400,
      duckingReleaseMs: 1000,
      duckingReductionDb: 10,
      fadeInMs,
      fadeOutMs
    });

    const wavBlob = encodeWAV(mixed, sampleRate);
    setAudioUrl(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(wavBlob);
    });
  }, [narrationVolume, backgroundVolume, duckingEnabled, fadeInMs, fadeOutMs]);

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
          narrationBufferRef.current = payload;
          const wavBlob = encodeWAV(payload.buffer, payload.sampleRate);
          setNarrationOnlyUrl(prev => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(wavBlob);
          });
          setNarrationDuration(payload.buffer.length / payload.sampleRate);
          // trigger re-render to do mix in another effect or directly but we'll do it later using a separate effect or just update ref then call mix
          // actually calling handleRemix directly won't use updated state if not careful, but the refs are fine.
          // To fix the linting, we will rely on a new effect to call remix when the narration buffer is updated.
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
    setNarrationOnlyUrl(null);
    setStatus('Requesting generation...');

    worker.current?.postMessage({
      type: 'GENERATE',
      payload: { text, voice }
    });
  };

  // Re-mix automatically when settings change or when generated
  useEffect(() => {
    if (narrationBufferRef.current) {
        handleRemix();
    }
  }, [narrationVolume, backgroundVolume, duckingEnabled, fadeInMs, fadeOutMs, handleRemix, narrationOnlyUrl]);

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBgFileName(file.name);

    // Read and decode the file
    const arrayBuffer = await file.arrayBuffer();
    if (!bgAudioContext.current) {
        // We decode background audio to 24000 to match Kokoro sample rate for easy mixing
        bgAudioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }

    try {
      const audioBuffer = await bgAudioContext.current.decodeAudioData(arrayBuffer);
      setBgDuration(audioBuffer.duration);

      // Get left channel or mixdown to mono
      const mono = new Float32Array(audioBuffer.length);
      const left = audioBuffer.getChannelData(0);
      if (audioBuffer.numberOfChannels > 1) {
          const right = audioBuffer.getChannelData(1);
          for(let i = 0; i < audioBuffer.length; i++) {
              mono[i] = (left[i] + right[i]) / 2.0;
          }
      } else {
          mono.set(left);
      }

      bgAudioBufferRef.current = mono;

      const wavBlob = encodeWAV(mono, bgAudioContext.current.sampleRate);
      setBgAudioUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(wavBlob);
      });

      if (narrationBufferRef.current) handleRemix();
    } catch (err) {
      console.error("Error decoding audio", err);
      setStatus("Error decoding background audio.");
    }
  };

  const handleBgRemove = () => {
      setBgFileName(null);
      setBgDuration(null);
      setBgAudioUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      bgAudioBufferRef.current = null;
      if (narrationBufferRef.current) handleRemix();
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
          <div className="mixer-panel" style={{ background: '#f5f5f5', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
            <h3>Background Audio & Mixing</h3>
            <div style={{ marginBottom: '10px' }}>
              <input
                type="file"
                accept="audio/wav, audio/mpeg, audio/aac, audio/ogg, audio/mp4"
                id="bg-upload"
                onChange={handleBgUpload}
              />
              {bgFileName && <span style={{ marginLeft: '10px', fontSize: '0.9em' }}>{bgFileName} ({bgDuration?.toFixed(1)}s)</span>}
              {bgFileName && <button style={{ marginLeft: '10px' }} onClick={handleBgRemove}>Remove</button>}
            </div>
            {bgFileName && bgAudioUrl && (
                <div style={{ marginBottom: '15px' }}>
                    <p style={{ fontSize: '0.85em', margin: '0 0 5px 0' }}>Background Preview:</p>
                    <audio controls src={bgAudioUrl} style={{ height: '30px' }} />
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block' }}>Narration Volume: {Math.round(narrationVolume * 100)}%</label>
                <input type="range" min="0" max="2" step="0.05" value={narrationVolume} onChange={e => setNarrationVolume(parseFloat(e.target.value))} />
              </div>
              <div>
                <label style={{ display: 'block' }}>Background Volume: {Math.round(backgroundVolume * 100)}%</label>
                <input type="range" min="0" max="1" step="0.01" value={backgroundVolume} onChange={e => setBackgroundVolume(parseFloat(e.target.value))} />
              </div>
              <div>
                <label style={{ display: 'block' }}>Fade In (ms): {fadeInMs}</label>
                <input type="range" min="0" max="10000" step="100" value={fadeInMs} onChange={e => setFadeInMs(parseInt(e.target.value))} />
              </div>
              <div>
                <label style={{ display: 'block' }}>Fade Out (ms): {fadeOutMs}</label>
                <input type="range" min="0" max="10000" step="100" value={fadeOutMs} onChange={e => setFadeOutMs(parseInt(e.target.value))} />
              </div>
              <div>
                <label style={{ display: 'flex', alignItems: 'center' }}>
                  <input type="checkbox" checked={duckingEnabled} onChange={e => setDuckingEnabled(e.target.checked)} style={{ marginRight: '5px' }} />
                  Automatic Ducking
                </label>
              </div>
            </div>
          </div>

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

      {(audioUrl || narrationOnlyUrl) && (
        <div className="audio-panel">
          <h3>Final Mixed Audio</h3>
          {audioUrl && (
            <div style={{ marginBottom: '20px' }}>
              <audio controls src={audioUrl} className="audio-player" />
              {narrationDuration !== null && (
                  <div style={{ fontSize: '0.9em', color: '#555', marginTop: '5px' }}>
                    <strong>Final Track Duration:</strong> {narrationDuration.toFixed(1)}s
                  </div>
              )}
              <div style={{ marginTop: '10px' }}>
                <a href={audioUrl} download="mindfulsound-final-mix.wav" className="download-btn">
                  Download Final Mix (WAV)
                </a>
              </div>
            </div>
          )}

          {bgFileName && narrationOnlyUrl && (
            <div style={{ marginTop: '20px', padding: '10px', borderTop: '1px solid #ddd' }}>
              <h4>Narration Only (Preview)</h4>
              <audio controls src={narrationOnlyUrl} style={{ width: '100%', height: '30px' }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
