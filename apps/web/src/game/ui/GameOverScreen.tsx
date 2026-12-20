import { formatTime, padScore } from "../format";
import type { GameOverPayload } from "../types";

interface GameOverScreenProps {
  result: GameOverPayload | null;
  onRetry?: () => void;
  onExit: () => void;
  highScore: number;
}

export function GameOverScreen({
  result,
  onRetry,
  onExit,
  highScore,
}: GameOverScreenProps) {
  const victory = result?.result === "victory";

  return (
    <div
      className={`overlay overlay-result ${victory ? "is-victory" : "is-defeat"}`}
    >
      <div className="result-kicker">
        {victory ? "STAGE CLEAR" : "CONTINUE?"}
      </div>

      <h2 className="result-title">{victory ? "VICTORY" : "YOU DIED"}</h2>

      <div className="result-stats">
        <div className="result-stat">
          <span>SCORE</span>
          <strong>{padScore(result?.score ?? 0)}</strong>
        </div>
        <div className="result-stat">
          <span>MAX COMBO</span>
          <strong>x{result?.maxCombo ?? 0}</strong>
        </div>
        <div className="result-stat">
          <span>TIME</span>
          <strong>{formatTime(result?.timeMs ?? 0)}</strong>
        </div>
      </div>

      <div className="hi-score">HI-SCORE {padScore(highScore)}</div>

      <div className="result-actions">
        {onRetry ? (
          <button type="button" className="start-button" onClick={onRetry}>
            RETRY
          </button>
        ) : null}
        <button type="button" className="secondary-button" onClick={onExit}>
          RETURN TO GATE
        </button>
      </div>

      <div className="result-hint">
        {onRetry ? "ENTER TO RETRY" : "RETURN TO THE CAMPUS"}
      </div>
    </div>
  );
}
