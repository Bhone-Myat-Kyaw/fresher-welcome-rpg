import { padScore } from "../format";

interface TitleScreenProps {
  onStart: () => void;
  highScore: number;
}

const CONTROLS: ReadonlyArray<readonly [string, string]> = [
  ["A / D", "MOVE"],
  ["W / SPACE", "JUMP"],
  ["Z", "SLASH"],
  ["X", "ARC SLASH"],
  ["C", "DEMON CLEAVE"],
  ["SHIFT", "DASH"],
  ["ESC", "PAUSE"],
];

export function TitleScreen({ onStart, highScore }: TitleScreenProps) {
  return (
    <div className="overlay overlay-title">
      <div className="gate-portal" aria-hidden="true" />

      <div className="title-ribbon">INSERT COIN</div>

      <h1 className="game-logo">
        <span className="logo-night">THE DEMON</span>
        <span className="logo-borne">GATE</span>
      </h1>
      <div className="logo-sub">NIGHTBORNE // A 90s BOSS FIGHT</div>

      <button type="button" className="start-button" onClick={onStart}>
        ENTER THE GATE
      </button>

      <div className="title-meta">
        <span>1 PLAYER</span>
        <span>HI-SCORE {padScore(highScore)}</span>
        <span>© 199X</span>
      </div>

      <div className="title-touch-hint">TAP TO START · II PAUSES</div>

      <div className="title-controls">
        {CONTROLS.map(([key, label]) => (
          <div className="control-chip" key={key}>
            <kbd>{key}</kbd>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
