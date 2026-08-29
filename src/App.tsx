import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import './App.css';
import { VOICES } from "./voices";
import { mixAudio, type MixOptions } from "./mixer";
import { parseScript, getScriptStats } from './parser';
import { processNarration } from './audioEffects';
import { type AppSegment } from './types';
import { reconcileSegments } from './utils';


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

  const [device, setDevice] = useState('');
  const [dtype, setDtype] = useState('');

  // Segments and style state
  const [segments, setSegments] = useState<AppSegment[]>([]);
  const [speed, setSpeed] = useState(1.0);
  const [warmth, setWarmth] = useState(0);
  const [presence, setPresence] = useState(0);
  const [lowCut, setLowCut] = useState(false);
  const [bypassProcessing, setBypassProcessing] = useState(false);

  const [activeProfileId, setActiveProfileId] = useState<string>('neutral');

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

  // Re-assemble segments and process
  const assembleNarration = useCallback(async () => {
    const hasErrors = segments.some(s => s.status === 'error');
    if (hasErrors) {
      setIsGenerating(false);
      return;
    }

    const readySegments = segments.filter(s => s.status === 'ready' || s.type === 'pause');
    if (readySegments.length !== segments.length || segments.length === 0) {
      return; // Still generating or empty
    }

    setStatus('Assembling narration...');
    let totalLength = 0;
    const sampleRate = readySegments.find(s => s.sampleRate)?.sampleRate || 24000;

    for (const seg of readySegments) {
      if (seg.type === 'speech' && seg.audioBuffer) {
        totalLength += seg.audioBuffer.length;
      } else if (seg.type === 'pause' && seg.duration) {
        totalLength += Math.floor(seg.duration * sampleRate);
      }
    }

    const combinedBuffer = new Float32Array(totalLength);
    let offset = 0;
    for (const seg of readySegments) {
      if (seg.type === 'speech' && seg.audioBuffer) {
        combinedBuffer.set(seg.audioBuffer, offset);
        offset += seg.audioBuffer.length;
      } else if (seg.type === 'pause' && seg.duration) {
        const numSamples = Math.floor(seg.duration * sampleRate);
        const silenceChunk = new Float32Array(numSamples); // 0s
        combinedBuffer.set(silenceChunk, offset);
        offset += silenceChunk.length;
      }
    }

    try {
      const processedBuffer = await processNarration(combinedBuffer, sampleRate, {
        warmth, presence, lowCut, bypass: bypassProcessing
      });

      narrationBufferRef.current = processedBuffer;
      narrationSampleRateRef.current = sampleRate;

      const wavBlob = encodeWAV(processedBuffer, sampleRate);
      setNarrationOnlyUrl(prev => {
         if (prev) URL.revokeObjectURL(prev);
         return URL.createObjectURL(wavBlob);
      });
      setNarrationDuration(processedBuffer.length / sampleRate);

      setStatus('Speech assembled and processed.');
      setIsGenerating(false);
      // We don't trigger remix here, we'll let an effect do it when narrationOnlyUrl changes
    } catch (err: any) {
      setStatus(`Processing error: ${err.message}`);
      setIsGenerating(false);
    }
  }, [segments, warmth, presence, lowCut, bypassProcessing]);

  useEffect(() => {
    // If segments change, check if we need to reassemble
    if (segments.length > 0 && segments.every(s => s.status === 'ready' || s.type === 'pause')) {
      assembleNarration();
    }
  }, [segments, assembleNarration]);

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
          // Legacy support if needed, mostly bypass now
          break;
        case 'SEGMENT_GENERATED':
          setSegments(prev => prev.map(s => {
            if (s.id === payload.id) {
               return { ...s, status: 'ready', audioBuffer: payload.buffer, sampleRate: payload.sampleRate };
            }
            return s;
          }));
          break;
        case 'SEGMENT_ERROR':
          setSegments(prev => prev.map(s => {
            if (s.id === payload.id) {
               return { ...s, status: 'error', error: payload.error };
            }
            return s;
          }));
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
    const blocks = parseScript(text, { naturalPacing, basePacingMs });
    return getScriptStats(blocks);
  }, [text, naturalPacing, basePacingMs]);

  const handleGenerate = async () => {
    if (!text.trim()) return;

    setIsGenerating(true);
    setAudioUrl(null);
    setNarrationOnlyUrl(null);
    setStatus('Reconciling segments...');

    const blocks = parseScript(text, { naturalPacing, basePacingMs });
    const newSegments = await reconcileSegments(blocks, segments, voice, speed);

    setSegments(newSegments);

    let needsGeneration = false;

    newSegments.forEach(seg => {
       if (seg.type === 'speech' && seg.status === 'pending') {
           needsGeneration = true;
           setSegments(prev => prev.map(s => s.id === seg.id ? { ...s, status: 'generating' } : s));
           worker.current?.postMessage({
               type: 'GENERATE_SEGMENT',
               payload: { id: seg.id, text: seg.text, voice, speed }
           });
       }
    });

    if (!needsGeneration) {
        // If all are ready, we trigger assemble directly since useEffect might not catch it if segments didn't change identity
        assembleNarration();
    }
  };

  const handleRegenerateSegment = async (id: string) => {
      const segment = segments.find(s => s.id === id);
      if (!segment || segment.type !== 'speech') return;

      setIsGenerating(true);
      setSegments(prev => prev.map(s => s.id === id ? { ...s, status: 'generating' } : s));

      worker.current?.postMessage({
          type: 'GENERATE_SEGMENT',
          payload: { id: segment.id, text: segment.text, voice, speed }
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
                segments={segments}
                onRegenerateSegment={handleRegenerateSegment}
            />
          )}
          {activeSection === 'voice' && (
            <VoiceWorkspace
                voice={voice}
                setVoice={setVoice}
                isGenerating={isGenerating}
                speed={speed}
                setSpeed={setSpeed}
                warmth={warmth}
                setWarmth={setWarmth}
                presence={presence}
                setPresence={setPresence}
                lowCut={lowCut}
                setLowCut={setLowCut}
                bypassProcessing={bypassProcessing}
                setBypassProcessing={setBypassProcessing}
                activeProfileId={activeProfileId}
                setActiveProfileId={setActiveProfileId}
                basePacingMs={basePacingMs}
                setBasePacingMs={setBasePacingMs}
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
