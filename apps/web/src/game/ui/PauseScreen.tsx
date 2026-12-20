interface PauseScreenProps {
  onResume: () => void;
  onQuit: () => void;
}

export function PauseScreen({ onResume, onQuit }: PauseScreenProps) {
  return (
    <div className="overlay overlay-pause">
      <div className="result-kicker">BREAK TIME</div>
      <h2 className="result-title">PAUSED</h2>
      <p className="pause-hint">ESC / P TO RESUME</p>

      <div className="result-actions">
        <button type="button" className="start-button" onClick={onResume}>
          RESUME
        </button>
        <button type="button" className="secondary-button" onClick={onQuit}>
          QUIT TO GATE
        </button>
      </div>
    </div>
  );
}
