import { describe, it, expect } from 'vitest';
import { parseScript, getScriptStats } from '../parser';

describe('Script Parser', () => {
  it('parses inline pause blocks', () => {
    const blocks = parseScript("Stop. [pause 2] Stand up now.", { naturalPacing: true });
    expect(blocks).toEqual([
      { type: 'speech', text: 'Stop.' },
      { type: 'pause', duration: 2 },
      { type: 'speech', text: 'Stand up now.' },
      { type: 'pause', duration: 0.28 }
    ]);
  });

  it('parses multiline pause blocks ignoring blank lines', () => {
    const blocks = parseScript("Stop.\n\n[pause 2]\n\nStand up now.", { naturalPacing: true });
    expect(blocks).toEqual([
      { type: 'speech', text: 'Stop.' },
      { type: 'pause', duration: 2 },
      { type: 'speech', text: 'Stand up now.' },
      { type: 'pause', duration: 0.28 }
    ]);
  });

  it('parses long pause blocks', () => {
    const blocks = parseScript("Wait. [long pause 8] Go.", { naturalPacing: true });
    expect(blocks).toEqual([
      { type: 'speech', text: 'Wait.' },
      { type: 'pause', duration: 8 },
      { type: 'speech', text: 'Go.' },
      { type: 'pause', duration: 0.28 }
    ]);
  });

  it('parses breath blocks as 1.5s pause', () => {
    const blocks = parseScript("[breath]", { naturalPacing: true });
    expect(blocks).toEqual([
      { type: 'pause', duration: 1.5 }
    ]);
  });

  it('computes basic script statistics', () => {
    const blocks = parseScript("One two three.", { naturalPacing: false });
    // Need to test without natural pacing or adjust test for the extra pause
    const stats = getScriptStats(blocks);
    expect(stats.wordCount).toBe(3);
    expect(stats.speechBlocksCount).toBe(1);
    expect(stats.pauseDuration).toBe(0);
  });

  it('adds natural sentence pacing (consecutive sentences)', () => {
    const blocks = parseScript("This is one. This is two.", { naturalPacing: true });
    expect(blocks).toEqual([
      { type: 'speech', text: 'This is one.' },
      { type: 'pause', duration: 0.280 },
      { type: 'speech', text: 'This is two.' },
      { type: 'pause', duration: 0.280 }
    ]);
  });

  it('handles question marks and exclamation marks correctly', () => {
    const blocks = parseScript("Really? Yes!", { naturalPacing: true });
    expect(blocks).toEqual([
      { type: 'speech', text: 'Really?' },
      { type: 'pause', duration: 0.320 },
      { type: 'speech', text: 'Yes!' },
      { type: 'pause', duration: 0.300 }
    ]);
  });

  it('does not split on decimal numbers', () => {
    const blocks = parseScript("The version is 3.5 right now.", { naturalPacing: true });
    expect(blocks).toEqual([
      { type: 'speech', text: 'The version is 3.5 right now.' },
      { type: 'pause', duration: 0.280 }
    ]);
  });
});
