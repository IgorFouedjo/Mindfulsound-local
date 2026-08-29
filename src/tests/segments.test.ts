import { describe, it, expect } from 'vitest';
import { reconcileSegments, hashText } from '../utils';
import { type ScriptBlock } from '../parser';
import { type AppSegment } from '../types';

describe('Segment Reconciliation', () => {
    it('should create new segments for a new script', async () => {
        const blocks: ScriptBlock[] = [
            { type: 'speech', text: 'Hello world.' },
            { type: 'pause', duration: 1.0 },
            { type: 'speech', text: 'This is a test.' }
        ];

        const segments = await reconcileSegments(blocks, [], 'af_heart', 1.0);

        expect(segments).toHaveLength(3);
        expect(segments[0].type).toBe('speech');
        expect(segments[0].status).toBe('pending');
        expect(segments[1].type).toBe('pause');
        expect(segments[1].duration).toBe(1.0);
        expect(segments[1].status).toBe('ready');
        expect(segments[2].type).toBe('speech');
        expect(segments[2].status).toBe('pending');
    });

    it('should retain existing segments if text, voice, and speed match', async () => {
        const blocks: ScriptBlock[] = [
            { type: 'speech', text: 'Hello world.' },
            { type: 'speech', text: 'This is new.' } // Changed from 'This is a test.'
        ];

        const hash1 = await hashText('Hello world.-af_heart-1');
        const existingSegments: AppSegment[] = [
            {
                id: `speech-0-${hash1}`,
                type: 'speech',
                text: 'Hello world.',
                hash: hash1,
                status: 'ready',
                audioBuffer: new Float32Array([0.1, 0.2]),
                sampleRate: 24000
            }
        ];

        const segments = await reconcileSegments(blocks, existingSegments, 'af_heart', 1.0);

        expect(segments).toHaveLength(2);

        // The first segment should be the existing one
        expect(segments[0].status).toBe('ready');
        expect(segments[0].audioBuffer).toBeDefined();

        // The second segment should be new/pending
        expect(segments[1].status).toBe('pending');
        expect(segments[1].text).toBe('This is new.');
    });

    it('should invalidate segments if voice or speed changes', async () => {
        const blocks: ScriptBlock[] = [
            { type: 'speech', text: 'Hello world.' }
        ];

        const hash1 = await hashText('Hello world.-af_heart-1');
        const existingSegments: AppSegment[] = [
            {
                id: `speech-0-${hash1}`,
                type: 'speech',
                text: 'Hello world.',
                hash: hash1,
                status: 'ready',
                audioBuffer: new Float32Array([0.1, 0.2])
            }
        ];

        // Change speed from 1.0 to 1.1
        const segments = await reconcileSegments(blocks, existingSegments, 'af_heart', 1.1);

        expect(segments).toHaveLength(1);
        expect(segments[0].status).toBe('pending'); // Invalidated
        expect(segments[0].audioBuffer).toBeUndefined();
    });
});
