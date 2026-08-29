export interface AppSegment {
    id: string; // Stable ID based on index + type + hash
    type: 'speech' | 'pause';
    text?: string;
    duration?: number;
    hash?: string; // Hash of text + voice + speed

    // State
    status: 'pending' | 'generating' | 'ready' | 'error';
    error?: string;

    // Audio Data
    audioBuffer?: Float32Array;
    sampleRate?: number;

    // Output duration after generation (or fixed duration for pauses)
    finalDuration?: number;
}
