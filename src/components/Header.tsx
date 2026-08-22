

export function Header({ isReady, device, dtype }: { isReady: boolean, device: string, dtype: string }) {
    return (
        <header className="app-header">
            <div className="header-title">
                <h1>MindfulSound Local</h1>
                <span className="privacy-badge">Local Processing Only</span>
            </div>
            <div className="header-status">
                {isReady ? (
                    <span className="engine-status ready">Voice Ready • {device.toUpperCase()} ({dtype})</span>
                ) : (
                    <span className="engine-status loading">Voice Engine Offline</span>
                )}
            </div>
        </header>
    );
}
