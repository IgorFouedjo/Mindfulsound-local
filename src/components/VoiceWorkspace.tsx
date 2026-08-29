
import { useEffect, useState } from "react";
import { VOICES } from "../voices";
import { type StyleProfile, BUILT_IN_PROFILES, getUserProfiles, saveProfile } from "../store";

export function VoiceWorkspace({
    voice,
    setVoice,
    isGenerating,
    speed,
    setSpeed,
    warmth,
    setWarmth,
    presence,
    setPresence,
    lowCut,
    setLowCut,
    bypassProcessing,
    setBypassProcessing,
    activeProfileId,
    setActiveProfileId,
    basePacingMs,
    setBasePacingMs
}: {
    voice: string,
    setVoice: (v: string) => void,
    isGenerating: boolean,
    speed: number,
    setSpeed: (v: number) => void,
    warmth: number,
    setWarmth: (v: number) => void,
    presence: number,
    setPresence: (v: number) => void,
    lowCut: boolean,
    setLowCut: (v: boolean) => void,
    bypassProcessing: boolean,
    setBypassProcessing: (v: boolean) => void,
    activeProfileId: string,
    setActiveProfileId: (v: string) => void,
    basePacingMs: number,
    setBasePacingMs: (v: number) => void
}) {
    const [profiles, setProfiles] = useState<StyleProfile[]>(BUILT_IN_PROFILES);
    const [isCustomized, setIsCustomized] = useState(false);

    useEffect(() => {
        getUserProfiles().then(userProfiles => {
            setProfiles([...BUILT_IN_PROFILES, ...userProfiles]);
        });
    }, []);

    const activeProfile = profiles.find(p => p.id === activeProfileId);

    // Check if current settings diverge from the active profile
    useEffect(() => {
        if (!activeProfile) return;
        const diverged =
            Math.abs(speed - activeProfile.speed) > 0.01 ||
            Math.abs(warmth - activeProfile.warmth) > 0.01 ||
            Math.abs(presence - activeProfile.presence) > 0.01 ||
            lowCut !== activeProfile.lowCut ||
            basePacingMs !== activeProfile.basePacingMs;

        setIsCustomized(diverged);
    }, [speed, warmth, presence, lowCut, basePacingMs, activeProfile]);

    const applyProfile = (profileId: string) => {
        const p = profiles.find(x => x.id === profileId);
        if (p) {
            setActiveProfileId(profileId);
            setSpeed(p.speed);
            setWarmth(p.warmth);
            setPresence(p.presence);
            setLowCut(p.lowCut);
            setBasePacingMs(p.basePacingMs);
        }
    };

    const handleReset = () => {
        if (activeProfileId) {
            applyProfile(activeProfileId);
        }
    };

    const handleSaveCustom = async () => {
        const name = prompt("Enter a name for your new Style Profile:");
        if (name) {
            const newProfile: StyleProfile = {
                id: `user-${Date.now()}`,
                name,
                speed,
                warmth,
                presence,
                lowCut,
                basePacingMs,
                isCustom: true
            };
            await saveProfile(newProfile);
            setProfiles(prev => [...prev, newProfile]);
            setActiveProfileId(newProfile.id);
        }
    };

    return (
        <div className="workspace-panel voice-workspace">
            <h2>Voice Settings</h2>

            <div className="card-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <div style={{ flex: 1, marginRight: '15px' }}>
                        <label htmlFor="profile-select"><strong>Style Profile:</strong></label>
                        <select
                            id="profile-select"
                            value={activeProfileId}
                            onChange={e => applyProfile(e.target.value)}
                            disabled={isGenerating}
                            style={{ display: 'block', width: '100%', padding: '6px', marginTop: '4px' }}
                        >
                            <optgroup label="Built-in">
                                {profiles.filter(p => !p.isCustom).map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </optgroup>
                            {profiles.filter(p => p.isCustom).length > 0 && (
                                <optgroup label="Custom">
                                    {profiles.filter(p => p.isCustom).map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </optgroup>
                            )}
                        </select>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px' }}>
                        {isCustomized && <span style={{ fontSize: '0.8em', color: '#856404', background: '#fff3cd', padding: '2px 6px', borderRadius: '4px' }}>Customized</span>}
                        <div>
                            <button onClick={handleReset} disabled={!isCustomized} style={{ fontSize: '0.8em', marginRight: '5px' }}>Reset</button>
                            <button onClick={handleSaveCustom} disabled={!isCustomized} style={{ fontSize: '0.8em' }}>Save As...</button>
                        </div>
                    </div>
                </div>

                <hr style={{ margin: '15px 0', borderColor: '#eee' }} />

                <label htmlFor="voice-select"><strong>Select Voice:</strong></label>
                <div className="custom-select-wrapper" style={{ marginBottom: '15px' }}>
                    <select
                        id="voice-select"
                        value={voice}
                        onChange={(e) => setVoice(e.target.value)}
                        disabled={isGenerating}
                        className="custom-select"
                    >
                        {Object.entries(VOICES).map(([key, info]: [string, any]) => (
                            <option key={key} value={key}>
                                {info.name} ({info.gender}, {info.language})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="control-row">
                    <label>Speech Speed: {speed.toFixed(2)}x <small>(Requires regeneration)</small></label>
                    <input
                        type="range"
                        min="0.80" max="1.20" step="0.01"
                        value={speed}
                        onChange={e => setSpeed(parseFloat(e.target.value))}
                        disabled={isGenerating}
                    />
                </div>
            </div>

            <div className="card-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3>Narration Processing</h3>
                    <label style={{ fontSize: '0.9em' }}>
                        <input type="checkbox" checked={bypassProcessing} onChange={e => setBypassProcessing(e.target.checked)} /> Bypass
                    </label>
                </div>
                <div style={{ opacity: bypassProcessing ? 0.5 : 1, pointerEvents: bypassProcessing ? 'none' : 'auto' }}>
                    <div className="control-row">
                        <label>Warmth: {warmth.toFixed(1)} dB</label>
                        <input
                            type="range"
                            min="-3" max="3" step="0.1"
                            value={warmth}
                            onChange={e => setWarmth(parseFloat(e.target.value))}
                        />
                    </div>
                    <div className="control-row">
                        <label>Presence: {presence.toFixed(1)} dB</label>
                        <input
                            type="range"
                            min="-3" max="3" step="0.1"
                            value={presence}
                            onChange={e => setPresence(parseFloat(e.target.value))}
                        />
                    </div>
                    <div className="control-row">
                        <label>
                            <input type="checkbox" checked={lowCut} onChange={e => setLowCut(e.target.checked)} />
                            Enable Low-Cut (80Hz)
                        </label>
                    </div>
                    <small style={{ color: '#666' }}>Note: Voice Blending and Pitch adjustments are currently unsupported by local inference natively.</small>
                </div>
            </div>
        </div>
    );
}
