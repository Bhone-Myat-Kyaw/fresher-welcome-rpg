import { useCallback, useEffect, useRef, useState } from "react";
import { Hud } from "./Hud";
import { StoryScreen } from "./StoryScreen";
import { GameOverScreen } from "./GameOverScreen";
import { PauseScreen } from "./PauseScreen";
import { TouchControls } from "./TouchControls";
import type {
  GameBridge,
  GameOverPayload,
  HudState,
  MoveDirection,
  Screen,
  TouchActionId,
} from "../types";

const DEFAULT_HUD: HudState = {
  playerHp: 100,
  playerMaxHp: 100,
  bossHp: 240,
  bossMaxHp: 240,
  phase: 1,
  score: 0,
  combo: 0,
  maxCombo: 0,
  timeMs: 0,
  power: 0,
  maxPower: 100,
  powerReady: false,
  powerDenied: 0,
  muted: false,
};

export interface BossFightOverlayProps {

  bridge: GameBridge;

  highScore?: number;
  onVictory?: (payload: GameOverPayload) => void;
  onDefeat?: (payload: GameOverPayload) => void;
  onAttempt?: (payload: GameOverPayload) => void;

  onRetry?: () => void;

  onExit?: () => void;
}








export function BossFightOverlay({
  bridge,
  highScore = 0,
  onVictory,
  onDefeat,
  onAttempt,
  onRetry,
  onExit,
}: BossFightOverlayProps) {
  const pendingStartRef = useRef(false);
  const callbacksRef = useRef({
    onVictory,
    onDefeat,
    onAttempt,
    onRetry,
    onExit,
  });

  useEffect(() => {
    callbacksRef.current = {
      onVictory,
      onDefeat,
      onAttempt,
      onRetry,
      onExit,
    };
  }, [onVictory, onDefeat, onAttempt, onRetry, onExit]);

  const [screen, setScreen] = useState<Screen>("story");
  const [hud, setHud] = useState<HudState>(DEFAULT_HUD);
  const [result, setResult] = useState<GameOverPayload | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const onHud = (nextHud: HudState) => setHud(nextHud);

    const onGameOver = (payload: GameOverPayload) => {
      setResult(payload);
      setScreen(payload.result);

      const callbacks = callbacksRef.current;
      callbacks.onAttempt?.(payload);
      if (payload.result === "victory") {
        callbacks.onVictory?.(payload);
      } else {
        callbacks.onDefeat?.(payload);
      }
    };

    const onPaused = (paused: boolean) => {
      setScreen((current) => {
        if (current !== "playing" && current !== "paused") return current;
        return paused ? "paused" : "playing";
      });
    };

    const onMuted = (muted: boolean) => setIsMuted(muted);

    const onReady = () => {
      if (!pendingStartRef.current) return;
      pendingStartRef.current = false;
      bridge.emit("start");
    };

    bridge.on("hud", onHud);
    bridge.on("gameover", onGameOver);
    bridge.on("paused", onPaused);
    bridge.on("muted", onMuted);
    bridge.on("ready", onReady);


    if (bridge.sceneReady && pendingStartRef.current) {
      pendingStartRef.current = false;
      bridge.emit("start");
    }

    return () => {
      bridge.off("hud", onHud);
      bridge.off("gameover", onGameOver);
      bridge.off("paused", onPaused);
      bridge.off("muted", onMuted);
      bridge.off("ready", onReady);


    };
  }, [bridge]);

  const startFight = useCallback(() => {
    setResult(null);
    setScreen("playing");

    if (bridge.sceneReady) {
      bridge.emit("start");
      return;
    }

    pendingStartRef.current = true;
  }, [bridge]);

  const retryGame = useCallback(() => {
    setResult(null);
    setScreen("playing");
    callbacksRef.current.onRetry?.();
    bridge.emit("retry");
  }, [bridge]);

  const togglePause = useCallback(() => {
    bridge.emit("pause");
  }, [bridge]);

  const toggleSound = useCallback(() => {
    bridge.emit("toggle-sound");
  }, [bridge]);

  const touchMove = useCallback(
    (dir: MoveDirection, down: boolean) => {
      bridge.emit("touch-move", { dir, down });
    },
    [bridge],
  );

  const touchAction = useCallback(
    (action: TouchActionId) => {
      bridge.emit("touch-action", action);
    },
    [bridge],
  );

  const exitToGate = useCallback(() => {
    setResult(null);
    callbacksRef.current.onExit?.();
  }, []);

  const isDefeat = result?.result === "defeat";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const code = event.code;
      const key = event.key;
      const isEnter = code === "Enter" || key === "Enter";
      const isEscape = code === "Escape" || key === "Escape";
      const isPauseKey = code === "KeyP" || key === "p" || key === "P";
      const isArrow =
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight";

      if (code === "Space" || isArrow) {
        event.preventDefault();
      }

      if (event.repeat) return;

      if (isEnter) {
        if (screen === "victory") {
          event.preventDefault();
          exitToGate();
        } else if (screen === "defeat") {
          event.preventDefault();
          retryGame();
        } else if (screen === "paused") {
          event.preventDefault();
          togglePause();
        }
      }

      if (isEscape || isPauseKey) {
        if (screen === "playing" || screen === "paused") {
          event.preventDefault();
          togglePause();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [screen, exitToGate, retryGame, togglePause]);

  const inFight = screen === "playing" || screen === "paused";

  return (
    <div className="boss-fight is-embedded">
      <div className="arcade-shell">
        <main className="game-frame">
          {inFight ? <Hud hud={hud} onPause={togglePause} /> : null}

          {screen === "playing" ? (
            <TouchControls
              onMove={touchMove}
              onAction={touchAction}
              powerReady={hud.powerReady}
            />
          ) : null}

          {screen === "story" ? <StoryScreen onEnter={startFight} /> : null}

          {screen === "paused" ? (
            <PauseScreen onResume={togglePause} onQuit={exitToGate} />
          ) : null}

          {screen === "victory" || screen === "defeat" ? (
            <GameOverScreen
              result={result}
              onRetry={isDefeat ? retryGame : undefined}
              onExit={exitToGate}
              highScore={highScore}
            />
          ) : null}

          <button
            type="button"
            className="sound-toggle"
            onClick={toggleSound}
            aria-label={isMuted ? "Enable sound" : "Mute sound"}
          >
            {isMuted ? "SND OFF" : "SND ON"}
          </button>

          <div className="crt" aria-hidden="true" />
        </main>
      </div>
    </div>
  );
}
