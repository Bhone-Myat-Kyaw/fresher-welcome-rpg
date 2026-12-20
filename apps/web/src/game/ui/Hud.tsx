import { formatTime, padScore } from "../format";
import type { HudState } from "../types";

interface HudProps {
  hud: HudState;
  onPause: () => void;
}

export function Hud({ hud, onPause }: HudProps) {
  const playerPercent = Math.max(
    0,
    Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100),
  );
  const bossPercent = Math.max(
    0,
    Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100),
  );

  const power = hud.power;
  const maxPower = hud.maxPower || 100;
  const powerPercent = Math.max(0, Math.min(100, (power / maxPower) * 100));
  const powerReady = Boolean(hud.powerReady);

  return (
    <div className="hud">
      <div className="hud-block hud-player">
        <div className="hud-topline">
          <span className="hud-name">PLAYER 1</span>
          <span className="hud-hp">
            {hud.playerHp}/{hud.playerMaxHp}
          </span>
        </div>
        <div className="health-bar">
          <div
            className="health-fill player-fill"
            style={{ width: `${playerPercent}%` }}
          />
        </div>

        <div
          className={`power-meter${powerReady ? " is-ready" : ""}`}
          key={`power-${hud.powerDenied}`}
        >
          <div className="power-topline">
            <span className="power-label">POWER</span>
            <span className="power-value">
              {Math.round(power)}/{maxPower}
            </span>
          </div>
          <div className="power-bar">
            <div
              className="power-fill"
              style={{ width: `${powerPercent}%` }}
            />
          </div>
          {powerReady ? (
            <div className="power-ready">DEMON CLEAVE READY</div>
          ) : null}
        </div>
      </div>

      <div className="hud-center">
        <div className="hud-score">SCORE {padScore(hud.score)}</div>
        <div className="hud-time">{formatTime(hud.timeMs)}</div>
        <button
          type="button"
          className="hud-pause"
          onClick={onPause}
          aria-label="Pause game"
        >
          II
        </button>
      </div>

      <div className="hud-block hud-boss">
        <div className="hud-topline">
          <span className="hud-name boss-name">NIGHTBORNE</span>
          <span className="phase-tag">PHASE {hud.phase}</span>
        </div>
        <div className="health-bar boss-bar">
          <div
            className="health-fill boss-fill"
            style={{ width: `${bossPercent}%` }}
          />
          <span className="phase-mark phase-mark-one" />
          <span className="phase-mark phase-mark-two" />
        </div>
      </div>

      {hud.combo > 1 ? (
        <div className="combo-pop" key={hud.combo}>
          COMBO <strong>x{hud.combo}</strong>
        </div>
      ) : null}
    </div>
  );
}
