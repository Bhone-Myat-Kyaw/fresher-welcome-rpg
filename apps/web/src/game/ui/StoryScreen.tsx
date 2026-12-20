import { useCallback, useEffect, useState } from "react";
import { asset } from "../asset";

interface StoryScreenProps {
  onEnter: () => void;
}

const LINES = [
  "I am Sir Kaelen, last knight of the Silver Order.",
  "Nightborne, the Demon King, has taken the citadel. Every soul in the kingdom is counting on me.",
  "Then I will break his curse — or die trying.",
];

export function StoryScreen({ onEnter }: StoryScreenProps) {
  const [index, setIndex] = useState(0);
  const lastLine = index >= LINES.length - 1;

  const advance = useCallback(() => {
    if (index >= LINES.length - 1) {
      onEnter();
      return;
    }
    setIndex((current) => Math.min(LINES.length - 1, current + 1));
  }, [index, onEnter]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      const isEnter = event.code === "Enter" || event.key === "Enter";
      const isSpace = event.code === "Space" || event.key === " ";

      if (isEnter || isSpace) {
        event.preventDefault();
        advance();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [advance]);

  return (
    <div className="overlay overlay-story">
      <div className="story-panel">
        <figure className="story-portrait story-knight">
          <img
            src={asset("assets/player/__Idle.gif")}
            alt="Sir Kaelen, last knight of the Silver Order"
          />
          <figcaption>
            <strong>SIR KAELEN</strong>
            <span>Last Knight of the Silver Order</span>
          </figcaption>
        </figure>

        <div className="story-dialogue">
          <div className="story-kicker">THE DEMON GATE</div>
          <p className="story-text" aria-live="polite">
            {LINES[index]}
          </p>

          <div className="story-progress" aria-hidden="true">
            {LINES.map((line, lineIndex) => (
              <span
                key={line}
                className={lineIndex === index ? "is-active" : ""}
              />
            ))}
          </div>

          <div className="story-actions">
            <button
              type="button"
              className="start-button story-next"
              onClick={advance}
            >
              {lastLine ? "ENTER THE ARENA" : "NEXT"}
            </button>
            <button type="button" className="story-skip" onClick={onEnter}>
              SKIP
            </button>
          </div>
        </div>

        <figure className="story-portrait story-boss">
          <div
            className="story-boss-sprite"
            role="img"
            aria-label="Nightborne, the Demon King"
            style={{
              backgroundImage: `url(${asset("assets/boss/NightBorne.png")})`,
            }}
          />
          <figcaption>
            <strong>NIGHTBORNE</strong>
            <span>The Demon King</span>
          </figcaption>
        </figure>
      </div>

      <div className="story-hint">ENTER / TAP TO CONTINUE</div>
    </div>
  );
}
