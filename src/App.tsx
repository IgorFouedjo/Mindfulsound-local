import { useState, useEffect, useRef, useMemo } from 'react';
import React from 'react';
import { VOICES } from "./voices";
import { parseScript, getScriptStats } from './parser';
import { mixAudio } from './mixer';
import { listProjects, createProject, saveProject, duplicateProject, deleteProject, saveAsProject } from './db/projects';
import type { ProjectData } from './db/index';
import { listAssets, importAsset, deleteAsset, updateAsset } from './db/assets';
import type { AssetData } from './db/index';
import { initializeBuiltInPresets, listPresets, createCustomPreset, duplicatePreset, deleteCustomPreset, updateCustomPreset } from './db/presets';
import type { PresetData } from './db/index';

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

  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [projectName, setProjectName] = useState<string>('Untitled Project');
  const [saveStatus, setSaveStatus] = useState<string>(''); // 'Saved', 'Saving...', 'Unsaved changes'

  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [presets, setPresets] = useState<PresetData[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');
  const [assetFilter, setAssetFilter] = useState<'all' | 'favorites'>('all');
  const [assets, setAssets] = useState<AssetData[]>([]);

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
    const initData = async () => {
      await initializeBuiltInPresets();
      const p = await listProjects();
      const pr = await listPresets();
      const a = await listAssets();
      setProjects(p);
      setPresets(pr);
      setAssets(a);
    };
    initData();
  }, []);

  // Set unsaved changes indicator safely on specific state changes rather than effect trigger
  const markUnsaved = () => {
      if (currentProjectId) {
          setSaveStatus('Unsaved changes');
      }
  };

  // Debounced AutoSave
  useEffect(() => {
    if (!currentProjectId || saveStatus !== 'Unsaved changes') return;

    const timer = setTimeout(async () => {
      setSaveStatus('Saving...');
      try {
        const existingProject = projects.find(p => p.id === currentProjectId);
        const updated = await saveProject({
          ...(existingProject || {}),
          id: currentProjectId,
          name: projectName,
          script: text,
          voice,
          narrationVolume,
          backgroundVolume,
          duckingEnabled,
          fadeInMs,
          fadeOutMs,
          presetId: null,
          backgroundId: bgFileName ? assets.find(a => a.originalFilename === bgFileName)?.id || null : null,
          createdAt: projects.find(p => p.id === currentProjectId)?.createdAt || Date.now(),
          updatedAt: Date.now()
        });
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
        setSaveStatus('Saved');
      } catch (err) {
        console.error("AutoSave Failed:", err);
        setSaveStatus('Save Failed');
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [text, voice, narrationVolume, backgroundVolume, duckingEnabled, fadeInMs, fadeOutMs, projectName, bgFileName, currentProjectId, projects, assets, saveStatus]);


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


  const handleBgRemove = () => {
      setBgFileName(null);
      setBgDuration(null);
      setBgAudioUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      bgAudioBufferRef.current = null;
      markUnsaved();
      if (narrationBufferRef.current) handleRemix();
  };

  const handleToggleFavorite = async (asset: AssetData) => {
      const updated = await updateAsset(asset.id, { isFavorite: !asset.isFavorite });
      setAssets(assets.map(a => a.id === asset.id ? { ...a, isFavorite: updated.isFavorite } : a));
  };

  const handleRenameAsset = async (asset: AssetData) => {
      const name = prompt("Enter new display name:", asset.displayName);
      if (!name) return;
      const updated = await updateAsset(asset.id, { displayName: name });
      setAssets(assets.map(a => a.id === asset.id ? { ...a, displayName: updated.displayName } : a));
  };

  const loadAssetIntoMixer = async (asset: AssetData) => {
      markUnsaved();
      setBgFileName(asset.originalFilename);
      const arrayBuffer = await asset.audioBlob.arrayBuffer();
      if (!bgAudioContext.current) {
          bgAudioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      try {
          const audioBuffer = await bgAudioContext.current.decodeAudioData(arrayBuffer);
          setBgDuration(audioBuffer.duration);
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
      } catch(e) {
          console.error("Failed to load asset into mixer", e);
      }
  };

  const loadProjectIntoState = (p: ProjectData) => {
    setCurrentProjectId(p.id);
    setProjectName(p.name);
    setText(p.script);
    setVoice(p.voice);
    setNarrationVolume(p.narrationVolume);
    setBackgroundVolume(p.backgroundVolume);
    setDuckingEnabled(p.duckingEnabled);
    setFadeInMs(p.fadeInMs);
    setFadeOutMs(p.fadeOutMs);

    // Reset generated audio explicitly since we don't auto-generate on load
    setAudioUrl(null);
    setNarrationOnlyUrl(null);
    narrationBufferRef.current = null;

    handleBgRemove();
    if (p.backgroundId) {
        // Find asset in local state that has matching ID
        // Note: Using a state getter would be safer, but `assets` state is populated early on load
        // A full fix relies on fetching asset from DB, let's fetch to be safe
        listAssets().then(allAssets => {
            const asset = allAssets.find(a => a.id === p.backgroundId);
            if (asset) {
                loadAssetIntoMixer(asset);
            } else {
                console.warn("Background asset missing or deleted.");
            }
        });
    }
    setSaveStatus('Saved');
  };

  const handleNewProject = async () => {
    const p = await createProject({
      name: 'Untitled Project',
      script: '',
      voice: 'af_heart',
      narrationVolume: 1.0,
      backgroundVolume: 0.15,
      duckingEnabled: true,
      fadeInMs: 2000,
      fadeOutMs: 3000,
      presetId: null,
      backgroundId: null,
    });
    setProjects([...projects, p]);
    loadProjectIntoState(p);
  };

  const handleProjectSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const p = projects.find(x => x.id === e.target.value);
      if (p) loadProjectIntoState(p);
  };

  const handleSaveAsProject = async () => {
      if (!currentProjectId) return;
      const newName = prompt("Enter new project name:", projectName + " (Copy)");
      if (!newName) return;
      const p = projects.find(x => x.id === currentProjectId);
      if (p) {
          const currentP = {
              ...p,
              name: newName,
              script: text,
              voice,
              narrationVolume,
              backgroundVolume,
              duckingEnabled,
              fadeInMs,
              fadeOutMs,
          };
          const savedP = await saveAsProject(currentP, newName);
          setProjects([...projects, savedP]);
          loadProjectIntoState(savedP);
      }
  };

  const handleDuplicateProject = async () => {
      if (!currentProjectId) return;
      const p = projects.find(x => x.id === currentProjectId);
      if (p) {
          const currentP = {
              ...p,
              name: projectName,
              script: text,
              voice,
              narrationVolume,
              backgroundVolume,
              duckingEnabled,
              fadeInMs,
              fadeOutMs,
          };
          const dup = await duplicateProject(currentP);
          setProjects([...projects, dup]);
          loadProjectIntoState(dup);
      }
  };

  const handleDeleteProject = async () => {
      if (!currentProjectId) return;
      if (window.confirm("Are you sure you want to delete this project?")) {
          await deleteProject(currentProjectId);
          setProjects(projects.filter(p => p.id !== currentProjectId));
          setCurrentProjectId(null);
          setProjectName('Untitled Project');
      }
  };

  const handleSavePreset = async () => {
      const name = prompt("Enter preset name:");
      if (!name) return;
      const newPreset = await createCustomPreset(name, {
          narrationVolume,
          backgroundVolume,
          duckingEnabled,
          fadeInMs,
          fadeOutMs,
      });
      setPresets([...presets, newPreset]);
      setSelectedPresetId(newPreset.id);
  };

  const handleDuplicatePreset = async () => {
      if (!selectedPresetId) return;
      const name = prompt("Enter new preset name:");
      if (!name) return;
      const dup = await duplicatePreset(selectedPresetId, name);
      setPresets([...presets, dup]);
      setSelectedPresetId(dup.id);
  };

  const handleRenamePreset = async () => {
      if (!selectedPresetId) return;
      const pr = presets.find(p => p.id === selectedPresetId);
      if (pr?.isBuiltIn) return alert("Cannot rename built-in preset.");
      const name = prompt("Enter new preset name:", pr?.name);
      if (!name) return;
      const updated = await updateCustomPreset(selectedPresetId, name);
      setPresets(presets.map(p => p.id === selectedPresetId ? updated : p));
  };

  const handleDeletePreset = async () => {
      if (!selectedPresetId) return;
      const pr = presets.find(p => p.id === selectedPresetId);
      if (pr?.isBuiltIn) return alert("Cannot delete built-in preset.");
      if (window.confirm("Delete this preset?")) {
          await deleteCustomPreset(selectedPresetId);
          setPresets(presets.filter(p => p.id !== selectedPresetId));
          setSelectedPresetId('');
      }
  };

  const applyPreset = (presetId: string) => {
      setSelectedPresetId(presetId);
      const pr = presets.find(p => p.id === presetId);
      if (pr) {
          setNarrationVolume(pr.narrationVolume);
          setBackgroundVolume(pr.backgroundVolume);
          setDuckingEnabled(pr.duckingEnabled);
          setFadeInMs(pr.fadeInMs);
          setFadeOutMs(pr.fadeOutMs);
      }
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

      <div className="project-panel" style={{ background: '#eef', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
          <h3>Projects</h3>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
              <select value={currentProjectId || ""} onChange={handleProjectSelect}>
                  <option value="" disabled>Select a project...</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button onClick={handleNewProject}>New</button>
              <button onClick={handleSaveAsProject} disabled={!currentProjectId}>Save As</button>
              <button onClick={handleDuplicateProject} disabled={!currentProjectId}>Duplicate</button>
              <button onClick={handleDeleteProject} disabled={!currentProjectId} style={{background: '#e74c3c'}}>Delete</button>
          </div>
          {currentProjectId && (
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input type="text" value={projectName} onChange={e => { setProjectName(e.target.value); markUnsaved(); }} placeholder="Project Name" style={{padding: '5px', borderRadius: '4px'}}/>
                  <span style={{ fontSize: '0.85em', color: saveStatus === 'Saved' ? 'green' : 'orange' }}>{saveStatus}</span>
              </div>
          )}
      </div>

      <div className="library-panel" style={{ background: '#eef', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
          <h3>Background Library</h3>
          <input type="file" accept="audio/*" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const a = await importAsset({
                  displayName: file.name,
                  originalFilename: file.name,
                  mimeType: file.type,
                  duration: 0,
                  isFavorite: false,
                  audioBlob: file
              });
              setAssets([...assets, a]);
          }} />
          <div>
              <label style={{ marginRight: '10px' }}>Filter:</label>
              <select value={assetFilter} onChange={e => setAssetFilter(e.target.value as any)}>
                  <option value="all">All</option>
                  <option value="favorites">Favorites</option>
              </select>
          </div>
          <ul style={{ maxHeight: '150px', overflowY: 'auto', listStyle: 'none', padding: 0 }}>
              {assets.filter(a => assetFilter === 'all' || a.isFavorite).map(a => (
                  <li key={a.id} style={{ display: 'flex', gap: '10px', margin: '5px 0', alignItems: 'center' }}>
                      <span onClick={() => handleToggleFavorite(a)} style={{ cursor: 'pointer' }}>{a.isFavorite ? '⭐' : '☆'}</span>
                      <span onClick={() => handleRenameAsset(a)} style={{ cursor: 'pointer', textDecoration: 'underline' }}>{a.displayName}</span>
                      <button onClick={() => loadAssetIntoMixer(a)}>Select</button>
                      <button onClick={async () => { try { await deleteAsset(a.id); setAssets(assets.filter(x => x.id !== a.id)); } catch(e:any) { alert(e.message); }}}>Delete</button>
                  </li>
              ))}
          </ul>
      </div>

      {!isReady && (
        <button className="load-btn" onClick={handleLoadModel}>
          Load Voice Engine
        </button>
      )}

      {isReady && (
        <div className="generator-panel">
          <div className="mixer-panel" style={{ background: '#f5f5f5', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
            <h3>Mixing & Presets</h3>
            <div style={{ marginBottom: '15px' }}>
                <label style={{ marginRight: '10px' }}>Production Preset:</label>
                <select value={selectedPresetId} onChange={(e) => applyPreset(e.target.value)}>
                    <option value="" disabled>Select a preset...</option>
                    {presets.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                </select>
                <button onClick={handleSavePreset} style={{ marginLeft: '10px' }}>Save Current</button>
                {selectedPresetId && (
                    <>
                        <button onClick={handleDuplicatePreset} style={{ marginLeft: '5px' }}>Duplicate</button>
                        <button onClick={handleRenamePreset} style={{ marginLeft: '5px' }}>Rename</button>
                        <button onClick={handleDeletePreset} style={{ marginLeft: '5px', background: '#e74c3c' }}>Delete</button>
                    </>
                )}
            </div>

            <div style={{ marginBottom: '10px' }}>
              {/* Legacy upload removed in favor of library */}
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
                <input type="range" min="0" max="2" step="0.05" value={narrationVolume} onChange={e => { setNarrationVolume(parseFloat(e.target.value)); markUnsaved(); }} />
              </div>
              <div>
                <label style={{ display: 'block' }}>Background Volume: {Math.round(backgroundVolume * 100)}%</label>
                <input type="range" min="0" max="1" step="0.01" value={backgroundVolume} onChange={e => { setBackgroundVolume(parseFloat(e.target.value)); markUnsaved(); }} />
              </div>
              <div>
                <label style={{ display: 'block' }}>Fade In (ms): {fadeInMs}</label>
                <input type="range" min="0" max="10000" step="100" value={fadeInMs} onChange={e => { setFadeInMs(parseInt(e.target.value)); markUnsaved(); }} />
              </div>
              <div>
                <label style={{ display: 'block' }}>Fade Out (ms): {fadeOutMs}</label>
                <input type="range" min="0" max="10000" step="100" value={fadeOutMs} onChange={e => { setFadeOutMs(parseInt(e.target.value)); markUnsaved(); }} />
              </div>
              <div>
                <label style={{ display: 'flex', alignItems: 'center' }}>
                  <input type="checkbox" checked={duckingEnabled} onChange={e => { setDuckingEnabled(e.target.checked); markUnsaved(); }} style={{ marginRight: '5px' }} />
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
              onChange={(e) => { setVoice(e.target.value); markUnsaved(); }}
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
            onChange={(e) => { setText(e.target.value); markUnsaved(); }}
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
