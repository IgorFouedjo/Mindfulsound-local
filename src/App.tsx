import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import './App.css';
import { VOICES } from "./voices";
import { mixAudio, type MixOptions } from "./mixer";
import { parseScript, getScriptStats } from './parser';
import { listProjects, createProject, saveProject, duplicateProject, deleteProject, saveAsProject } from './db/projects';
import type { ProjectData } from './db/index';
import { listAssets, importAsset, deleteAsset, updateAsset } from './db/assets';
import type { AssetData } from './db/index';
import { initializeBuiltInPresets, listPresets, createCustomPreset, duplicatePreset, deleteCustomPreset, updateCustomPreset } from './db/presets';
import type { PresetData } from './db/index';

// Components
import { Header } from './components/Header';
import { WorkflowNav, type WorkflowSection } from "./components/WorkflowNav";
import { ScriptWorkspace } from './components/ScriptWorkspace';
import { VoiceWorkspace } from './components/VoiceWorkspace';
import { BackgroundWorkspace } from './components/BackgroundWorkspace';
import { MixWorkspace } from './components/MixWorkspace';
import { TransportBar } from './components/TransportBar';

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
    s = s < 0 ? s * 0x8000 : s * 0x7FFF;
    view.setInt16(offset, s, true);
  }

  return new Blob([view], { type: 'audio/wav' });
}

