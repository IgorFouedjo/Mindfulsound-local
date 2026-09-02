import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import './App.css';
import { VOICES } from "./voices";
import { mixAudio, type MixOptions } from "./mixer";
import { parseScript, getScriptStats } from './parser';

// Components
import { Header } from './components/Header';
import { WorkflowNav, type WorkflowSection } from "./components/WorkflowNav";
import { MasterWorkspace } from "./components/MasterWorkspace";
import { ExportWorkspace } from "./components/ExportWorkspace";
import { ProjectWorkspace } from "./components/ProjectWorkspace";
import { masterAudio, type MasterStats } from "./mastering";
import { saveProject, loadProject, type ProjectState } from "./db";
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

  // Mastering & Export
  const [limiterEnabled, setLimiterEnabled] = useState(true);
  const [masterStats, setMasterStats] = useState<MasterStats | null>(null);
  const [mp3Bitrate, setMp3Bitrate] = useState(192);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);

  const currentProjectRef = useRef<string>('default-project');
  const finalAudioBufferRef = useRef<Float32Array | null>(null);


  const worker = useRef<Worker | null>(null);
  const mp3WorkerRef = useRef<Worker | null>(null);

  // Audio refs
  const narrationBufferRef = useRef<Float32Array | null>(null);
  const bgAudioBufferRef = useRef<Float32Array | null>(null);
  const narrationSampleRateRef = useRef<number>(24000);
  const bgAudioContext = useRef<AudioContext | null>(null);


  const handleRemix = useCallback(() => {
    if (!narrationBufferRef.current) return;

    setStatus('Rendering mix and mastering...');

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

        // 1. Mix
        const mixedBuffer = mixAudio(mixOpts);

        // 2. Master
        const masterRes = masterAudio(mixedBuffer, mixOpts.sampleRate, { limiterEnabled });

        finalAudioBufferRef.current = masterRes.mastered;
        setMasterStats(masterRes.stats);

        const wavBlob = encodeWAV(masterRes.mastered, mixOpts.sampleRate);

        setAudioUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(wavBlob);
        });

        setStatus('Ready');
      } catch (err: any) {
        setStatus(`Mix error: ${err.message}`);
      }
    }, 10);
  }, [narrationVolume, backgroundVolume, duckingEnabled, fadeInMs, fadeOutMs, limiterEnabled]);


  useEffect(() => {
    mp3WorkerRef.current = new Worker(new URL('./mp3Worker.ts', import.meta.url), { type: 'module' });
    mp3WorkerRef.current.onmessage = async (e) => {
        const { type, payload } = e.data;
        if (type === 'PROGRESS') {
            setExportProgress(payload);
        } else if (type === 'DONE') {
            setIsExporting(false);
            setExportProgress('Export complete.');

            // Check for Tauri
            const isTauri = !!(window as any).__TAURI_INTERNALS__;
            if (isTauri) {
                // mock tauri logic for standard env since we don't have tauri packages here
                // normally we would invoke @tauri-apps/plugin-dialog
                console.log('Tauri export simulated');
                downloadBlob(payload, 'mindfulsound_export.mp3');
            } else {
                downloadBlob(payload, 'mindfulsound_export.mp3');
            }
        } else if (type === 'ERROR') {
            setIsExporting(false);
            setExportProgress('Export error: ' + payload);
        }
    };
    return () => mp3WorkerRef.current?.terminate();
  }, []);

  const downloadBlob = (blob: Blob, filename: string) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  const handleExportMp3 = () => {
      if (!finalAudioBufferRef.current || isExporting) return;
      setIsExporting(true);
      setExportProgress('Starting export...');
      mp3WorkerRef.current?.postMessage({
          type: 'ENCODE_MP3',
          payload: {
              buffer: finalAudioBufferRef.current,
              sampleRate: narrationSampleRateRef.current,
              bitrate: mp3Bitrate
          }
      });
  };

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


  useEffect(() => {
      const project: ProjectState = {
          id: currentProjectRef.current,
          text,
          voice,
          naturalPacing,
          basePacingMs,
          narrationVolume,
          backgroundVolume,
          duckingEnabled,
          fadeInMs,
          fadeOutMs,
          limiterEnabled,
          mp3Bitrate,
          updatedAt: Date.now()
      };
      saveProject(project).catch(console.error);
  }, [text, voice, naturalPacing, basePacingMs, narrationVolume, backgroundVolume, duckingEnabled, fadeInMs, fadeOutMs, limiterEnabled, mp3Bitrate]);

  useEffect(() => {
      loadProject(currentProjectRef.current).then(p => {
          if (p) {
              setText(p.text);
              setVoice(p.voice);
              setNaturalPacing(p.naturalPacing);
              setBasePacingMs(p.basePacingMs);
              setNarrationVolume(p.narrationVolume);
              setBackgroundVolume(p.backgroundVolume);
              setDuckingEnabled(p.duckingEnabled);
              setFadeInMs(p.fadeInMs);
              setFadeOutMs(p.fadeOutMs);
              if (p.limiterEnabled !== undefined) setLimiterEnabled(p.limiterEnabled);
              if (p.mp3Bitrate !== undefined) setMp3Bitrate(p.mp3Bitrate);
          }
      });
  }, []);

  const scriptStats = useMemo(() => {
    const blocks = parseScript(text, { naturalPacing, basePacingMs });
    return getScriptStats(blocks);
  }, [text, naturalPacing, basePacingMs]);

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

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBgFileName(file.name);

    const arrayBuffer = await file.arrayBuffer();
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

  return (
    <div className="app-shell">
      <Header isReady={isReady} device={device} dtype={dtype} />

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
                setText={setText}
                isGenerating={isGenerating}
                scriptStats={scriptStats}
                naturalPacing={naturalPacing}
                setNaturalPacing={setNaturalPacing}
                basePacingMs={basePacingMs}
                setBasePacingMs={setBasePacingMs}
                handleGenerate={handleGenerate}
            />
          )}
          {activeSection === 'voice' && (
            <VoiceWorkspace
                voice={voice}
                setVoice={setVoice}
                isGenerating={isGenerating}
            />
          )}
          {activeSection === 'background' && (
            <BackgroundWorkspace
                bgFileName={bgFileName}
                bgDuration={bgDuration}
                bgAudioUrl={bgAudioUrl}
                handleBgUpload={handleBgUpload}
                handleBgRemove={handleBgRemove}
            />
          )}

          {activeSection === 'project' && (
            <ProjectWorkspace />
          )}
          {activeSection === 'master' && (
            <MasterWorkspace
                limiterEnabled={limiterEnabled}
                setLimiterEnabled={setLimiterEnabled}
                stats={masterStats}
            />
          )}
          {activeSection === 'export' && (
            <ExportWorkspace
                audioUrl={audioUrl}
                mp3Bitrate={mp3Bitrate}
                setMp3Bitrate={setMp3Bitrate}
                handleExportMp3={handleExportMp3}
                isExporting={isExporting}
                exportProgress={exportProgress}
            />
          )}

          {activeSection === 'mix' && (
            <MixWorkspace
                narrationVolume={narrationVolume}
                setNarrationVolume={setNarrationVolume}
                backgroundVolume={backgroundVolume}
                setBackgroundVolume={setBackgroundVolume}
                fadeInMs={fadeInMs}
                setFadeInMs={setFadeInMs}
                fadeOutMs={fadeOutMs}
                setFadeOutMs={setFadeOutMs}
                duckingEnabled={duckingEnabled}
                setDuckingEnabled={setDuckingEnabled}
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
