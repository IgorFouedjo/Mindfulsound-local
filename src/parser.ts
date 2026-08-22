export interface SpeechBlock {
  type: 'speech';
  text: string;
}

export interface PauseBlock {
  type: 'pause';
  duration: number;
}

export type ScriptBlock = SpeechBlock | PauseBlock;

export interface ParseOptions { naturalPacing?: boolean; basePacingMs?: number; }

export function parseScript(script: string, _options?: ParseOptions): ScriptBlock[] {
  const blocks: ScriptBlock[] = [];
  const regex = /(\[pause\s+[\d.]+\]|\[long pause\s+[\d.]+\]|\[breath\])/gi;
  const parts = script.split(regex);

  for (const part of parts) {
    if (!part) continue;

    const lowerPart = part.toLowerCase();

    if (lowerPart.startsWith('[pause ') || lowerPart.startsWith('[long pause ') || lowerPart === '[breath]') {
      let duration = 0;
      if (lowerPart === '[breath]') {
        duration = 1.5;
      } else {
        const match = lowerPart.match(/\[(?:long\s+)?pause\s+([\d.]+)\]/);
        if (match && match[1]) {
          duration = parseFloat(match[1]);
        }
      }
      if (duration > 0) {
         blocks.push({ type: 'pause', duration });
      }
    } else {
      const trimmed = part.trim();
      if (trimmed) {
        blocks.push({ type: 'speech', text: trimmed });
      }
    }
  }

  return blocks;
}

export interface ScriptStats {
  wordCount: number;
  pauseDuration: number;
  speechBlocksCount: number;
  estimatedDuration: number;
}

export function getScriptStats(blocks: ScriptBlock[]): ScriptStats {
  let wordCount = 0;
  let pauseDuration = 0;
  let speechBlocksCount = 0;

  for (const block of blocks) {
    if (block.type === 'speech') {
      speechBlocksCount++;
      const words = block.text.trim().split(/\s+/).filter(w => w.length > 0);
      wordCount += words.length;
    } else if (block.type === 'pause') {
      pauseDuration += block.duration;
    }
  }

  const estimatedSpeechDuration = wordCount / 2.5; // ~150 wpm
  const estimatedDuration = estimatedSpeechDuration + pauseDuration;

  return {
    wordCount,
    pauseDuration,
    speechBlocksCount,
    estimatedDuration
  };
}
