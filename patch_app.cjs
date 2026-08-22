const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Add imports for presets and assets
code = code.replace(
    /import \{ initializeBuiltInPresets, listPresets \} from '\.\/db\/presets';/,
    "import { initializeBuiltInPresets, listPresets, createCustomPreset, duplicatePreset, deleteCustomPreset, updateCustomPreset } from './db/presets';"
);
code = code.replace(
    /import \{ listAssets, importAsset, deleteAsset \} from '\.\/db\/assets';/,
    "import { listAssets, importAsset, deleteAsset, updateAsset } from './db/assets';"
);
code = code.replace(
    /import \{ listProjects, createProject, saveProject, duplicateProject, deleteProject \} from '\.\/db\/projects';/,
    "import { listProjects, createProject, saveProject, duplicateProject, deleteProject, saveAsProject } from './db/projects';"
);

// Add missing states
code = code.replace(
    /const \[presets, setPresets\] = useState<PresetData\[\]>\(\[\]\);/,
    "const [presets, setPresets] = useState<PresetData[]>([]);\n  const [presetNameInput, setPresetNameInput] = useState<string>('');\n  const [selectedPresetId, setSelectedPresetId] = useState<string>('');\n  const [assetFilter, setAssetFilter] = useState<'all' | 'favorites'>('all');"
);

