import { type AppSegment } from './types';
import { type ScriptBlock } from './parser';

export async function hashText(text: string): Promise<string> {
    const msgUint8 = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex.substring(0, 16);
}

export async function reconcileSegments(
    blocks: ScriptBlock[],
    existingSegments: AppSegment[],
    voice: string,
    speed: number
): Promise<AppSegment[]> {
    const newSegments: AppSegment[] = [];

    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];

        if (block.type === 'pause') {
            newSegments.push({
                id: `pause-${i}-${block.duration}`,
                type: 'pause',
                duration: block.duration,
                status: 'ready',
                finalDuration: block.duration
            });
        } else {
            const blockHash = await hashText(`${block.text}-${voice}-${speed}`);

            // Try to find an existing segment with the exact same hash
            const existingMatch = existingSegments.find(s => s.type === 'speech' && s.hash === blockHash && s.text === block.text);

            if (existingMatch) {
                newSegments.push({
                    ...existingMatch,
                    id: `speech-${i}-${blockHash}` // Update ID to reflect new position if needed, though hash and text match
                });
            } else {
                newSegments.push({
                    id: `speech-${i}-${blockHash}`,
                    type: 'speech',
                    text: block.text,
                    hash: blockHash,
                    status: 'pending'
                });
            }
        }
    }

    return newSegments;
}
