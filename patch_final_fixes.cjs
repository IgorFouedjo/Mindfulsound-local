const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Ensure future fields are preserved in autosave by spreading the existing project
code = code.replace(
    /const updated = await saveProject\(\{/,
    "const existingProject = projects.find(p => p.id === currentProjectId);\n        const updated = await saveProject({\n          ...(existingProject || {}),"
);

// 2. Hide old bg upload
code = code.replace(
    /<input\s+type="file"\s+accept="audio\/wav, audio\/mpeg, audio\/aac, audio\/ogg, audio\/mp4"\s+id="bg-upload"\s+onChange=\{handleBgUpload\}\s+\/>/,
    "{/* Legacy upload removed in favor of library */}"
);

// 3. Fix loadProjectIntoState not setting UI presetId
code = code.replace(
    /setCurrentBackgroundId\(p\.backgroundId\);/,
    "setCurrentBackgroundId(p.backgroundId);\n    setSelectedPresetId(p.presetId || '');"
);

fs.writeFileSync('src/App.tsx', code);

// Fix test suite structure
let testCode = fs.readFileSync('src/tests/db.test.ts', 'utf8');
// Remove the closing bracket of the describe block if it's placed early
testCode = testCode.replace(/^\}\);\n\n  it\('Preset does/m, "\n  it('Preset does");
// Make sure describe is closed at the very end
if (!testCode.endsWith("});\n")) {
    testCode += "\n});\n";
}
fs.writeFileSync('src/tests/db.test.ts', testCode);
