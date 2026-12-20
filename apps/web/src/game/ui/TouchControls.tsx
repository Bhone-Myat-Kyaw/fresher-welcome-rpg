import { useEffect } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import type { MoveDirection, TouchActionId } from "../types";

interface TouchControlsProps {
  onMove: (dir: MoveDirection, down: boolean) => void;
  onAction: (action: TouchActionId) => void;
  powerReady: boolean;
}

interface TouchAction {
  id: TouchActionId;
  label: string;
}

const ACTIONS: readonly TouchAction[] = [
  { id: "jump", label: "JUMP" },
  { id: "dash", label: "DASH" },
  { id: "slash", label: "SLASH" },
  { id: "arcSlash", label: "ARC" },
  { id: "power", label: "CLEAVE" },
];

export function TouchControls({
  onMove,
  onAction,
  powerReady,
}: TouchControlsProps) {


  useEffect(
    () => () => {
      onMove("left", false);
      onMove("right", false);
    },
    [onMove],
  );

  const holdProps = (dir: MoveDirection) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      const pointerId = event.pointerId;
      onMove(dir, true);



      const release = (upEvent: PointerEvent) => {
        if (upEvent.pointerId !== pointerId) {
          return;
        }
        onMove(dir, false);
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", release);
      };

      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
    },
    onContextMenu: (event: ReactMouseEvent<HTMLButtonElement>) =>
      event.preventDefault(),
  });

  return (
    <div className="touch-controls" aria-label="Touch controls">
      <div className="touch-move" role="group" aria-label="Move">
        <button
          type="button"
          className="touch-btn touch-dir touch-left"
          aria-label="Move left"
          {...holdProps("left")}
        >
          <span aria-hidden="true">◀</span>
        </button>
        <button
          type="button"
          className="touch-btn touch-dir touch-right"
          aria-label="Move right"
          {...holdProps("right")}
        >
          <span aria-hidden="true">▶</span>
        </button>
      </div>

      <div className="touch-actions" role="group" aria-label="Actions">
        {ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            className={`touch-btn touch-action touch-${action.id}${
              action.id === "power" && powerReady ? " is-ready" : ""
            }`}
            aria-label={action.label}
            onPointerDown={(event) => {
              event.preventDefault();
              onAction(action.id);
            }}
            onContextMenu={(event) => event.preventDefault()}
          >
            {action.label}
          </button>
        ))}
      </div>

      <div className="touch-deck-caption" aria-hidden="true">
        <span className="touch-deck-title">NIGHTBORNE</span>
        <span className="touch-deck-hint">
          HOLD ◀ ▶ · TAP SKILLS · II PAUSES
        </span>
        <span className="touch-deck-rotate">ROTATE FOR A BIGGER ARENA</span>
      </div>
    </div>
  );
}
