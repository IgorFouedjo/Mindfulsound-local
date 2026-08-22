export interface SpeechBlock {
  type: 'speech';
  text: string;
}

export interface PauseBlock {
  type: 'pause';
  duration: number;
}

export type ScriptBlock = SpeechBlock | PauseBlock;

export const PUNCTUATION_PAUSES: Record<string, number> = {
    '.': 0.280,
    '?': 0.320,
    '!': 0.300,
    ';': 0.160,
    ':': 0.160,
};

function splitSentences(text: string) {
    const sentences = [];
    let currentStart = 0;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (['.', '?', '!', ';', ':'].includes(char)) {
            // Check for ellipsis
            let isEllipsis = false;
            let pCount = 1;
            while (text[i + pCount] === '.') {
                pCount++;
                isEllipsis = true;
            }
            if (isEllipsis) {
                i += pCount - 1;
                continue;
            }

            if (char === '.') {
                if (i > 0 && i < text.length - 1) {
                    const prevChar = text[i - 1];
                    const nextChar = text[i + 1];
                    if (/[0-9]/.test(prevChar) && /[0-9]/.test(nextChar)) {
                        continue;
                    }
                }

                if (i >= 1) {
                    const prevChar = text[i - 1];
                    if (/[a-zA-Z]/.test(prevChar)) {
                        if (i === 1 || /\s/.test(text[i - 2])) {
                            continue;
                        }
                    }
                }

                const prevText = text.substring(0, i).toLowerCase();
                let isAbbr = false;
                const ABBREVIATIONS = ['mr', 'mrs', 'ms', 'dr', 'vs', 'prof', 'sr', 'jr', 'st', 'ave', 'rd', 'etc'];
                for (const abbr of ABBREVIATIONS) {
                    if (prevText.endsWith(abbr)) {
                        const matchIndex = prevText.length - abbr.length;
                        if (matchIndex === 0 || /[^a-z]/.test(prevText[matchIndex - 1])) {
                            isAbbr = true;
                            break;
                        }
                    }
                }
                if (isAbbr) continue;
            }

            let nextIndex = i + 1;
            while (nextIndex < text.length && /['"”’]/.test(text[nextIndex])) {
                nextIndex++;
            }

            let hasSpace = false;
            let spaceEnd = nextIndex;
            while (spaceEnd < text.length && /\s/.test(text[spaceEnd])) {
                hasSpace = true;
                spaceEnd++;
            }

            if (spaceEnd === text.length || hasSpace) {
                const sentence = text.substring(currentStart, nextIndex).trim();
                if (sentence) {
                    sentences.push({ text: sentence, punct: char });
                }
                currentStart = spaceEnd;
                i = spaceEnd - 1;
            }
        }
    }

    const lastSentence = text.substring(currentStart).trim();
    if (lastSentence) {
        let punct = '';
        const match = lastSentence.match(/([.?!;:])['"”’]*$/);
        if (match) {
             punct = match[1];
        }
        sentences.push({ text: lastSentence, punct });
    }

    return sentences;
}

export interface ParseOptions {
    naturalPacing?: boolean;
    basePacingMs?: number;
}

export function parseScript(script: string, options: ParseOptions = {}): ScriptBlock[] {
  const blocks: ScriptBlock[] = [];
  const regex = /(\[pause\s+[\d.]+\]|\[long pause\s+[\d.]+\]|\[breath\])/gi;
  const parts = script.split(regex);
  const naturalPacing = options.naturalPacing !== false;
  const basePacingMs = options.basePacingMs ?? 280;

  for (let pIndex = 0; pIndex < parts.length; pIndex++) {
    const part = parts[pIndex];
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
          if (naturalPacing) {
              const sentences = splitSentences(part);
              for (let i = 0; i < sentences.length; i++) {
                  const s = sentences[i];
                  blocks.push({ type: 'speech', text: s.text });

                  const isLastSentenceInPart = (i === sentences.length - 1);
                  const isFollowedByExplicitPause = isLastSentenceInPart && pIndex < parts.length - 1 && parts[pIndex + 1].trim() !== '';

                  if (s.punct && PUNCTUATION_PAUSES[s.punct] && !isFollowedByExplicitPause) {
                      let baseDuration = PUNCTUATION_PAUSES[s.punct];

                      if (basePacingMs !== 280) {
                          const scale = basePacingMs / 280;
                          baseDuration = baseDuration * scale;
                      }

                      blocks.push({ type: 'pause', duration: baseDuration });
                  }
              }
          } else {
             blocks.push({ type: 'speech', text: trimmed });
          }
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