function App() {
  const [activeSection, setActiveSection] = useState<WorkflowSection>('script');

  const [text, setText] = useState('');
  const [voice, setVoice] = useState(Object.keys(VOICES)[0]);
  const [status, setStatus] = useState('Idle');
  const [progressInfo, setProgressInfo] = useState<any>(null);
  const [isReady, setIsReady] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [narrationOnlyUrl, setNarrationOnlyUrl] = useState<string | null>(null);
  const [narrationDuration, setNarrationDuration] = useState<number | null>(null);

  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [projectName, setProjectName] = useState<string>('Untitled Project');
  const [saveStatus, setSaveStatus] = useState<string>(''); // 'Saved', 'Saving...', 'Unsaved changes'

  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [presets, setPresets] = useState<PresetData[]>([]);
  const [currentPresetId, setCurrentPresetId] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(''); // For the UI dropdown
  const [assetFilter, setAssetFilter] = useState<'all' | 'favorites'>('all');
  const [assets, setAssets] = useState<AssetData[]>([]);
  const [currentBackgroundId, setCurrentBackgroundId] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);

  const [device, setDevice] = useState('');
  const [dtype, setDtype] = useState('');

  // Background audio state
  const [bgFileName, setBgFileName] = useState<string | null>(null);
  const [bgDuration, setBgDuration] = useState<number | null>(null);
  const [bgAudioUrl, setBgAudioUrl] = useState<string | null>(null);

  // Mixing settings
  const [narrationVolume, setNarrationVolume] = useState(1.0);
  const [backgroundVolume, setBackgroundVolume] = useState(0.3);
  const [duckingEnabled, setDuckingEnabled] = useState(true);
  const [fadeInMs, setFadeInMs] = useState(2000);
  const [fadeOutMs, setFadeOutMs] = useState(4000);

  // Parser Settings
  const [naturalPacing, setNaturalPacing] = useState(true);
  const [basePacingMs, setBasePacingMs] = useState(280);

  const worker = useRef<Worker | null>(null);

  // Audio refs
  const narrationBufferRef = useRef<Float32Array | null>(null);
  const bgAudioBufferRef = useRef<Float32Array | null>(null);
  const narrationSampleRateRef = useRef<number>(24000);
  const bgAudioContext = useRef<AudioContext | null>(null);

  const handleRemix = useCallback(() => {
    if (!narrationBufferRef.current) return;

    setStatus('Rendering mix...');

    setTimeout(() => {
      try {
        const mixOpts: MixOptions = {
          narration: narrationBufferRef.current!,
          background: bgAudioBufferRef.current || new Float32Array(0),
          sampleRate: narrationSampleRateRef.current,
          narrationVolume,
          backgroundVolume,
          duckingEnabled,
          duckingAttackMs: 10,
          duckingReleaseMs: 500,
          duckingReductionDb: 12,
          fadeInMs,
          fadeOutMs
        };

        const mixedBuffer = mixAudio(mixOpts);
        const wavBlob = encodeWAV(mixedBuffer, mixOpts.sampleRate);

        setAudioUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(wavBlob);
        });

        setStatus('Ready');
      } catch (err: any) {
        setStatus(`Mix error: ${err.message}`);
      }
    }, 10);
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
  const markUnsaved = useCallback(() => {
      if (currentProjectId) {
          setSaveStatus('Unsaved changes');
      }
  }, [currentProjectId]);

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
          presetId: currentPresetId,
          naturalPacing,
          basePacingMs,
          backgroundId: currentBackgroundId,
          createdAt: existingProject?.createdAt || Date.now(),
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
  }, [text, voice, narrationVolume, backgroundVolume, duckingEnabled, fadeInMs, fadeOutMs, projectName, currentPresetId, currentBackgroundId, currentProjectId, projects, assets, saveStatus, naturalPacing, basePacingMs]);

  useEffect(() => {
    worker.current = new Worker(new URL('./worker.ts', import.meta.url), {
      type: 'module'
    });

    worker.current.onmessage = (e) => {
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
          setDevice(payload.device);
          setDtype(payload.dtype);
          setStatus('Voice Engine Ready');
          break;
        case 'GENERATED':
          narrationBufferRef.current = payload.buffer;
          narrationSampleRateRef.current = payload.sampleRate;

          const wavBlob = encodeWAV(payload.buffer, payload.sampleRate);
          setNarrationOnlyUrl(prev => {
             if (prev) URL.revokeObjectURL(prev);
             return URL.createObjectURL(wavBlob);
          });
          setNarrationDuration(payload.buffer.length / payload.sampleRate);

          setIsGenerating(false);
          setStatus('Speech generated successfully.');
          break;
        case 'ERROR':
          setStatus(`Error: ${payload}`);
          setIsGenerating(false);
          break;
      }
    };

    // Auto load model
    setStatus('Requesting model load...');
    worker.current.postMessage({
      type: 'LOAD_MODEL',
      payload: { model_id: 'onnx-community/Kokoro-82M-v1.0-ONNX' }
    });

    return () => {
      worker.current?.terminate();
    };
  }, []);

  const scriptStats = useMemo(() => {
    const blocks = parseScript(text); // parseScript ignores pacing for stats in this version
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
      payload: { text, voice, naturalPacing, basePacingMs }
    });
  };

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
      setCurrentBackgroundId(null);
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

  const loadAssetIntoMixer = async (asset: AssetData, preventUnsaved = false) => {
      if (!preventUnsaved) markUnsaved();
      setCurrentBackgroundId(asset.id);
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
    if (p.naturalPacing !== undefined) setNaturalPacing(p.naturalPacing);
    if (p.basePacingMs !== undefined) setBasePacingMs(p.basePacingMs);

    setCurrentPresetId(p.presetId || null);
    setSelectedPresetId(p.presetId || '');
    setCurrentBackgroundId(p.backgroundId || null);

    // Reset generated audio explicitly since we don't auto-generate on load
    setAudioUrl(null);
    setNarrationOnlyUrl(null);
    narrationBufferRef.current = null;

    handleBgRemove();
    if (p.backgroundId) {
        listAssets().then(allAssets => {
            const asset = allAssets.find(a => a.id === p.backgroundId);
            if (asset) {
                loadAssetIntoMixer(asset, true);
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
      setCurrentPresetId(newPreset.id);
      markUnsaved();
  };

  const handleDuplicatePreset = async () => {
      if (!selectedPresetId) return;
      const name = prompt("Enter new preset name:");
      if (!name) return;
      const dup = await duplicatePreset(selectedPresetId, name);
      setPresets([...presets, dup]);
      setSelectedPresetId(dup.id);
      setCurrentPresetId(dup.id);
      markUnsaved();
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
          setCurrentPresetId(null);
          markUnsaved();
      }
  };

  const applyPreset = (presetId: string) => {
      markUnsaved();
      setSelectedPresetId(presetId);
      setCurrentPresetId(presetId);
      const pr = presets.find(p => p.id === presetId);
      if (pr) {
          setNarrationVolume(pr.narrationVolume);
          setBackgroundVolume(pr.backgroundVolume);
          setDuckingEnabled(pr.duckingEnabled);
          setFadeInMs(pr.fadeInMs);
          setFadeOutMs(pr.fadeOutMs);
      }
  };

  return (
    <div className="app-shell">
      <Header isReady={isReady} device={device} dtype={dtype} />

      {/* Basic Project Controls injected into shell temporarily */}
      <div className="project-panel" style={{ background: '#eef', padding: '10px 15px', borderBottom: '1px solid #ccc' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <strong>Projects:</strong>
              <select value={currentProjectId || ""} onChange={handleProjectSelect}>
                  <option value="" disabled>Select a project...</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button onClick={handleNewProject}>New</button>
              <button onClick={handleSaveAsProject} disabled={!currentProjectId}>Save As</button>
              <button onClick={handleDuplicateProject} disabled={!currentProjectId}>Duplicate</button>
              <button onClick={handleDeleteProject} disabled={!currentProjectId} style={{background: '#e74c3c'}}>Delete</button>
              {currentProjectId && (
                  <>
                      <span style={{marginLeft: '20px'}}>Name:</span>
                      <input type="text" value={projectName} onChange={e => { setProjectName(e.target.value); markUnsaved(); }} placeholder="Project Name" style={{padding: '5px', borderRadius: '4px'}}/>
                      <span style={{ fontSize: '0.85em', color: saveStatus === 'Saved' ? 'green' : 'orange' }}>{saveStatus}</span>
                  </>
              )}
          </div>
      </div>

      <div className="main-layout">
        <aside className="sidebar">
          <WorkflowNav activeSection={activeSection} onSelect={setActiveSection} />

          <div className="status-area">
            <strong>Status:</strong>
            <p className={status.toLowerCase().includes('error') ? 'error-text' : ''}>{status}</p>
            {progressInfo && progressInfo.status === 'progress' && (
              <p style={{fontSize: '0.8em', color: '#666', marginTop: '4px'}}>
                Downloading {progressInfo.file}: {Math.round((progressInfo.loaded / progressInfo.total) * 100)}%
              </p>
            )}
          </div>
        </aside>

        <main className="workspace-area">
          {activeSection === 'script' && (
            <ScriptWorkspace
                text={text}
                setText={(val) => { setText(val); markUnsaved(); }}
                isGenerating={isGenerating}
                scriptStats={scriptStats}
                naturalPacing={naturalPacing}
                setNaturalPacing={(val) => { setNaturalPacing(val); markUnsaved(); }}
                basePacingMs={basePacingMs}
                setBasePacingMs={(val) => { setBasePacingMs(val); markUnsaved(); }}
                handleGenerate={handleGenerate}
            />
          )}
          {activeSection === 'voice' && (
            <VoiceWorkspace
                voice={voice}
                setVoice={(val) => { setVoice(val); markUnsaved(); }}
                isGenerating={isGenerating}
            />
          )}
          {activeSection === 'background' && (
            <BackgroundWorkspace
                bgFileName={bgFileName}
                bgDuration={bgDuration}
                bgAudioUrl={bgAudioUrl}
                handleBgRemove={handleBgRemove}
                // Extending for library functionality inside BackgroundWorkspace temporarily by passing states
                assets={assets}
                setAssets={setAssets}
                assetFilter={assetFilter}
                setAssetFilter={setAssetFilter}
                previewAudioUrl={previewAudioUrl}
                setPreviewAudioUrl={setPreviewAudioUrl}
                handleToggleFavorite={handleToggleFavorite}
                handleRenameAsset={handleRenameAsset}
                loadAssetIntoMixer={loadAssetIntoMixer}
                deleteAsset={deleteAsset}
                importAsset={importAsset}
            />
          )}
          {activeSection === 'mix' && (
            <MixWorkspace
                narrationVolume={narrationVolume}
                setNarrationVolume={(val) => { setNarrationVolume(val); markUnsaved(); }}
                backgroundVolume={backgroundVolume}
                setBackgroundVolume={(val) => { setBackgroundVolume(val); markUnsaved(); }}
                fadeInMs={fadeInMs}
                setFadeInMs={(val) => { setFadeInMs(val); markUnsaved(); }}
                fadeOutMs={fadeOutMs}
                setFadeOutMs={(val) => { setFadeOutMs(val); markUnsaved(); }}
                duckingEnabled={duckingEnabled}
                setDuckingEnabled={(val) => { setDuckingEnabled(val); markUnsaved(); }}
                // Extending for presets temporarily
                presets={presets}
                selectedPresetId={selectedPresetId}
                applyPreset={applyPreset}
                handleSavePreset={handleSavePreset}
                handleDuplicatePreset={handleDuplicatePreset}
                handleRenamePreset={handleRenamePreset}
                handleDeletePreset={handleDeletePreset}
            />
          )}
        </main>
      </div>

      <TransportBar
          audioUrl={audioUrl}
          narrationOnlyUrl={narrationOnlyUrl}
          narrationDuration={narrationDuration}
          bgFileName={bgFileName}
      />
    </div>
  );
}

export default App;