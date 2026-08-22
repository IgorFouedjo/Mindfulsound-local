import type { AssetData } from '../db/index';

interface Props {
  bgFileName: string | null;
  bgDuration: number | null;
  bgAudioUrl: string | null;
  handleBgRemove: () => void;

  assets: AssetData[];
  setAssets: (assets: AssetData[]) => void;
  assetFilter: 'all' | 'favorites';
  setAssetFilter: (filter: 'all' | 'favorites') => void;
  previewAudioUrl: string | null;
  setPreviewAudioUrl: (url: string | null) => void;

  handleToggleFavorite: (asset: AssetData) => void;
  handleRenameAsset: (asset: AssetData) => void;
  loadAssetIntoMixer: (asset: AssetData) => void;
  deleteAsset: (id: string) => Promise<void>;
  importAsset: (data: any) => Promise<AssetData>;
}

export function BackgroundWorkspace({
  bgFileName, bgDuration, bgAudioUrl, handleBgRemove,
  assets, setAssets, assetFilter, setAssetFilter,
  previewAudioUrl, setPreviewAudioUrl,
  handleToggleFavorite, handleRenameAsset, loadAssetIntoMixer,
  deleteAsset, importAsset
}: Props) {
  return (
    <div className="workspace">
      <h2>Background Library</h2>

      <div className="settings-panel">
        <h3>Active Background</h3>
        {bgFileName ? (
          <div className="active-bg-card">
            <div className="bg-info">
              <strong>{bgFileName}</strong>
              <span>({bgDuration?.toFixed(1)}s)</span>
            </div>
            {bgAudioUrl && <audio controls src={bgAudioUrl} className="mini-audio" />}
            <button className="btn btn-danger" onClick={handleBgRemove}>Remove Background</button>
          </div>
        ) : (
          <p className="empty-state">No background active. Select one from the library below.</p>
        )}
      </div>

      <div className="settings-panel">
          <h3>Library</h3>
          <div style={{ marginBottom: '10px' }}>
              <input type="file" accept="audio/*" onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const a = await importAsset({
                      displayName: file.name,
                      originalFilename: file.name,
                      mimeType: file.type,
                      duration: 0,
                      isFavorite: false,
                      audioBlob: file
                  });
                  setAssets([...assets, a]);
              }} />
          </div>
          <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Filter:</label>
              <select value={assetFilter} onChange={e => setAssetFilter(e.target.value as any)}>
                  <option value="all">All</option>
                  <option value="favorites">Favorites</option>
              </select>
          </div>

          {previewAudioUrl && (
              <div style={{ marginBottom: '10px' }}>
                  <p style={{fontSize: '0.85em', margin: '0 0 5px 0'}}>Previewing:</p>
                  <audio src={previewAudioUrl} controls autoPlay style={{ height: '30px', width: '100%' }} />
              </div>
          )}

          <ul className="asset-list" style={{ listStyle: 'none', padding: 0, maxHeight: '300px', overflowY: 'auto' }}>
              {assets.filter(a => assetFilter === 'all' || a.isFavorite).map(a => (
                  <li key={a.id} style={{ display: 'flex', gap: '10px', margin: '5px 0', alignItems: 'center', background: '#fff', padding: '10px', borderRadius: '4px', border: '1px solid #ddd' }}>
                      <span onClick={() => handleToggleFavorite(a)} style={{ cursor: 'pointer', fontSize: '1.2em' }}>{a.isFavorite ? '⭐' : '☆'}</span>
                      <span onClick={() => handleRenameAsset(a)} style={{ cursor: 'pointer', textDecoration: 'underline', flexGrow: 1 }}>{a.displayName}</span>

                      <button className="btn" style={{padding: '5px 10px'}} onClick={() => {
                          if (previewAudioUrl) URL.revokeObjectURL(previewAudioUrl);
                          setPreviewAudioUrl(URL.createObjectURL(a.audioBlob));
                      }}>Preview</button>

                      <button className="btn btn-primary" style={{padding: '5px 10px'}} onClick={() => loadAssetIntoMixer(a)}>Select</button>

                      <button className="btn btn-danger" style={{padding: '5px 10px'}} onClick={async () => {
                          try {
                              await deleteAsset(a.id);
                              setAssets(assets.filter(x => x.id !== a.id));
                          } catch(e:any) {
                              alert(e.message);
                          }
                      }}>Delete</button>
                  </li>
              ))}
              {assets.length === 0 && <li style={{color: '#666', fontStyle: 'italic'}}>Library is empty. Import an asset above.</li>}
          </ul>
      </div>

    </div>
  );
}
