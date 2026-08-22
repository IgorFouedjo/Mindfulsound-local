import { describe, it, expect } from 'vitest';
import { parseScript, getScriptStats } from '../parser';

describe('Script Parser', () => {
  it('parses inline pause blocks', () => {
    const blocks = parseScript("Stop. [pause 2] Stand up now.");
    expect(blocks).toEqual([
      { type: 'speech', text: 'Stop.' },
      { type: 'pause', duration: 2 },
      { type: 'speech', text: 'Stand up now.' }
    ]);
  });

  it('parses multiline pause blocks ignoring blank lines', () => {
    const blocks = parseScript("Stop.\n\n[pause 2]\n\nStand up now.");
    expect(blocks).toEqual([
      { type: 'speech', text: 'Stop.' },
      { type: 'pause', duration: 2 },
      { type: 'speech', text: 'Stand up now.' }
    ]);
  });

  it('parses long pause blocks', () => {
    const blocks = parseScript("Wait. [long pause 8] Go.");
    expect(blocks).toEqual([
      { type: 'speech', text: 'Wait.' },
      { type: 'pause', duration: 8 },
      { type: 'speech', text: 'Go.' }
    ]);
  });

  it('parses breath blocks as 1.5s pause', () => {
    const blocks = parseScript("[breath]");
    expect(blocks).toEqual([
      { type: 'pause', duration: 1.5 }
    ]);
  });

  it('computes basic script statistics', () => {
    const blocks = parseScript("One two three. [pause 2] Four five.");
    const stats = getScriptStats(blocks);
    expect(stats.wordCount).toBe(5);
    expect(stats.pauseDuration).toBe(2);
    expect(stats.speechBlocksCount).toBe(2);
    // Estimated duration: 5 words / 2.5 wps = 2s + 2s pause = 4s
    expect(stats.estimatedDuration).toBe(4);
  });
});
