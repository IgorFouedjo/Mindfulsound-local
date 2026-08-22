const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add state variables
code = code.replace(
  `const [bgDuration, setBgDuration] = useState<number | null>(null);`,
  `const [bgDuration, setBgDuration] = useState<number | null>(null);\n  const [bgAudioUrl, setBgAudioUrl] = useState<string | null>(null);\n  const [narrationDuration, setNarrationDuration] = useState<number | null>(null);`
);

// 2. Update GENERATED case
code = code.replace(
  `setNarrationOnlyUrl(URL.createObjectURL(wavBlob));`,
  `setNarrationOnlyUrl(prev => {\n            if (prev) URL.revokeObjectURL(prev);\n            return URL.createObjectURL(wavBlob);\n          });\n          setNarrationDuration(payload.buffer.length / payload.sampleRate);`
);

// 3. Update handleRemix wav blob
code = code.replace(
  `setAudioUrl(URL.createObjectURL(wavBlob));`,
  `setAudioUrl(prev => {\n      if (prev) URL.revokeObjectURL(prev);\n      return URL.createObjectURL(wavBlob);\n    });`
);

// 4. Update handleBgUpload
code = code.replace(
  `bgAudioBufferRef.current = mono;\n      if (narrationBufferRef.current) handleRemix();`,
  `bgAudioBufferRef.current = mono;\n      \n      const wavBlob = encodeWAV(mono, bgAudioContext.current.sampleRate);\n      setBgAudioUrl(prev => {\n        if (prev) URL.revokeObjectURL(prev);\n        return URL.createObjectURL(wavBlob);\n      });\n\n      if (narrationBufferRef.current) handleRemix();`
);

// 5. Update handleBgRemove
code = code.replace(
  `setBgDuration(null);\n      bgAudioBufferRef.current = null;`,
  `setBgDuration(null);\n      setBgAudioUrl(prev => {\n        if (prev) URL.revokeObjectURL(prev);\n        return null;\n      });\n      bgAudioBufferRef.current = null;`
);

// 6. Update background preview render
code = code.replace(
  `{bgFileName && bgAudioBufferRef.current && (`,
  `{bgFileName && bgAudioUrl && (`
).replace(
  `<audio controls src={URL.createObjectURL(encodeWAV(bgAudioBufferRef.current, bgAudioContext.current?.sampleRate || 24000))} style={{ height: '30px' }} />`,
  `<audio controls src={bgAudioUrl} style={{ height: '30px' }} />`
);

// 7. Update final track duration render
code = code.replace(
  `{narrationBufferRef.current && (`,
  `{narrationDuration !== null && (`
).replace(
  `{(narrationBufferRef.current.buffer.length / narrationBufferRef.current.sampleRate).toFixed(1)}s`,
  `{narrationDuration.toFixed(1)}s`
);

fs.writeFileSync('src/App.tsx', code);