// Add Save As and Preset logic
code = code.replace(
    /const handleDuplicateProject = async \(\) => \{/,
    `const handleSaveAsProject = async () => {
      if (!currentProjectId) return;
      const newName = prompt("Enter new project name:", projectName + " (Copy)");
      if (!newName) return;
      const p = projects.find(x => x.id === currentProjectId);
      if (p) {
          const currentP = {
              ...p,
              name: newName,
              script: text,
              voice,
              narrationVolume,
              backgroundVolume,
              duckingEnabled,
              fadeInMs,
              fadeOutMs,
          };
          const savedP = await saveAsProject(currentP, newName);
          setProjects([...projects, savedP]);
          loadProjectIntoState(savedP);
      }
  };

  const handleDuplicateProject = async () => {`
);

// Preset management
code = code.replace(
    /const applyPreset = \(presetId: string\) => \{/,
    `const handleSavePreset = async () => {
      const name = prompt("Enter preset name:");
      if (!name) return;
      const newPreset = await createCustomPreset(name, {
          narrationVolume,
          backgroundVolume,
          duckingEnabled,
          fadeInMs,
          fadeOutMs,
      });
      setPresets([...presets, newPreset]);
      setSelectedPresetId(newPreset.id);
  };

  const handleDuplicatePreset = async () => {
      if (!selectedPresetId) return;
      const name = prompt("Enter new preset name:");
      if (!name) return;
      const dup = await duplicatePreset(selectedPresetId, name);
      setPresets([...presets, dup]);
      setSelectedPresetId(dup.id);
  };

  const handleRenamePreset = async () => {
      if (!selectedPresetId) return;
      const pr = presets.find(p => p.id === selectedPresetId);
      if (pr?.isBuiltIn) return alert("Cannot rename built-in preset.");
      const name = prompt("Enter new preset name:", pr?.name);
      if (!name) return;
      const updated = await updateCustomPreset(selectedPresetId, name);
      setPresets(presets.map(p => p.id === selectedPresetId ? updated : p));
  };

  const handleDeletePreset = async () => {
      if (!selectedPresetId) return;
      const pr = presets.find(p => p.id === selectedPresetId);
      if (pr?.isBuiltIn) return alert("Cannot delete built-in preset.");
      if (window.confirm("Delete this preset?")) {
          await deleteCustomPreset(selectedPresetId);
          setPresets(presets.filter(p => p.id !== selectedPresetId));
          setSelectedPresetId('');
      }
  };

  const applyPreset = (presetId: string) => {`
);
code = code.replace(
    /const pr = presets\.find\(p => p\.id === presetId\);\n      if \(pr\) \{/,
    "setSelectedPresetId(presetId);\n      const pr = presets.find(p => p.id === presetId);\n      if (pr) {"
);

// Add missing Asset logic
code = code.replace(
    /const loadAssetIntoMixer = async \(asset: AssetData\) => \{/,
    `const handleToggleFavorite = async (asset: AssetData) => {
      const updated = await updateAsset(asset.id, { isFavorite: !asset.isFavorite });
      setAssets(assets.map(a => a.id === asset.id ? { ...a, isFavorite: updated.isFavorite } : a));
  };

  const handleRenameAsset = async (asset: AssetData) => {
      const name = prompt("Enter new display name:", asset.displayName);
      if (!name) return;
      const updated = await updateAsset(asset.id, { displayName: name });
      setAssets(assets.map(a => a.id === asset.id ? { ...a, displayName: updated.displayName } : a));
  };

  const loadAssetIntoMixer = async (asset: AssetData) => {`
);

// Update UI
code = code.replace(
    /<button onClick=\{handleDuplicateProject\} disabled=\{!currentProjectId\}>Duplicate<\/button>/,
    `<button onClick={handleSaveAsProject} disabled={!currentProjectId}>Save As</button>
              <button onClick={handleDuplicateProject} disabled={!currentProjectId}>Duplicate</button>`
);

code = code.replace(
    /<ul style=\{\{ maxHeight: '150px', overflowY: 'auto', listStyle: 'none', padding: 0 \}\}>\n              \{assets.map\(a => \(\n                  <li key=\{a\.id\} style=\{\{ display: 'flex', gap: '10px', margin: '5px 0' \}\}>\n                      <span>\{a\.isFavorite \? '⭐' : ''\} \{a\.displayName\}<\/span>\n                      <button onClick=\{\(\) => loadAssetIntoMixer\(a\)\}>Select<\/button>\n                      <button onClick=\{async \(\) => \{ try \{ await deleteAsset\(a\.id\); setAssets\(assets\.filter\(x => x\.id !== a\.id\)\); \} catch\(e:any\) \{ alert\(e\.message\); \}\}\}>Delete<\/button>\n                  <\/li>\n              \)\)\}\n          <\/ul>/,
    `<div>
              <label style={{ marginRight: '10px' }}>Filter:</label>
              <select value={assetFilter} onChange={e => setAssetFilter(e.target.value as any)}>
                  <option value="all">All</option>
                  <option value="favorites">Favorites</option>
              </select>
          </div>
          <ul style={{ maxHeight: '150px', overflowY: 'auto', listStyle: 'none', padding: 0 }}>
              {assets.filter(a => assetFilter === 'all' || a.isFavorite).map(a => (
                  <li key={a.id} style={{ display: 'flex', gap: '10px', margin: '5px 0', alignItems: 'center' }}>
                      <span onClick={() => handleToggleFavorite(a)} style={{ cursor: 'pointer' }}>{a.isFavorite ? '⭐' : '☆'}</span>
                      <span onClick={() => handleRenameAsset(a)} style={{ cursor: 'pointer', textDecoration: 'underline' }}>{a.displayName}</span>
                      <button onClick={() => loadAssetIntoMixer(a)}>Select</button>
                      <button onClick={async () => { try { await deleteAsset(a.id); setAssets(assets.filter(x => x.id !== a.id)); } catch(e:any) { alert(e.message); }}}>Delete</button>
                  </li>
              ))}
          </ul>`
);

code = code.replace(
    /<select onChange=\{\(e\) => applyPreset\(e\.target\.value\)\} defaultValue="">\n                    <option value="" disabled>Select a preset\.\.\.<\/option>\n                    \{presets\.map\(p => \(\n                        <option key=\{p\.id\} value=\{p\.id\}>\{p\.name\}<\/option>\n                    \)\)\}\n                <\/select>/,
    `<select value={selectedPresetId} onChange={(e) => applyPreset(e.target.value)}>\n                    <option value="" disabled>Select a preset...</option>\n                    {presets.map(p => (\n                        <option key={p.id} value={p.id}>{p.name}</option>\n                    ))}\n                </select>\n                <button onClick={handleSavePreset} style={{ marginLeft: '10px' }}>Save Current</button>\n                {selectedPresetId && (\n                    <>\n                        <button onClick={handleDuplicatePreset} style={{ marginLeft: '5px' }}>Duplicate</button>\n                        <button onClick={handleRenamePreset} style={{ marginLeft: '5px' }}>Rename</button>\n                        <button onClick={handleDeletePreset} style={{ marginLeft: '5px', background: '#e74c3c' }}>Delete</button>\n                    </>\n                )}`
);

fs.writeFileSync('src/App.tsx', code);
