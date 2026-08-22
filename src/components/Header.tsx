
interface Props {
  isReady: boolean;
  device: string;
  dtype: string;
}

export function Header({ isReady, device, dtype }: Props) {
  return (
    <header className="app-header">
      <div className="header-brand">
        <h1>MindfulSound Local</h1>
        <span className="privacy-badge">100% Local</span>
      </div>
      <div className="header-status">
        {isReady ? (
          <span className="status-badge ready">
            Engine Ready ({device}, {dtype})
          </span>
        ) : (
          <span className="status-badge loading">Initializing Engine...</span>
        )}
      </div>
    </header>
  );
}
